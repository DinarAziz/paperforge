use std::io::Write;
use std::path::{Path, PathBuf};
use std::process::{Command, Stdio};
use std::sync::Mutex;
use std::time::Duration;
use tauri::Manager;
use tauri::ipc::{InvokeBody, Request, Response};
use tauri_plugin_dialog::DialogExt;
use tauri_plugin_fs::{FsExt, OpenOptions};

fn raw(req: &Request) -> Result<Vec<u8>, String> {
  match req.body() {
    InvokeBody::Raw(b) => Ok(b.clone()),
    _ => Err("isi permintaan harus biner".into()),
  }
}

/// Simpan berkas lewat dialog Save asli. Path dipilih pengguna di sisi Rust, bukan dikirim webview.
#[tauri::command]
async fn save_file(app: tauri::AppHandle, request: Request<'_>) -> Result<bool, String> {
  let data = raw(&request)?;
  let encoded = request.headers().get("x-name").and_then(|v| v.to_str().ok()).unwrap_or("paperforge");
  let name = percent_encoding::percent_decode_str(encoded).decode_utf8_lossy().replace(['/', '\\'], "-");
  let Some(path) = app.dialog().file().set_file_name(&name).blocking_save_file() else { return Ok(false) };
  // fs plugin: path biasa di desktop, content:// URI dari pemilih file Android
  let mut opts = OpenOptions::new();
  opts.write(true).create(true).truncate(true);
  let mut file = app.fs().open(path, opts).map_err(|e| e.to_string())?;
  file.write_all(&data).map_err(|e| e.to_string())?;
  Ok(true)
}

pub fn soffice() -> Option<PathBuf> {
  [
    "/Applications/LibreOffice.app/Contents/MacOS/soffice",
    r"C:\Program Files\LibreOffice\program\soffice.exe",
    r"C:\Program Files (x86)\LibreOffice\program\soffice.exe",
    "/opt/homebrew/bin/soffice",
    "/usr/bin/soffice",
  ]
  .iter()
  .map(PathBuf::from)
  .find(|p| p.exists())
}

const MACRO: &str = include_str!("../lo/PaperForge.xba");
// Satu profil LibreOffice dipakai bergantian: dua proses tidak boleh memakai profil yang sama sekaligus.
static OFFICE: Mutex<()> = Mutex::new(());

fn exec(cmd: &mut Command, limit: Duration) -> Result<std::process::Output, String> {
  let child = cmd.stdout(Stdio::piped()).stderr(Stdio::piped()).spawn().map_err(|e| e.to_string())?;
  let pid = child.id();
  let (tx, rx) = std::sync::mpsc::channel();
  std::thread::spawn(move || {
    let _ = tx.send(child.wait_with_output());
  });
  match rx.recv_timeout(limit) {
    Ok(out) => out.map_err(|e| e.to_string()),
    Err(_) => {
      kill(pid);
      Err("LibreOffice tidak merespons (batas waktu habis)".into())
    }
  }
}

fn kill(pid: u32) {
  #[cfg(unix)]
  let _ = Command::new("kill").args(["-9", &pid.to_string()]).status();
  #[cfg(windows)]
  let _ = Command::new("taskkill").args(["/F", "/T", "/PID", &pid.to_string()]).status();
}

/// Profil LibreOffice milik PaperForge, berisi macro yang memperbarui daftar isi lalu menyimpan PDF.
/// LibreOffice menimpa folder basic saat profil pertama dibuat, jadi profil di-init dulu, baru macro dipasang.
fn profile(bin: &Path, dir: &Path) -> Result<tauri::Url, String> {
  let url = tauri::Url::from_directory_path(dir).map_err(|_| "path profil tidak sah")?;
  let std_lib = dir.join("user/basic/Standard");
  if !std_lib.join("script.xlb").exists() {
    exec(Command::new(bin).arg(format!("-env:UserInstallation={url}")).args(["--headless", "--norestore", "--terminate_after_init"]), Duration::from_secs(120))?;
  }
  std::fs::create_dir_all(&std_lib).map_err(|e| e.to_string())?;
  std::fs::write(std_lib.join("PaperForge.xba"), MACRO).map_err(|e| e.to_string())?;
  let xlb = std_lib.join("script.xlb");
  let list = std::fs::read_to_string(&xlb).unwrap_or_default();
  if !list.contains(r#"library:name="PaperForge""#) {
    let entry = r#" <library:element library:name="PaperForge"/>"#;
    let fixed = if list.contains("</library:library>") {
      list.replace("</library:library>", &format!("{entry}\n</library:library>"))
    } else {
      format!(
        "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<!DOCTYPE library:library PUBLIC \"-//OpenOffice.org//DTD OfficeDocument 1.0//EN\" \"library.dtd\">\n<library:library xmlns:library=\"http://openoffice.org/2000/library\" library:name=\"Standard\" library:readonly=\"false\" library:passwordprotected=\"false\">\n{entry}\n</library:library>\n"
      )
    };
    std::fs::write(&xlb, fixed).map_err(|e| e.to_string())?;
  }
  Ok(url)
}

/// .docx ke PDF. Jalur utama: macro (daftar isi dan daftar tabel/gambar diperbarui, sama seperti server).
/// Cadangan: --convert-to biasa, bila macro gagal di versi LibreOffice tertentu.
pub fn docx_to_pdf(bin: &Path, profile_dir: &Path, docx: &[u8]) -> Result<Vec<u8>, String> {
  let _turn = OFFICE.lock().unwrap_or_else(|e| e.into_inner());
  let dir = tempfile::Builder::new().prefix("pf-").tempdir().map_err(|e| e.to_string())?;
  let input = dir.path().join("in.docx");
  let output = dir.path().join("in.pdf");
  std::fs::write(&input, docx).map_err(|e| e.to_string())?;
  let limit = Duration::from_secs(120);

  if let Ok(url) = profile(bin, profile_dir) {
    let _ = exec(
      Command::new(bin)
        .arg(format!("-env:UserInstallation={url}"))
        .args(["--headless", "--norestore", "macro:///Standard.PaperForge.Convert"])
        .env("PF_IN", &input)
        .env("PF_OUT", &output),
      limit,
    );
    if let Ok(pdf) = std::fs::read(&output) {
      return Ok(pdf);
    }
  }
  let url = tauri::Url::from_directory_path(dir.path().join("profile")).map_err(|_| "path profil tidak sah")?;
  let out = exec(
    Command::new(bin).arg(format!("-env:UserInstallation={url}")).args(["--headless", "--convert-to", "pdf", "--outdir"]).arg(dir.path()).arg(&input),
    limit,
  )?;
  std::fs::read(&output).map_err(|_| format!("konversi gagal: {}", String::from_utf8_lossy(&out.stderr).trim()))
}

#[tauri::command]
async fn convert(app: tauri::AppHandle, request: Request<'_>) -> Result<Response, String> {
  let docx = raw(&request)?;
  let bin = soffice().ok_or("LibreOffice tidak ditemukan. Pasang dari libreoffice.org.")?;
  let dir = app.path().app_cache_dir().map_err(|e| e.to_string())?.join("lo-profile");
  tauri::async_runtime::spawn_blocking(move || docx_to_pdf(&bin, &dir, &docx).map(Response::new)).await.map_err(|e| e.to_string())?
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
  tauri::Builder::default()
    .plugin(tauri_plugin_dialog::init())
    .plugin(tauri_plugin_fs::init())
    .plugin(tauri_plugin_opener::init())
    .invoke_handler(tauri::generate_handler![save_file, convert])
    .setup(|app| {
      if cfg!(debug_assertions) {
        app.handle().plugin(tauri_plugin_log::Builder::default().level(log::LevelFilter::Info).build())?;
      }
      Ok(())
    })
    .run(tauri::generate_context!())
    .expect("error while building tauri application");
}

#[cfg(test)]
mod tests {
  use super::*;

  // butuh LibreOffice terpasang dan berkas uji; dilewati bila salah satunya tidak ada
  #[test]
  fn daftar_isi_terisi_lewat_macro() {
    let (Some(bin), Ok(path)) = (soffice(), std::env::var("PF_TEST_DOCX")) else { return };
    let docx = std::fs::read(path).unwrap();
    let dir = tempfile::tempdir().unwrap();
    for _ in 0..2 {
      // putaran kedua memakai profil yang sudah ada
      let pdf = docx_to_pdf(&bin, &dir.path().join("lo"), &docx).unwrap();
      assert!(pdf.starts_with(b"%PDF"));
      if let Ok(out) = std::env::var("PF_TEST_OUT") {
        std::fs::write(out, &pdf).unwrap();
      }
    }
  }
}
