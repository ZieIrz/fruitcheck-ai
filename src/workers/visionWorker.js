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
const VERIFIER_MODEL_ID = 'Xenova/clip-vit-base-patch32';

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
    { key: 'belum_matang', text: 'a firm tomato that is still green and not yet ripe' },
    { key: 'matang', text: 'a photo of clean fresh bright red glossy healthy tomatoes' },
    { key: 'matang', text: 'a photo of ripe plump vibrant red tomatoes without bruises' },
    { key: 'matang', text: 'a ripe healthy tomato with intact smooth red skin and natural highlights' },
    { key: 'busuk', text: 'a photo of rotten moldy dark brown damaged tomatoes' },
    { key: 'busuk', text: 'a photo of spoiled decaying wrinkled bruised tomatoes' },
    { key: 'busuk', text: 'a rotten tomato with obvious white fuzzy mold patches attached to its red skin' },
  ],
};

const MOLD_PROMPTS = {
  pisang: [
    { key: 'jamur', text: 'a close-up photo of a banana peel with visible fuzzy white mold growing in patches on the skin' },
    { key: 'jamur', text: 'a spoiled banana with white fuzzy fungal growth attached to the peel, not just a reflection' },
    { key: 'bersih', text: 'a clean banana peel with natural highlights and no fuzzy white growth' },
    { key: 'bersih', text: 'a fresh banana with clean yellow or green peel and no mold on its surface' },
  ],
  stroberi: [
    { key: 'jamur', text: 'a close-up photo of a strawberry with visible fuzzy white mold growing in patches on the red skin' },
    { key: 'jamur', text: 'a spoiled strawberry with white fuzzy fungal growth attached to the fruit, not its normal seeds' },
    { key: 'bersih', text: 'a clean ripe strawberry with normal pale seeds and no fuzzy mold' },
    { key: 'bersih', text: 'a fresh strawberry with natural highlights and clean skin, no white fungal growth' },
  ],
  tomat: [
    { key: 'jamur', text: 'a close-up photo of a tomato with visible fuzzy white mold growing in patches on the skin' },
    { key: 'jamur', text: 'a spoiled tomato with white fuzzy fungal growth attached to the peel, not a light reflection' },
    { key: 'bersih', text: 'a clean ripe tomato with natural highlights and no fuzzy white growth' },
    { key: 'bersih', text: 'a fresh tomato with clean red or green skin and no mold on its surface' },
  ],
};

const TOMATO_DECAY_PROMPTS = [
  { key: 'busuk', text: 'a rotten tomato with sunken brown or black lesions and visibly decaying flesh' },
  { key: 'busuk', text: 'a spoiled tomato with wrinkled collapsed skin, soft rot, and dark damaged patches' },
  { key: 'busuk', text: 'a tomato covered with mold or spreading brown black rot on the fruit surface' },
  { key: 'busuk', text: 'a close-up of a decaying tomato with mushy leaking areas and severe surface damage' },
  { key: 'sehat', text: 'a healthy firm ripe red tomato with intact smooth skin and natural highlights' },
  { key: 'sehat', text: 'a healthy green unripe tomato with an intact firm surface' },
  { key: 'sehat', text: 'a ripe tomato with a green leafy stem and natural shadows but no rotting damage' },
  { key: 'sehat', text: 'a firm tomato with naturally uneven color and an intact peel, not rotten' },
];

const classifierPromises = new Map();
let verifierUnavailable = false;
let lastProgressSent = -1;

async function getClassifier(modelId) {
  if (!classifierPromises.has(modelId)) {
    const promise = pipeline('zero-shot-image-classification', modelId, {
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
      classifierPromises.delete(modelId);
      throw err;
    });
    classifierPromises.set(modelId, promise);
  }
  return classifierPromises.get(modelId);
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

function detectTomatoSurfaceDamage(rgba, width, height) {
  const size = width * height;
  const surface = new Uint8Array(size);
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;
  let surfaceCount = 0;

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const i = (y * width + x) * 4;
      const r = rgba[i] / 255;
      const g = rgba[i + 1] / 255;
      const b = rgba[i + 2] / 255;
      const hi = Math.max(r, g, b);
      const lo = Math.min(r, g, b);
      const delta = hi - lo;
      let hue = 0;
      if (delta) {
        if (hi === r) hue = ((g - b) / delta) % 6;
        else if (hi === g) hue = (b - r) / delta + 2;
        else hue = (r - g) / delta + 4;
        hue = (hue * 60 + 360) % 360;
      }
      const saturation = hi === 0 ? 0 : delta / hi;
      const value = hi;
      const tomatoSkinHue = hue <= 55 || hue >= 330;
      if (!tomatoSkinHue || saturation < 0.2 || value < 0.12) continue;
      surface[y * width + x] = 1;
      surfaceCount += 1;
      minX = Math.min(minX, x);
      minY = Math.min(minY, y);
      maxX = Math.max(maxX, x);
      maxY = Math.max(maxY, y);
    }
  }

  if (surfaceCount < 100 || maxX < minX || maxY < minY) {
    return { detected: false, whiteRatio: 0, darkRatio: 0 };
  }

  let whiteNearSkin = 0;
  let darkNearSkin = 0;
  const radius = 4;
  for (let y = minY; y <= maxY; y += 1) {
    for (let x = minX; x <= maxX; x += 1) {
      const i = (y * width + x) * 4;
      const r = rgba[i] / 255;
      const g = rgba[i + 1] / 255;
      const b = rgba[i + 2] / 255;
      const hi = Math.max(r, g, b);
      const lo = Math.min(r, g, b);
      const saturation = hi === 0 ? 0 : (hi - lo) / hi;
      let nearbySkin = 0;
      for (let dy = -radius; dy <= radius && nearbySkin < 3; dy += 1) {
        for (let dx = -radius; dx <= radius; dx += 1) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx >= minX && nx <= maxX && ny >= minY && ny <= maxY && surface[ny * width + nx]) {
            nearbySkin += 1;
            if (nearbySkin >= 3) break;
          }
        }
      }
      if (nearbySkin < 3) continue;
      if (hi > 0.72 && saturation < 0.24) whiteNearSkin += 1;
      if (hi < 0.16) darkNearSkin += 1;
    }
  }

  const whiteRatio = whiteNearSkin / surfaceCount;
  const darkRatio = darkNearSkin / surfaceCount;
  return {
    detected: (whiteNearSkin >= 36 && whiteRatio >= 0.025) || (darkNearSkin >= 48 && darkRatio >= 0.12),
    whiteRatio,
    darkRatio,
  };
}

self.addEventListener('message', async (event) => {
  const { id, type, rgbaBuffer, width, height, channels = 4 } = event.data || {};

  if (type === 'preload') {
    try {
      await getClassifier(MODEL_ID);
      let verifierAvailable = true;
      try {
        await getClassifier(VERIFIER_MODEL_ID);
      } catch {
        verifierAvailable = false;
        verifierUnavailable = true;
      }
      self.postMessage({
        id,
        type: 'preload_done',
        ok: true,
        modelIds: verifierAvailable ? [MODEL_ID, VERIFIER_MODEL_ID] : [MODEL_ID],
        result: { modelIds: verifierAvailable ? [MODEL_ID, VERIFIER_MODEL_ID] : [MODEL_ID] },
      });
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

      const clf = await getClassifier(MODEL_ID);
      let verifier = null;
      if (!verifierUnavailable) {
        try {
          verifier = await getClassifier(VERIFIER_MODEL_ID);
        } catch {
          verifierUnavailable = true;
          // TinyCLIP remains usable if the optional verifier cannot be downloaded.
        }
      }
      const image = new RawImage(new Uint8ClampedArray(rgbaBuffer), width, height, channels);

      // Tahap 1: Identifikasi jenis buah (atau tolak objek di luar dukungan)
      const fruitLabels = FRUIT_PROMPTS.map((p) => p.text);
      const fruitRaw = await clf(image, fruitLabels);
      const verifierFruitRaw = verifier ? await verifier(image, fruitLabels) : null;
      const fruitPrimary = aggregateByKey(fruitRaw, FRUIT_PROMPTS);
      const fruitVerifier = verifierFruitRaw
        ? aggregateByKey(verifierFruitRaw, FRUIT_PROMPTS)
        : fruitPrimary;
      const primaryTopFruit = fruitPrimary[0];
      const verifierTopFruit = fruitVerifier[0];
      const fruitAgreement = primaryTopFruit?.key === verifierTopFruit?.key;
      const fruitRanked = fruitPrimary.map((item) => ({
        key: item.key,
        score:
          verifier
            ? item.score * 0.75 +
              (fruitVerifier.find((candidate) => candidate.key === item.key)?.score || 0) * 0.25
            : item.score,
      })).sort((a, b) => b.score - a.score);
      const topFruit = fruitRanked[0];
      const fruitGap = (topFruit?.score || 0) - (fruitRanked[1]?.score || 0);

      // Zero-shot scores are relative rankings, not calibrated probabilities. Reject
      // weak/close matches instead of presenting a guess as a confident detection.
      const bothModelsReject = primaryTopFruit?.key === 'other' && verifierTopFruit?.key === 'other';
      const fruitIsAmbiguous = Boolean(
        topFruit && topFruit.key !== 'other' && (topFruit.score < 0.34 || fruitGap < 0.08)
      );
      if (!topFruit || topFruit.key === 'other' || bothModelsReject || fruitIsAmbiguous) {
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
            uncertain: !bothModelsReject,
            modelScores: {
              tinyClip: fruitPrimary,
              clip: fruitVerifier,
              agreement: fruitAgreement,
              verifierAvailable: Boolean(verifier),
            },
            modelId: MODEL_ID,
          },
        });
        return;
      }

      // Check visible white fuzzy growth separately. This is a spoilage signal even
      // when the general ripeness prompts are uncertain. Normal strawberry seeds
      // and glossy highlights are represented in the clean counter-prompts.
      const moldDefs = MOLD_PROMPTS[topFruit.key];
      const moldLabels = moldDefs.map((prompt) => prompt.text);
      const moldRaw = await clf(image, moldLabels);
      const verifierMoldRaw = verifier ? await verifier(image, moldLabels) : null;
      const moldPrimary = aggregateByKey(moldRaw, moldDefs);
      const moldVerifier = verifierMoldRaw
        ? aggregateByKey(verifierMoldRaw, moldDefs)
        : moldPrimary;
      const tinyMold = moldPrimary[0];
      const clipMold = moldVerifier[0];
      const tinyMoldScore = moldPrimary.find((item) => item.key === 'jamur')?.score || 0;
      const tinyCleanScore = moldPrimary.find((item) => item.key === 'bersih')?.score || 0;
      const clipMoldScore = moldVerifier.find((item) => item.key === 'jamur')?.score || 0;
      const clipCleanScore = moldVerifier.find((item) => item.key === 'bersih')?.score || 0;
      const tinyMoldStrong = tinyMold?.key === 'jamur' && tinyMoldScore >= 0.34 &&
        tinyMoldScore - tinyCleanScore >= 0.08;
      const clipMoldStrong = clipMold?.key === 'jamur' && clipMoldScore >= 0.34 &&
        clipMoldScore - clipCleanScore >= 0.08;
      const moldDetected = Boolean(
        (tinyMoldStrong && (!verifier || clipMoldStrong ||
          tinyMoldScore >= (topFruit.key === 'tomat' ? 0.48 : 0.58))) ||
        (verifier && clipMoldStrong && tinyMoldScore >= 0.34 && tinyMoldScore > tinyCleanScore)
      );
      const moldScore = verifier ? tinyMoldScore * 0.75 + clipMoldScore * 0.25 : tinyMoldScore;

      let tomatoDecayDetected = false;
      let tomatoDecayScore = 0;
      let tomatoDecayScores = null;
      let tomatoPixelDamage = null;
      if (topFruit.key === 'tomat') {
        tomatoPixelDamage = detectTomatoSurfaceDamage(image.data, width, height);
        const tomatoDecayLabels = TOMATO_DECAY_PROMPTS.map((prompt) => prompt.text);
        const tomatoDecayRaw = await clf(image, tomatoDecayLabels);
        const verifierTomatoDecayRaw = verifier ? await verifier(image, tomatoDecayLabels) : null;
        const tomatoDecayPrimary = aggregateByKey(tomatoDecayRaw, TOMATO_DECAY_PROMPTS);
        const tomatoDecayVerifier = verifierTomatoDecayRaw
          ? aggregateByKey(verifierTomatoDecayRaw, TOMATO_DECAY_PROMPTS)
          : tomatoDecayPrimary;
        const tinyRotten = tomatoDecayPrimary.find((item) => item.key === 'busuk');
        const tinyHealthy = tomatoDecayPrimary.find((item) => item.key === 'sehat');
        const clipRotten = tomatoDecayVerifier.find((item) => item.key === 'busuk');
        const clipHealthy = tomatoDecayVerifier.find((item) => item.key === 'sehat');
        const tinyDecaySignal = Boolean(tinyRotten && tinyRotten.score >= (tinyHealthy?.score || 0));
        const clipDecaySignal = Boolean(clipRotten && clipRotten.score >= (clipHealthy?.score || 0));
        const tinyDecayMargin = (tinyRotten?.score || 0) - (tinyHealthy?.score || 0);
        tomatoDecayDetected = Boolean(tomatoPixelDamage.detected ||
          (tinyDecaySignal && (!verifier || clipDecaySignal || tinyDecayMargin >= 0.08)) ||
          (verifier && clipDecaySignal && tinyDecaySignal)
        );
        tomatoDecayScore = verifier
          ? (tinyRotten?.score || 0) * 0.75 + (clipRotten?.score || 0) * 0.25
          : tinyRotten?.score || 0;
        tomatoDecayScores = {
          tinyClip: tomatoDecayPrimary,
          clip: tomatoDecayVerifier,
          detected: tomatoDecayDetected,
          pixelDamage: tomatoPixelDamage,
        };
      }
      const spoilageDetected = moldDetected || tomatoDecayDetected;
      const spoilageScore = tomatoDecayDetected
        ? Math.max(tomatoDecayScore, tomatoPixelDamage?.detected ? 0.55 : 0)
        : moldScore;

      // Tahap 2: Klasifikasi kematangan & pembusukan (multi-prompt ensemble)
      const ripenessDefs = RIPENESS_PROMPTS[topFruit.key];
      const ripenessLabels = ripenessDefs.map((p) => p.text);
      const ripenessRaw = await clf(image, ripenessLabels);
      const verifierRipenessRaw = verifier ? await verifier(image, ripenessLabels) : null;
      const ripenessPrimary = aggregateByKey(ripenessRaw, ripenessDefs);
      const ripenessVerifier = verifierRipenessRaw
        ? aggregateByKey(verifierRipenessRaw, ripenessDefs)
        : ripenessPrimary;
      const ripenessPrimaryTop = ripenessPrimary[0];
      const ripenessVerifierTop = ripenessVerifier[0];
      const ripenessAgreement = ripenessPrimaryTop?.key === ripenessVerifierTop?.key;
      const ripenessRanked = ripenessPrimary.map((item) => ({
        key: item.key,
        score:
          verifier
            ? item.score * 0.75 +
              (ripenessVerifier.find((candidate) => candidate.key === item.key)?.score || 0) * 0.25
            : item.score,
      })).sort((a, b) => b.score - a.score);
      const topRipeness = ripenessRanked[0];
      const ripenessGap = (topRipeness?.score || 0) - (ripenessRanked[1]?.score || 0);

      if (!spoilageDetected && (!topRipeness || topRipeness.score < 0.34 || ripenessGap < 0.06)) {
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
            modelScores: {
              tinyClip: ripenessPrimary,
              clip: ripenessVerifier,
              agreement: ripenessAgreement,
              verifierAvailable: Boolean(verifier),
              mold: { tinyClip: moldPrimary, clip: moldVerifier, detected: moldDetected },
              tomatoDecay: tomatoDecayScores,
            },
            modelId: MODEL_ID,
          },
        });
        return;
      }

      const finalRipenessScores = spoilageDetected
        ? ripenessRanked.map((item) => ({
            ...item,
            score: item.key === 'busuk' ? Math.max(item.score, spoilageScore) : item.score,
          })).sort((a, b) => b.score - a.score)
        : ripenessRanked;

      self.postMessage({
        id,
        type: 'classify_done',
        ok: true,
        result: {
          supported: true,
          fruitKey: topFruit.key,
          fruitScore: topFruit.score,
          fruitScores: fruitRanked,
          statusKey: spoilageDetected ? 'busuk' : topRipeness.key,
          statusScore: spoilageDetected ? Math.max(spoilageScore, 0.34) : topRipeness.score,
          ripenessScores: finalRipenessScores,
          moldDetected,
          tomatoDecayDetected,
          spoilageDetected,
          modelIds: verifier ? [MODEL_ID, VERIFIER_MODEL_ID] : [MODEL_ID],
          modelScores: {
            fruit: { tinyClip: fruitPrimary, clip: fruitVerifier, agreement: fruitAgreement },
            ripeness: {
              tinyClip: ripenessPrimary,
              clip: ripenessVerifier,
              agreement: ripenessAgreement,
              verifierAvailable: Boolean(verifier),
            },
            mold: { tinyClip: moldPrimary, clip: moldVerifier, detected: moldDetected },
            tomatoDecay: tomatoDecayScores,
          },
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
