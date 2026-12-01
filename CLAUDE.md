# PaperForge (dulu Penyusun Karya Ilmiah)

Web penyusun makalah/laporan PKL/karya ilmiah. Isi ditempel, format diatur di Format, keluaran .docx dan PDF.
- UI dua bahasa EN/ID (`src/i18n.ts`, `useT`), setelan Language dan Theme di `src/ui/Settings.tsx`. Isi dokumen hasil tetap Indonesia.

## Jalankan
- Deploy: `docker compose up -d --build` (OrbStack), container `paperforge`, buka http://localhost:8085
- Port terkunci ke 127.0.0.1 karena tanpa login.
- Dev: `npm run dev`. Proxy `/api` ke container di :8085, jadi container harus jalan.
- Tes: `npx vitest run`. Cek tipe: `npx tsc -b`.
- OrbStack kadang mati sendiri: `orbctl start`.

## Struktur
- `src/build/blocks.ts`: JSON Tiptap ke elemen docx. `make.ts`: rakit dokumen (cover, bagian awal, isi).
- `src/ui/`: editor Tiptap, form cover, panel format, preview, `kit.tsx` (Field, Seg, Logo).
- `src/index.css`: token warna (oklch), kelas `.btn`, `.input`, `.seg`, `.nav-item`, `.tb-btn`. Font Plus Jakarta Sans, ikon lucide-react.
- `src/store.ts`: zustand + IndexedDB (draf tersimpan di browser).
- `src/ui/Confirm.tsx`: `useConfirm()` (native `<dialog>`), pengganti `confirm()`. Panduan awal di cover hilang setelah "Got it" (localStorage `pf-start-done`).
- `server-rs/` (Rust axum): melayani dist/, `/api/preview`, `/api/pdf`, CORS hanya origin app Tauri. `server/convert.py`: UNO ke LibreOffice daemon.
- App: Tauri 2 (`src-tauri/`). Rust via `brew rustup`, PATH `$(brew --prefix rustup)/bin`.
- Build: Mac `npx tauri build --bundles app,dmg`; Windows `--runner cargo-xwin --target x86_64-pc-windows-msvc` (PATH llvm); Android `npx tauri android build --apk --target aarch64` (JAVA_HOME = JBR Android Studio). Hasil disalin ke `release/`.
- `src/office.ts`: server dari Pengaturan, lalu LibreOffice lokal (macro `src-tauri/lo/PaperForge.xba`, profil di app cache), lalu /api web.
- Dokumen: `store.ts` library, dokumen aktif di key `karya-ilmiah`, sisanya `pf-doc:<id>`. Impor wajib lewat `sanitize.ts`.
- Format kampus + sumber di `presets.ts` (CAMPUSES). Brand: `brand/PHILOSOPHY.md`.
- Kunci IndexedDB tetap `karya-ilmiah` agar draf lama terbaca.

## Keputusan
- Preview dan PDF lewat LibreOffice di container. `docx-preview` ditolak karena tidak memecah halaman.
- Daftar isi = field Word. Server memperbarui lewat UNO. Heading perlu `outlineLevel`, kalau tidak daftar isi kosong.
- Paragraf pembawa gambar wajib `lineRule: AUTO`, kalau tidak LibreOffice memotong gambar.
- Nomor keterangan dihitung saat build, bukan field SEQ. Daftar tabel/gambar pakai bookmark + PAGEREF.
- Python UNO LibreOffice di Mac dimatikan sistem (exit 137): app desktop pakai macro Basic, bukan Python.
- UI: aksen teal hanya untuk aksi utama dan pilihan aktif. Angka bab di UI pakai Arab (I terbaca seperti l), dokumen pakai Romawi.
- Belum ada: citation-js (pustaka = teks, urut abjad), login, uji di Word asli.
