import React from 'react';
import { motion } from 'framer-motion';
import { Camera, Upload, Sparkles, AudioLines, Keyboard } from 'lucide-react';
import FruitIcon from './FruitBadgeIcon';

export default function HeroSection({ onOpenCamera, onTriggerUpload, cameraOpen, autoVoice }) {
  return (
    <section id="top" className="pt-8 pb-6 sm:pt-12 sm:pb-10">
      <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-10">
        {/* Left copy + primary actions */}
        <motion.div
          className="lg:col-span-7"
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        >
          <div
            className="mb-4 inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-bold sm:text-sm"
            style={{
              backgroundColor: 'var(--accent-soft-bg)',
              color: 'var(--accent-soft-fg)',
              border: 'var(--border-width) solid var(--border-soft)',
            }}
          >
            <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Pendeteksi AI Ramah Tunanetra & Masyarakat Umum</span>
          </div>

          <h1
            id="main-heading"
            tabIndex={-1}
            className="text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl"
            style={{ color: 'var(--text-primary)', lineHeight: 1.08 }}
          >
            FruitCheck{' '}
            <span style={{ color: 'var(--accent-soft-fg)' }}>AI</span>
          </h1>

          <p
            className="mt-4 max-w-2xl text-base leading-relaxed sm:text-lg"
            style={{ color: 'var(--text-secondary)' }}
          >
            Periksa tingkat kematangan <strong>pisang</strong>, <strong>stroberi</strong>, dan{' '}
            <strong>tomat</strong> secara instan — lengkap dengan status visual kontras tinggi,
            rekomendasi konsumsi, dan <strong>narasi suara otomatis Bahasa Indonesia</strong>.
          </p>

          {/* Primary CTAs — large min-h 56px accessible touch targets */}
          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
            <button
              type="button"
              onClick={onOpenCamera}
              className="btn-primary inline-flex min-h-[58px] cursor-pointer items-center justify-center gap-3 px-6 text-base sm:min-w-[220px]"
            >
              <Camera className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>{cameraOpen ? 'Tutup Kamera' : 'Gunakan Kamera'}</span>
              <kbd
                className="ml-1 hidden rounded-md px-2 py-0.5 text-xs font-bold sm:inline-block"
                style={{
                  backgroundColor: 'rgba(255,255,255,0.2)',
                  color: 'inherit',
                }}
                aria-hidden="true"
              >
                C
              </kbd>
            </button>

            <button
              type="button"
              onClick={onTriggerUpload}
              className="btn-secondary inline-flex min-h-[58px] cursor-pointer items-center justify-center gap-3 px-6 text-base sm:min-w-[220px]"
            >
              <Upload className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>Unggah Foto</span>
              <kbd
                className="ml-1 hidden rounded-md px-2 py-0.5 text-xs font-bold sm:inline-block"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  color: 'var(--text-secondary)',
                  border: '1px solid var(--border-soft)',
                }}
                aria-hidden="true"
              >
                U
              </kbd>
            </button>
          </div>

          <p
            className="mt-4 inline-flex items-center gap-2 text-xs font-medium sm:text-sm"
            style={{ color: 'var(--text-muted)' }}
          >
            <Keyboard className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              Pintasan cepat: <strong>C</strong> kamera, <strong>U</strong> unggah,{' '}
              <strong>Spasi/Enter</strong> pindai, <strong>R</strong> ulangi suara.
            </span>
          </p>
        </motion.div>

        {/* Right compact bento highlight card */}
        <motion.div
          className="lg:col-span-5"
          initial={{ opacity: 0, y: 22 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="bento-card p-5 sm:p-6">
            <div className="mb-4 flex items-center justify-between gap-2">
              <h2
                className="text-sm font-extrabold tracking-wide uppercase"
                style={{ color: 'var(--text-muted)' }}
              >
                Buah yang Didukung
              </h2>
              <span
                className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold"
                style={{
                  backgroundColor: 'var(--accent-soft-bg)',
                  color: 'var(--accent-soft-fg)',
                }}
              >
                <AudioLines className="h-3.5 w-3.5" aria-hidden="true" />
                {autoVoice ? 'Suara id-ID Siap' : 'Suara Dijeda'}
              </span>
            </div>

            <ul className="grid grid-cols-3 gap-3" role="list">
              {[
                { key: 'pisang', name: 'Pisang', hint: 'Hijau · Kuning · Busuk' },
                { key: 'stroberi', name: 'Stroberi', hint: 'Pucat · Merah · Busuk' },
                { key: 'tomat', name: 'Tomat', hint: 'Hijau · Merah · Busuk' },
              ].map((fruit) => (
                <li
                  key={fruit.key}
                  className="bento-subtle flex flex-col items-center gap-2 p-3 text-center"
                >
                  <span
                    className="flex h-12 w-12 items-center justify-center rounded-2xl"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      color: 'var(--accent-soft-fg)',
                      border: 'var(--border-width) solid var(--border-soft)',
                    }}
                  >
                    <FruitIcon fruitKey={fruit.key} className="h-6 w-6" />
                  </span>
                  <span className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
                    {fruit.name}
                  </span>
                  <span className="text-[11px] leading-tight" style={{ color: 'var(--text-muted)' }}>
                    {fruit.hint}
                  </span>
                </li>
              ))}
            </ul>

            <div className="mt-4 grid grid-cols-3 gap-2 pt-4" style={{ borderTop: 'var(--border-width) solid var(--border-soft)' }}>
              <div
                className="rounded-xl px-2 py-2 text-center text-xs font-bold"
                style={{
                  backgroundColor: 'var(--status-unripe-bg)',
                  color: 'var(--status-unripe-fg)',
                  border: '1px solid var(--status-unripe-border)',
                }}
              >
                Belum Matang
              </div>
              <div
                className="rounded-xl px-2 py-2 text-center text-xs font-bold"
                style={{
                  backgroundColor: 'var(--status-ripe-bg)',
                  color: 'var(--status-ripe-fg)',
                  border: '1px solid var(--status-ripe-border)',
                }}
              >
                Matang
              </div>
              <div
                className="rounded-xl px-2 py-2 text-center text-xs font-bold"
                style={{
                  backgroundColor: 'var(--status-rotten-bg)',
                  color: 'var(--status-rotten-fg)',
                  border: '1px solid var(--status-rotten-border)',
                }}
              >
                Busuk
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
