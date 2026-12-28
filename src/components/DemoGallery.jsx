import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Play, Sparkles } from 'lucide-react';
import { DEMO_SAMPLES } from '../services/fruitDetector';
import FruitIcon from './FruitBadgeIcon';

const FILTERS = [
  { key: 'semua', label: 'Semua (9)' },
  { key: 'pisang', label: 'Pisang' },
  { key: 'stroberi', label: 'Stroberi' },
  { key: 'tomat', label: 'Tomat' },
];

function getStatusStyles(statusKey) {
  if (statusKey === 'belum_matang') {
    return {
      bg: 'var(--status-unripe-badge)',
      text: '#ffffff',
    };
  }
  if (statusKey === 'matang') {
    return {
      bg: 'var(--status-ripe-badge)',
      text: '#ffffff',
    };
  }
  return {
    bg: 'var(--status-rotten-badge)',
    text: '#ffffff',
  };
}

export default function DemoGallery({ onSelectDemo, activeDemoId, isScanning }) {
  const [filter, setFilter] = useState('semua');

  const visibleSamples =
    filter === 'semua'
      ? DEMO_SAMPLES
      : DEMO_SAMPLES.filter((sample) => sample.fruitKey === filter);

  return (
    <section
      id="demo-gallery"
      aria-labelledby="demo-heading"
      className="py-6 sm:py-8"
    >
      <div className="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div
            className="mb-2 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold"
            style={{
              backgroundColor: 'var(--accent-soft-bg)',
              color: 'var(--accent-soft-fg)',
            }}
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Tanpa Perlu Unggah Foto</span>
          </div>
          <h2
            id="demo-heading"
            className="text-2xl font-extrabold tracking-tight sm:text-3xl"
            style={{ color: 'var(--text-primary)' }}
          >
            Mode Uji Coba Cepat
          </h2>
          <p className="mt-1 text-sm sm:text-base" style={{ color: 'var(--text-secondary)' }}>
            Pilih salah satu contoh pisang, stroberi, atau tomat untuk mencoba deteksi gambar, teks,
            dan narasi suara secara langsung.
          </p>
        </div>

        {/* Filter pills */}
        <div
          className="flex flex-wrap items-center gap-2"
          role="group"
          aria-label="Saring contoh gambar berdasarkan jenis buah"
        >
          {FILTERS.map((item) => {
            const active = filter === item.key;
            return (
              <button
                key={item.key}
                type="button"
                aria-pressed={active}
                onClick={() => setFilter(item.key)}
                className="inline-flex min-h-[52px] cursor-pointer items-center gap-2 rounded-2xl px-4 text-sm font-bold transition-colors"
                style={{
                  backgroundColor: active ? 'var(--accent-primary)' : 'var(--bg-surface)',
                  color: active ? 'var(--accent-primary-fg)' : 'var(--text-primary)',
                  border: `max(1.5px, var(--border-width)) solid ${
                    active ? 'var(--accent-primary)' : 'var(--border-soft)'
                  }`,
                }}
              >
                {item.key !== 'semua' && (
                  <FruitIcon fruitKey={item.key} className="h-4 w-4 shrink-0" />
                )}
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Tactile Bento Demo Cards */}
      <ul
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
        role="list"
      >
        {visibleSamples.map((sample, idx) => {
          const isSelected = activeDemoId === sample.id;
          const badge = getStatusStyles(sample.statusKey);

          return (
            <motion.li
              key={sample.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, delay: idx * 0.03 }}
            >
              <button
                type="button"
                disabled={isScanning}
                onClick={() => onSelectDemo(sample)}
                aria-label={`Uji deteksi ${sample.title}, kondisi ${sample.subtitle}`}
                className="bento-card group flex h-full w-full cursor-pointer items-center gap-4 p-3.5 text-left transition-all hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-60"
                style={{
                  borderColor: isSelected ? 'var(--accent-primary)' : 'var(--border-soft)',
                  borderWidth: isSelected ? '2px' : 'var(--border-width)',
                }}
              >
                <div
                  className="relative h-24 w-24 shrink-0 overflow-hidden rounded-2xl"
                  style={{ backgroundColor: 'var(--bg-subtle)' }}
                >
                  <img
                    src={sample.imageUrl}
                    alt={sample.alt}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </div>

                <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                  <span
                    className="status-badge-solid inline-flex w-fit items-center rounded-full px-2.5 py-0.5 text-xs font-extrabold"
                    style={{
                      backgroundColor: badge.bg,
                      color: badge.text,
                    }}
                  >
                    {sample.subtitle}
                  </span>
                  <span
                    className="truncate text-base font-extrabold"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {sample.title}
                  </span>
                  <span
                    className="inline-flex items-center gap-1.5 text-xs font-bold"
                    style={{ color: 'var(--accent-soft-fg)' }}
                  >
                    <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                    <span>Pindai Contoh</span>
                  </span>
                </div>
              </button>
            </motion.li>
          );
        })}
      </ul>
    </section>
  );
}
