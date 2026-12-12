import React, { useRef, useState } from 'react';
import {
  CalendarPlus,
  ImagePlus,
  Loader2,
  Sparkles,
  Trash2,
  Clock,
  MoonStar,
  Coffee,
  FileText,
} from 'lucide-react';
import type { ApiErrorInfo, PlannerConfig, UploadedImage } from '../types/schedule';

interface PlannerInputPanelProps {
  rencana: string;
  onRencanaChange: (value: string) => void;
  config: PlannerConfig;
  onConfigChange: (next: PlannerConfig) => void;
  uploadedImage: UploadedImage | null;
  onImageChange: (image: UploadedImage | null) => void;
  onGenerate: () => void;
  isGenerating: boolean;
  errorMessage: ApiErrorInfo | null;
  onClearError: () => void;
}

const EXAMPLE_PLAN =
  'Pagi mau lari santai 30 menit dan merapikan meja kerja. Siang fokus belajar web modern (React & TypeScript) selama 3 jam, lalu mengerjakan tugas kuliah Basis Data sekitar 1,5 jam. Sore mau belanja bahan makanan dan olahraga peregangan ringan. Malam membaca buku 45 menit sebelum tidur.';

const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

export const PlannerInputPanel: React.FC<PlannerInputPanelProps> = ({
  rencana,
  onRencanaChange,
  config,
  onConfigChange,
  uploadedImage,
  onImageChange,
  onGenerate,
  isGenerating,
  errorMessage,
  onClearError,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFile = (file: File | undefined) => {
    setImageError(null);
    onClearError();
    if (!file) return;

    if (!ACCEPTED_TYPES.includes(file.type)) {
      setImageError('Format gambar harus JPG, PNG, WEBP, atau GIF.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setImageError('Ukuran gambar maksimal 5 MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIndex = result.indexOf(',');
      if (commaIndex === -1) {
        setImageError('Gagal membaca berkas gambar.');
        return;
      }
      const base64Data = result.slice(commaIndex + 1);
      onImageChange({
        name: file.name,
        mimeType: file.type,
        data: base64Data,
        previewUrl: result,
      });
    };
    reader.onerror = () => {
      setImageError('Gagal membaca berkas gambar.');
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    handleFile(file);
  };

  const handleFillExample = () => {
    onClearError();
    onRencanaChange(EXAMPLE_PLAN);
  };

  const canSubmit = !isGenerating && (rencana.trim().length > 0 || uploadedImage !== null);

  return (
    <section
      id="perencana"
      aria-labelledby="planner-heading"
      className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div>
          <h2 id="planner-heading" className="text-lg font-bold text-slate-900 tracking-tight">
            Rencana Harian Kamu
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Tulis kegiatan atau unggah foto catatan, AI akan menyusun blok waktu realistis.
          </p>
        </div>
        <button
          type="button"
          onClick={handleFillExample}
          disabled={isGenerating}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
        >
          <FileText className="w-3.5 h-3.5" aria-hidden="true" />
          Isi Contoh Rencana
        </button>
      </div>

      {/* Textarea Rencana */}
      <div className="mb-5">
        <label htmlFor="rencana-textarea" className="block text-sm font-semibold text-slate-800 mb-2">
          Daftar Kegiatan & Target Hari Ini
        </label>
        <textarea
          id="rencana-textarea"
          rows={4}
          value={rencana}
          onChange={(e) => {
            onClearError();
            onRencanaChange(e.target.value);
          }}
          placeholder="Contoh: Mau belajar web mandiri 3 jam, kerjakan tugas kuliah, sore olahraga ringan..."
          className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 resize-y min-h-[108px]"
        />
      </div>

      {/* Upload Gambar Opsional */}
      <div className="mb-5">
        <span className="block text-sm font-semibold text-slate-800 mb-2">
          Foto Catatan / Jadwal Kuliah (Opsional)
        </span>
        {uploadedImage ? (
          <div className="flex items-center justify-between gap-3 p-3 rounded-lg border border-slate-200 bg-slate-50">
            <div className="flex items-center gap-3 min-w-0">
              <img
                src={uploadedImage.previewUrl}
                alt={`Pratinjau ${uploadedImage.name}`}
                className="w-14 h-14 object-cover rounded-md border border-slate-200 shrink-0"
              />
              <div className="min-w-0">
                <p className="text-sm font-medium text-slate-900 truncate">
                  {uploadedImage.name}
                </p>
                <p className="text-xs text-emerald-700 mt-0.5">
                  Siap dibaca bersama teks rencana
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                onImageChange(null);
                setImageError(null);
                if (fileInputRef.current) fileInputRef.current.value = '';
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-rose-700 hover:bg-rose-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              Hapus
            </button>
          </div>
        ) : (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={`border border-dashed rounded-lg p-4 text-center transition-colors ${
              isDragging
                ? 'border-indigo-500 bg-indigo-50/50'
                : 'border-slate-300 bg-slate-50/60 hover:border-slate-400'
            }`}
          >
            <input
              ref={fileInputRef}
              id="upload-catatan"
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              className="sr-only"
              onChange={(e) => handleFile(e.target.files?.[0])}
            />
            <label
              htmlFor="upload-catatan"
              className="flex flex-col items-center gap-1.5 cursor-pointer"
            >
              <ImagePlus className="w-6 h-6 text-indigo-600" aria-hidden="true" />
              <span className="text-sm font-medium text-slate-700">
                Unggah foto tulisan tangan, jadwal kuliah, atau daftar to-do
              </span>
              <span className="text-xs text-slate-500">
                Klik atau seret gambar ke sini (JPG, PNG, WEBP · maks 5 MB)
              </span>
            </label>
          </div>
        )}
        {imageError && (
          <p className="mt-2 text-xs font-medium text-rose-600" role="alert">
            {imageError}
          </p>
        )}
      </div>

      {/* Pengaturan Cepat */}
      <div className="border-t border-slate-200 pt-5 mb-5 space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="jam-mulai"
              className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-1.5"
            >
              <Clock className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
              Jam Mulai Hari
            </label>
            <input
              id="jam-mulai"
              type="time"
              value={config.jamMulai}
              onChange={(e) =>
                onConfigChange({ ...config, jamMulai: e.target.value || '05:00' })
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-mono tabular-nums text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
          <div>
            <label
              htmlFor="jam-tidur"
              className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-1.5"
            >
              <MoonStar className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
              Jam Tidur
            </label>
            <input
              id="jam-tidur"
              type="time"
              value={config.jamTidur}
              onChange={(e) =>
                onConfigChange({ ...config, jamTidur: e.target.value || '22:30' })
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-mono tabular-nums text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
        </div>

        <div className="space-y-2.5">
          <label className="flex items-start justify-between gap-3 p-3 rounded-lg border border-slate-200 hover:bg-slate-50/70 transition-colors cursor-pointer">
            <span className="text-sm text-slate-800 leading-snug">
              <span className="font-semibold block">Otomatis sisipkan Waktu Ibadah</span>
              <span className="text-xs text-slate-500">
                Subuh, Dzuhur, Ashar, Maghrib, dan Isya
              </span>
            </span>
            <input
              type="checkbox"
              checked={config.sisipkanIbadah}
              onChange={(e) =>
                onConfigChange({ ...config, sisipkanIbadah: e.target.checked })
              }
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer shrink-0"
            />
          </label>

          <label className="flex items-start justify-between gap-3 p-3 rounded-lg border border-slate-200 hover:bg-slate-50/70 transition-colors cursor-pointer">
            <span className="text-sm text-slate-800 leading-snug flex items-start gap-2">
              <Coffee className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" aria-hidden="true" />
              <span>
                <span className="font-semibold block">Otomatis sisipkan Istirahat & Makan</span>
                <span className="text-xs text-slate-500">
                  Jeda peregangan & waktu makan di sela blok fokus
                </span>
              </span>
            </span>
            <input
              type="checkbox"
              checked={config.sisipkanIstirahat}
              onChange={(e) =>
                onConfigChange({ ...config, sisipkanIstirahat: e.target.checked })
              }
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer shrink-0"
            />
          </label>
        </div>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800 space-y-1"
        >
          <p className="font-semibold">{errorMessage.message}</p>
          {errorMessage.details && (
            <p className="font-mono text-xs text-rose-700 break-words">
              Detail: {errorMessage.details}
            </p>
          )}
        </div>
      )}

      <button
        type="button"
        onClick={onGenerate}
        disabled={!canSubmit}
        className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
      >
        {isGenerating ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            Menyusun Jadwal Optimal...
          </>
        ) : (
          <>
            <Sparkles className="w-4 h-4" aria-hidden="true" />
            Susun Jadwal dengan AI
          </>
        )}
      </button>

      {!rencana.trim() && !uploadedImage && (
        <p className="text-xs text-slate-500 mt-2.5 text-center flex items-center justify-center gap-1">
          <CalendarPlus className="w-3.5 h-3.5" aria-hidden="true" />
          Ketik rencana atau klik &ldquo;Isi Contoh Rencana&rdquo; untuk mencoba langsung.
        </p>
      )}
    </section>
  );
};
