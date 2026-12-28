import React from 'react';
import { ScanEye, Volume2, VolumeX, Contrast } from 'lucide-react';

export default function Header({
  autoVoice,
  onToggleAutoVoice,
  highContrast,
  onToggleHighContrast,
  speechSupported,
  isSpeaking,
}) {
  return (
    <header
      className="sticky top-0 z-40 border-b backdrop-blur-md transition-colors"
      style={{
        backgroundColor: 'var(--bg-header)',
        borderColor: 'var(--border-soft)',
      }}
    >
      <a href="#main-heading" className="skip-link">
        Lewati ke konten utama
      </a>

      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        {/* Brand mark */}
        <a
          href="#top"
          className="group flex min-h-[52px] items-center gap-3 rounded-2xl pr-2 no-underline"
          aria-label="FruitCheck AI, kembali ke atas halaman"
        >
          <span
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl transition-transform duration-200 group-hover:scale-105"
            style={{
              backgroundColor: 'var(--accent-primary)',
              color: 'var(--accent-primary-fg)',
            }}
          >
            <ScanEye className="h-6 w-6" aria-hidden="true" />
          </span>
          <span className="flex flex-col leading-tight">
            <span
              className="text-lg font-extrabold tracking-tight"
              style={{ color: 'var(--text-primary)' }}
            >
              FruitCheck <span style={{ color: 'var(--accent-soft-fg)' }}>AI</span>
            </span>
            <span className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
              Deteksi Kematangan Inklusif
            </span>
          </span>
        </a>

        {/* Accessibility quick toggles */}
        <nav aria-label="Pengaturan aksesibilitas" className="flex flex-wrap items-center gap-2 sm:gap-2.5">
          <button
            type="button"
            onClick={onToggleAutoVoice}
            aria-pressed={autoVoice}
            className="inline-flex min-h-[52px] items-center gap-2 rounded-2xl px-3.5 text-sm font-bold transition-all sm:px-4"
            style={{
              backgroundColor: autoVoice ? 'var(--accent-soft-bg)' : 'var(--bg-surface)',
              color: autoVoice ? 'var(--accent-soft-fg)' : 'var(--text-primary)',
              border: `max(1.5px, var(--border-width)) solid ${
                autoVoice ? 'var(--accent-primary)' : 'var(--border-soft)'
              }`,
            }}
            aria-label={`Auto-Suara ${autoVoice ? 'aktif' : 'nonaktif'}. Tekan untuk mengubah.`}
          >
            {autoVoice ? (
              <Volume2
                className={`h-5 w-5 shrink-0 ${isSpeaking ? 'animate-pulse' : ''}`}
                aria-hidden="true"
              />
            ) : (
              <VolumeX className="h-5 w-5 shrink-0" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">Auto-Suara:</span>
            <span className="font-extrabold">
              {!speechSupported ? 'T/A' : autoVoice ? 'ON' : 'OFF'}
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleHighContrast}
            aria-pressed={highContrast}
            className="inline-flex min-h-[52px] items-center gap-2 rounded-2xl px-3.5 text-sm font-bold transition-all sm:px-4"
            style={{
              backgroundColor: highContrast ? 'var(--accent-primary)' : 'var(--bg-surface)',
              color: highContrast ? 'var(--accent-primary-fg)' : 'var(--text-primary)',
              border: `max(1.5px, var(--border-width)) solid ${
                highContrast ? 'var(--accent-primary)' : 'var(--border-soft)'
              }`,
            }}
            aria-label={`Mode Kontras Tinggi ${highContrast ? 'aktif' : 'nonaktif'}. Tekan untuk mengubah.`}
          >
            <Contrast className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">Kontras Tinggi:</span>
            <span className="sm:hidden">Kontras</span>
            <span className="font-extrabold">{highContrast ? 'ON' : 'OFF'}</span>
          </button>
        </nav>
      </div>
    </header>
  );
}
