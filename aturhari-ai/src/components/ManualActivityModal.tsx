import React, { useState } from 'react';
import { Plus, X } from 'lucide-react';
import { CATEGORIES, type ScheduleCategory, type ScheduleItem } from '../types/schedule';

interface ManualActivityModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (item: ScheduleItem) => void;
}

export const ManualActivityModal: React.FC<ManualActivityModalProps> = ({
  isOpen,
  onClose,
  onAdd,
}) => {
  const [waktuMulai, setWaktuMulai] = useState('09:00');
  const [waktuSelesai, setWaktuSelesai] = useState('10:00');
  const [judul, setJudul] = useState('');
  const [kategori, setKategori] = useState<ScheduleCategory>('Belajar/Kerja');
  const [deskripsiSingkat, setDeskripsiSingkat] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!judul.trim()) return;

    onAdd({
      id: `manual-${Date.now()}`,
      waktuMulai,
      waktuSelesai,
      judul: judul.trim(),
      kategori,
      deskripsiSingkat: deskripsiSingkat.trim() || 'Kegiatan tambahan manual.',
      selesai: false,
    });

    setJudul('');
    setDeskripsiSingkat('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="manual-modal-title"
    >
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xl">
        <div className="flex items-center justify-between gap-3 mb-4">
          <h3 id="manual-modal-title" className="text-lg font-bold text-slate-900">
            Tambah Kegiatan Manual
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup form"
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="manual-start"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Jam Mulai
              </label>
              <input
                id="manual-start"
                type="time"
                required
                value={waktuMulai}
                onChange={(e) => setWaktuMulai(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
            <div>
              <label
                htmlFor="manual-end"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Jam Selesai
              </label>
              <input
                id="manual-end"
                type="time"
                required
                value={waktuSelesai}
                onChange={(e) => setWaktuSelesai(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="manual-title"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Nama Kegiatan
            </label>
            <input
              id="manual-title"
              type="text"
              required
              placeholder="Contoh: Rapat Tim Proyek"
              value={judul}
              onChange={(e) => setJudul(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div>
            <label
              htmlFor="manual-category"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Kategori
            </label>
            <select
              id="manual-category"
              value={kategori}
              onChange={(e) => setKategori(e.target.value as ScheduleCategory)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="manual-desc"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Deskripsi Singkat (Opsional)
            </label>
            <textarea
              id="manual-desc"
              rows={2}
              placeholder="Catatan atau fokus utama kegiatan..."
              value={deskripsiSingkat}
              onChange={(e) => setDeskripsiSingkat(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              Tambahkan
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
