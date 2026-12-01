# Logo dan filosofi PaperForge

PaperForge adalah aplikasi untuk menulis makalah, laporan, dan skripsi sesuai format kampus. Penulis cukup mengisi isi tulisan. Margin, spasi, nomor halaman, daftar isi, dan daftar pustaka diatur oleh aplikasi mengikuti pedoman kampus yang dipilih.

Tagline: "Format less. Write more." (Kurangi format. Perbanyak tulisan.)

## Bagian-bagian logo

Logo berupa satu lembar kertas putih di atas bidang hijau toska tua dengan sudut membulat.

Lembar kertas adalah tulisan pengguna. Di dalam logo hanya lembar ini yang berwarna terang. Di aplikasi pun halaman pratinjau menjadi pusat perhatian, sedangkan panel lain memakai warna yang lebih tenang.

Margin kiri dibuat lebih lebar daripada margin kanan. Hampir semua pedoman skripsi di Indonesia meminta margin jilid sekitar 4 cm di kiri supaya teks tetap terbaca setelah naskah dijilid. Aturan inilah yang paling sering salah ketika format diatur manual di Word, jadi aturan ini yang ditaruh di logo.

Garis putus-putus vertikal menandai batas margin. Garis ini melewati tepi atas dan bawah kertas seperti garis bantu pada penggaris. Maknanya: aturan kampus tetap ada dan terlihat, tetapi tugas menjaganya dipegang aplikasi.

Tiga baris teks diakhiri baris yang lebih pendek. Paragraf memang biasanya selesai di tengah baris, jadi bentuk ini terbaca sebagai paragraf, bukan sebagai ikon dokumen biasa.

Sudut kanan atas terlipat. Lipatan ini menandai halaman yang sudah selesai dan siap dikumpulkan, sesuai kata "forge" (menempa sampai jadi).

## Warna

| Peran | Warna terang | Warna gelap |
| --- | --- | --- |
| Aksen (aksi utama, pilihan aktif) | `#0b5c55` | `#5cc4b6` |
| Kertas | `#fdfcfa` | `#171b1a` |
| Panel | `#f5f4f0` | `#0f1211` |
| Garis margin dan lipatan | `#9fcdc5` | `#2f6a62` |
| Tinta | `#16181a` | `#eceee9` |

Hijau toska hanya dipakai untuk aksi utama (Unduh .docx), pilihan yang sedang aktif, dan fokus keyboard. Karena warna itu jarang muncul, pengguna langsung tahu tombol mana yang perlu ditekan berikutnya.

## Huruf

Judul memakai Newsreader, serif yang dirancang untuk teks layar dan dekat dengan nuansa buku cetak. Teks antarmuka memakai Plus Jakarta Sans, sans serif buatan desainer Indonesia. Isi dokumen di editor memakai font dokumen itu sendiri (Times New Roman, Arial, Calibri, atau Cambria) agar panjang baris di layar mendekati hasil cetak.

## Elemen khas: halaman mini

Di galeri format kampus dan di jendela dokumen baru, setiap format digambar sebagai halaman mini sesuai skala. Margin tampil sebagai garis putus-putus dan baris teks mengikuti spasi yang sebenarnya. Pengguna bisa membandingkan pedoman UI dengan pedoman ITS dari bentuk halamannya, tanpa harus membaca angka satu per satu. Motif garis putus-putus yang sama juga ada di logo.

## Berkas

- `brand/mark.svg`: tanda untuk ukuran kecil (favicon, header).
- `brand/icon.svg` dan `brand/icon-1024.png`: ikon aplikasi dengan ruang tepi untuk macOS, Windows, dan Android. Semua ukuran ikon di `src-tauri/icons/` dibuat dari berkas ini dengan `npx tauri icon brand/icon-1024.png`.
