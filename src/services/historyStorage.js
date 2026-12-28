/**
 * historyStorage.js
 * Penyimpanan riwayat deteksi lokal berbasis localStorage dengan batas aman kuota.
 */

const STORAGE_KEY = 'fruitcheck_ai_history_v1';
const MAX_ITEMS = 12;

export function loadHistory() {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return [];
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveHistoryItem(result) {
  const existing = loadHistory();
  const compactItem = {
    id: result.id,
    fruitKey: result.fruitKey,
    fruitName: result.fruitName,
    statusKey: result.statusKey,
    statusLabel: result.statusLabel,
    confidence: result.confidence,
    recommendation: result.recommendation,
    voiceText: result.voiceText,
    thumbnailDataUrl: result.thumbnailDataUrl || result.imageDataUrl,
    timestamp: result.timestamp,
    source: result.source,
    modelUsed: result.modelUsed || '',
  };

  const next = [compactItem, ...existing.filter((item) => item.id !== compactItem.id)].slice(
    0,
    MAX_ITEMS
  );

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Jika quota penuh, simpan versi lebih ringkas tanpa thumbnail besar
    try {
      const trimmed = next.slice(0, 6).map((item) => ({
        ...item,
        thumbnailDataUrl: item.thumbnailDataUrl?.startsWith('data:')
          ? ''
          : item.thumbnailDataUrl,
      }));
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
      return trimmed;
    } catch {
      return next;
    }
  }

  return next;
}

export function deleteHistoryItem(id) {
  const next = loadHistory().filter((item) => item.id !== id);
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Abaikan error penyimpanan
  }
  return next;
}

export function clearHistory() {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Abaikan error penyimpanan
  }
  return [];
}
