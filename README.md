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
- **Arsitektur Modular:** Logika deteksi terpisah di `src/services/fruitDetector.js` dengan hook `registerCustomModel()` untuk integrasi mudah ke TensorFlow.js, Teachable Machine, atau Vision API.

## Menjalankan Secara Lokal
```bash
npm install
npm run dev
```

Build produksi:
```bash
npm run build
npm run preview
```

## Teknologi
- React 19 + Vite 6
- Tailwind CSS v4
- Lucide React & Framer Motion
- Web Speech API (`SpeechSynthesis`) & HTML5 Canvas
