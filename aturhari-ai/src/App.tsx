/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Plus } from 'lucide-react';
import { ManualActivityModal } from './components/ManualActivityModal';
import { NotificationBanner } from './components/NotificationBanner';
import { PlannerInputPanel } from './components/PlannerInputPanel';
import { ReminderHeader } from './components/ReminderHeader';
import { ScheduleTimeline } from './components/ScheduleTimeline';
import type {
  ApiErrorInfo,
  PlannerConfig,
  ReminderAlert,
  ScheduleItem,
  SchedulePlan,
  UploadedImage,
} from './types/schedule';
import { playGentleChime } from './utils/audio';
import { formatHHMM, getScheduleTimingStatus } from './utils/time';

const STORAGE_KEY_PLAN = 'aturhari_plan_v1';
const STORAGE_KEY_CONFIG = 'aturhari_config_v1';
const STORAGE_KEY_RENCANA = 'aturhari_rencana_v1';
const STORAGE_KEY_REMINDERS = 'aturhari_reminders_v1';

const DEFAULT_CONFIG: PlannerConfig = {
  jamMulai: '05:00',
  jamTidur: '22:30',
  sisipkanIbadah: true,
  sisipkanIstirahat: true,
};

function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [rencana, setRencana] = useState<string>(() =>
    loadFromStorage<string>(STORAGE_KEY_RENCANA, '')
  );
  const [config, setConfig] = useState<PlannerConfig>(() =>
    loadFromStorage<PlannerConfig>(STORAGE_KEY_CONFIG, DEFAULT_CONFIG)
  );
  const [plan, setPlan] = useState<SchedulePlan>(() =>
    loadFromStorage<SchedulePlan>(STORAGE_KEY_PLAN, {
      ringkasanHari: '',
      jadwal: [],
    })
  );
  const [remindersEnabled, setRemindersEnabled] = useState<boolean>(() =>
    loadFromStorage<boolean>(STORAGE_KEY_REMINDERS, false)
  );

  const [uploadedImage, setUploadedImage] = useState<UploadedImage | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generateError, setGenerateError] = useState<ApiErrorInfo | null>(null);

  const [isRevising, setIsRevising] = useState(false);
  const [revisionError, setRevisionError] = useState<ApiErrorInfo | null>(null);

  const [isManualModalOpen, setIsManualModalOpen] = useState(false);
  const [activeAlert, setActiveAlert] = useState<ReminderAlert | null>(null);
  const [now, setNow] = useState<Date>(() => new Date());

  const [notificationPermission, setNotificationPermission] = useState<
    NotificationPermission | 'unsupported'
  >(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      return 'unsupported';
    }
    return Notification.permission;
  });

  const triggeredKeysRef = useRef<Set<string>>(new Set());

  // Simpan otomatis ke localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_PLAN, JSON.stringify(plan));
    } catch {
      // Abaikan jika kuota penyimpanan penuh
    }
  }, [plan]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_CONFIG, JSON.stringify(config));
    } catch {
      // Abaikan
    }
  }, [config]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_RENCANA, JSON.stringify(rencana));
    } catch {
      // Abaikan
    }
  }, [rencana]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_REMINDERS, JSON.stringify(remindersEnabled));
    } catch {
      // Abaikan
    }
  }, [remindersEnabled]);

  // Jam real-time setiap 1 detik
  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const { currentItem, nextItem, countdownText } = useMemo(
    () => getScheduleTimingStatus(plan.jadwal, now),
    [plan.jadwal, now]
  );

  // Trigger pengingat otomatis saat waktuMulai tercapai
  useEffect(() => {
    if (!remindersEnabled || plan.jadwal.length === 0) return;

    const currentHHMM = formatHHMM(now);
    const dateStamp = `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;

    for (const item of plan.jadwal) {
      if (item.selesai) continue;
      if (item.waktuMulai === currentHHMM) {
        const triggerKey = `${dateStamp}::${item.id}::${item.waktuMulai}`;
        if (triggeredKeysRef.current.has(triggerKey)) continue;

        triggeredKeysRef.current.add(triggerKey);
        void playGentleChime();

        setActiveAlert({
          id: item.id,
          judul: item.judul,
          waktuMulai: item.waktuMulai,
          waktuSelesai: item.waktuSelesai,
          kategori: item.kategori,
          deskripsiSingkat: item.deskripsiSingkat,
          isSimulation: false,
        });

        if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
          try {
            new Notification(`AturHari AI · ${item.waktuMulai}`, {
              body: `${item.judul} (${item.kategori}) — ${item.deskripsiSingkat}`,
            });
          } catch {
            // Fallback banner di layar sudah tampil
          }
        }
      }
    }
  }, [now, remindersEnabled, plan.jadwal]);

  const handleToggleReminders = async () => {
    const nextState = !remindersEnabled;
    setRemindersEnabled(nextState);

    if (nextState && typeof window !== 'undefined' && 'Notification' in window) {
      if (Notification.permission === 'default') {
        try {
          const perm = await Notification.requestPermission();
          setNotificationPermission(perm);
        } catch {
          setNotificationPermission(Notification.permission);
        }
      } else {
        setNotificationPermission(Notification.permission);
      }
    }
  };

  const handleSimulateNotification = async () => {
    await playGentleChime();

    const sampleItem = nextItem || currentItem || plan.jadwal[0];
    const simulatedAlert: ReminderAlert = sampleItem
      ? {
          id: sampleItem.id,
          judul: sampleItem.judul,
          waktuMulai: sampleItem.waktuMulai,
          waktuSelesai: sampleItem.waktuSelesai,
          kategori: sampleItem.kategori,
          deskripsiSingkat: sampleItem.deskripsiSingkat,
          isSimulation: true,
        }
      : {
          id: 'sim-demo',
          judul: 'Blok Fokus: Belajar Web Modern',
          waktuMulai: formatHHMM(now),
          waktuSelesai: formatHHMM(new Date(now.getTime() + 60 * 60 * 1000)),
          kategori: 'Belajar/Kerja',
          deskripsiSingkat:
            'Ini adalah pratinjau suara lonceng lembut dan banner pengingat AturHari AI.',
          isSimulation: true,
        };

    setActiveAlert(simulatedAlert);

    if (typeof window !== 'undefined' && 'Notification' in window) {
      let perm = Notification.permission;
      if (perm === 'default') {
        try {
          perm = await Notification.requestPermission();
          setNotificationPermission(perm);
        } catch {
          // Abaikan jika diblokir
        }
      }
      if (perm === 'granted') {
        try {
          new Notification(`Simulasi AturHari AI · ${simulatedAlert.waktuMulai}`, {
            body: `${simulatedAlert.judul} — ${simulatedAlert.deskripsiSingkat}`,
          });
        } catch {
          // Banner fallback di layar tetap tampil
        }
      }
    }
  };

  const handleGenerateSchedule = async () => {
    setGenerateError(null);
    setRevisionError(null);
    setIsGenerating(true);

    try {
      const response = await fetch('/api/schedule/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rencana,
          config,
          image: uploadedImage
            ? {
                mimeType: uploadedImage.mimeType,
                data: uploadedImage.data,
              }
            : null,
        }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        ringkasanHari?: string;
        jadwal?: ScheduleItem[];
        error?: string;
        details?: string;
      };

      if (!response.ok) {
        setGenerateError({
          message: data.error || `Gagal menyusun jadwal (HTTP ${response.status}).`,
          details: data.details,
        });
        return;
      }

      if (Array.isArray(data.jadwal)) {
        const sorted = [...data.jadwal].sort((a, b) =>
          a.waktuMulai.localeCompare(b.waktuMulai)
        );
        setPlan({
          ringkasanHari: data.ringkasanHari || '',
          jadwal: sorted,
        });
        triggeredKeysRef.current.clear();
      }
    } catch (err) {
      setGenerateError({
        message: 'Tidak dapat terhubung ke server. Periksa koneksi Anda.',
        details: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleReviseSchedule = async (instruksi: string): Promise<boolean> => {
    setRevisionError(null);
    setIsRevising(true);

    try {
      const response = await fetch('/api/schedule/revise', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          instruksi,
          jadwalSaatIni: plan.jadwal,
          ringkasanSaatIni: plan.ringkasanHari,
          config,
        }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        ringkasanHari?: string;
        jadwal?: ScheduleItem[];
        error?: string;
        details?: string;
      };

      if (!response.ok) {
        setRevisionError({
          message: data.error || `Gagal merevisi jadwal (HTTP ${response.status}).`,
          details: data.details,
        });
        return false;
      }

      if (Array.isArray(data.jadwal)) {
        const sorted = [...data.jadwal].sort((a, b) =>
          a.waktuMulai.localeCompare(b.waktuMulai)
        );
        setPlan({
          ringkasanHari: data.ringkasanHari || plan.ringkasanHari,
          jadwal: sorted,
        });
        triggeredKeysRef.current.clear();
        return true;
      }
      return false;
    } catch (err) {
      setRevisionError({
        message: 'Tidak dapat terhubung ke server saat merevisi jadwal.',
        details: err instanceof Error ? err.message : undefined,
      });
      return false;
    } finally {
      setIsRevising(false);
    }
  };

  const handleToggleDone = (id: string) => {
    setPlan((prev) => ({
      ...prev,
      jadwal: prev.jadwal.map((item) =>
        item.id === id ? { ...item, selesai: !item.selesai } : item
      ),
    }));
  };

  const handleUpdateItem = (updated: ScheduleItem) => {
    setPlan((prev) => ({
      ...prev,
      jadwal: prev.jadwal
        .map((item) => (item.id === updated.id ? updated : item))
        .sort((a, b) => a.waktuMulai.localeCompare(b.waktuMulai)),
    }));
  };

  const handleDeleteItem = (id: string) => {
    setPlan((prev) => ({
      ...prev,
      jadwal: prev.jadwal.filter((item) => item.id !== id),
    }));
  };

  const handleAddManualItem = (newItem: ScheduleItem) => {
    setPlan((prev) => ({
      ringkasanHari:
        prev.ringkasanHari ||
        'Jadwal harianmu sudah tercatat. Tetap konsisten menyelesaikan satu tugas demi satu tugas.',
      jadwal: [...prev.jadwal, newItem].sort((a, b) =>
        a.waktuMulai.localeCompare(b.waktuMulai)
      ),
    }));
  };

  const handleClearSchedule = () => {
    setPlan({ ringkasanHari: '', jadwal: [] });
    setRevisionError(null);
    triggeredKeysRef.current.clear();
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Top Navigation Bar (3-zone contract) */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-8">
          <a
            href="#top"
            id="top"
            className="text-lg font-extrabold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            AturHari <span className="text-indigo-600">AI</span>
          </a>

          <nav
            aria-label="Navigasi Utama"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
          >
            <a
              href="#perencana"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Perencana
            </a>
            <a
              href="#pengingat"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Pengingat
            </a>
            <a
              href="#jadwal"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Jadwal Hari Ini
            </a>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setIsManualModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              Tambah Manual
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-[1280px] w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Hero Headline Singkat */}
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-2">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 text-balance">
              Asisten Penjadwalan Harian &amp; Pengingat Pintar
            </h1>
            <p className="text-sm sm:text-base text-slate-600 mt-1">
              Langsung pakai tanpa login · Tersimpan otomatis di perangkatmu.
            </p>
          </div>
        </div>

        {/* Header Pengingat Pintar (Jam Real-Time, Hitung Mundur, Toggle & Simulasi) */}
        <ReminderHeader
          now={now}
          currentItem={currentItem}
          nextItem={nextItem}
          countdownText={countdownText}
          remindersEnabled={remindersEnabled}
          notificationPermission={notificationPermission}
          onToggleReminders={handleToggleReminders}
          onSimulateNotification={handleSimulateNotification}
        />

        {/* Workspace 2 Kolom */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5">
            <PlannerInputPanel
              rencana={rencana}
              onRencanaChange={setRencana}
              config={config}
              onConfigChange={setConfig}
              uploadedImage={uploadedImage}
              onImageChange={setUploadedImage}
              onGenerate={handleGenerateSchedule}
              isGenerating={isGenerating}
              errorMessage={generateError}
              onClearError={() => setGenerateError(null)}
            />
          </div>

          <div className="lg:col-span-7">
            <ScheduleTimeline
              ringkasanHari={plan.ringkasanHari}
              jadwal={plan.jadwal}
              currentItemId={currentItem?.id || null}
              isGenerating={isGenerating}
              isRevising={isRevising}
              revisionError={revisionError}
              onRevise={handleReviseSchedule}
              onToggleDone={handleToggleDone}
              onUpdateItem={handleUpdateItem}
              onDeleteItem={handleDeleteItem}
              onOpenAddManual={() => setIsManualModalOpen(true)}
              onClearSchedule={handleClearSchedule}
            />
          </div>
        </div>
      </main>

      <footer className="border-t border-slate-200 bg-white mt-8">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>AturHari AI · Perencana Jadwal Harian &amp; Pengingat Pintar</span>
          <span>Data jadwal tersimpan lokal di browser Anda</span>
        </div>
      </footer>

      <ManualActivityModal
        isOpen={isManualModalOpen}
        onClose={() => setIsManualModalOpen(false)}
        onAdd={handleAddManualItem}
      />

      <NotificationBanner
        alert={activeAlert}
        onDismiss={() => setActiveAlert(null)}
        onMarkDone={(id) => {
          handleToggleDone(id);
          setActiveAlert(null);
        }}
      />
    </div>
  );
}
