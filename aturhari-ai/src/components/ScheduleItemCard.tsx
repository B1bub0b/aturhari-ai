import React, { useState } from 'react';
import {
  BookOpen,
  Check,
  Coffee,
  Moon,
  Pencil,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { CATEGORIES, type ScheduleCategory, type ScheduleItem } from '../types/schedule';
import { formatDurationIndo } from '../utils/time';

interface ScheduleItemCardProps {
  item: ScheduleItem;
  isCurrent: boolean;
  onToggleDone: (id: string) => void;
  onUpdate: (updated: ScheduleItem) => void;
  onDelete: (id: string) => void;
}

const CATEGORY_STYLES: Record<
  ScheduleCategory,
  {
    card: string;
    iconBox: string;
    labelText: string;
    timelineDot: string;
  }
> = {
  'Belajar/Kerja': {
    card: 'border-blue-200 bg-blue-50/40',
    iconBox: 'bg-blue-100 text-blue-700',
    labelText: 'text-blue-700',
    timelineDot: 'bg-blue-600',
  },
  Ibadah: {
    card: 'border-emerald-200 bg-emerald-50/40',
    iconBox: 'bg-emerald-100 text-emerald-700',
    labelText: 'text-emerald-700',
    timelineDot: 'bg-emerald-600',
  },
  Istirahat: {
    card: 'border-amber-200 bg-amber-50/45',
    iconBox: 'bg-amber-100 text-amber-800',
    labelText: 'text-amber-800',
    timelineDot: 'bg-amber-500',
  },
  Pribadi: {
    card: 'border-violet-200 bg-violet-50/40',
    iconBox: 'bg-violet-100 text-violet-700',
    labelText: 'text-violet-700',
    timelineDot: 'bg-violet-600',
  },
};

function CategoryIcon({ category }: { category: ScheduleCategory }) {
  switch (category) {
    case 'Belajar/Kerja':
      return <BookOpen className="w-4 h-4" aria-hidden="true" />;
    case 'Ibadah':
      return <Moon className="w-4 h-4" aria-hidden="true" />;
    case 'Istirahat':
      return <Coffee className="w-4 h-4" aria-hidden="true" />;
    case 'Pribadi':
      return <User className="w-4 h-4" aria-hidden="true" />;
  }
}

export const ScheduleItemCard: React.FC<ScheduleItemCardProps> = ({
  item,
  isCurrent,
  onToggleDone,
  onUpdate,
  onDelete,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState<ScheduleItem>(item);

  const style = CATEGORY_STYLES[item.kategori] || CATEGORY_STYLES.Pribadi;

  const startEdit = () => {
    setDraft(item);
    setIsEditing(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.judul.trim()) return;
    onUpdate({
      ...draft,
      judul: draft.judul.trim(),
      deskripsiSingkat: draft.deskripsiSingkat.trim(),
    });
    setIsEditing(false);
  };

  if (isEditing) {
    return (
      <div className="relative pl-6 sm:pl-8 pb-4 last:pb-0">
        <div
          className="absolute left-[7px] top-6 bottom-0 w-px bg-slate-200 last:hidden"
          aria-hidden="true"
        />
        <div
          className={`absolute left-0 top-5 w-[15px] h-[15px] rounded-full border-2 border-white ${style.timelineDot}`}
          aria-hidden="true"
        />
        <form
          onSubmit={handleSave}
          className="rounded-xl border border-indigo-300 bg-white p-4 shadow-sm space-y-3"
        >
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-sm font-bold text-slate-900">Edit Kegiatan</h4>
            <button
              type="button"
              onClick={() => setIsEditing(false)}
              aria-label="Batal edit"
              className="p-1 text-slate-400 hover:text-slate-700 rounded-md cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Jam Mulai
              </label>
              <input
                type="time"
                required
                value={draft.waktuMulai}
                onChange={(e) => setDraft({ ...draft, waktuMulai: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm font-mono tabular-nums focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Jam Selesai
              </label>
              <input
                type="time"
                required
                value={draft.waktuSelesai}
                onChange={(e) => setDraft({ ...draft, waktuSelesai: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm font-mono tabular-nums focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Kategori
              </label>
              <select
                value={draft.kategori}
                onChange={(e) =>
                  setDraft({ ...draft, kategori: e.target.value as ScheduleCategory })
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Judul Kegiatan
            </label>
            <input
              type="text"
              required
              value={draft.judul}
              onChange={(e) => setDraft({ ...draft, judul: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Deskripsi Singkat
            </label>
            <textarea
              rows={2}
              value={draft.deskripsiSingkat}
              onChange={(e) => setDraft({ ...draft, deskripsiSingkat: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setIsEditing(false)}
              className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-3.5 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors cursor-pointer"
            >
              Simpan Perubahan
            </button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="relative pl-6 sm:pl-8 pb-4 last:pb-0 group">
      <div
        className="absolute left-[7px] top-6 bottom-0 w-px bg-slate-200 group-last:hidden"
        aria-hidden="true"
      />
      <div
        className={`absolute left-0 top-5 w-[15px] h-[15px] rounded-full border-2 border-white ${
          isCurrent ? 'bg-indigo-600 ring-4 ring-indigo-100' : style.timelineDot
        }`}
        aria-hidden="true"
      />

      <article
        className={`rounded-xl border p-4 transition-all ${
          isCurrent
            ? 'border-indigo-400 bg-white ring-2 ring-indigo-500/20 shadow-sm'
            : `${style.card} hover:border-slate-300`
        } ${item.selesai ? 'opacity-70' : ''}`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0 flex-1">
            {/* Checkbox selesai */}
            <button
              type="button"
              onClick={() => onToggleDone(item.id)}
              aria-label={
                item.selesai
                  ? `Tandai ${item.judul} belum selesai`
                  : `Tandai ${item.judul} selesai`
              }
              aria-pressed={item.selesai}
              className={`mt-0.5 w-6 h-6 rounded-md border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                item.selesai
                  ? 'bg-emerald-600 border-emerald-600 text-white'
                  : 'bg-white border-slate-300 hover:border-indigo-500 text-transparent'
              }`}
            >
              <Check className="w-3.5 h-3.5" aria-hidden="true" />
            </button>

            <div className="min-w-0 flex-1">
              {/* Metadata baris 1 (clean unboxed text with middot separators) */}
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                  {item.waktuMulai} – {item.waktuSelesai}
                </span>
                <span className="text-slate-400" aria-hidden="true">
                  ·
                </span>
                <span className={`font-semibold ${style.labelText}`}>
                  {item.kategori}
                </span>
                <span className="text-slate-400" aria-hidden="true">
                  ·
                </span>
                <span className="text-slate-500">
                  {formatDurationIndo(item.waktuMulai, item.waktuSelesai)}
                </span>
                {isCurrent && (
                  <>
                    <span className="text-slate-400" aria-hidden="true">
                      ·
                    </span>
                    <span className="font-semibold text-indigo-700">
                      Sedang Berlangsung
                    </span>
                  </>
                )}
              </div>

              {/* Judul Kegiatan */}
              <h3
                className={`text-base font-bold mt-1 leading-snug ${
                  item.selesai ? 'line-through text-slate-500' : 'text-slate-900'
                }`}
              >
                {item.judul}
              </h3>

              {/* Deskripsi Singkat */}
              {item.deskripsiSingkat && (
                <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                  {item.deskripsiSingkat}
                </p>
              )}
            </div>
          </div>

          {/* Ikon Kategori & Tombol Aksi */}
          <div className="flex items-center gap-1 shrink-0">
            <div
              className={`hidden sm:flex w-8 h-8 rounded-lg items-center justify-center mr-1 ${style.iconBox}`}
              title={item.kategori}
            >
              <CategoryIcon category={item.kategori} />
            </div>
            <button
              type="button"
              onClick={startEdit}
              aria-label={`Edit ${item.judul}`}
              className="p-2 text-slate-500 hover:text-indigo-700 hover:bg-white rounded-lg transition-colors cursor-pointer"
            >
              <Pencil className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onDelete(item.id)}
              aria-label={`Hapus ${item.judul}`}
              className="p-2 text-slate-500 hover:text-rose-700 hover:bg-white rounded-lg transition-colors cursor-pointer"
            >
              <Trash2 className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </article>
    </div>
  );
};
