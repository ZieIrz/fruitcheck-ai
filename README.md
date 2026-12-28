# FruitCheck AI

Aplikasi web modern, interaktif, dan ramah aksesibilitas untuk mendeteksi tingkat kematangan buah (**Pisang**, **Stroberi**, dan **Tomat**) bagi masyarakat umum dan teman-teman tunanetra dengan narasi suara otomatis Bahasa Indonesia (`id-ID`).

## Fitur Utama
- **3 Jenis Buah & 3 Status Kondisi:** Mendeteksi Pisang, Stroberi, dan Tomat dengan kategori **Belum Matang** (Amber), **Matang** (Emerald), dan **Busuk** (Crimson).
- **Narasi Suara Otomatis (`id-ID`):** Menggunakan Web Speech API (`SpeechSynthesis`) dengan tombol **Putar Ulang Suara**, **Hentikan Suara**, dan indikator *waveform* aktif.
- **Aksesibilitas Prioritas:**
  - Semantik HTML lengkap, *skip link*, `aria-live="assertive"` pada hasil deteksi, fokus `:focus-visible` tegas.
  - Toggle **Auto-Suara (ON/OFF)** dan **Mode Kontras Tinggi (ON/OFF)** di header.
  - Pintasan keyboard: `C` (kamera), `U` (unggah foto), `Spasi`/`Enter` (pindai/ambil foto), `R` (putar ulang suara).
  - Tombol utama berukuran besar (`min-height: 52px`) dan *haptic feedback* (`navigator.vibrate`).
- **Kamera Langsung & Drag & Drop:** Mendukung `getUserMedia` (prioritas kamera belakang di HP) serta unggah JPG/PNG/WEBP.
- **Mode Uji Coba Cepat:** Dilengkapi 9 contoh gambar buah siap pakai tanpa perlu mengunggah foto.
- **Riwayat Deteksi Lokal:** Tersimpan di `localStorage` lengkap dengan thumbnail, waktu, dan tombol dengar ulang.
- **Deteksi visual dengan model pembanding:** TinyCLIP-ViT-40M menjadi model utama; CLIP ViT-B/32 ONNX memberi bobot pembanding yang lebih kecil saat tersedia. TinyCLIP tetap berjalan sendiri bila CLIP gagal dimuat. Pemeriksaan prompt terpisah mencari jamur putih berbulu dan pola busuk tomat, lalu membandingkannya dengan contoh kulit tomat sehat. Model CLIP kedua memakai bobot ONNX berlisensi MIT. Unduhan pertamanya lebih besar dan disimpan di cache browser. Skor model bukan jaminan keamanan konsumsi. Hook `registerCustomModel()` tersedia untuk integrasi model eksternal.

## Menjalankan Secara Lokal

Gemini berjalan lewat server Node lokal. Buat file `.env` dengan menyalin `.env.example`, lalu masukkan key dari Google AI Studio ke `GEMINI_API_KEY`. Jangan memasukkan key ke kode frontend atau meng-commit file `.env`.

Jalankan dua terminal:

```bash
npm install
```

```bash
npm run api
```

Saat server Gemini tidak aktif atau key belum dipasang, aplikasi mencoba model lokal yang sudah ada.

```bash
npm run dev
```

Build produksi:
```bash
npm run build
npm run preview
```

Untuk deployment ke Vercel, endpoint serverless tersedia di folder `api/`. Tambahkan `GEMINI_API_KEY` sebagai Environment Variable bertipe Secret di Vercel, lalu deploy ulang. `GEMINI_MODEL` bersifat opsional; default-nya `gemini-3.5-flash-lite` untuk respons yang lebih ringan. GitHub Pages tidak dapat menjalankan endpoint Node; menambahkan key ke variabel frontend Vite akan mengeksposnya ke publik.

## Teknologi
- React 19 + Vite 6
- Tailwind CSS v4
- Lucide React & Framer Motion
- Web Speech API (`SpeechSynthesis`) & HTML5 Canvas
