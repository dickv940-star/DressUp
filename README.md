# VANNDIK DressUp

**AI Virtual Outfit Studio** — aplikasi web untuk mengedit warna kerudung dan menyiapkan workflow virtual outfit try-on.

## Status saat ini

Fondasi antarmuka dan editor browser awal:
- Upload foto JPG, PNG, WEBP.
- Preview foto dan ukuran asli.
- Seleksi area manual dengan kuas dan penghapus.
- Recolor berbasis mask untuk kerudung dan baju.
- Pilihan kategori jas, kemeja polos, polo, dan batik.
- Upload referensi katalog kostum lokal untuk sesi aktif.
- Preview sebelum/sesudah dan unduh PNG.
- Responsif untuk desktop dan perangkat mobile.

## Batasan versi awal

Deteksi otomatis kerudung/pakaian dan penggantian bentuk pakaian berbasis AI **belum diimplementasikan**. Pemilihan model kostum pada versi ini adalah pilihan UI; belum melakukan garment warping atau virtual try-on. Recolor juga bergantung pada kualitas seleksi mask. Jangan menganggap hasil awal sebagai hasil AI fashion final.

## Menjalankan

Buka `index.html` di browser modern atau aktifkan GitHub Pages dari branch `main`, folder `/ (root)`.

## Prinsip proyek

- Target biaya Rp0 dan open-source.
- Tidak menggunakan API berbayar.
- Foto diproses di browser; tidak ada endpoint upload.
- Foto asli tidak ditimpa.
- Model AI lokal/open-source akan ditambahkan setelah evaluasi lisensi, ukuran model, performa perangkat, dan kualitas hasil.

## Roadmap

1. Integrasi human parsing untuk mendeteksi kelas hijab dan upper-clothes.
2. Mask refinement dan proteksi wajah, tangan, rambut, serta latar.
3. Integrasi model virtual try-on open-source untuk mengganti pakaian dengan deformasi natural.
4. Katalog garment yang dapat dikelola pengguna.
5. Optimasi mobile dan pengujian foto beragam pose, resolusi, dan pencahayaan.
6. Uji kualitas sebelum menyatakan fitur AI siap digunakan.
