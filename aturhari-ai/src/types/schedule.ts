export type ScheduleCategory = 'Belajar/Kerja' | 'Ibadah' | 'Istirahat' | 'Pribadi';

export interface ScheduleItem {
  id: string;
  waktuMulai: string; // "HH:MM"
  waktuSelesai: string; // "HH:MM"
  judul: string;
  kategori: ScheduleCategory;
  deskripsiSingkat: string;
  selesai: boolean;
}

export interface PlannerConfig {
  jamMulai: string;
  jamTidur: string;
  sisipkanIbadah: boolean;
  sisipkanIstirahat: boolean;
}

export interface SchedulePlan {
  ringkasanHari: string;
  jadwal: ScheduleItem[];
}

export interface UploadedImage {
  name: string;
  mimeType: string;
  data: string; // raw base64 without data URL prefix
  previewUrl: string;
}

export interface ReminderAlert {
  id: string;
  judul: string;
  waktuMulai: string;
  waktuSelesai: string;
  kategori: ScheduleCategory;
  deskripsiSingkat: string;
  isSimulation?: boolean;
}

export interface ApiErrorInfo {
  message: string;
  details?: string;
}

export const CATEGORIES: ScheduleCategory[] = [
  'Belajar/Kerja',
  'Ibadah',
  'Istirahat',
  'Pribadi',
];
