const MAX_BODY = 8 * 1024 * 1024;
const MODEL = process.env.GEMINI_MODEL || 'gemini-3.8-flash';
const prompt = `Periksa foto satu buah. Balas HANYA JSON valid dengan format {"fruitKey":"pisang|stroberi|tomat|other","statusKey":"belum_matang|matang|busuk|unsupported","confidence":0-100,"reason":"alasan singkat bahasa Indonesia"}. Identifikasi jenis buah dari bentuk keseluruhan, jangan hanya warna. Status busuk perlu bukti visual kerusakan nyata seperti jamur berbulu (termasuk putih), bagian berlendir/kolaps, busuk cekung, atau pembusukan luas. Bercak warna, biji, pantulan, kulit pisang berbintik kecil, dan warna gelap karena bayangan bukan bukti busuk. Tomat merah yang mulus/utuh adalah matang. Jika bukti busuk tidak jelas, pilih matang atau belum_matang berdasarkan buahnya. Jika foto buram, objek kecil, atau jenisnya tidak yakin, gunakan other dan unsupported. Jangan menilai keamanan konsumsi secara pasti.`;

function send(res, status, body) {
  res.setHeader('cache-control', 'no-store');
  res.setHeader('x-content-type-options', 'nosniff');
  return res.status(status).json(body);
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return send(res, 405, { error: 'Metode tidak diizinkan.' });
  }
  if (!process.env.GEMINI_API_KEY) {
    return send(res, 503, { error: 'GEMINI_API_KEY belum dipasang di server.' });
  }

  try {
    let body = req.body;
    if (typeof body === 'string') body = JSON.parse(body);
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return send(res, 400, { error: 'Data permintaan tidak valid.' });
    }
    const { imageDataUrl } = body;
    if (typeof imageDataUrl === 'string' && imageDataUrl.length > MAX_BODY) {
      return send(res, 413, { error: 'Ukuran foto melebihi batas 8 MB.' });
    }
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
    const status = error.name === 'TimeoutError' ? 504 : 500;
    return send(res, status, { error: status === 504 ? 'Waktu analisis Gemini habis.' : 'Permintaan gagal.' });
  }
}
