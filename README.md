# VANNDIK DressUp

**AI Virtual Outfit Studio** — editor foto lokal untuk seleksi dan recolor kerudung/pakaian, sebagai fondasi menuju virtual try-on.

## Perlindungan foto dan resolusi
- Foto dibaca langsung di browser; tidak dikirim ke server.
- Tidak ada resize otomatis atau batas maksimum 2.600 px pada proses impor.
- Kanvas sumber menggunakan lebar dan tinggi hasil dekode gambar; file sumber tidak pernah ditimpa.
- Ekspor PNG pada dimensi kanvas yang sama. PNG menghindari kompresi JPEG tambahan.
- Area di luar masker edit tetap diambil dari piksel foto sumber yang telah didekode browser.
- Masker kerudung, pakaian, dan lindungi dipisahkan. Masker Lindungi mengalahkan masker edit pada area yang sama.
- Font eksternal dihapus agar aplikasi tidak meminta Google Fonts.

## Status fitur
- Upload JPG, PNG, WEBP; preview dimensi asli.
- Seleksi manual terpisah untuk kerudung dan pakaian.
- Kuas, penghapus, dan kuas Lindungi untuk mengecualikan wajah, tangan, kulit, rambut, atau bagian tubuh lain.
- Recolor berbasis masker; unduh PNG.
- Kategori jas, kemeja polos, polo, batik masih berupa pilihan UI.
- Referensi kostum yang diunggah hanya ditampilkan sebagai katalog sesi, belum diterapkan ke foto.
- Deteksi otomatis anatomi/kerudung dan AI virtual try-on belum diimplementasikan.

## Batasan penting
Tidak ada sistem segmentasi otomatis yang dapat menjamin wajah/tangan/tubuh tidak tersentuh. Untuk versi ini, pengguna wajib mengecek seleksi dan memakai kuas Lindungi secara manual. Browser/perangkat juga memiliki batas memori dan batas ukuran canvas; aplikasi tidak menurunkan resolusi diam-diam, tetapi dapat gagal membuka foto yang terlalu besar untuk perangkat tersebut. Dimensi piksel dipertahankan; metadata EXIF tidak dijamin ikut ke PNG.

## Menjalankan
Buka `index.html` atau aktifkan GitHub Pages dari branch `main`, folder root.

## Prinsip
- Target Rp0 dan open-source.
- Tidak memakai API berbayar.
- Tidak ada endpoint unggah foto.
- Foto asli tidak ditimpa.
- Integrasi model AI lokal/open-source memerlukan evaluasi lisensi, ukuran, performa, dan kualitas sebelum dinyatakan siap.
