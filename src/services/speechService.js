/**
 * speechService.js
 * Layanan narasi suara otomatis Bahasa Indonesia (Web Speech API)
 * serta umpan balik getaran (Haptic Feedback) dengan fallback aman.
 */

let cachedIndonesianVoice = null;
let voicesReady = false;

export function isSpeechSupported() {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.SpeechSynthesisUtterance === 'function'
  );
}

function selectIndonesianVoice() {
  if (!isSpeechSupported()) return null;
  const voices = window.speechSynthesis.getVoices() || [];
  if (!voices.length) return null;

  // Prioritaskan suara exact id-ID (Google / Microsoft / Damayanti / dll)
  const exact = voices.find((v) => v.lang && v.lang.toLowerCase() === 'id-id');
  if (exact) return exact;

  // Fallback ke awalan "id" atau nama berisi Indonesia
  const partial = voices.find(
    (v) =>
      (v.lang && v.lang.toLowerCase().startsWith('id')) ||
      (v.name && /indonesia|indonesian|bahasa/i.test(v.name))
  );
  return partial || null;
}

export function initSpeechVoices(onVoicesLoaded) {
  if (!isSpeechSupported()) return () => {};

  const refresh = () => {
    cachedIndonesianVoice = selectIndonesianVoice();
    voicesReady = true;
    if (typeof onVoicesLoaded === 'function') {
      onVoicesLoaded({
        supported: true,
        hasIndonesianVoice: Boolean(cachedIndonesianVoice),
        voiceName: cachedIndonesianVoice?.name || null,
      });
    }
  };

  refresh();
  const synth = window.speechSynthesis;
  if ('onvoiceschanged' in synth) {
    synth.addEventListener('voiceschanged', refresh);
    return () => synth.removeEventListener('voiceschanged', refresh);
  }
  return () => {};
}

export function stopSpeaking() {
  if (!isSpeechSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Abaikan error browser yang membatasi cancel()
  }
}

export function isSpeaking() {
  if (!isSpeechSupported()) return false;
  try {
    return window.speechSynthesis.speaking;
  } catch {
    return false;
  }
}

/**
 * Mengucapkan teks dalam Bahasa Indonesia.
 * Tidak pernah melempar exception jika browser tidak mendukung atau memblokir autoplay.
 */
export function speakIndonesian(
  text,
  { rate = 0.96, pitch = 1.0, volume = 1.0, onStart, onEnd, onError } = {}
) {
  if (!text || !isSpeechSupported()) {
    onError?.({ reason: 'unsupported' });
    return false;
  }

  try {
    const synth = window.speechSynthesis;
    synth.cancel();

    const utterance = new window.SpeechSynthesisUtterance(text);
    utterance.lang = 'id-ID';
    utterance.rate = rate;
    utterance.pitch = pitch;
    utterance.volume = volume;

    if (!voicesReady || !cachedIndonesianVoice) {
      cachedIndonesianVoice = selectIndonesianVoice();
    }
    if (cachedIndonesianVoice) {
      utterance.voice = cachedIndonesianVoice;
    }

    utterance.onstart = () => onStart?.();
    utterance.onend = () => onEnd?.();
    utterance.onerror = (event) => {
      // Abaikan "interrupted"/"canceled" karena normal saat memutus narasi lama
      if (event?.error === 'interrupted' || event?.error === 'canceled') {
        onEnd?.();
        return;
      }
      onError?.({ reason: event?.error || 'speech-error' });
    };

    synth.speak(utterance);
    return true;
  } catch {
    onError?.({ reason: 'exception' });
    return false;
  }
}

/**
 * Umpan balik getaran singkat untuk perangkat mobile yang mendukung Vibration API.
 */
export function triggerHaptic(pattern = [60, 40, 80]) {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern);
      return true;
    }
  } catch {
    // Tidak mendukung atau diblokir kebijakan perangkat
  }
  return false;
}
