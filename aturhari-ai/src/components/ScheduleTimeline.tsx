import React, { useState } from 'react';
import {
  CalendarClock,
  Loader2,
  Plus,
  RotateCcw,
  Send,
  Wand2,
} from 'lucide-react';
import {
  CATEGORIES,
  type ApiErrorInfo,
  type ScheduleCategory,
  type ScheduleItem,
} from '../types/schedule';
import { ScheduleItemCard } from './ScheduleItemCard';

interface ScheduleTimelineProps {
  ringkasanHari: string;
  jadwal: ScheduleItem[];
  currentItemId: string | null;
  isGenerating: boolean;
  isRevising: boolean;
  revisionError: ApiErrorInfo | null;
  onRevise: (instruksi: string) => Promise<boolean>;
  onToggleDone: (id: string) => void;
  onUpdateItem: (updated: ScheduleItem) => void;
  onDeleteItem: (id: string) => void;
  onOpenAddManual: () => void;
  onClearSchedule: () => void;
}

export const ScheduleTimeline: React.FC<ScheduleTimelineProps> = ({
  ringkasanHari,
  jadwal,
  currentItemId,
  isGenerating,
  isRevising,
  revisionError,
  onRevise,
  onToggleDone,
  onUpdateItem,
  onDeleteItem,
  onOpenAddManual,
  onClearSchedule,
}) => {
  const [revisiInput, setRevisiInput] = useState('');
  const [filterKategori, setFilterKategori] = useState<'Semua' | ScheduleCategory>('Semua');

  const totalCount = jadwal.length;
  const completedCount = jadwal.filter((item) => item.selesai).length;
  const progressPercent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  const filteredItems =
    filterKategori === 'Semua'
      ? jadwal
      : jadwal.filter((item) => item.kategori === filterKategori);

  const handleRevisionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!revisiInput.trim() || isRevising) return;
    const ok = await onRevise(revisiInput.trim());
    if (ok) {
      setRevisiInput('');
    }
  };

  return (
    <section
      id="jadwal"
      aria-labelledby="timeline-heading"
      className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6"
    >
      {/* Header Timeline + Tombol Tambah Manual */}
      <div className="flex flex-wrap items-start justify-between gap-3 mb-5">
        <div>
          <h2 id="timeline-heading" className="text-lg font-bold text-slate-900 tracking-tight">
            Timeline Jadwal Hari Ini
          </h2>
          {ringkasanHari ? (
            <p className="text-sm text-slate-600 mt-1 max-w-2xl leading-relaxed">
              {ringkasanHari}
            </p>
          ) : (
            <p className="text-sm text-slate-500 mt-1">
              Susun jadwal otomatis dengan AI atau tambahkan kegiatan secara manual.
            </p>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {jadwal.length > 0 && (
            <button
              type="button"
              onClick={onClearSchedule}
              title="Kosongkan jadwal"
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              Reset
            </button>
          )}
          <button
            type="button"
            onClick={onOpenAddManual}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            Tambah Kegiatan Manual
          </button>
        </div>
      </div>

      {/* Progress Bar Penyelesaian Harian */}
      {totalCount > 0 && (
        <div className="mb-5 pb-5 border-b border-slate-200">
          <div className="flex items-center justify-between gap-2 text-xs mb-2">
            <span className="font-semibold text-slate-700">
              Progres Penyelesaian Harian
            </span>
            <span className="font-mono tabular-nums font-semibold text-slate-800">
              {completedCount}/{totalCount} selesai · {progressPercent}%
            </span>
          </div>
          <div
            className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden"
            role="progressbar"
            aria-valuenow={progressPercent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Progres penyelesaian jadwal harian"
          >
            <div
              className="h-full rounded-full bg-emerald-600 transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      )}

      {/* Kolom Minta AI Revisi Jadwal */}
      {jadwal.length > 0 && (
        <div className="mb-5">
          <form onSubmit={handleRevisionSubmit} className="flex flex-col sm:flex-row gap-2">
            <label htmlFor="revisi-input" className="sr-only">
              Minta AI Revisi Jadwal
            </label>
            <div className="relative flex-1">
              <Wand2
                className="w-4 h-4 text-indigo-600 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="revisi-input"
                type="text"
                value={revisiInput}
                onChange={(e) => setRevisiInput(e.target.value)}
                disabled={isRevising || isGenerating}
                placeholder='Minta AI Revisi Jadwal (contoh: "geser belajar web ke malam" atau "tambah waktu istirahat sore")'
                className="w-full rounded-lg border border-slate-300 bg-slate-50/70 pl-9 pr-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-60"
              />
            </div>
            <button
              type="submit"
              disabled={!revisiInput.trim() || isRevising || isGenerating}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isRevising ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  Merevisi...
                </>
              ) : (
                <>
                  <Send className="w-3.5 h-3.5" aria-hidden="true" />
                  Revisi Jadwal
                </>
              )}
            </button>
          </form>
          {revisionError && (
            <div
              role="alert"
              className="mt-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800 space-y-0.5"
            >
              <p className="font-semibold">{revisionError.message}</p>
              {revisionError.details && (
                <p className="font-mono text-[11px] text-rose-700 break-words">
                  Detail: {revisionError.details}
                </p>
              )}
            </div>
          )}
        </div>
      )}

      {/* Filter Kategori Interaktif */}
      {jadwal.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-lg mb-5 w-fit">
          <button
            type="button"
            onClick={() => setFilterKategori('Semua')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              filterKategori === 'Semua'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Semua ({jadwal.length})
          </button>
          {CATEGORIES.map((cat) => {
            const count = jadwal.filter((i) => i.kategori === cat).length;
            if (count === 0) return null;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setFilterKategori(cat)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  filterKategori === cat
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {cat} ({count})
              </button>
            );
          })}
        </div>
      )}

      {/* Loading Skeleton Saat AI Menyusun Jadwal */}
      {isGenerating && (
        <div className="space-y-3" aria-busy="true" aria-label="AI sedang menyusun jadwal">
          <div className="flex items-center gap-2 text-sm font-medium text-indigo-700 mb-2">
            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            AturHari AI sedang menyusun blok fokus, jeda istirahat, dan jadwal harianmu...
          </div>
          {[1, 2, 3, 4].map((idx) => (
            <div
              key={idx}
              className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 animate-pulse"
            >
              <div className="h-3 w-36 bg-slate-200 rounded mb-2.5" />
              <div className="h-4 w-56 bg-slate-200 rounded mb-2" />
              <div className="h-3 w-full max-w-md bg-slate-200 rounded" />
            </div>
          ))}
        </div>
      )}

      {/* Empty State */}
      {!isGenerating && jadwal.length === 0 && (
        <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/60 py-12 px-6 text-center">
          <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto mb-3">
            <CalendarClock className="w-6 h-6" aria-hidden="true" />
          </div>
          <h3 className="text-base font-bold text-slate-900">
            Belum ada jadwal tersusun
          </h3>
          <p className="text-sm text-slate-600 mt-1 max-w-md mx-auto">
            Tulis target harian atau unggah foto catatan di panel sebelah kiri, lalu klik{' '}
            <span className="font-semibold text-indigo-700">Susun Jadwal dengan AI</span>.
          </p>
          <button
            type="button"
            onClick={onOpenAddManual}
            className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            Atau Tambah Kegiatan Manual
          </button>
        </div>
      )}

      {/* Timeline List */}
      {!isGenerating && jadwal.length > 0 && (
        <div className="mt-2">
          {filteredItems.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">
              Tidak ada kegiatan pada kategori {filterKategori}.
            </p>
          ) : (
            filteredItems.map((item) => (
              <ScheduleItemCard
                key={item.id}
                item={item}
                isCurrent={item.id === currentItemId}
                onToggleDone={onToggleDone}
                onUpdate={onUpdateItem}
                onDelete={onDeleteItem}
              />
            ))
          )}
        </div>
      )}
    </section>
  );
};
