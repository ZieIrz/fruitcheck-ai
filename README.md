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
- **Deteksi visual dengan model pembanding:** TinyCLIP-ViT-40M menjadi model utama; CLIP ViT-B/32 ONNX memberi bobot pembanding yang lebih kecil saat tersedia. TinyCLIP tetap berjalan sendiri bila CLIP gagal dimuat. Pemeriksaan terpisah mencari jamur putih berbulu pada buah serta bercak busuk cekung, kulit kolaps, atau area putih/gelap yang menempel pada permukaan tomat. Sinyal pembusukan yang kuat memberi status **Busuk**. Model CLIP kedua memakai bobot ONNX berlisensi MIT. Unduhan pertamanya lebih besar dan disimpan di cache browser. Skor model bukan jaminan keamanan konsumsi. Hook `registerCustomModel()` tersedia untuk integrasi model eksternal.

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
