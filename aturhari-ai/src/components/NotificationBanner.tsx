import React from 'react';
import { BellRing, Check, X } from 'lucide-react';
import type { ReminderAlert } from '../types/schedule';

interface NotificationBannerProps {
  alert: ReminderAlert | null;
  onDismiss: () => void;
  onMarkDone: (id: string) => void;
}

export const NotificationBanner: React.FC<NotificationBannerProps> = ({
  alert,
  onDismiss,
  onMarkDone,
}) => {
  if (!alert) return null;

  return (
    <div
      role="status"
      aria-live="assertive"
      className="fixed bottom-4 right-4 left-4 sm:left-auto sm:w-[400px] z-50 bg-white border border-indigo-300 rounded-xl shadow-lg p-4 transition-all"
    >
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0">
          <BellRing className="w-5 h-5" aria-hidden="true" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-indigo-700">
              {alert.isSimulation ? 'Simulasi Pengingat Jadwal' : 'Waktunya Memulai Jadwal'}
            </p>
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Tutup notifikasi"
              className="text-slate-400 hover:text-slate-700 p-1 rounded-md transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
          <h3 className="text-sm font-bold text-slate-900 mt-0.5 truncate">
            {alert.judul}
          </h3>
          <p className="text-xs text-slate-600 mt-0.5">
            <span className="font-mono tabular-nums font-medium">
              {alert.waktuMulai} – {alert.waktuSelesai}
            </span>{' '}
            <span aria-hidden="true">·</span> {alert.kategori}
          </p>
          {alert.deskripsiSingkat && (
            <p className="text-xs text-slate-600 mt-1.5 line-clamp-2">
              {alert.deskripsiSingkat}
            </p>
          )}
          <div className="flex items-center gap-2 mt-3">
            {!alert.isSimulation && (
              <button
                type="button"
                onClick={() => onMarkDone(alert.id)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                Tandai Selesai
              </button>
            )}
            <button
              type="button"
              onClick={onDismiss}
              className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer whitespace-nowrap"
            >
              Mengerti
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
