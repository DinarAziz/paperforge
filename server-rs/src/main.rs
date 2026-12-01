// Server tunggal: melayani dist/ dan mengubah .docx menjadi PDF / gambar halaman lewat LibreOffice.
use axum::{
    body::{to_bytes, Body, Bytes},
    extract::{Request, State},
    http::{header, Method, StatusCode},
    response::{IntoResponse, Response},
    Router,
};
use base64::{engine::general_purpose::STANDARD, Engine};
use std::{
    path::{Component, Path, PathBuf},
    sync::Arc,
    time::Duration,
};
use tokio::{process::Command, sync::Mutex};

const MAX: usize = 50 * 1024 * 1024;

struct App {
    dist: PathBuf,
    convert: PathBuf,
    // Satu konversi pada satu waktu: satu daemon, memori terjaga.
    serial: Mutex<()>,
}

type Err = Box<dyn std::error::Error + Send + Sync>;

#[tokio::main]
async fn main() {
    let root = std::env::current_dir().unwrap();
    let app = Arc::new(App { dist: root.join("dist"), convert: root.join("server/convert.py"), serial: Mutex::new(()) });
    tokio::spawn(office());
    let port = std::env::var("PORT").ok().and_then(|p| p.parse().ok()).unwrap_or(8080u16);
    let listener = tokio::net::TcpListener::bind(("0.0.0.0", port)).await.unwrap();
    println!("siap di :{port}");
    axum::serve(listener, Router::new().fallback(handle).with_state(app)).await.unwrap();
}

// LibreOffice jalan sebagai daemon: konversi ~1 detik, bukan start dingin tiap permintaan.
async fn office() {
    loop {
        let child = Command::new("soffice")
            .args(["--headless", "--invisible", "--nologo", "--norestore", "--accept=socket,host=127.0.0.1,port=2002;urp;", "-env:UserInstallation=file:///tmp/lo-profile"])
            .kill_on_drop(true)
            .spawn();
        match child {
            Ok(mut c) => drop(c.wait().await),
            Err(e) => eprintln!("soffice: {e}"),
        }
        tokio::time::sleep(Duration::from_secs(1)).await;
    }
}

// Aplikasi PaperForge (Tauri) memanggil server ini dari origin webview-nya sendiri, jadi hanya origin itu yang diizinkan CORS.
const APP_ORIGINS: [&str; 3] = ["tauri://localhost", "http://tauri.localhost", "https://tauri.localhost"];

async fn handle(State(app): State<Arc<App>>, req: Request) -> Response {
    let origin = req.headers().get(header::ORIGIN).and_then(|v| v.to_str().ok()).filter(|o| APP_ORIGINS.contains(o)).map(str::to_owned);
    let mut res = if req.method() == Method::OPTIONS && origin.is_some() {
        StatusCode::NO_CONTENT.into_response()
    } else {
        match route(&app, req).await {
            Ok(r) => r,
            Err(e) => {
                eprintln!("{e}");
                (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()).into_response()
            }
        }
    };
    if let Some(o) = origin.and_then(|o| o.parse().ok()) {
        let h = res.headers_mut();
        h.insert(header::ACCESS_CONTROL_ALLOW_ORIGIN, o);
        h.insert(header::ACCESS_CONTROL_ALLOW_METHODS, header::HeaderValue::from_static("POST, OPTIONS"));
        h.insert(header::ACCESS_CONTROL_ALLOW_HEADERS, header::HeaderValue::from_static("content-type"));
        h.insert(header::VARY, header::HeaderValue::from_static("origin"));
    }
    res
}

async fn route(app: &App, req: Request) -> Result<Response, Err> {
    let path = req.uri().path().to_owned();
    let method = req.method().clone();

    if method == Method::POST && (path == "/api/pdf" || path == "/api/preview") {
        let docx = to_bytes(req.into_body(), MAX).await.map_err(|_| "berkas terlalu besar")?;
        // Klien putus = future ini di-drop: antrean dilewati, proses anak dibunuh, folder sementara dihapus.
        let _turn = app.serial.lock().await;
        let dir = tempfile::Builder::new().prefix("ki-").tempdir()?;
        convert(app, dir.path(), &docx).await?;
        if path == "/api/pdf" {
            let buf = tokio::fs::read(dir.path().join("out.pdf")).await?;
            return Ok(([(header::CONTENT_TYPE, "application/pdf")], buf).into_response());
        }
        let pages = to_pages(dir.path()).await?;
        let json = serde_json::json!({ "pages": pages }).to_string();
        return Ok(([(header::CONTENT_TYPE, "application/json")], json).into_response());
    }

    if method != Method::GET && method != Method::HEAD {
        return Ok(StatusCode::METHOD_NOT_ALLOWED.into_response());
    }
    let decoded = percent_encoding::percent_decode_str(&path).decode_utf8()?;
    let Some(rel) = inside(&decoded) else { return Ok(StatusCode::FORBIDDEN.into_response()) };
    let mut file = app.dist.join(rel);
    if !tokio::fs::metadata(&file).await.map(|m| m.is_file()).unwrap_or(false) {
        file = app.dist.join("index.html");
    }
    let body = tokio::fs::read(&file).await?;
    let mut res = ([(header::CONTENT_TYPE, mime(&file))], Body::from(Bytes::from(body))).into_response();
    if path.starts_with("/assets/") {
        res.headers_mut().insert(header::CACHE_CONTROL, "public, max-age=31536000, immutable".parse()?);
    }
    Ok(res)
}

async fn run(cmd: &str, args: &[&Path]) -> Result<(), Err> {
    let out = tokio::time::timeout(Duration::from_secs(90), Command::new(cmd).args(args).kill_on_drop(true).output())
        .await
        .map_err(|_| format!("{cmd}: waktu habis"))??;
    if !out.status.success() {
        return Err(format!("{cmd} gagal: {}", String::from_utf8_lossy(&out.stderr).trim()).into());
    }
    Ok(())
}

async fn convert(app: &App, dir: &Path, docx: &[u8]) -> Result<(), Err> {
    tokio::fs::write(dir.join("in.docx"), docx).await?;
    run("python3", &[&app.convert, &dir.join("in.docx"), &dir.join("out.pdf")]).await
}

async fn to_pages(dir: &Path) -> Result<Vec<String>, Err> {
    let args = ["-jpeg", "-jpegopt", "quality=82", "-r", "100"].map(Path::new);
    run("pdftoppm", &[args[0], args[1], args[2], args[3], args[4], &dir.join("out.pdf"), &dir.join("p")]).await?;
    let mut names = Vec::new();
    let mut rd = tokio::fs::read_dir(dir).await?;
    while let Some(e) = rd.next_entry().await? {
        let n = e.file_name().to_string_lossy().into_owned();
        if is_page(&n) {
            names.push(n);
        }
    }
    names.sort();
    let mut pages = Vec::with_capacity(names.len());
    for n in names {
        pages.push(format!("data:image/jpeg;base64,{}", STANDARD.encode(tokio::fs::read(dir.join(n)).await?)));
    }
    Ok(pages)
}

fn is_page(n: &str) -> bool {
    n.strip_prefix("p-").and_then(|r| r.strip_suffix(".jpg")).is_some_and(|d| !d.is_empty() && d.bytes().all(|b| b.is_ascii_digit()))
}

/// Normalisasi path URL secara leksikal; None bila keluar dari dist/ (sama dengan resolve() di Node).
fn inside(url_path: &str) -> Option<PathBuf> {
    let mut out = PathBuf::new();
    for c in Path::new(url_path).components() {
        match c {
            Component::Normal(p) => out.push(p),
            Component::ParentDir => {
                if !out.pop() {
                    return None;
                }
            }
            _ => {}
        }
    }
    Some(out)
}

fn mime(file: &Path) -> &'static str {
    match file.extension().and_then(|e| e.to_str()).unwrap_or("") {
        "html" => "text/html; charset=utf-8",
        "js" => "text/javascript",
        "css" => "text/css",
        "svg" => "image/svg+xml",
        "png" => "image/png",
        "ico" => "image/x-icon",
        "json" => "application/json",
        _ => "application/octet-stream",
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn path_validation() {
        assert_eq!(inside("/assets/a.js"), Some(PathBuf::from("assets/a.js")));
        assert_eq!(inside("/a/../index.html"), Some(PathBuf::from("index.html")));
        assert_eq!(inside("/../etc/passwd"), None);
        assert_eq!(inside("/assets/../../x"), None);
        assert_eq!(inside("/"), Some(PathBuf::new()));
        assert!(is_page("p-01.jpg") && is_page("p-1.jpg"));
        assert!(!is_page("p-.jpg") && !is_page("p-1.jpeg") && !is_page("x-1.jpg") && !is_page("p-1a.jpg"));
    }
}
