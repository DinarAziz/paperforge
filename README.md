# PaperForge

Format less. Write more.

PaperForge is a writing app for Indonesian academic papers: makalah, internship reports, lab reports, research proposals, skripsi, essays and journal articles. You write the content. The app applies the campus format (paper size, margins, spacing, page numbers, table of contents, lists of tables and figures, bibliography) and exports a Word file or a PDF.

It runs in the browser and as an app on macOS, Windows and Android, from one React codebase wrapped with Tauri 2.

## What it does

- Opening an existing Word file: the .docx is split into preface, abstract, chapters, bibliography and appendix, with images and tables.
- Approval page and statement of originality made from the cover details, plus a list of abbreviations.
- In-text citations picked from the bibliography, (Surname, Year) or [n], and a check for references never cited or citations missing from the bibliography.
- A library of documents stored on the device, with duplicate, delete and backup to a `.paperforge` file that can be restored on another device.
- Eight document types, each with its own chapters and sub-chapters.
- Thirteen campus formats taken from published guides (UI, ITB, UGM, ITS, IPB, Widyatama, Gunadarma, Telkom, BINUS, UMS, UIN Sunan Kalijaga, a common 4-4-3-3 layout and a journal layout). Each format links to its source guide and is drawn as a page to scale, so formats can be compared by shape.
- Mixed page numbering (top right, bottom centre on each chapter's first page) as required by UI and Widyatama.
- A reference builder for books, journal articles, web pages and theses in APA 7 or IEEE.
- Automatic numbering of table and figure captions, with lists of tables and figures that link to page numbers.
- Long quotations (single spaced and indented), superscript and subscript.
- A pre-submit check that finds common Word habits (chapter headings typed twice, bold lines used as headings, empty lines used as spacing, double spaces) and fixes them in one click, and flags an empty cover, empty chapters, a long abstract and images or tables without captions.
- Word count per chapter and for the whole document, reading time and a word goal.
- A command palette (⌘K or Ctrl+K), focus mode (⌘.), save as .docx (⌘S) and the document list (⌘O).
- English and Indonesian interface, light and dark theme. The generated document stays in Indonesian because campus guides require it.

## Technology

The interface is the same on every platform. Only the part behind it changes.

| Platform | Interface | Behind the interface | Preview and PDF |
| --- | --- | --- | --- |
| Web | TypeScript, React | Rust server (axum) in Docker, with a Python UNO script | LibreOffice on the server |
| Windows | TypeScript, React | Rust inside the app (Tauri 2), shown in WebView2 | LibreOffice on the PC, through a Basic macro |
| macOS | TypeScript, React | Rust inside the app (Tauri 2), shown in WebKit | LibreOffice on the Mac, through a Basic macro |
| Android | TypeScript, React | Rust inside the app (Tauri 2) with a generated Kotlin shell | a conversion server set in Settings |

Main libraries: React 19 and Vite, Tailwind CSS 4, Tiptap 3 (editor), `docx` (Word file), zustand with IndexedDB (drafts), pdf.js (PDF pages in the app), lucide-react (icons), Vitest (tests).

Tauri wraps the web interface in the system's own browser engine and adds a small Rust backend for native work such as the Save dialog, writing files and running LibreOffice. Because no browser is bundled, the Windows installer is about 3 MB.

## How conversion works

The .docx file is built in the browser with the `docx` library, so downloads work everywhere, offline included. Preview and PDF need LibreOffice:

| Where | Preview and PDF come from |
| --- | --- |
| Web | the PaperForge server (`server-rs/`, Docker), which runs LibreOffice and updates the table of contents through UNO |
| macOS and Windows app | LibreOffice installed on the computer. A Basic macro in the app's own LibreOffice profile updates the table of contents before saving the PDF |
| Android app | a conversion server whose address is set in Settings. Without one, writing and .docx export still work |

A server address set in Settings takes priority on every platform. The server accepts cross-origin requests from the app's webview origins only.

## Develop

```sh
npm install
npm run dev            # web, needs the Docker server for preview
npx vitest run         # tests
npx tsc -b             # type check
npx tauri dev          # desktop app
```

Rust comes from rustup (`brew install rustup`, then `rustup default stable`).

## Build

```sh
docker compose up -d --build                        # web, http://localhost:8085
npx tauri build --bundles app,dmg                   # macOS
npx tauri build --runner cargo-xwin --target x86_64-pc-windows-msvc   # Windows installer, cross-compiled
npx tauri android build --apk --target aarch64      # Android
```

The Windows build on macOS needs `brew install nsis llvm`, `cargo install cargo-xwin` and `rustup target add x86_64-pc-windows-msvc`, with LLVM on the PATH. The Android build needs the Android SDK and NDK, `JAVA_HOME` pointing at a JDK (Android Studio's bundled one works), and `src-tauri/gen/android/keystore.properties` for release signing. Keep that file and the keystore out of version control.

## Layout

- `src/build/`: Tiptap JSON to docx (`blocks.ts`) and the document assembly (`make.ts`).
- `src/presets.ts`: campus formats with their sources, and document types.
- `src/store.ts`: document library (zustand and IndexedDB).
- `src/office.ts`: conversion and saving for web and app.
- `src/cite.ts`: APA 7 and IEEE reference formatting.
- `src/ui/`: editor, library, campus gallery, reference builder, command palette.
- `src-tauri/`: desktop and Android shell, LibreOffice bridge (`src/lib.rs`, `lo/PaperForge.xba`).
- `server-rs/`: web server and conversion API.
- `brand/`: logo, app icon and the brand notes in `PHILOSOPHY.md`.
