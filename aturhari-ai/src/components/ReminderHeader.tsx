import React from 'react';
import { Bell, BellRing, Clock, Volume2 } from 'lucide-react';
import type { ScheduleItem } from '../types/schedule';
import { formatClockDigital, formatIndonesianDate } from '../utils/time';

interface ReminderHeaderProps {
  now: Date;
  currentItem: ScheduleItem | null;
  nextItem: ScheduleItem | null;
  countdownText: string;
  remindersEnabled: boolean;
  notificationPermission: NotificationPermission | 'unsupported';
  onToggleReminders: () => void;
  onSimulateNotification: () => void;
}

export const ReminderHeader: React.FC<ReminderHeaderProps> = ({
  now,
  currentItem,
  nextItem,
  countdownText,
  remindersEnabled,
  notificationPermission,
  onToggleReminders,
  onSimulateNotification,
}) => {
  const digitalTime = formatClockDigital(now);
  const dateLabel = formatIndonesianDate(now);

  const permissionHint =
    notificationPermission === 'granted'
      ? 'Notifikasi browser & audio aktif'
      : notificationPermission === 'denied'
        ? 'Izin browser diblokir · gunakan banner layar & audio'
        : notificationPermission === 'unsupported'
          ? 'Mode pengingat layar & audio'
          : 'Banner layar & audio siap';

  return (
    <section
      id="pengingat"
      aria-label="Header Pengingat Pintar"
      className="bg-white border border-slate-200 rounded-xl px-5 py-4"
    >
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        {/* Jam Digital & Status Jadwal Saat Ini */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6 min-w-0">
          <div className="flex items-center gap-3 shrink-0">
            <div className="w-11 h-11 rounded-lg bg-indigo-50 text-indigo-700 flex items-center justify-center shrink-0">
              <Clock className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <div className="font-mono text-2xl font-bold tracking-tight text-slate-900 tabular-nums leading-none">
                {digitalTime}
              </div>
              <p className="text-xs text-slate-500 mt-1">{dateLabel}</p>
            </div>
          </div>

          <div className="hidden sm:block h-9 w-px bg-slate-200 shrink-0" aria-hidden="true" />

          <div className="min-w-0 space-y-0.5">
            {currentItem ? (
              <p className="text-sm text-slate-800 truncate">
                <span className="font-semibold text-emerald-700">Sedang berlangsung:</span>{' '}
                <span className="font-semibold text-slate-900">{currentItem.judul}</span>{' '}
                <span className="text-slate-400" aria-hidden="true">·</span>{' '}
                <span className="font-mono text-xs text-slate-600 tabular-nums">
                  s/d {currentItem.waktuSelesai}
                </span>
              </p>
            ) : (
              <p className="text-sm text-slate-600">
                Belum ada kegiatan aktif pada jam ini.
              </p>
            )}

            {nextItem ? (
              <p className="text-xs text-slate-600 truncate">
                <span>Berikutnya:</span>{' '}
                <span className="font-medium text-slate-800">{nextItem.judul}</span>{' '}
                <span className="text-slate-400" aria-hidden="true">·</span>{' '}
                <span className="font-mono tabular-nums text-indigo-700 font-semibold">
                  mulai {nextItem.waktuMulai} (dalam {countdownText})
                </span>
              </p>
            ) : (
              <p className="text-xs text-slate-500">
                Tidak ada jadwal berikutnya untuk hari ini.
              </p>
            )}
          </div>
        </div>

        {/* Kontrol Pengingat & Simulasi */}
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="flex items-center gap-3 pr-1">
            <button
              type="button"
              role="switch"
              aria-checked={remindersEnabled}
              onClick={onToggleReminders}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 cursor-pointer shrink-0 ${
                remindersEnabled ? 'bg-emerald-600' : 'bg-slate-300'
              }`}
            >
              <span className="sr-only">Aktifkan Pengingat</span>
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  remindersEnabled ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
            <div className="text-left">
              <button
                type="button"
                onClick={onToggleReminders}
                className="flex items-center gap-1.5 text-sm font-semibold text-slate-900 cursor-pointer whitespace-nowrap"
              >
                {remindersEnabled ? (
                  <BellRing className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                ) : (
                  <Bell className="w-4 h-4 text-slate-500" aria-hidden="true" />
                )}
                Aktifkan Pengingat
              </button>
              <p className="text-xs text-slate-500">
                {remindersEnabled ? permissionHint : 'Pengingat otomatis nonaktif'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onSimulateNotification}
            className="inline-flex items-center gap-2 rounded-lg border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Volume2 className="w-4 h-4" aria-hidden="true" />
            Simulasi Notifikasi
          </button>
        </div>
      </div>
    </section>
  );
};
