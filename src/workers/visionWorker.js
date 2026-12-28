/**
 * visionWorker.js
 * Web Worker untuk menjalankan model AI Vision nyata (TinyCLIP-ViT-40M ONNX)
 * langsung di browser menggunakan @huggingface/transformers.
 *
 * Menerima pixel buffer RGBA langsung (RawImage) agar tidak pernah gagal
 * membaca data URL / Blob di lingkungan browser maupun Web Worker.
 */
import { pipeline, env, RawImage } from '@huggingface/transformers';

// Nonaktifkan pencarian model lokal agar selalu mengambil dari Hugging Face CDN & cache browser
env.allowLocalModels = false;

// Jika situs tidak mengirim header COOP/COEP (SharedArrayBuffer nonaktif),
// paksa WASM single-thread agar tidak macet atau gagal di browser.
if (typeof self !== 'undefined' && !self.crossOriginIsolated && env.backends?.onnx?.wasm) {
  env.backends.onnx.wasm.numThreads = 1;
}

const MODEL_ID = 'onnx-community/TinyCLIP-ViT-40M-32-Text-19M-LAION400M-ONNX';

const FRUIT_PROMPTS = [
  { key: 'pisang', text: 'a close-up photo of a curved long banana with a thick peel' },
  { key: 'pisang', text: 'a photo of a bunch of long curved yellow bananas with dark tips' },
  { key: 'pisang', text: 'a photo of green or yellow banana fruit, long and curved with smooth peel' },
  { key: 'stroberi', text: 'a close-up photo of a red heart-shaped strawberry covered in tiny yellow seeds with a leafy green cap' },
  { key: 'stroberi', text: 'a photo of strawberries, small red cone-shaped berries with many visible seeds on the outside' },
  { key: 'stroberi', text: 'a photo of one strawberry berry with a textured seeded surface and green leafy top' },
  { key: 'tomat', text: 'a close-up photo of a round smooth red tomato with a green star-shaped stem' },
  { key: 'tomat', text: 'a photo of tomatoes, large round smooth shiny fruits with green leafy stems' },
  { key: 'tomat', text: 'a photo of one round red tomato with glossy unseeded skin and a green calyx' },
  { key: 'other', text: 'a photo of a different object, person, room, or unrelated scene' },
  { key: 'other', text: 'a photo of an apple, orange, pepper, or another fruit that is not a banana, strawberry, or tomato' },
  { key: 'other', text: 'a photo with no clearly visible banana, strawberry, or tomato' },
];

const RIPENESS_PROMPTS = {
  pisang: [
    { key: 'belum_matang', text: 'a photo of unripe green bananas' },
    { key: 'belum_matang', text: 'a photo of raw hard green banana peel' },
    { key: 'matang', text: 'a photo of ripe fresh clean bright yellow bananas' },
    { key: 'matang', text: 'a photo of healthy appetizing spotless yellow banana bunch' },
    { key: 'busuk', text: 'a photo of rotten brown black spoiled bananas' },
    { key: 'busuk', text: 'a photo of overripe mushy bruised decaying dark or moldy bananas' },
  ],
  stroberi: [
    { key: 'belum_matang', text: 'a photo of unripe pale green white strawberries' },
    { key: 'belum_matang', text: 'a photo of immature whitish green strawberries' },
    { key: 'matang', text: 'a photo of clean fresh bright red healthy glossy strawberries' },
    { key: 'matang', text: 'a photo of ripe vibrant appetizing red strawberries without spots' },
    { key: 'busuk', text: 'a photo of rotten dark red brown bruised moldy strawberries' },
    { key: 'busuk', text: 'a photo of spoiled decaying dull strawberries with dark spots and white mold' },
  ],
  tomat: [
    { key: 'belum_matang', text: 'a photo of unripe raw green tomatoes' },
    { key: 'belum_matang', text: 'a photo of hard green immature tomatoes' },
    { key: 'matang', text: 'a photo of clean fresh bright red glossy healthy tomatoes' },
    { key: 'matang', text: 'a photo of ripe plump vibrant red tomatoes without bruises' },
    { key: 'busuk', text: 'a photo of rotten moldy dark brown damaged tomatoes' },
    { key: 'busuk', text: 'a photo of spoiled decaying wrinkled bruised tomatoes' },
  ],
};

let classifierPromise = null;
let lastProgressSent = -1;

async function getClassifier() {
  if (!classifierPromise) {
    classifierPromise = pipeline('zero-shot-image-classification', MODEL_ID, {
      dtype: 'q8',
      progress_callback: (info) => {
        if (info?.status === 'progress' && typeof info.progress === 'number') {
          const pct = Math.round(info.progress);
          if (pct !== lastProgressSent) {
            lastProgressSent = pct;
            self.postMessage({
              type: 'progress',
              progress: pct,
              file: info.file || '',
            });
          }
        } else if (info?.status === 'initiate') {
          self.postMessage({
            type: 'status',
            status: 'downloading',
            file: info.file || '',
          });
        } else if (info?.status === 'ready') {
          self.postMessage({ type: 'status', status: 'ready' });
        }
      },
    }).catch((err) => {
      classifierPromise = null;
      throw err;
    });
  }
  return classifierPromise;
}

function aggregateByKey(results, promptDefs) {
  const totals = {};
  for (const def of promptDefs) {
    totals[def.key] = 0;
  }
  for (const r of results) {
    const found = promptDefs.find((d) => d.text === r.label);
    if (found) totals[found.key] += r.score;
  }
  return Object.entries(totals)
    .map(([key, score]) => ({ key, score }))
    .sort((a, b) => b.score - a.score);
}

self.addEventListener('message', async (event) => {
  const { id, type, rgbaBuffer, width, height, channels = 4 } = event.data || {};

  if (type === 'preload') {
    try {
      await getClassifier();
      self.postMessage({ id, type: 'preload_done', ok: true, modelId: MODEL_ID });
    } catch (err) {
      self.postMessage({
        id,
        type: 'preload_done',
        ok: false,
        error: err?.message || 'Gagal memuat model AI.',
      });
    }
    return;
  }

  if (type === 'classify') {
    try {
      if (!rgbaBuffer || !width || !height) {
        throw new Error('Data piksel gambar kosong atau tidak valid.');
      }

      const clf = await getClassifier();
      const image = new RawImage(new Uint8ClampedArray(rgbaBuffer), width, height, channels);

      // Tahap 1: Identifikasi jenis buah (atau tolak objek di luar dukungan)
      const fruitRaw = await clf(
        image,
        FRUIT_PROMPTS.map((p) => p.text)
      );
      const fruitRanked = aggregateByKey(fruitRaw, FRUIT_PROMPTS);
      const topFruit = fruitRanked[0];
      const fruitGap = (topFruit?.score || 0) - (fruitRanked[1]?.score || 0);

      // Zero-shot scores are relative rankings, not calibrated probabilities. Reject
      // weak/close matches instead of presenting a guess as a confident detection.
      const fruitIsAmbiguous = Boolean(
        topFruit && topFruit.key !== 'other' && (topFruit.score < 0.4 || fruitGap < 0.14)
      );
      if (!topFruit || topFruit.key === 'other' || fruitIsAmbiguous) {
        self.postMessage({
          id,
          type: 'classify_done',
          ok: true,
          result: {
            supported: false,
            fruitKey: 'other',
            fruitScore: topFruit?.score || 0,
            fruitScores: fruitRanked,
            ripenessScores: [],
            uncertain: fruitIsAmbiguous,
            modelId: MODEL_ID,
          },
        });
        return;
      }

      // Tahap 2: Klasifikasi kematangan & pembusukan (multi-prompt ensemble)
      const ripenessDefs = RIPENESS_PROMPTS[topFruit.key];
      const ripenessRaw = await clf(
        image,
        ripenessDefs.map((p) => p.text)
      );
      const ripenessRanked = aggregateByKey(ripenessRaw, ripenessDefs);
      const topRipeness = ripenessRanked[0];
      const ripenessGap = (topRipeness?.score || 0) - (ripenessRanked[1]?.score || 0);

      if (!topRipeness || topRipeness.score < 0.4 || ripenessGap < 0.1) {
        self.postMessage({
          id,
          type: 'classify_done',
          ok: true,
          result: {
            supported: false,
            fruitKey: 'other',
            fruitScore: topFruit.score,
            fruitScores: fruitRanked,
            ripenessScores: ripenessRanked,
            uncertain: true,
            modelId: MODEL_ID,
          },
        });
        return;
      }

      self.postMessage({
        id,
        type: 'classify_done',
        ok: true,
        result: {
          supported: true,
          fruitKey: topFruit.key,
          fruitScore: topFruit.score,
          fruitScores: fruitRanked,
          statusKey: topRipeness.key,
          statusScore: topRipeness.score,
          ripenessScores: ripenessRanked,
          modelId: MODEL_ID,
        },
      });
    } catch (err) {
      self.postMessage({
        id,
        type: 'classify_done',
        ok: false,
        error: err?.message || 'Gagal menjalankan inferensi AI.',
      });
    }
  }
});
