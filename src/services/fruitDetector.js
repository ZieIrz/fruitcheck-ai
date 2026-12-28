/**
 * fruitDetector.js
 * Modul layanan deteksi kematangan buah Hybrid AI untuk FruitCheck AI.
 *
 * Arsitektur 2-lapis akurat:
 * 1. Ensemble TinyCLIP-ViT-40M + CLIP ViT-B/32 via @huggingface/transformers di Web Worker
 *    - Tahap 1: Mengenali jenis buah (Pisang, Stroberi, Tomat) & menolak objek di luar dukungan.
 *    - Tahap 2: Menilai kematangan & pembusukan dengan prompt-ensembling berbasis dataset LAION-400M.
 * 2. Canvas HSV hanya menghasilkan metrik diagnostik; warna seluruh frame
 *    tidak dipakai untuk membatalkan prediksi status buah.
 *
 * Tetap menyediakan `registerCustomModel()` untuk integrasi ke model kustom
 * (Teachable Machine, TensorFlow.js, atau API Vision seperti Roboflow).
 */

export const AI_MODEL_NAME = 'TinyCLIP-ViT-40M + CLIP ViT-B/32';

export const FRUIT_CATALOG = {
  pisang: {
    key: 'pisang',
    name: 'Pisang',
    tagline: 'Deteksi pergeseran warna hijau → kuning → cokelat gelap',
  },
  stroberi: {
    key: 'stroberi',
    name: 'Stroberi',
    tagline: 'Deteksi pucat/hijau → merah cerah → memar & jamur',
  },
  tomat: {
    key: 'tomat',
    name: 'Tomat',
    tagline: 'Deteksi hijau muda → merah ranum → bercak busuk',
  },
};

export const RIPENESS_CATALOG = {
  belum_matang: {
    key: 'belum_matang',
    label: 'Belum Matang',
    recommendation: 'Simpan 2–3 hari lagi di suhu ruang sebelum dikonsumsi.',
    detailNote:
      'Ciri visual dan pigmen hijau/pucat masih dominan. Biarkan buah mematangkan gula alami agar rasa dan tekstur optimal.',
    storageTip: 'Simpan di tempat sejuk dan kering, jauhkan dari paparan matahari langsung.',
  },
  matang: {
    key: 'matang',
    label: 'Matang',
    recommendation: 'Siap dikonsumsi sekarang dalam kondisi terbaik.',
    detailNote:
      'Warna kulit cerah merata tanpa tanda pembusukan berarti. Nutrisi, aroma, dan rasa berada di puncak kesegaran.',
    storageTip: 'Segera nikmati atau simpan di lemari pendingin untuk menjaga kesegaran.',
  },
  busuk: {
    key: 'busuk',
    label: 'Busuk',
    recommendation: 'Sebaiknya tidak dikonsumsi demi keamanan kesehatan.',
    detailNote:
      'Terdeteksi indikasi pembusukan, warna gelap/memar, atau kerusakan permukaan yang menunjukkan penurunan kualitas.',
    storageTip: 'Pisahkan dari buah segar lain agar pembusukan tidak menyebar.',
  },
};

export const DEMO_SAMPLES = [
  {
    id: 'demo-banana-unripe',
    fruitKey: 'pisang',
    statusKey: 'belum_matang',
    title: 'Pisang Hijau',
    subtitle: 'Belum Matang',
    imageUrl: '/demo/banana-unripe.jpg',
    alt: 'Contoh foto pisang hijau yang belum matang dengan kulit tegas kehijauan.',
  },
  {
    id: 'demo-banana-ripe',
    fruitKey: 'pisang',
    statusKey: 'matang',
    title: 'Pisang Kuning',
    subtitle: 'Matang',
    imageUrl: '/demo/banana-ripe.jpg',
    alt: 'Contoh foto pisang kuning cerah yang matang dan siap dikonsumsi.',
  },
  {
    id: 'demo-banana-rotten',
    fruitKey: 'pisang',
    statusKey: 'busuk',
    title: 'Pisang Cokelat Gelap',
    subtitle: 'Busuk',
    imageUrl: '/demo/banana-rotten.jpg',
    alt: 'Contoh foto pisang busuk dengan kulit gelap dan bercak cokelat kehitaman.',
  },
  {
    id: 'demo-strawberry-unripe',
    fruitKey: 'stroberi',
    statusKey: 'belum_matang',
    title: 'Stroberi Hijau-Pucat',
    subtitle: 'Belum Matang',
    imageUrl: '/demo/strawberry-unripe.jpg',
    alt: 'Contoh foto stroberi belum matang berwarna putih pucat kehijauan.',
  },
  {
    id: 'demo-strawberry-ripe',
    fruitKey: 'stroberi',
    statusKey: 'matang',
    title: 'Stroberi Merah Segar',
    subtitle: 'Matang',
    imageUrl: '/demo/strawberry-ripe.jpg',
    alt: 'Contoh foto stroberi matang berwarna merah cerah dengan biji keemasan.',
  },
  {
    id: 'demo-strawberry-rotten',
    fruitKey: 'stroberi',
    statusKey: 'busuk',
    title: 'Stroberi Memar',
    subtitle: 'Busuk',
    imageUrl: '/demo/strawberry-rotten.jpg',
    alt: 'Contoh foto stroberi busuk dengan bercak gelap memar dan permukaan layu.',
  },
  {
    id: 'demo-tomato-unripe',
    fruitKey: 'tomat',
    statusKey: 'belum_matang',
    title: 'Tomat Hijau',
    subtitle: 'Belum Matang',
    imageUrl: '/demo/tomato-unripe.jpg',
    alt: 'Contoh foto tomat hijau muda yang masih keras dan belum matang.',
  },
  {
    id: 'demo-tomato-ripe',
    fruitKey: 'tomat',
    statusKey: 'matang',
    title: 'Tomat Merah Ranum',
    subtitle: 'Matang',
    imageUrl: '/demo/tomato-ripe.jpg',
    alt: 'Contoh foto tomat merah ranum berkilau yang matang dan segar.',
  },
  {
    id: 'demo-tomato-rotten',
    fruitKey: 'tomat',
    statusKey: 'busuk',
    title: 'Tomat Bercak Gelap',
    subtitle: 'Busuk',
    imageUrl: '/demo/tomato-rotten.jpg',
    alt: 'Contoh foto tomat busuk dengan permukaan berkerut dan bercak gelap.',
  },
];

export function buildVoiceMessage(fruitName, statusKey) {
  if (statusKey === 'unsupported') {
    return 'Objek pada gambar tidak dikenali sebagai pisang, stroberi, atau tomat. Silakan arahkan kamera ke salah satu dari ketiga buah tersebut.';
  }
  if (statusKey === 'belum_matang') {
    return `Buah yang terdeteksi adalah ${fruitName}. Kondisi buah belum matang, sebaiknya tunggu beberapa hari sebelum dikonsumsi.`;
  }
  if (statusKey === 'matang') {
    return `Buah yang terdeteksi adalah ${fruitName}. Kondisi buah matang dan siap dikonsumsi.`;
  }
  return `Buah yang terdeteksi adalah ${fruitName}. Kondisi buah busuk dan tidak aman untuk dikonsumsi.`;
}

// ---------- State & Web Worker Manager untuk Model AI Vision ----------
let visionWorker = null;
let workerReqSeq = 0;
const pendingRequests = new Map();
const aiListeners = new Set();

let aiStatus = {
  state: 'idle', // 'idle' | 'downloading' | 'ready' | 'fallback'
  progress: 0,
  message: 'Model AI siap dimuat otomatis saat memindai',
  modelName: AI_MODEL_NAME,
};

function updateAIStatus(patch) {
  aiStatus = { ...aiStatus, ...patch };
  for (const listener of aiListeners) {
    try {
      listener(aiStatus);
    } catch {
      // Abaikan error listener
    }
  }
}

export function getAIStatus() {
  return aiStatus;
}

export function subscribeAIStatus(listener) {
  aiListeners.add(listener);
  listener(aiStatus);
  return () => aiListeners.delete(listener);
}

function getOrCreateWorker() {
  if (typeof window === 'undefined' || typeof Worker === 'undefined') return null;
  if (visionWorker) return visionWorker;

  try {
    visionWorker = new Worker(new URL('../workers/visionWorker.js', import.meta.url), {
      type: 'module',
    });

    visionWorker.addEventListener('message', (event) => {
      const data = event.data || {};

      if (data.type === 'status' && data.status === 'downloading') {
        updateAIStatus({
          state: 'downloading',
          message: 'Mengunduh dua model AI vision (hanya sekali, tersimpan di cache)...',
        });
        return;
      }

      if (data.type === 'progress') {
        updateAIStatus({
          state: 'downloading',
          progress: data.progress,
          message: `Mengunduh model AI vision (${data.progress}%)...`,
        });
        return;
      }

      if (data.id && pendingRequests.has(data.id)) {
        const { resolve, reject, timer } = pendingRequests.get(data.id);
        clearTimeout(timer);
        pendingRequests.delete(data.id);
        if (data.ok) resolve(data.result ?? true);
        else reject(new Error(data.error || 'Worker gagal memproses permintaan.'));
      }
    });

    visionWorker.addEventListener('error', (err) => {
      for (const [, pending] of pendingRequests) {
        clearTimeout(pending.timer);
        pending.reject(new Error(err?.message || 'Web Worker gagal dimuat.'));
      }
      pendingRequests.clear();
      visionWorker = null;
      updateAIStatus({
        state: 'fallback',
        progress: 0,
        message: 'Mode offline aktif (Analisis Warna Canvas)',
      });
    });

    return visionWorker;
  } catch {
    return null;
  }
}

function sendWorkerMessage(payload, timeoutMs = 180000, transfer = []) {
  const worker = getOrCreateWorker();
  if (!worker) return Promise.reject(new Error('Web Worker tidak tersedia.'));

  const id = ++workerReqSeq;
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      pendingRequests.delete(id);
      reject(new Error('Waktu tunggu model AI habis.'));
    }, timeoutMs);

    pendingRequests.set(id, { resolve, reject, timer });
    worker.postMessage({ ...payload, id }, transfer);
  });
}

function extractRgbaFrame(img, maxDim = 256) {
  const canvas = document.createElement('canvas');
  const ratio = Math.min(maxDim / img.width, maxDim / img.height, 1);
  const width = Math.max(1, Math.round(img.width * ratio));
  const height = Math.max(1, Math.round(img.height * ratio));
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Canvas 2D tidak tersedia.');
  ctx.drawImage(img, 0, 0, width, height);
  const imageData = ctx.getImageData(0, 0, width, height);
  // Salin ke ArrayBuffer murni agar aman ditransfer ke Web Worker
  const rgbaBuffer = imageData.data.buffer.slice(0);
  return { rgbaBuffer, width, height, channels: 4 };
}

/**
 * Muat kedua model AI vision terlebih dahulu (opsional, dipanggil dari tombol pengguna).
 */
export async function preloadAIModel() {
  if (aiStatus.state === 'ready') return true;
  if (aiStatus.state === 'downloading') return true;

  updateAIStatus({
    state: 'downloading',
    progress: 2,
    message: 'Menyiapkan model AI vision TinyCLIP + CLIP...',
  });

  try {
    const preloadResult = await sendWorkerMessage({ type: 'preload' }, 180000);
    const modelsLoaded = preloadResult?.modelIds?.length || 1;
    updateAIStatus({
      state: 'ready',
      progress: 100,
      message: modelsLoaded > 1
        ? 'TinyCLIP dan CLIP siap; CLIP menjadi pemeriksa tambahan'
        : 'TinyCLIP siap digunakan',
    });
    return true;
  } catch {
    updateAIStatus({
      state: 'fallback',
      progress: 0,
      message: 'Model AI belum dapat diunduh; hasil deteksi akan ditahan',
    });
    return false;
  }
}

// Adapter model AI eksternal opsional (Teachable Machine / TensorFlow.js / Roboflow)
let customModelAdapter = null;

export function registerCustomModel(adapter) {
  customModelAdapter = typeof adapter === 'function' ? adapter : null;
}

// ---------- Analisis Warna & Kecerahan Canvas (HSV) ----------
function rgbToHsv(r, g, b) {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const delta = max - min;

  let h = 0;
  if (delta !== 0) {
    if (max === rn) h = ((gn - bn) / delta) % 6;
    else if (max === gn) h = (bn - rn) / delta + 2;
    else h = (rn - gn) / delta + 4;
    h *= 60;
    if (h < 0) h += 360;
  }

  const s = max === 0 ? 0 : delta / max;
  return { h, s, v: max };
}

function rgbToHex(r, g, b) {
  const toHex = (n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function loadImageElement(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Gambar tidak dapat dimuat untuk analisis.'));
    img.src = src;
  });
}

function createNormalizedDataUrl(img, maxDim = 512, quality = 0.88) {
  const canvas = document.createElement('canvas');
  const ratio = Math.min(maxDim / img.width, maxDim / img.height, 1);
  canvas.width = Math.max(1, Math.round(img.width * ratio));
  canvas.height = Math.max(1, Math.round(img.height * ratio));
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', quality);
}

/**
 * Ekstraksi fitur warna HSV yang telah dikalibrasi (membedakan kuning-hijau mentah vs kuning pisang matang).
 */
export function analyzeImageFeatures(img) {
  const size = 96;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    return {
      greenPct: 20,
      yellowPct: 25,
      redPct: 40,
      darkPct: 15,
      palePct: 0,
      brightRedPct: 0,
      avgSaturation: 0.55,
      avgBrightness: 0.62,
      dominantHex: '#be185d',
      pixelSampled: 0,
    };
  }

  ctx.drawImage(img, 0, 0, size, size);
  const { data } = ctx.getImageData(0, 0, size, size);

  let fruitPixels = 0;
  let greenCount = 0;
  let yellowCount = 0;
  let redCount = 0;
  let brightRedCount = 0;
  let darkBrownCount = 0;
  let paleCount = 0;

  let sumR = 0;
  let sumG = 0;
  let sumB = 0;
  let sumS = 0;
  let sumV = 0;

  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 180) continue;

    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const { h, s, v } = rgbToHsv(r, g, b);

    // Abaikan background studio putih/netral terang & bayangan abu tipis
    if ((v > 0.84 && s < 0.14) || (v > 0.66 && s < 0.08)) continue;

    fruitPixels += 1;
    sumR += r;
    sumG += g;
    sumB += b;
    sumS += s;
    sumV += v;

    if (v < 0.36 || (v < 0.5 && s < 0.48 && h >= 10 && h <= 52)) {
      darkBrownCount += 1;
    } else if ((h <= 22 || h >= 335) && s > 0.28) {
      redCount += 1;
      if (s > 0.45 && v > 0.48) brightRedCount += 1;
    } else if (h >= 34 && h < 53 && s > 0.3 && v > 0.48) {
      // Kuning hangat khas pisang matang (tidak tercampur hijau-kuning pucat mentah!)
      yellowCount += 1;
    } else if (h >= 53 && h <= 165 && s > 0.18) {
      // Hijau & kuning-hijau khas pisang/tomat/stroberi belum matang
      greenCount += 1;
    } else if (s < 0.26 && v >= 0.45 && v <= 0.84) {
      paleCount += 1;
    } else if (h > 22 && h < 34 && s > 0.3) {
      if (v < 0.56) darkBrownCount += 1;
      else redCount += 1;
    } else if (v < 0.48) {
      darkBrownCount += 1;
    } else {
      greenCount += 1;
    }
  }

  const total = Math.max(fruitPixels, 1);
  const rawGreen = (greenCount / total) * 100;
  const rawYellow = (yellowCount / total) * 100;
  const rawRed = (redCount / total) * 100;
  const rawBrightRed = (brightRedCount / total) * 100;
  const rawDark = (darkBrownCount / total) * 100;
  const rawPale = (paleCount / total) * 100;

  const sumFour = Math.max(rawGreen + rawYellow + rawRed + rawDark + rawPale, 1);
  const greenPct = Math.round(((rawGreen + rawPale * 0.45) / sumFour) * 100);
  const yellowPct = Math.round((rawYellow / sumFour) * 100);
  const redPct = Math.round((rawRed / sumFour) * 100);
  const darkPct = Math.max(0, 100 - greenPct - yellowPct - redPct);

  return {
    greenPct,
    yellowPct,
    redPct,
    darkPct,
    palePct: Math.round(rawPale),
    brightRedPct: Math.round(rawBrightRed),
    rawGreenPct: rawGreen,
    rawYellowPct: rawYellow,
    rawRedPct: rawRed,
    rawDarkPct: rawDark,
    avgSaturation: Number((sumS / total).toFixed(2)),
    avgBrightness: Number((sumV / total).toFixed(2)),
    dominantHex: rgbToHex(sumR / total, sumG / total, sumB / total),
    pixelSampled: fruitPixels,
  };
}

/**
 * Klasifikasi Canvas-HSV lama (tidak digunakan karena warna saja tidak cukup untuk deteksi).
 */
function classifyFallbackFromFeatures(features, hintText = '') {
  const { rawGreenPct, rawYellowPct, rawRedPct, rawDarkPct, avgBrightness } = features;
  const lowerHint = hintText.toLowerCase();

  let fruitKey = null;
  if (/pisang|banana/.test(lowerHint)) fruitKey = 'pisang';
  else if (/stroberi|strawberry/.test(lowerHint)) fruitKey = 'stroberi';
  else if (/tomat|tomato/.test(lowerHint)) fruitKey = 'tomat';

  if (!fruitKey) {
    // Hindari menyamakan cokelat gelap pisang busuk dengan warna merah stroberi/tomat
    if (rawDarkPct >= 28 && rawRedPct < 20) fruitKey = 'pisang';
    else if (rawYellowPct >= 22 && rawYellowPct > rawRedPct * 1.2) fruitKey = 'pisang';
    else if (rawRedPct >= 18) fruitKey = features.palePct > 10 ? 'stroberi' : 'tomat';
    else if (rawGreenPct >= 30) fruitKey = rawYellowPct > 12 ? 'pisang' : 'tomat';
    else fruitKey = rawYellowPct >= rawRedPct ? 'pisang' : 'stroberi';
  }

  let statusKey = 'matang';
  if (rawDarkPct >= 28 || (rawDarkPct >= 22 && avgBrightness < 0.45)) {
    statusKey = 'busuk';
  } else if (rawGreenPct >= 36 && rawGreenPct > rawYellowPct) {
    statusKey = 'belum_matang';
  } else {
    statusKey = 'matang';
  }

  return {
    fruitKey,
    statusKey,
    confidence: Math.max(68, Math.min(89, Math.round(70 + Math.max(rawDarkPct, rawGreenPct, rawYellowPct, rawRedPct) * 0.2))),
  };
}

/**
 * Gunakan skor relatif dari model. HSV seluruh frame tidak cukup akurat untuk
 * mengubah status karena latar dan bayangan dapat ikut terlihat gelap.
 */
function scoreRipenessPrediction(aiResult) {
  const combined = aiResult.statusScore * 0.7 + aiResult.fruitScore * 0.3;
  return {
    statusKey: aiResult.statusKey,
    confidence: Math.max(0, Math.min(100, Math.round(combined * 100))),
  };
}

/**
 * Fungsi utama deteksi buah (kamera, unggahan foto, dan demo interaktif).
 */
export async function detectFruit(input, options = {}) {
  const {
    source = 'upload',
    fileName = '',
    onProgressMessage,
    skipAI = false,
  } = options;

  let imageDataUrl = '';
  if (typeof input === 'string') {
    imageDataUrl = input;
  } else if (input instanceof Blob) {
    imageDataUrl = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
      reader.readAsDataURL(input);
    });
  } else {
    throw new Error('Format sumber gambar tidak dikenali.');
  }

  const img = await loadImageElement(imageDataUrl);
  const features = analyzeImageFeatures(img);
  const inferenceDataUrl = createNormalizedDataUrl(img, 512, 0.9) || imageDataUrl;
  const thumbnailDataUrl =
    source === 'demo' ? imageDataUrl : createNormalizedDataUrl(img, 200, 0.78) || imageDataUrl;

  // Gemini is used only when the server confirms a key is configured. The
  // browser sends the image to our own endpoint and never receives the key.
  if (!skipAI) {
    let geminiConfigured = false;
    try {
      const statusResponse = await fetch('/api/status', { signal: AbortSignal.timeout(10000) });
      const serverStatus = statusResponse.ok ? await statusResponse.json() : null;
      geminiConfigured = Boolean(serverStatus?.geminiConfigured);
      if (serverStatus?.geminiConfigured) {
        onProgressMessage?.('Menganalisis foto dengan Gemini...');
        const response = await fetch('/api/gemini/detect', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ imageDataUrl: inferenceDataUrl }),
          signal: AbortSignal.timeout(50000),
        });
        const prediction = await response.json();
        if (!response.ok) throw new Error(prediction.error || 'Gemini tidak dapat menganalisis foto.');

        const supported = prediction.fruitKey !== 'other' && prediction.statusKey !== 'unsupported';
        const fruit = FRUIT_CATALOG[prediction.fruitKey];
        const ripeness = RIPENESS_CATALOG[prediction.statusKey];
        if (supported && fruit && ripeness) {
          updateAIStatus({ state: 'ready', progress: 100, modelName: `Gemini (${prediction.model || serverStatus.model})`, message: 'Gemini siap digunakan' });
          return {
            id: `scan-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            supported: true,
            fruitKey: fruit.key,
            fruitName: fruit.name,
            statusKey: ripeness.key,
            statusLabel: ripeness.label,
            confidence: prediction.confidence,
            recommendation: ripeness.recommendation,
            detailNote: prediction.reason || ripeness.detailNote,
            storageTip: ripeness.storageTip,
            voiceText: buildVoiceMessage(fruit.name, ripeness.key),
            colorMetrics: features,
            aiScores: null,
            imageDataUrl,
            thumbnailDataUrl,
            timestamp: new Date().toISOString(),
            source,
            modelUsed: `Gemini ${prediction.model || serverStatus.model}`,
          };
        }
        return {
          id: `scan-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          supported: false,
          fruitKey: 'other',
          fruitName: 'Objek Tidak Dikenali',
          statusKey: 'unsupported',
          statusLabel: 'Perlu Foto Ulang',
          confidence: prediction.confidence,
          recommendation: 'Ambil foto ulang dengan satu buah memenuhi bingkai, fokus tajam, dan pencahayaan merata.',
          detailNote: prediction.reason || 'Gemini belum dapat memastikan buah pada foto.',
          storageTip: 'Jangan gunakan hasil yang belum terkonfirmasi untuk menilai keamanan konsumsi.',
          voiceText: buildVoiceMessage('', 'unsupported'),
          colorMetrics: features,
          aiScores: null,
          imageDataUrl,
          thumbnailDataUrl,
          timestamp: new Date().toISOString(),
          source,
          modelUsed: `Gemini ${prediction.model || serverStatus.model}`,
        };
      }
    } catch (error) {
      console.warn('[FruitCheck AI] Gemini tidak tersedia; mencoba model lokal:', error?.message || error);
      if (geminiConfigured) {
        const message = error?.message || 'Gemini gagal menganalisis foto.';
        updateAIStatus({
          state: 'error',
          progress: 0,
          modelName: 'Gemini tidak tersedia',
          message: `Analisis Gemini gagal: ${message}`,
        });
        return {
          id: `scan-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          supported: false,
          fruitKey: 'other',
          fruitName: 'Analisis Gemini Gagal',
          statusKey: 'unsupported',
          statusLabel: 'Coba Pindai Ulang',
          confidence: 0,
          recommendation: 'Coba lagi dengan koneksi internet yang stabil. Hasil belum dapat dipastikan.',
          detailNote: message,
          storageTip: 'Jangan gunakan hasil yang belum terkonfirmasi untuk menilai kondisi buah.',
          voiceText: 'Analisis Gemini gagal. Hasil belum dapat dipastikan. Periksa koneksi lalu pindai ulang.',
          colorMetrics: features,
          aiScores: null,
          imageDataUrl,
          thumbnailDataUrl,
          timestamp: new Date().toISOString(),
          source,
          modelUsed: 'Gemini gagal',
        };
      }
    }
  }

  // 1) Custom adapter bila pengguna mengintegrasikan Roboflow / Teachable Machine / API eksternal
  if (customModelAdapter) {
    onProgressMessage?.('Menjalankan model AI kustom...');
    const customPred = await customModelAdapter({
      imageElement: img,
      file: input instanceof File ? input : undefined,
      dataUrl: inferenceDataUrl,
    });
    const fruit = FRUIT_CATALOG[customPred.fruitKey] || FRUIT_CATALOG.pisang;
    const ripeness = RIPENESS_CATALOG[customPred.statusKey] || RIPENESS_CATALOG.matang;
    return {
      id: `scan-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      supported: true,
      fruitKey: fruit.key,
      fruitName: fruit.name,
      statusKey: ripeness.key,
      statusLabel: ripeness.label,
      confidence: Math.max(50, Math.min(99, Math.round(customPred.confidence))),
      recommendation: ripeness.recommendation,
      detailNote: ripeness.detailNote,
      storageTip: ripeness.storageTip,
      voiceText: buildVoiceMessage(fruit.name, ripeness.key),
      colorMetrics: features,
      aiScores: null,
      imageDataUrl,
      thumbnailDataUrl,
      timestamp: new Date().toISOString(),
      source,
      modelUsed: customPred.modelName || 'Model AI Kustom',
    };
  }

  // 2) TinyCLIP utama dengan CLIP berbobot ringan bila tersedia.
  if (!skipAI && typeof Worker !== 'undefined') {
    try {
      onProgressMessage?.(
        aiStatus.state === 'ready'
          ? 'Membandingkan hasil dua model AI vision...'
          : 'Memuat dua model AI vision (di-cache setelah unduhan pertama)...'
      );

      if (aiStatus.state !== 'ready') {
        updateAIStatus({
          state: 'downloading',
          progress: Math.max(aiStatus.progress, 2),
          message: 'Menyiapkan TinyCLIP + CLIP ViT-B/32...',
        });
      }

      const frame = extractRgbaFrame(img, 256);
      const aiResult = await sendWorkerMessage(
        {
          type: 'classify',
          rgbaBuffer: frame.rgbaBuffer,
          width: frame.width,
          height: frame.height,
          channels: frame.channels,
        },
        180000,
        [frame.rgbaBuffer]
      );

      updateAIStatus({
        state: 'ready',
        progress: 100,
        message: 'Model AI vision siap digunakan',
      });

      // Objek di luar Pisang / Stroberi / Tomat
      if (!aiResult.supported) {
        const uncertain = Boolean(aiResult.uncertain);
        const reasonText = uncertain
          ? 'Hasil model belum cukup meyakinkan untuk menentukan jenis buah atau kematangannya.'
          : 'Model AI Vision mendeteksi objek pada foto ini kemungkinan bukan Pisang, Stroberi, maupun Tomat.';
        return {
          id: `scan-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          supported: false,
          fruitKey: 'other',
          fruitName: 'Objek Tidak Dikenali',
          statusKey: 'unsupported',
          statusLabel: uncertain ? 'Perlu Foto Ulang' : 'Di Luar Dukungan',
          confidence: uncertain ? 0 : Math.round((aiResult.fruitScore || 0.6) * 100),
          recommendation: 'Ambil foto ulang dengan satu buah memenuhi bingkai, fokus tajam, dan pencahayaan merata.',
          detailNote: `${reasonText} Jangan gunakan hasil ini untuk memutuskan apakah buah aman dikonsumsi.`,
          storageTip: 'Tip: dekatkan kamera ke buah dan hindari latar belakang yang terlalu ramai.',
          voiceText: uncertain
            ? 'Hasil deteksi belum meyakinkan. Silakan ambil foto ulang dengan satu buah terlihat jelas dan pencahayaan cukup.'
            : buildVoiceMessage('', 'unsupported'),
          colorMetrics: features,
          aiScores: {
            fruitScores: aiResult.fruitScores || [],
            ripenessScores: [],
            modelScores: aiResult.modelScores || null,
            calibrated: false,
          },
          imageDataUrl,
          thumbnailDataUrl,
          timestamp: new Date().toISOString(),
          source,
          modelUsed: aiResult.modelIds?.length > 1 ? AI_MODEL_NAME : 'TinyCLIP-ViT-40M',
        };
      }

      const prediction = scoreRipenessPrediction(aiResult);
      const fruit = FRUIT_CATALOG[aiResult.fruitKey] || FRUIT_CATALOG.pisang;
      const ripeness = RIPENESS_CATALOG[prediction.statusKey] || RIPENESS_CATALOG.matang;

      return {
        id: `scan-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        supported: true,
        fruitKey: fruit.key,
        fruitName: fruit.name,
        statusKey: ripeness.key,
        statusLabel: ripeness.label,
        confidence: prediction.confidence,
        recommendation: ripeness.recommendation,
        detailNote: aiResult.tomatoDecayDetected
          ? `${ripeness.detailNote} Terdeteksi bercak busuk cekung, kulit kolaps/keriput, atau kerusakan tomat yang kuat.`
          : aiResult.moldDetected
            ? `${ripeness.detailNote} Pola jamur putih terdeteksi pada permukaan buah.`
            : ripeness.detailNote,
        storageTip: ripeness.storageTip,
        voiceText: buildVoiceMessage(fruit.name, ripeness.key),
        colorMetrics: features,
        aiScores: {
          fruitScores: aiResult.fruitScores || [],
          ripenessScores: aiResult.ripenessScores || [],
          modelScores: aiResult.modelScores || null,
          calibrated: false,
        },
        imageDataUrl,
        thumbnailDataUrl,
        timestamp: new Date().toISOString(),
        source,
        modelUsed: aiResult.modelIds?.length > 1 ? AI_MODEL_NAME : 'TinyCLIP-ViT-40M',
      };
    } catch (err) {
      const errMsg = err?.message || String(err);
      console.warn('[FruitCheck AI] Ensemble model gagal; hasil akan ditahan:', errMsg);
      updateAIStatus({
        state: 'fallback',
        progress: 0,
        lastError: errMsg,
        message: `AI Vision gagal (${errMsg.slice(0, 70)}) — hasil akan ditahan`,
      });
    }
  }

  // HSV-only classification cannot identify the fruit reliably: background colors,
  // lighting, and bruises overlap. Abstain rather than label a guess as a result.
  onProgressMessage?.('Model AI tidak tersedia; hasil ditahan agar tidak memberi tebakan yang menyesatkan.');

  return {
    id: `scan-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    supported: false,
    fruitKey: 'other',
    fruitName: 'Belum Dapat Dipastikan',
    statusKey: 'unsupported',
    statusLabel: 'Perlu Foto Ulang',
    confidence: 0,
    recommendation: 'Pastikan koneksi internet aktif agar model AI tersedia, lalu pindai ulang foto yang jelas.',
    detailNote: 'Analisis warna saja tidak cukup untuk memastikan jenis dan kematangan buah. Hasil tidak diberikan agar tebakan tidak dianggap sebagai deteksi.',
    storageTip: 'Jangan gunakan hasil yang belum terkonfirmasi untuk menilai keamanan konsumsi.',
    voiceText: 'Model AI belum tersedia dan hasil belum dapat dipastikan. Periksa koneksi internet, lalu pindai ulang.',
    colorMetrics: features,
    aiScores: null,
    imageDataUrl,
    thumbnailDataUrl,
    timestamp: new Date().toISOString(),
    source,
    modelUsed: 'Tidak ada — hasil ditahan',
  };
}
