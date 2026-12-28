import React from 'react';
import { History, Volume2, Trash2 } from 'lucide-react';
import FruitIcon from './FruitBadgeIcon';

function formatHistoryTime(iso) {
  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return '';
  }
}

function getBadgeBg(statusKey) {
  if (statusKey === 'belum_matang') return 'var(--status-unripe-badge)';
  if (statusKey === 'matang') return 'var(--status-ripe-badge)';
  return 'var(--status-rotten-badge)';
}

export default function HistorySection({
  items,
  onPlayItem,
  onDeleteItem,
  onClearAll,
  speechSupported,
}) {
  return (
    <section
      id="history-section"
      aria-labelledby="history-heading"
      className="py-6 sm:py-8"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span
            className="flex h-11 w-11 items-center justify-center rounded-2xl"
            style={{
              backgroundColor: 'var(--accent-soft-bg)',
              color: 'var(--accent-soft-fg)',
            }}
          >
            <History className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2
              id="history-heading"
              className="text-2xl font-extrabold tracking-tight"
              style={{ color: 'var(--text-primary)' }}
            >
              Riwayat Deteksi Lokal
            </h2>
            <p className="text-xs sm:text-sm" style={{ color: 'var(--text-secondary)' }}>
              Tersimpan aman di perangkat Anda ({items.length} hasil)
            </p>
          </div>
        </div>

        {items.length > 0 && (
          <button
            type="button"
            onClick={onClearAll}
            className="btn-secondary inline-flex min-h-[52px] cursor-pointer items-center gap-2 px-4 text-sm font-bold"
            aria-label="Hapus semua riwayat deteksi lokal"
          >
            <Trash2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Hapus Semua</span>
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <div className="bento-card px-6 py-8 text-center">
          <p className="text-sm font-medium sm:text-base" style={{ color: 'var(--text-secondary)' }}>
            Belum ada riwayat tersimpan. Setiap hasil pemindaian buah otomatis dicatat di sini
            agar Anda dapat mendengarkan ulang narasinya kapan saja.
          </p>
        </div>
      ) : (
        <ul className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3" role="list">
          {items.map((item) => (
            <li key={item.id} className="bento-card flex flex-col justify-between gap-3 p-4">
              <div className="flex items-start gap-3.5">
                {item.thumbnailDataUrl ? (
                  <img
                    src={item.thumbnailDataUrl}
                    alt={`Thumbnail ${item.fruitName} kondisi ${item.statusLabel}`}
                    className="h-16 w-16 shrink-0 rounded-2xl object-cover"
                    style={{ border: 'var(--border-width) solid var(--border-soft)' }}
                  />
                ) : (
                  <span
                    className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl"
                    style={{
                      backgroundColor: 'var(--bg-subtle)',
                      color: 'var(--accent-soft-fg)',
                    }}
                  >
                    <FruitIcon fruitKey={item.fruitKey} className="h-7 w-7" />
                  </span>
                )}

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className="status-badge-solid inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-extrabold"
                      style={{
                        backgroundColor: getBadgeBg(item.statusKey),
                        color: '#ffffff',
                      }}
                    >
                      {item.statusLabel}
                    </span>
                    <span className="text-xs font-bold" style={{ color: 'var(--text-muted)' }}>
                      {item.confidence}% AI
                    </span>
                  </div>

                  <p
                    className="mt-1 truncate text-base font-extrabold"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {item.fruitName}
                  </p>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    {formatHistoryTime(item.timestamp)}
                    {item.modelUsed
                      ? ` · ${item.modelUsed.startsWith('Gemini') ? 'Gemini' : item.modelUsed.includes('CLIP') ? 'AI ensemble' : 'Canvas'}`
                      : ''}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={!speechSupported}
                  onClick={() => onPlayItem(item)}
                  className="btn-secondary inline-flex min-h-[52px] flex-1 cursor-pointer items-center justify-center gap-2 px-3 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-50"
                  aria-label={`Dengarkan ulang hasil ${item.fruitName}, kondisi ${item.statusLabel}`}
                >
                  <Volume2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Dengar Ulang</span>
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteItem(item.id)}
                  className="btn-secondary inline-flex min-h-[52px] min-w-[52px] cursor-pointer items-center justify-center"
                  aria-label={`Hapus riwayat ${item.fruitName} kondisi ${item.statusLabel}`}
                >
                  <Trash2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
