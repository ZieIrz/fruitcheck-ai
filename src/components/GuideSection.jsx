import React from 'react';
import { BookOpen, Keyboard, Camera, Upload, Volume2, Contrast } from 'lucide-react';

const STEPS = [
  {
    num: '1',
    icon: Camera,
    title: 'Pilih Sumber Foto',
    desc: 'Buka kamera belakang di ponsel, unggah gambar JPG/PNG/WEBP, atau klik contoh pada Mode Uji Coba Cepat.',
  },
  {
    num: '2',
    icon: Upload,
    title: 'Pindai dengan Satu Tekan',
    desc: 'Arahkan buah ke tengah bingkai dengan cahaya cukup lalu tekan tombol pindai atau tombol Spasi / Enter.',
  },
  {
    num: '3',
    icon: Volume2,
    title: 'Dengarkan & Lihat Hasil',
    desc: 'Narasi suara Bahasa Indonesia berbunyi otomatis lengkap dengan status warna tegas dan rekomendasi penyimpanan.',
  },
];

const SHORTCUTS = [
  { keys: 'Spasi / Enter', desc: 'Mulai pindai atau ambil foto saat kamera aktif' },
  { keys: 'C', desc: 'Buka atau tutup kamera langsung' },
  { keys: 'U', desc: 'Unggah gambar buah dari perangkat' },
  { keys: 'R', desc: 'Putar ulang suara hasil deteksi terakhir' },
];

export default function GuideSection() {
  return (
    <section
      id="guide-section"
      aria-labelledby="guide-heading"
      className="py-6 sm:py-10"
    >
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Step by step usage */}
        <div className="bento-card p-5 sm:p-6 lg:col-span-7">
          <div className="mb-5 flex items-center gap-3">
            <span
              className="flex h-11 w-11 items-center justify-center rounded-2xl"
              style={{
                backgroundColor: 'var(--accent-soft-bg)',
                color: 'var(--accent-soft-fg)',
              }}
            >
              <BookOpen className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2
                id="guide-heading"
                className="text-xl font-extrabold tracking-tight sm:text-2xl"
                style={{ color: 'var(--text-primary)' }}
              >
                Panduan Singkat Penggunaan
              </h2>
              <p className="text-xs sm:text-sm" style={{ color: 'var(--text-secondary)' }}>
                Untuk pengguna umum maupun pendamping teman tunanetra
              </p>
            </div>
          </div>

          <ol className="space-y-3.5">
            {STEPS.map((step) => {
              const Icon = step.icon;
              return (
                <li
                  key={step.num}
                  className="bento-subtle flex items-start gap-4 p-4"
                >
                  <span
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-sm font-extrabold"
                    style={{
                      backgroundColor: 'var(--accent-primary)',
                      color: 'var(--accent-primary-fg)',
                    }}
                  >
                    {step.num}
                  </span>
                  <div className="min-w-0">
                    <h3
                      className="flex items-center gap-2 text-base font-extrabold"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{step.title}</span>
                    </h3>
                    <p
                      className="mt-1 text-sm leading-relaxed"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      {step.desc}
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>

          <p
            className="mt-4 flex items-start gap-2 text-xs leading-relaxed sm:text-sm"
            style={{ color: 'var(--text-muted)' }}
          >
            <Contrast className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              Tip pendamping: aktifkan <strong>Mode Kontras Tinggi</strong> di bagian atas untuk
              penglihatan rendah (low vision) dan pastikan volume perangkat menyala untuk panduan
              suara otomatis.
            </span>
          </p>
        </div>

        {/* Keyboard shortcuts */}
        <div className="bento-card p-5 sm:p-6 lg:col-span-5">
          <div className="mb-5 flex items-center gap-3">
            <span
              className="flex h-11 w-11 items-center justify-center rounded-2xl"
              style={{
                backgroundColor: 'var(--accent-soft-bg)',
                color: 'var(--accent-soft-fg)',
              }}
            >
              <Keyboard className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2
                className="text-xl font-extrabold tracking-tight sm:text-2xl"
                style={{ color: 'var(--text-primary)' }}
              >
                Pintasan Keyboard
              </h2>
              <p className="text-xs sm:text-sm" style={{ color: 'var(--text-secondary)' }}>
                Bekerja saat kursor tidak berada di dalam tombol
              </p>
            </div>
          </div>

          <ul className="space-y-3" role="list">
            {SHORTCUTS.map((sc) => (
              <li
                key={sc.keys}
                className="bento-subtle flex items-center justify-between gap-4 p-3.5"
              >
                <span className="text-sm font-medium leading-snug" style={{ color: 'var(--text-secondary)' }}>
                  {sc.desc}
                </span>
                <kbd
                  className="shrink-0 rounded-xl px-3 py-2 text-xs font-extrabold whitespace-nowrap"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    color: 'var(--text-primary)',
                    border: 'max(1.5px, var(--border-width)) solid var(--border-strong)',
                  }}
                >
                  {sc.keys}
                </kbd>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
