import type { ScheduleItem } from '../types/schedule';

export function timeToMinutes(hhmm: string): number {
  const parts = hhmm.split(':');
  if (parts.length !== 2) return 0;
  const h = Number(parts[0]);
  const m = Number(parts[1]);
  if (Number.isNaN(h) || Number.isNaN(m)) return 0;
  return h * 60 + m;
}

export function formatDurationIndo(startHHMM: string, endHHMM: string): string {
  const start = timeToMinutes(startHHMM);
  const end = timeToMinutes(endHHMM);
  const diff = end >= start ? end - start : 24 * 60 - start + end;
  if (diff <= 0) return '0 menit';
  const hours = Math.floor(diff / 60);
  const mins = diff % 60;
  if (hours > 0 && mins > 0) return `${hours} jam ${mins} menit`;
  if (hours > 0) return `${hours} jam`;
  return `${mins} menit`;
}

export function formatClockDigital(date: Date): string {
  const h = String(date.getHours()).padStart(2, '0');
  const m = String(date.getMinutes()).padStart(2, '0');
  const s = String(date.getSeconds()).padStart(2, '0');
  return `${h}:${m}:${s}`;
}

export function formatHHMM(date: Date): string {
  const h = String(date.getHours()).padStart(2, '0');
  const m = String(date.getMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}

export function formatIndonesianDate(date: Date): string {
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

export function getScheduleTimingStatus(items: ScheduleItem[], now: Date): {
  currentItem: ScheduleItem | null;
  nextItem: ScheduleItem | null;
  countdownText: string;
} {
  if (items.length === 0) {
    return { currentItem: null, nextItem: null, countdownText: '' };
  }

  const nowSeconds = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
  const nowMinutes = now.getHours() * 60 + now.getMinutes();

  let currentItem: ScheduleItem | null = null;
  let nextItem: ScheduleItem | null = null;

  for (const item of items) {
    const startMin = timeToMinutes(item.waktuMulai);
    const endMin = timeToMinutes(item.waktuSelesai);

    if (nowMinutes >= startMin && nowMinutes < endMin && !currentItem) {
      currentItem = item;
    } else if (startMin > nowMinutes && !nextItem) {
      nextItem = item;
    }
  }

  let countdownText = '';
  if (nextItem) {
    const nextStartSec = timeToMinutes(nextItem.waktuMulai) * 60;
    const diffSec = Math.max(0, nextStartSec - nowSeconds);
    const h = Math.floor(diffSec / 3600);
    const m = Math.floor((diffSec % 3600) / 60);
    const s = diffSec % 60;

    if (h > 0) {
      countdownText = `${h}j ${String(m).padStart(2, '0')}m ${String(s).padStart(2, '0')}d`;
    } else if (m > 0) {
      countdownText = `${m}m ${String(s).padStart(2, '0')}d`;
    } else {
      countdownText = `${s} detik`;
    }
  }

  return { currentItem, nextItem, countdownText };
}
