const MAX_BODY = 8 * 1024 * 1024;
const MODEL = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
const FALLBACK_MODEL = 'gemini-3.6-flash';
const prompt = `Periksa kondisi satu buah pada foto. Balas HANYA JSON valid dengan format {"fruitKey":"pisang|stroberi|tomat|other","statusKey":"belum_matang|matang|busuk|unsupported","confidence":0-100,"reason":"alasan singkat bahasa Indonesia"}. Kenali buah dari bentuknya, bukan hanya warna.

Aturan tomat: klasifikasikan BUSUK bila tampak salah satu tanda kuat berikut: jamur berbulu putih/abu/hijau yang menempel pada kulit; bercak cokelat atau hitam yang cekung, basah, melunak, atau meluas; kulit keriput/kolaps pada area rusak; atau daging yang tampak hancur/bocor. Tanda busuk tetap berlaku meski sebagian tomat masih merah atau hijau. Jangan menyebut tomat busuk hanya karena warna kulit tidak rata, ada bercak kecil kering, pantulan cahaya, bayangan, atau kelopak/tangkai hijau. Tomat yang hijau merata dan utuh biasanya belum matang; tomat merah yang utuh dan tidak rusak biasanya matang.

Untuk buah lain, busuk memerlukan jamur yang tampak, bagian lembek/kolaps, atau pembusukan luas. Bintik kecil alami pada pisang dan biji stroberi bukan tanda busuk. Jika kondisi foto terlalu buram untuk memastikan, pilih status yang paling mungkin dan turunkan confidence; gunakan other/unsupported hanya jika jenis buahnya tidak jelas. Jangan menilai keamanan konsumsi secara pasti.`;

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

    const requestBody = JSON.stringify({
      contents: [{ parts: [{ text: prompt }, { inline_data: { mime_type: match[1], data: match[2] } }] }],
      generationConfig: {
        responseMimeType: 'application/json',
        temperature: 0,
        maxOutputTokens: 180,
        thinkingConfig: { thinkingLevel: MODEL === 'gemini-3.5-flash-lite' ? 'MINIMAL' : 'LOW' },
      },
    });
    let response;
    let requestModel = MODEL;
    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(requestModel)}:generateContent`, {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
          body: requestBody,
          signal: AbortSignal.timeout(20000),
        });
      } catch (error) {
        if (attempt === 0 && error.name === 'TimeoutError') {
          await new Promise((resolve) => setTimeout(resolve, 700));
          continue;
        }
        throw error;
      }
      if (attempt === 0 && response.status === 503) {
        await response.text();
        await new Promise((resolve) => setTimeout(resolve, 700));
        requestModel = MODEL === FALLBACK_MODEL ? 'gemini-3.5-flash-lite' : FALLBACK_MODEL;
        continue;
      }
      break;
    }
    if (!response.ok) {
      const status = response.status;
      console.error(`[Gemini] request failed with HTTP ${status}`);
      return send(res, 502, {
        error: status === 429
          ? 'Batas permintaan Gemini tercapai.'
          : status === 503
            ? 'Layanan Gemini sedang sibuk. Coba lagi sebentar lagi.'
            : 'Gemini gagal menganalisis foto.',
      });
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
      model: payload.modelVersion || requestModel,
    });
  } catch (error) {
    const status = error.name === 'TimeoutError' ? 504 : 500;
    return send(res, status, { error: status === 504 ? 'Waktu analisis Gemini habis.' : 'Permintaan gagal.' });
  }
}
