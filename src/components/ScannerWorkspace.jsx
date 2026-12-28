import React, { useRef, useState } from 'react';
import {
  Camera,
  CameraOff,
  Upload,
  Aperture,
  RefreshCw,
  AlertCircle,
  Image as ImageIcon,
  ScanLine,
  Cpu,
  CheckCircle2,
  Download,
} from 'lucide-react';

export default function ScannerWorkspace({
  cameraOpen,
  cameraLoading,
  cameraError,
  videoRef,
  onOpenCamera,
  onCloseCamera,
  onCapturePhoto,
  onFlipCamera,
  facingMode,
  onFileSelected,
  isScanning,
  scanMessage,
  fileInputRef,
  onTriggerUpload,
  aiStatus,
  onPreloadAI,
}) {
  const [isDragging, setIsDragging] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const dropZoneRef = useRef(null);

  const validateAndPassFile = (file) => {
    setUploadError('');
    if (!file) return;
    const validTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      setUploadError('Format file belum didukung. Gunakan foto JPG, PNG, atau WEBP.');
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setUploadError('Ukuran foto terlalu besar. Maksimal 15 MB agar pemrosesan tetap cepat.');
      return;
    }
    onFileSelected(file);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    if (!dropZoneRef.current?.contains(e.relatedTarget)) {
      setIsDragging(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer?.files?.[0];
    validateAndPassFile(file);
  };

  const handleInputChange = (e) => {
    const file = e.target.files?.[0];
    validateAndPassFile(file);
    // Reset agar file yang sama bisa dipilih ulang
    e.target.value = '';
  };

  return (
    <section
      id="scanner-workspace"
      aria-labelledby="scanner-heading"
      className="py-4 sm:py-6"
    >
      <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2
            id="scanner-heading"
            className="text-2xl font-extrabold tracking-tight sm:text-3xl"
            style={{ color: 'var(--text-primary)' }}
          >
            Area Pemindaian
          </h2>
          <p className="mt-1 text-sm sm:text-base" style={{ color: 'var(--text-secondary)' }}>
            Gunakan kamera langsung atau seret dan lepas foto buah untuk mulai analisis.
          </p>
        </div>
      </div>

      {/* Real AI Vision Model Status Strip */}
      {aiStatus && (
        <div className="bento-subtle mb-5 flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-3">
            <span
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
              style={{
                backgroundColor:
                  aiStatus.state === 'ready' ? 'var(--status-ripe-bg)' : 'var(--accent-soft-bg)',
                color:
                  aiStatus.state === 'ready' ? 'var(--status-ripe-fg)' : 'var(--accent-soft-fg)',
              }}
            >
              {aiStatus.state === 'ready' ? (
                <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Cpu className="h-5 w-5" aria-hidden="true" />
              )}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-extrabold" style={{ color: 'var(--text-primary)' }}>
                Mesin AI: {aiStatus.modelName}
              </p>
              <p className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                {aiStatus.message}
              </p>
              {aiStatus.state === 'downloading' && (
                <div className="mt-2 h-2 w-full max-w-xs overflow-hidden rounded-full bg-black/10">
                  <div
                    className="h-full rounded-full transition-all duration-200"
                    style={{
                      width: `${Math.max(4, aiStatus.progress)}%`,
                      backgroundColor: 'var(--accent-primary)',
                    }}
                  />
                </div>
              )}
            </div>
          </div>

          {aiStatus.state === 'idle' && (
            <button
              type="button"
              onClick={onPreloadAI}
              className="btn-secondary inline-flex min-h-[52px] shrink-0 cursor-pointer items-center justify-center gap-2 px-4 text-xs font-bold sm:text-sm"
            >
              <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Muat Model AI (~82 MB)</span>
            </button>
          )}
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-12">
        {/* Camera card */}
        <div className="bento-card relative flex flex-col justify-between overflow-hidden p-5 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span
                className="flex h-10 w-10 items-center justify-center rounded-xl"
                style={{
                  backgroundColor: 'var(--accent-soft-bg)',
                  color: 'var(--accent-soft-fg)',
                }}
              >
                <Camera className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h3 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
                  Kamera Langsung
                </h3>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  {cameraOpen
                    ? `Aktif (${facingMode === 'environment' ? 'Kamera Belakang' : 'Kamera Depan'})`
                    : 'Tekan C untuk membuka kamera'}
                </p>
              </div>
            </div>

            {cameraOpen && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onFlipCamera}
                  className="btn-secondary inline-flex min-h-[52px] min-w-[52px] cursor-pointer items-center justify-center px-3 text-xs sm:px-3.5"
                  aria-label="Ganti kamera depan atau belakang"
                >
                  <RefreshCw className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="ml-1.5 hidden sm:inline">Putar</span>
                </button>
                <button
                  type="button"
                  onClick={onCloseCamera}
                  className="btn-secondary inline-flex min-h-[52px] cursor-pointer items-center justify-center px-3.5 text-xs"
                  aria-label="Tutup kamera"
                >
                  <CameraOff className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="ml-1.5">Tutup</span>
                </button>
              </div>
            )}
          </div>

          {/* Camera viewport */}
          <div
            className="relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-2xl"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              border: 'var(--border-width) solid var(--border-soft)',
            }}
          >
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className={`h-full w-full object-cover ${cameraOpen ? 'block' : 'hidden'}`}
              aria-label="Pratinjau kamera langsung untuk memindai buah"
            />

            {!cameraOpen && !isScanning && (
              <div className="flex max-w-sm flex-col items-center px-6 py-8 text-center">
                <span
                  className="mb-3 flex h-16 w-16 items-center justify-center rounded-3xl"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    color: 'var(--accent-soft-fg)',
                    border: 'var(--border-width) solid var(--border-soft)',
                  }}
                >
                  <ScanLine className="h-8 w-8" aria-hidden="true" />
                </span>
                <p className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
                  Kamera belum aktif
                </p>
                <p className="mt-1.5 text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  Arahkan buah tepat di tengah bingkai dengan cahaya cukup agar warna dan kematangan
                  terbaca jelas.
                </p>
              </div>
            )}

            {/* Reticle framing guides when camera is open */}
            {cameraOpen && !isScanning && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-6">
                <div className="relative h-full w-full max-w-[300px] max-h-[300px] rounded-3xl border-2 border-dashed border-white/80 shadow-[0_0_0_9999px_rgba(42,18,32,0.28)]">
                  <span className="absolute -top-0.5 -left-0.5 h-8 w-8 rounded-tl-2xl border-t-4 border-l-4 border-pink-300" />
                  <span className="absolute -top-0.5 -right-0.5 h-8 w-8 rounded-tr-2xl border-t-4 border-r-4 border-pink-300" />
                  <span className="absolute -bottom-0.5 -left-0.5 h-8 w-8 rounded-bl-2xl border-b-4 border-l-4 border-pink-300" />
                  <span className="absolute -bottom-0.5 -right-0.5 h-8 w-8 rounded-br-2xl border-b-4 border-r-4 border-pink-300" />
                </div>
                <span className="sr-only">
                  Posisikan buah di tengah layar, lalu tekan Spasi atau Enter untuk mengambil foto.
                </span>
              </div>
            )}

            {/* Laser scanning overlay while analyzing */}
            {isScanning && (
              <div
                className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-4 bg-rose-950/78 p-6 text-center text-white backdrop-blur-[2px]"
                role="status"
                aria-live="polite"
              >
                <div
                  className="animate-scan-laser pointer-events-none absolute right-4 left-4 h-1 rounded-full bg-pink-300 shadow-[0_0_20px_rgba(249,168,212,0.95)]"
                  aria-hidden="true"
                />
                <div className="relative flex h-20 w-20 items-center justify-center">
                  <span className="animate-scan-ring absolute inset-0 rounded-full border-2 border-pink-300" />
                  <span className="flex h-14 w-14 items-center justify-center rounded-full bg-pink-500/30">
                    <ScanLine className="h-7 w-7 text-pink-100" aria-hidden="true" />
                  </span>
                </div>
                <div>
                  <p className="text-lg font-extrabold tracking-tight">Menganalisis Buah...</p>
                  <p className="mt-1 text-sm text-pink-100">{scanMessage}</p>
                </div>
                <progress className="h-2 w-48 overflow-hidden rounded-full accent-pink-400" aria-label="Progres analisis buah" />
              </div>
            )}
          </div>

          {cameraError && (
            <div
              role="alert"
              className="mt-3 flex items-start gap-2.5 rounded-xl p-3.5 text-sm font-medium"
              style={{
                backgroundColor: 'var(--status-rotten-bg)',
                color: 'var(--status-rotten-fg)',
                border: '1.5px solid var(--status-rotten-border)',
              }}
            >
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
              <p>{cameraError}</p>
            </div>
          )}

          {/* Camera primary action button */}
          <div className="mt-4">
            {cameraOpen ? (
              <button
                type="button"
                onClick={onCapturePhoto}
                disabled={isScanning}
                className="btn-primary inline-flex min-h-[58px] w-full cursor-pointer items-center justify-center gap-2.5 px-6 text-base disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Aperture className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span>Ambil Foto & Deteksi</span>
                <kbd
                  className="ml-1 hidden rounded-md bg-white/20 px-2 py-0.5 text-xs font-bold sm:inline-block"
                  aria-hidden="true"
                >
                  Spasi
                </kbd>
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenCamera}
                disabled={cameraLoading || isScanning}
                className="btn-primary inline-flex min-h-[58px] w-full cursor-pointer items-center justify-center gap-2.5 px-6 text-base disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Camera className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span>{cameraLoading ? 'Membuka Kamera...' : 'Aktifkan Kamera'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Drag & drop upload card */}
        <div className="bento-card flex flex-col justify-between p-5 lg:col-span-5">
          <div className="mb-4 flex items-center gap-2.5">
            <span
              className="flex h-10 w-10 items-center justify-center rounded-xl"
              style={{
                backgroundColor: 'var(--accent-soft-bg)',
                color: 'var(--accent-soft-fg)',
              }}
            >
              <ImageIcon className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h3 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
                Unggah dari Perangkat
              </h3>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                Mendukung JPG, PNG, dan WEBP (maks. 15 MB)
              </p>
            </div>
          </div>

          <input
            ref={fileInputRef}
            id="fruit-file-input"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleInputChange}
            className="sr-only"
            aria-describedby="upload-hint"
          />

          <div
            ref={dropZoneRef}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className="flex flex-1 flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-colors"
            style={{
              backgroundColor: isDragging ? 'var(--accent-soft-bg)' : 'var(--bg-subtle)',
              borderColor: isDragging ? 'var(--accent-primary)' : 'var(--border-strong)',
            }}
          >
            <span
              className="mb-4 flex h-16 w-16 items-center justify-center rounded-3xl transition-transform"
              style={{
                backgroundColor: 'var(--bg-surface)',
                color: 'var(--accent-soft-fg)',
                border: 'var(--border-width) solid var(--border-soft)',
                transform: isDragging ? 'scale(1.08)' : 'scale(1)',
              }}
            >
              <Upload className="h-8 w-8" aria-hidden="true" />
            </span>

            <p className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
              {isDragging ? 'Lepaskan foto di sini' : 'Seret & lepas foto buah di sini'}
            </p>
            <p
              id="upload-hint"
              className="mt-1.5 max-w-xs text-sm leading-relaxed"
              style={{ color: 'var(--text-secondary)' }}
            >
              Atau tekan tombol di bawah (pintasan keyboard <strong>U</strong>) untuk memilih foto
              dari galeri maupun komputer.
            </p>

            <button
              type="button"
              onClick={onTriggerUpload}
              disabled={isScanning}
              className="btn-secondary mt-6 inline-flex min-h-[54px] cursor-pointer items-center justify-center gap-2.5 px-6 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Upload className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>Pilih File Gambar</span>
            </button>
          </div>

          {uploadError && (
            <div
              role="alert"
              className="mt-3 flex items-start gap-2.5 rounded-xl p-3.5 text-sm font-medium"
              style={{
                backgroundColor: 'var(--status-rotten-bg)',
                color: 'var(--status-rotten-fg)',
                border: '1.5px solid var(--status-rotten-border)',
              }}
            >
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
              <p>{uploadError}</p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
