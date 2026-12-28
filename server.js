import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';

// Read .env without a third-party dependency. A real hosting environment can
// provide GEMINI_API_KEY directly and takes precedence over this file.
if (existsSync('.env')) {
  for (const line of readFileSync('.env', 'utf8').split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z_][A-Z0-9_]*)\s*=\s*(.*?)\s*$/);
    if (match && process.env[match[1]] === undefined) {
      process.env[match[1]] = match[2].replace(/^(['"])(.*)\1$/, '$2');
    }
  }
}

const PORT = Number(process.env.PORT || 8787);
const MODEL = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
const MAX_BODY = 8 * 1024 * 1024;
const prompt = `Periksa foto satu buah. Balas HANYA JSON valid dengan format {"fruitKey":"pisang|stroberi|tomat|other","statusKey":"belum_matang|matang|busuk|unsupported","confidence":0-100,"reason":"alasan singkat bahasa Indonesia"}. Identifikasi jenis buah dari bentuk keseluruhan, jangan hanya warna. Status busuk perlu bukti visual kerusakan nyata seperti jamur berbulu (termasuk putih), bagian berlendir/kolaps, busuk cekung, atau pembusukan luas. Bercak warna, biji, pantulan, kulit pisang berbintik kecil, dan warna gelap karena bayangan bukan bukti busuk. Tomat merah yang mulus/utuh adalah matang. Jika bukti busuk tidak jelas, pilih matang atau belum_matang berdasarkan buahnya. Jika foto buram, objek kecil, atau jenisnya tidak yakin, gunakan other dan unsupported. Jangan menilai keamanan konsumsi secara pasti.`;

function send(res, status, body) {
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
  });
  res.end(JSON.stringify(body));
}

async function readBody(req) {
  let size = 0;
  const chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY) throw Object.assign(new Error('Ukuran foto melebihi batas 8 MB.'), { status: 413 });
    chunks.push(chunk);
  }
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')); }
  catch { throw Object.assign(new Error('Data permintaan tidak valid.'), { status: 400 }); }
}

createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  if (req.method === 'GET' && url.pathname === '/api/status') {
    return send(res, 200, { geminiConfigured: Boolean(process.env.GEMINI_API_KEY), model: MODEL });
  }
  if (req.method !== 'POST' || url.pathname !== '/api/gemini/detect') {
    return send(res, 404, { error: 'Endpoint tidak ditemukan.' });
  }
  if (!process.env.GEMINI_API_KEY) {
    return send(res, 503, { error: 'GEMINI_API_KEY belum dipasang di server.' });
  }

  try {
    const { imageDataUrl } = await readBody(req);
    const match = typeof imageDataUrl === 'string' && imageDataUrl.match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+=*)$/);
    if (!match) return send(res, 400, { error: 'Foto harus berupa JPEG, PNG, atau WEBP.' });

    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(MODEL)}:generateContent`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }, { inline_data: { mime_type: match[1], data: match[2] } }] }],
        generationConfig: { responseMimeType: 'application/json', temperature: 0, maxOutputTokens: 180 },
      }),
      signal: AbortSignal.timeout(45000),
    });
    if (!response.ok) {
      const status = response.status;
      console.error(`[Gemini] request failed with HTTP ${status}`);
      return send(res, 502, { error: status === 429 ? 'Batas permintaan Gemini tercapai.' : 'Gemini gagal menganalisis foto.' });
    }
    const payload = await response.json();
    const raw = payload.candidates?.[0]?.content?.parts?.map((part) => part.text || '').join('') || '';
    let prediction;
    try { prediction = JSON.parse(raw); }
    catch { return send(res, 502, { error: 'Gemini mengirim hasil yang tidak terbaca.' }); }

    const fruitKeys = ['pisang', 'stroberi', 'tomat', 'other'];
    const statusKeys = ['belum_matang', 'matang', 'busuk', 'unsupported'];
    if (!fruitKeys.includes(prediction.fruitKey) || !statusKeys.includes(prediction.statusKey)) {
      return send(res, 502, { error: 'Format hasil Gemini tidak valid.' });
    }
    return send(res, 200, {
      fruitKey: prediction.fruitKey,
      statusKey: prediction.statusKey,
      confidence: Math.max(0, Math.min(99, Math.round(Number(prediction.confidence) || 0))),
      reason: String(prediction.reason || '').slice(0, 240),
      model: payload.modelVersion || MODEL,
    });
  } catch (error) {
    const status = error.status || (error.name === 'TimeoutError' ? 504 : 500);
    return send(res, status, { error: status === 504 ? 'Waktu analisis Gemini habis.' : (error.message || 'Permintaan gagal.') });
  }
}).listen(PORT, '127.0.0.1', () => {
  console.log(`FruitCheck API listening on http://127.0.0.1:${PORT}`);
});
