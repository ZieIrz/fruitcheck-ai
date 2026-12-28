import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  CheckCircle2,
  Clock,
  AlertTriangle,
  HelpCircle,
  Volume2,
  Square,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Info,
} from 'lucide-react';
import FruitIcon from './FruitBadgeIcon';
import Waveform from './Waveform';

const RIPENESS_LABELS = {
  belum_matang: { label: 'Belum Matang', bar: '#d97706' },
  matang: { label: 'Matang', bar: '#059669' },
  busuk: { label: 'Busuk', bar: '#dc2626' },
};

function getStatusTheme(statusKey) {
  if (statusKey === 'unsupported') {
    return {
      bg: 'var(--bg-subtle)',
      border: 'var(--border-strong)',
      fg: 'var(--text-primary)',
      badgeBg: 'var(--accent-primary)',
      badgeText: 'var(--accent-primary-fg)',
      icon: HelpCircle,
      waveColor: 'bg-pink-600',
    };
  }
  if (statusKey === 'belum_matang') {
    return {
      bg: 'var(--status-unripe-bg)',
      border: 'var(--status-unripe-border)',
      fg: 'var(--status-unripe-fg)',
      badgeBg: 'var(--status-unripe-badge)',
      badgeText: '#ffffff',
      icon: Clock,
      waveColor: 'bg-amber-600',
    };
  }
  if (statusKey === 'matang') {
    return {
      bg: 'var(--status-ripe-bg)',
      border: 'var(--status-ripe-border)',
      fg: 'var(--status-ripe-fg)',
      badgeBg: 'var(--status-ripe-badge)',
      badgeText: '#ffffff',
      icon: CheckCircle2,
      waveColor: 'bg-emerald-600',
    };
  }
  return {
    bg: 'var(--status-rotten-bg)',
    border: 'var(--status-rotten-border)',
    fg: 'var(--status-rotten-fg)',
    badgeBg: 'var(--status-rotten-badge)',
    badgeText: '#ffffff',
    icon: AlertTriangle,
    waveColor: 'bg-red-600',
  };
}

function formatTime(isoString) {
  try {
    return new Intl.DateTimeFormat('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
      day: 'numeric',
      month: 'short',
    }).format(new Date(isoString));
  } catch {
    return '';
  }
}

export default function ResultPanel({
  result,
  isSpeaking,
  speechSupported,
  speechNotice,
  onReplayVoice,
  onStopVoice,
  resultHeadingRef,
}) {
  return (
    <section
      id="detection-result"
      aria-labelledby="result-heading"
      className="py-6 sm:py-8"
    >
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2
          id="result-heading"
          ref={resultHeadingRef}
          tabIndex={-1}
          className="text-2xl font-extrabold tracking-tight sm:text-3xl"
          style={{ color: 'var(--text-primary)' }}
        >
          Hasil Deteksi
        </h2>
        {result && (
          <span
            className="rounded-full px-3 py-1 text-xs font-bold"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              color: 'var(--text-muted)',
              border: 'var(--border-width) solid var(--border-soft)',
            }}
          >
            {formatTime(result.timestamp)}
          </span>
        )}
      </div>

      {/* Live region wajib assertive untuk pembaca layar saat hasil keluar */}
      <div aria-live="assertive" aria-atomic="true" className="sr-only">
        {result ? result.voiceText : ''}
      </div>

      <AnimatePresence mode="wait">
        {!result ? (
          <motion.div
            key="empty-result"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="bento-card flex flex-col items-center justify-center px-6 py-14 text-center"
          >
            <span
              className="mb-4 flex h-16 w-16 items-center justify-center rounded-3xl"
              style={{
                backgroundColor: 'var(--accent-soft-bg)',
                color: 'var(--accent-soft-fg)',
              }}
            >
              <Sparkles className="h-8 w-8" aria-hidden="true" />
            </span>
            <h3 className="text-lg font-extrabold" style={{ color: 'var(--text-primary)' }}>
              Belum ada hasil pemindaian
            </h3>
            <p
              className="mt-2 max-w-md text-sm leading-relaxed sm:text-base"
              style={{ color: 'var(--text-secondary)' }}
            >
              Ambil foto melalui kamera, unggah gambar buah, atau pilih salah satu contoh di{' '}
              <strong>Mode Uji Coba Cepat</strong>. Hasil visual dan narasi suara otomatis akan
              tampil di sini.
            </p>
          </motion.div>
        ) : (
          (() => {
            const theme = getStatusTheme(result.statusKey);
            const StatusIcon = theme.icon;
            const metrics = result.colorMetrics;

            return (
              <motion.div
                key={result.id}
                initial={{ opacity: 0, y: 20, scale: 0.985 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
                className="bento-card overflow-hidden p-5 sm:p-7"
                style={{
                  borderColor: theme.border,
                  borderWidth: '2px',
                }}
              >
                <div className="grid gap-6 lg:grid-cols-12 lg:gap-8">
                  {/* Left: Fruit Image inside color-coded status frame + confidence badge */}
                  <div className="lg:col-span-5">
                    <figure className="relative overflow-hidden rounded-3xl" style={{ border: `4px solid ${theme.border}`, backgroundColor: 'var(--bg-subtle)' }}>
                      <img
                        src={result.imageDataUrl}
                        alt={`Foto ${result.fruitName} dengan kondisi ${result.statusLabel} dan tingkat keyakinan ${result.confidence} persen.`}
                        className="aspect-square w-full object-cover"
                      />
                      {/* Confidence badge */}
                      <div
                        className="status-badge-solid absolute top-3.5 right-3.5 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-extrabold shadow-md"
                        style={{
                          backgroundColor: theme.badgeBg,
                          color: theme.badgeText,
                        }}
                      >
                        <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{result.confidence}% Yakin</span>
                      </div>

                      {/* Source badge */}
                      <figcaption
                        className="absolute bottom-3 left-3 rounded-full bg-black/70 px-3 py-1 text-xs font-bold text-white backdrop-blur-sm"
                      >
                        {result.source === 'camera'
                          ? 'Hasil Kamera'
                          : result.source === 'demo'
                            ? 'Mode Demo Interaktif'
                            : 'Foto Unggahan'}
                      </figcaption>
                    </figure>
                  </div>

                  {/* Right: Complete text details + automatic voice controls */}
                  <div className="flex flex-col justify-between gap-5 lg:col-span-7">
                    <div>
                      {/* Status & fruit heading */}
                      <div className="flex flex-wrap items-center gap-3">
                        <span
                          className="status-badge-solid inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-extrabold"
                          style={{
                            backgroundColor: theme.badgeBg,
                            color: theme.badgeText,
                          }}
                        >
                          <StatusIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>{result.statusLabel}</span>
                        </span>

                        <span
                          className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold"
                          style={{
                            backgroundColor: 'var(--bg-subtle)',
                            color: 'var(--text-muted)',
                            border: 'var(--border-width) solid var(--border-soft)',
                          }}
                        >
                          {result.modelUsed}
                        </span>
                      </div>

                      <div className="mt-4 flex items-center gap-3.5">
                        <span
                          className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl"
                          style={{
                            backgroundColor: theme.bg,
                            color: theme.fg,
                            border: `2px solid ${theme.border}`,
                          }}
                        >
                          {result.statusKey === 'unsupported' ? (
                            <HelpCircle className="h-8 w-8" aria-hidden="true" />
                          ) : (
                            <FruitIcon fruitKey={result.fruitKey} className="h-8 w-8" />
                          )}
                        </span>
                        <div>
                          <p className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                            {result.statusKey === 'unsupported' ? 'Status Deteksi' : 'Jenis Buah Terdeteksi'}
                          </p>
                          <h3
                            className="text-3xl font-extrabold tracking-tight sm:text-4xl"
                            style={{ color: 'var(--text-primary)' }}
                          >
                            {result.fruitName}
                          </h3>
                        </div>
                      </div>

                      {/* Recommendation box */}
                      <div
                        className="mt-5 rounded-2xl p-4 sm:p-5"
                        style={{
                          backgroundColor: theme.bg,
                          border: `1.5px solid ${theme.border}`,
                          color: theme.fg,
                        }}
                      >
                        <p className="text-xs font-extrabold uppercase tracking-wider opacity-85">
                          Rekomendasi Konsumsi
                        </p>
                        <p className="mt-1 text-lg font-extrabold leading-snug">
                          {result.recommendation}
                        </p>
                        <p className="mt-2 text-sm leading-relaxed opacity-95">
                          {result.detailNote}
                        </p>
                        <p className="mt-2 text-xs font-semibold opacity-90">
                          Tips: {result.storageTip}
                        </p>
                      </div>

                      {/* Real AI Ripeness Scores (when TinyCLIP Vision ran) */}
                      {result.aiScores?.ripenessScores?.length > 0 && (
                        <div className="bento-subtle mt-4 p-4">
                          <p
                            className="mb-2.5 text-xs font-extrabold uppercase tracking-wider"
                            style={{ color: 'var(--text-muted)' }}
                          >
                            Skor Probabilitas Model AI (Kematangan)
                          </p>
                          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                            {result.aiScores.ripenessScores.map((entry) => {
                              const meta = RIPENESS_LABELS[entry.key] || {
                                label: entry.key,
                                bar: '#be185d',
                              };
                              const pct = Math.round(entry.score * 100);
                              return (
                                <div key={entry.key}>
                                  <div
                                    className="flex items-center justify-between text-xs font-bold"
                                    style={{ color: 'var(--text-secondary)' }}
                                  >
                                    <span>{meta.label}</span>
                                    <span>{pct}%</span>
                                  </div>
                                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-black/10">
                                    <div
                                      className="h-full rounded-full transition-all duration-500"
                                      style={{ width: `${pct}%`, backgroundColor: meta.bar }}
                                    />
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* Canvas color breakdown */}
                      {metrics && (
                        <div className="bento-subtle mt-4 p-4">
                          <div className="mb-2.5 flex items-center justify-between gap-2">
                            <p className="text-xs font-extrabold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                              Analisis Warna Kulit (Canvas)
                            </p>
                            <span className="inline-flex items-center gap-1.5 text-xs font-bold" style={{ color: 'var(--text-secondary)' }}>
                              <span
                                className="inline-block h-3.5 w-3.5 rounded-full border border-black/15"
                                style={{ backgroundColor: metrics.dominantHex }}
                                aria-hidden="true"
                              />
                              Dominan {metrics.dominantHex.toUpperCase()}
                            </span>
                          </div>
                          <div className="grid grid-cols-2 gap-x-5 gap-y-2.5 sm:grid-cols-4">
                            {[
                              { label: 'Hijau / Pucat', value: metrics.greenPct, bar: '#16a34a' },
                              { label: 'Kuning', value: metrics.yellowPct, bar: '#eab308' },
                              { label: 'Merah', value: metrics.redPct, bar: '#dc2626' },
                              { label: 'Gelap / Bercak', value: metrics.darkPct, bar: '#57534e' },
                            ].map((item) => (
                              <div key={item.label}>
                                <div className="flex items-center justify-between text-xs font-bold" style={{ color: 'var(--text-secondary)' }}>
                                  <span>{item.label}</span>
                                  <span>{item.value}%</span>
                                </div>
                                <div className="mt-1 h-2 overflow-hidden rounded-full bg-black/10">
                                  <div
                                    className="h-full rounded-full transition-all duration-500"
                                    style={{ width: `${item.value}%`, backgroundColor: item.bar }}
                                  />
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Voice narration controls */}
                    <div
                      className="rounded-2xl p-4"
                      style={{
                        backgroundColor: 'var(--bg-subtle)',
                        border: 'var(--border-width) solid var(--border-soft)',
                      }}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <span
                            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                            style={{
                              backgroundColor: 'var(--bg-surface)',
                              color: 'var(--accent-soft-fg)',
                              border: 'var(--border-width) solid var(--border-soft)',
                            }}
                          >
                            <Volume2 className="h-5 w-5" aria-hidden="true" />
                          </span>
                          <div>
                            <p className="text-sm font-extrabold" style={{ color: 'var(--text-primary)' }}>
                              Narasi Suara Bahasa Indonesia
                            </p>
                            <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                              {!speechSupported
                                ? 'Browser ini belum mendukung SpeechSynthesis'
                                : isSpeaking
                                  ? 'Sedang membacakan hasil...'
                                  : 'Siap diputar ulang kapan saja (tombol R)'}
                            </p>
                          </div>
                        </div>

                        <Waveform
                          active={isSpeaking}
                          colorClass={theme.waveColor}
                          label={isSpeaking ? 'Indikator audio aktif, suara sedang diputar' : 'Indikator audio siaga'}
                        />
                      </div>

                      <blockquote
                        className="mt-3 rounded-xl px-3.5 py-2.5 text-sm italic leading-relaxed"
                        style={{
                          backgroundColor: 'var(--bg-surface)',
                          color: 'var(--text-secondary)',
                          border: 'var(--border-width) solid var(--border-soft)',
                        }}
                      >
                        “{result.voiceText}”
                      </blockquote>

                      {speechNotice && (
                        <p
                          role="status"
                          className="mt-2.5 inline-flex items-start gap-2 text-xs font-semibold"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>{speechNotice}</span>
                        </p>
                      )}

                      <div className="mt-3.5 flex flex-col gap-2.5 sm:flex-row">
                        <button
                          type="button"
                          onClick={onReplayVoice}
                          disabled={!speechSupported}
                          className="btn-primary inline-flex min-h-[54px] flex-1 cursor-pointer items-center justify-center gap-2.5 px-5 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <RotateCcw className="h-5 w-5 shrink-0" aria-hidden="true" />
                          <span>Putar Ulang Suara</span>
                          <kbd
                            className="ml-1 hidden rounded-md bg-white/20 px-2 py-0.5 text-xs font-bold sm:inline-block"
                            aria-hidden="true"
                          >
                            R
                          </kbd>
                        </button>

                        <button
                          type="button"
                          onClick={onStopVoice}
                          disabled={!isSpeaking}
                          className="btn-secondary inline-flex min-h-[54px] cursor-pointer items-center justify-center gap-2.5 px-5 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-45 sm:min-w-[180px]"
                        >
                          <Square className="h-4 w-4 fill-current shrink-0" aria-hidden="true" />
                          <span>Hentikan Suara</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            );
          })()
        )}
      </AnimatePresence>
    </section>
  );
}
