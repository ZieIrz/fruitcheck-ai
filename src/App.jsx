import React, { useCallback, useEffect, useRef, useState } from 'react';
import Header from './components/Header';
import HeroSection from './components/HeroSection';
import ScannerWorkspace from './components/ScannerWorkspace';
import DemoGallery from './components/DemoGallery';
import ResultPanel from './components/ResultPanel';
import HistorySection from './components/HistorySection';
import GuideSection from './components/GuideSection';
import { detectFruit, getAIStatus, preloadAIModel, subscribeAIStatus } from './services/fruitDetector';
import {
  initSpeechVoices,
  isSpeechSupported,
  speakIndonesian,
  stopSpeaking,
  triggerHaptic,
} from './services/speechService';
import {
  clearHistory,
  deleteHistoryItem,
  loadHistory,
  saveHistoryItem,
} from './services/historyStorage';

const PREFS_KEY = 'fruitcheck_ai_prefs_v1';

function loadPrefs() {
  try {
    const raw = window.localStorage.getItem(PREFS_KEY);
    if (!raw) return { autoVoice: true, highContrast: false };
    const parsed = JSON.parse(raw);
    return {
      autoVoice: typeof parsed.autoVoice === 'boolean' ? parsed.autoVoice : true,
      highContrast: typeof parsed.highContrast === 'boolean' ? parsed.highContrast : false,
    };
  } catch {
    return { autoVoice: true, highContrast: false };
  }
}

export default function App() {
  const initialPrefs = loadPrefs();
  const [autoVoice, setAutoVoice] = useState(initialPrefs.autoVoice);
  const [highContrast, setHighContrast] = useState(initialPrefs.highContrast);
  const [speechSupported, setSpeechSupported] = useState(() => isSpeechSupported());
  const [speechNotice, setSpeechNotice] = useState('');
  const [isSpeaking, setIsSpeaking] = useState(false);

  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraLoading, setCameraLoading] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [facingMode, setFacingMode] = useState('environment');

  const [isScanning, setIsScanning] = useState(false);
  const [scanMessage, setScanMessage] = useState('Menyiapkan pemindaian...');
  const [activeDemoId, setActiveDemoId] = useState(null);
  const [result, setResult] = useState(null);
  const [history, setHistory] = useState(() => loadHistory());
  const [aiStatus, setAiStatus] = useState(() => getAIStatus());

  useEffect(() => subscribeAIStatus(setAiStatus), []);

  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const fileInputRef = useRef(null);
  const resultHeadingRef = useRef(null);
  const greetedRef = useRef(false);

  // Persist accessibility preferences
  useEffect(() => {
    try {
      window.localStorage.setItem(
        PREFS_KEY,
        JSON.stringify({ autoVoice, highContrast })
      );
    } catch {
      // Abaikan jika penyimpanan diblokir
    }
  }, [autoVoice, highContrast]);

  // Apply high-contrast class to <html>
  useEffect(() => {
    document.documentElement.classList.toggle('high-contrast', highContrast);
  }, [highContrast]);

  // Initialize Web Speech voices and safe fallback message
  useEffect(() => {
    const supported = isSpeechSupported();
    setSpeechSupported(supported);
    if (!supported) {
      setSpeechNotice(
        'Browser Anda tidak mendukung fitur suara SpeechSynthesis. Hasil deteksi tetap ditampilkan lengkap dalam teks dan warna kontras tinggi.'
      );
      return undefined;
    }

    const cleanup = initSpeechVoices(({ hasIndonesianVoice }) => {
      if (!hasIndonesianVoice) {
        setSpeechNotice(
          'Suara Bahasa Indonesia lokal belum terdeteksi; browser akan memakai suara default terdekat.'
        );
      } else {
        setSpeechNotice('');
      }
    });

    return () => {
      cleanup();
      stopSpeaking();
    };
  }, []);

  // Reusable voice helper respecting Auto-Suara toggle for automatic cues
  const speakText = useCallback(
    (text, { force = false } = {}) => {
      if (!text) return;
      if (!force && !autoVoice) return;
      if (!isSpeechSupported()) {
        setSpeechNotice(
          'Browser ini tidak mendukung pemutaran suara otomatis. Silakan baca teks hasil deteksi atau gunakan screen reader.'
        );
        return;
      }

      speakIndonesian(text, {
        onStart: () => setIsSpeaking(true),
        onEnd: () => setIsSpeaking(false),
        onError: ({ reason }) => {
          setIsSpeaking(false);
          if (reason === 'not-allowed') {
            setSpeechNotice(
              'Autoplay suara diblokir browser. Tekan tombol Putar Ulang Suara atau pintasan R.'
            );
          } else if (reason === 'unsupported') {
            setSpeechNotice(
              'Browser Anda belum mendukung fitur suara SpeechSynthesis.'
            );
          }
        },
      });
    },
    [autoVoice]
  );

  // Welcome announcement on first load (gracefully falls back if browser blocks autoplay)
  useEffect(() => {
    if (greetedRef.current) return;
    greetedRef.current = true;
    if (autoVoice && isSpeechSupported()) {
      const timer = setTimeout(() => {
        speakText(
          'Selamat datang di FruitCheck AI. Tekan C untuk membuka kamera, U untuk mengunggah foto, atau pilih contoh buah di mode uji coba cepat.'
        );
      }, 650);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [autoVoice, speakText]);

  // Stop media stream cleanly
  const stopCameraTracks = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  // Cleanup camera on unmount
  useEffect(() => stopCameraTracks, [stopCameraTracks]);

  const openCamera = useCallback(
    async (requestedFacing = facingMode) => {
      setCameraError('');
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        const msg =
          'Akses kamera tidak didukung pada browser atau koneksi ini. Gunakan fitur Unggah Foto atau Mode Uji Coba Cepat.';
        setCameraError(msg);
        speakText(msg);
        return;
      }

      setCameraLoading(true);
      stopCameraTracks();

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: requestedFacing },
            width: { ideal: 1280 },
            height: { ideal: 960 },
          },
          audio: false,
        });

        streamRef.current = stream;
        setFacingMode(requestedFacing);
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
        setCameraOpen(true);
        document.getElementById('scanner-workspace')?.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        });
        speakText(
          'Kamera aktif. Arahkan buah ke tengah bingkai, lalu tekan Spasi atau Enter untuk mengambil foto.'
        );
      } catch (err) {
        let msg =
          'Tidak dapat membuka kamera. Pastikan izin kamera sudah diberikan di pengaturan browser Anda.';
        if (err?.name === 'NotFoundError' || err?.name === 'DevicesNotFoundError') {
          msg =
            'Perangkat kamera tidak ditemukan. Silakan gunakan tombol Unggah Foto atau Mode Uji Coba Cepat.';
        } else if (err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError') {
          msg =
            'Izin kamera ditolak. Aktifkan izin kamera pada browser Anda atau unggah foto buah secara langsung.';
        }
        setCameraError(msg);
        setCameraOpen(false);
        speakText(msg);
      } finally {
        setCameraLoading(false);
      }
    },
    [facingMode, speakText, stopCameraTracks]
  );

  const closeCamera = useCallback(() => {
    stopCameraTracks();
    setCameraOpen(false);
    speakText('Kamera ditutup.');
  }, [speakText, stopCameraTracks]);

  const toggleCamera = useCallback(() => {
    if (cameraOpen) closeCamera();
    else openCamera(facingMode);
  }, [cameraOpen, closeCamera, facingMode, openCamera]);

  const flipCamera = useCallback(() => {
    const nextFacing = facingMode === 'environment' ? 'user' : 'environment';
    openCamera(nextFacing);
  }, [facingMode, openCamera]);

  const triggerUpload = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  // Core detection runner shared by camera, upload, and demo
  const runDetection = useCallback(
    async (input, options = {}) => {
      if (isScanning) return;

      setIsScanning(true);
      setScanMessage('Menganalisis warna kulit dan kondisi permukaan buah...');
      speakText('Sedang menganalisis foto buah, mohon tunggu sebentar.');

      try {
        const detection = await detectFruit(input, {
          ...options,
          onProgressMessage: (msg) => setScanMessage(msg),
        });
        setResult(detection);
        if (detection.supported !== false) {
          const updatedHistory = saveHistoryItem(detection);
          setHistory(updatedHistory);
        }
        triggerHaptic([60, 40, 90]);

        document.title = `${detection.fruitName} — ${detection.statusLabel} | FruitCheck AI`;

        // Scroll & move focus gently so both visual & screen-reader users see the result
        setTimeout(() => {
          document.getElementById('detection-result')?.scrollIntoView({
            behavior: 'smooth',
            block: 'start',
          });
          resultHeadingRef.current?.focus({ preventScroll: true });
        }, 120);

        // Automatic Indonesian voice narration
        speakText(detection.voiceText);
      } catch (err) {
        const fallbackMsg =
          err?.message || 'Gagal menganalisis gambar. Silakan coba foto lain yang lebih jelas.';
        setCameraError(fallbackMsg);
        speakText(fallbackMsg);
      } finally {
        setIsScanning(false);
      }
    },
    [isScanning, speakText]
  );

  const captureFromCamera = useCallback(() => {
    if (!cameraOpen || !videoRef.current || isScanning) return;
    const video = videoRef.current;
    if (!video.videoWidth || !video.videoHeight) {
      speakText('Kamera masih memuat gambar, tunggu sebentar lalu coba lagi.');
      return;
    }

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
    setActiveDemoId(null);
    runDetection(dataUrl, { source: 'camera', scanDurationMs: 1200 });
  }, [cameraOpen, isScanning, runDetection, speakText]);

  const handleFileSelected = useCallback(
    (file) => {
      setActiveDemoId(null);
      runDetection(file, {
        source: 'upload',
        fileName: file.name,
        scanDurationMs: 1150,
      });
    },
    [runDetection]
  );

  const handleSelectDemo = useCallback(
    (sample) => {
      setActiveDemoId(sample.id);
      runDetection(sample.imageUrl, {
        source: 'demo',
        fileName: sample.title,
      });
    },
    [runDetection]
  );

  const handlePreloadAI = useCallback(() => {
    speakText('Sedang memuat dua model AI vision untuk membandingkan hasil deteksi.');
    preloadAIModel().then((ok) => {
      if (ok) speakText('Model AI sudah siap digunakan.');
    });
  }, [speakText]);

  const handleToggleAutoVoice = useCallback(() => {
    setAutoVoice((prev) => {
      const next = !prev;
      if (!next) {
        stopSpeaking();
        setIsSpeaking(false);
      } else if (isSpeechSupported()) {
        speakIndonesian('Auto suara diaktifkan.', {
          onStart: () => setIsSpeaking(true),
          onEnd: () => setIsSpeaking(false),
        });
      }
      return next;
    });
  }, []);

  const handleToggleHighContrast = useCallback(() => {
    setHighContrast((prev) => {
      const next = !prev;
      speakText(
        next ? 'Mode kontras tinggi diaktifkan.' : 'Mode kontras tinggi dinonaktifkan.'
      );
      return next;
    });
  }, [speakText]);

  const handleReplayVoice = useCallback(() => {
    if (result?.voiceText) {
      speakText(result.voiceText, { force: true });
    }
  }, [result, speakText]);

  const handleStopVoice = useCallback(() => {
    stopSpeaking();
    setIsSpeaking(false);
  }, []);

  const handlePlayHistoryItem = useCallback(
    (item) => {
      if (item?.voiceText) {
        speakText(item.voiceText, { force: true });
      }
    },
    [speakText]
  );

  const handleDeleteHistoryItem = useCallback((id) => {
    setHistory(deleteHistoryItem(id));
  }, []);

  const handleClearHistory = useCallback(() => {
    setHistory(clearHistory());
    speakText('Semua riwayat deteksi lokal telah dihapus.');
  }, [speakText]);

  // Global keyboard shortcuts (never hijack native buttons/inputs/links!)
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = (e.target?.tagName || '').toLowerCase();
      const isEditable =
        tag === 'input' ||
        tag === 'textarea' ||
        tag === 'select' ||
        Boolean(e.target?.isContentEditable);
      if (isEditable) return;

      const key = e.key.toLowerCase();

      if (key === 'c') {
        e.preventDefault();
        toggleCamera();
        return;
      }
      if (key === 'u') {
        e.preventDefault();
        triggerUpload();
        return;
      }
      if (key === 'r') {
        if (result?.voiceText) {
          e.preventDefault();
          handleReplayVoice();
        }
        return;
      }

      // Space or Enter: only trigger scan when focus is NOT on a native interactive element
      const isInteractive = tag === 'button' || tag === 'a' || tag === 'summary';
      if (!isInteractive && (e.key === ' ' || e.key === 'Enter')) {
        e.preventDefault();
        if (cameraOpen) {
          captureFromCamera();
        } else {
          openCamera(facingMode);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    cameraOpen,
    captureFromCamera,
    facingMode,
    handleReplayVoice,
    openCamera,
    result,
    toggleCamera,
    triggerUpload,
  ]);

  return (
    <div className="flex min-h-svh flex-col">
      <section
        aria-label="Informasi penyusun dan dosen pengampu"
        className="border-b px-4 py-4 text-center sm:py-5"
        style={{
          borderColor: 'var(--border-soft)',
          backgroundColor: 'var(--bg-surface)',
          color: 'var(--text-secondary)',
        }}
      >
        <div className="mx-auto max-w-5xl space-y-1 text-xs leading-relaxed sm:text-sm">
          <p className="font-extrabold tracking-wide" style={{ color: 'var(--text-primary)' }}>
            Created by LULU NURNABILA
          </p>
          <p>KELAS 3ELB · PRODI D4 TEKNIK ELEKTRO · POLITEKNIK NEGERI SRIWIJAYA</p>
          <p>
            <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>
              Dosen Pengampu:
            </span>{' '}
            Dr. Nyayu Latifah Husni, S.T., M.T.
          </p>
          <p>PROGRAM STUDI DIV TEKNIK ELEKTRO · JURUSAN TEKNIK ELEKTRO</p>
          <p>POLITEKNIK NEGERI SRIWIJAYA · 2026</p>
        </div>
      </section>

      <Header
        autoVoice={autoVoice}
        onToggleAutoVoice={handleToggleAutoVoice}
        highContrast={highContrast}
        onToggleHighContrast={handleToggleHighContrast}
        speechSupported={speechSupported}
        isSpeaking={isSpeaking}
      />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-14 sm:px-6 lg:px-8">
        <HeroSection
          onOpenCamera={toggleCamera}
          onTriggerUpload={triggerUpload}
          cameraOpen={cameraOpen}
          autoVoice={autoVoice}
        />

        <ScannerWorkspace
          cameraOpen={cameraOpen}
          cameraLoading={cameraLoading}
          cameraError={cameraError}
          videoRef={videoRef}
          onOpenCamera={() => openCamera(facingMode)}
          onCloseCamera={closeCamera}
          onCapturePhoto={captureFromCamera}
          onFlipCamera={flipCamera}
          facingMode={facingMode}
          onFileSelected={handleFileSelected}
          isScanning={isScanning}
          scanMessage={scanMessage}
          fileInputRef={fileInputRef}
          onTriggerUpload={triggerUpload}
          aiStatus={aiStatus}
          onPreloadAI={handlePreloadAI}
        />

        <ResultPanel
          result={result}
          isSpeaking={isSpeaking}
          speechSupported={speechSupported}
          speechNotice={speechNotice}
          onReplayVoice={handleReplayVoice}
          onStopVoice={handleStopVoice}
          resultHeadingRef={resultHeadingRef}
        />

        <DemoGallery
          onSelectDemo={handleSelectDemo}
          activeDemoId={activeDemoId}
          isScanning={isScanning}
        />

        <HistorySection
          items={history}
          onPlayItem={handlePlayHistoryItem}
          onDeleteItem={handleDeleteHistoryItem}
          onClearAll={handleClearHistory}
          speechSupported={speechSupported}
        />

        <GuideSection />
      </main>

      <footer
        className="border-t py-6"
        style={{
          borderColor: 'var(--border-soft)',
          backgroundColor: 'var(--bg-surface)',
        }}
      >
        <div className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-2 px-4 text-center text-xs sm:flex-row sm:px-6 sm:text-left sm:text-sm lg:px-8">
          <p className="font-bold" style={{ color: 'var(--text-primary)' }}>
            FruitCheck AI — Deteksi Kematangan Buah Inklusif
          </p>
          <p style={{ color: 'var(--text-muted)' }}>
            Pisang · Stroberi · Tomat · Narasi Suara Bahasa Indonesia (Web Speech API)
          </p>
        </div>
      </footer>
    </div>
  );
}
