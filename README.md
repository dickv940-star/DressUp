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

## Performa dan kualitas render
- Pratinjau interaktif memakai buffer kerja dengan sisi terpanjang maksimal 1.400 px untuk mengurangi beban CPU/RAM saat kuas dan pewarnaan.
- Gerakan kuas digabungkan melalui `requestAnimationFrame` agar render tidak dipanggil berulang untuk setiap event pointer.
- Buffer gambar dan masker dipakai ulang selama sesi untuk mengurangi alokasi canvas berulang.
- Ekspor PNG menjalankan render pada resolusi penuh sumber; perangkat dengan RAM terbatas mungkin membutuhkan waktu lebih lama atau gagal pada foto sangat besar.

## Status fitur
- Upload JPG, PNG, WEBP; preview dimensi asli.
- Seleksi satu klik berbasis region warna tersambung dengan ambang warna lebih konservatif, batas luas komponen, dan penyusutan kontur satu piksel sampel untuk mengurangi kebocoran. Kuas manual tetap tersedia untuk detail halus. Akurasi masih bergantung pada kontras kain terhadap area sekitarnya.
- Kuas, penghapus, dan kuas Lindungi untuk mengecualikan wajah, tangan, kulit, rambut, atau bagian tubuh lain.
- Recolor kerudung dan kostum berbasis masker; unduh PNG.
- Pilihan visual kostum: jas formal navy, jas hitam, blazer abu-abu, dan tuxedo. Pilihan menerapkan warna jaket serta detail visual kemeja/kerah/dasi pada area masker pakaian.
- Katalog jas menerapkan gaya visual pada area pakaian yang diseleksi; hasilnya adalah recolor dan detail grafis berbatas masker, bukan simulasi kain 3D atau virtual try-on anatomis.
- Referensi kostum yang diunggah masih ditampilkan sebagai katalog sesi dan belum menjadi sumber tekstur otomatis.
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
