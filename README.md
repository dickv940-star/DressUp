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
- Seleksi otomatis berbasis model SCHP ATR (18 kelas) melalui ONNX Runtime Web/WASM. Model memetakan kelas Scarf, Upper-clothes, Skirt, Pants, Dress, Face, Hair, dan lengan; masker kerudung/pakaian/perlindungan dibuat otomatis setelah foto dibuka.
- Model dijalankan di browser pada input 512×512; foto sumber tidak dikirim ke server. Model INT8 sekitar 66 MB diunduh saat pertama kali diperlukan. URL model dipatok ke revisi tetap agar cache browser dapat digunakan ulang.
- Pemilihan warna kerudung dan pakaian menggunakan masker hasil AI. Kuas, penghapus, dan perlindungan manual dipertahankan hanya sebagai alat koreksi opsional jika prediksi model keliru.
- Model human-parsing mengenali kategori scarf, bukan jaminan bahwa setiap kerudung/hijab pada semua foto akan terdeteksi sempurna.
- Masker AI dibuat lebih konservatif: kontur pakaian/kerudung disusutkan satu piksel pada resolusi model, masker perlindungan orang diperluas satu piksel, dan perluasan masker saat render dihapus untuk mengurangi kebocoran warna. Hasil bergantung pada pose, pencahayaan, resolusi input model, dan kemiripan visual pakaian.
- Kuas, penghapus, dan kuas Lindungi untuk mengecualikan wajah, tangan, kulit, rambut, atau bagian tubuh lain.
- Recolor kerudung dan kostum berbasis masker; unduh PNG.
- Pilihan visual kostum: jas formal navy, jas hitam, blazer abu-abu, dan tuxedo. Pilihan menerapkan warna jaket serta detail visual kemeja/kerah/dasi pada area masker pakaian.
- Katalog jas menerapkan gaya visual pada area pakaian yang diseleksi; hasilnya adalah recolor dan detail grafis berbatas masker, bukan simulasi kain 3D atau virtual try-on anatomis.
- Referensi kostum yang diunggah masih ditampilkan sebagai katalog sesi dan belum menjadi sumber tekstur otomatis.
- AI human-parsing otomatis sudah diintegrasikan sebagai tahap seleksi. Penggantian pakaian fotorealistik/3D (mengubah bentuk, lipatan, dan jatuh kain) belum diimplementasikan.

## Batasan penting
Model AI menghasilkan prediksi otomatis, bukan jaminan tanpa kesalahan. Area wajah, rambut, dan lengan dipetakan ke masker perlindungan, tetapi batas tangan/kerudung yang saling menutupi masih dapat salah. Koreksi manual tersedia sebagai pilihan, bukan langkah wajib. Unduhan model memerlukan koneksi internet pada pemakaian pertama; CDN ONNX Runtime dan file model Hugging Face adalah aset gratis/open-source, bukan API inferensi berbayar. Kecepatan aktual bergantung pada CPU/browser; tidak dijanjikan instan sebelum diuji di perangkat nyata. Browser/perangkat juga memiliki batas memori dan ukuran canvas. Dimensi piksel dipertahankan; metadata EXIF tidak dijamin ikut ke PNG.

## Menjalankan
Buka `index.html` atau aktifkan GitHub Pages dari branch `main`, folder root.

## Prinsip
- Target Rp0 dan open-source.
- Tidak memakai API berbayar.
- Tidak ada endpoint unggah foto.
- Foto asli tidak ditimpa.
- Model: [SCHP ATR-18](https://huggingface.co/pirocheto/schp-atr-18), lisensi MIT; runtime: [ONNX Runtime Web](https://github.com/microsoft/onnxruntime).
