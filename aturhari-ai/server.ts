import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';
import type { Request, Response } from 'express';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = 'gemini-3.5-flash-lite';

const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

interface ScheduleItemPayload {
  id: string;
  waktuMulai: string;
  waktuSelesai: string;
  judul: string;
  kategori: 'Belajar/Kerja' | 'Ibadah' | 'Istirahat' | 'Pribadi';
  deskripsiSingkat: string;
  selesai: boolean;
}

interface PlannerConfig {
  jamMulai?: string;
  jamTidur?: string;
  sisipkanIbadah?: boolean;
  sisipkanIstirahat?: boolean;
}

const SYSTEM_INSTRUCTION = `Kamu adalah AturHari AI, asisten perencana jadwal harian berbahasa Indonesia yang sangat teliti, realistis, empatik, dan terstruktur.

Tugas utamamu:
1. Menyusun jadwal harian dalam format waktu 24 jam ("HH:MM") mulai dari jam mulai hari hingga jam tidur yang ditentukan pengguna.
2. TIDAK PERNAH menumpuk jadwal atau membuat waktu bentrok (waktuSelesai item sebelumnya harus <= waktuMulai item berikutnya, urut kronologis).
3. Memecah sesi belajar atau kerja berat yang berdurasi panjang (> 90 menit) menjadi blok fokus 50-90 menit dengan jeda istirahat singkat (10-20 menit) agar realistis dan tidak melelahkan.
4. Jika pengguna melampirkan gambar (foto catatan tulisan tangan, jadwal kuliah, atau daftar tugas), ekstrak semua informasi penting dari gambar tersebut dan gabungkan dengan teks rencana pengguna.
5. Jika opsi "sisipkanIbadah" aktif, sisipkan waktu sholat wajib secara proporsional di rentang waktu yang wajar di Indonesia:
   - Subuh (sekitar 04:30 - 05:15, menyesuaikan jam mulai hari)
   - Dzuhur (sekitar 11:55 - 12:25)
   - Ashar (sekitar 15:10 - 15:35)
   - Maghrib (sekitar 17:55 - 18:20)
   - Isya (sekitar 19:05 - 19:30)
   Gunakan kategori "Ibadah" dan alokasikan 15-20 menit tiap sholat. Jika jam mulai hari sesudah waktu Subuh (misal 07:00), jangan memaksakan Subuh di jam 07:00 kecuali relevan, atau fokuskan ke waktu sholat yang berada dalam rentang aktivitas.
6. Jika opsi "sisipkanIstirahat" aktif, sisipkan jadwal sarapan (jika mulai pagi), makan siang, makan malam, serta jeda relaksasi/peregangan di sela aktivitas padat dengan kategori "Istirahat".
7. Gunakan kategori persis salah satu dari: "Belajar/Kerja", "Ibadah", "Istirahat", "Pribadi".
8. Buat "ringkasanHari" dalam bahasa Indonesia yang hangat, ringkas (1-2 kalimat), dan memotivasi.
9. Pastikan setiap item memiliki "id" unik singkat (misalnya "item-1", "item-2"), "deskripsiSingkat" yang jelas & praktis, dan "selesai": false (kecuali saat merevisi jadwal yang item-nya sudah ditandai selesai oleh pengguna dan tidak diubah).`;

const SCHEDULE_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    ringkasanHari: {
      type: Type.STRING,
      description: 'Ringkasan singkat dan memotivasi tentang fokus jadwal hari ini dalam bahasa Indonesia.',
    },
    jadwal: {
      type: Type.ARRAY,
      description: 'Daftar kegiatan harian terurut kronologis dari pagi hingga malam tanpa bentrok waktu.',
      items: {
        type: Type.OBJECT,
        properties: {
          id: {
            type: Type.STRING,
            description: 'ID unik singkat untuk item jadwal, misal "act-1".',
          },
          waktuMulai: {
            type: Type.STRING,
            description: 'Waktu mulai format 24 jam HH:MM, misal "08:00".',
          },
          waktuSelesai: {
            type: Type.STRING,
            description: 'Waktu selesai format 24 jam HH:MM, misal "09:30".',
          },
          judul: {
            type: Type.STRING,
            description: 'Judul kegiatan yang jelas dan singkat.',
          },
          kategori: {
            type: Type.STRING,
            enum: ['Belajar/Kerja', 'Ibadah', 'Istirahat', 'Pribadi'],
            description: 'Kategori kegiatan.',
          },
          deskripsiSingkat: {
            type: Type.STRING,
            description: 'Penjelasan singkat atau langkah fokus untuk kegiatan ini.',
          },
          selesai: {
            type: Type.BOOLEAN,
            description: 'Status penyelesaian awal (biasanya false).',
          },
        },
        required: [
          'id',
          'waktuMulai',
          'waktuSelesai',
          'judul',
          'kategori',
          'deskripsiSingkat',
          'selesai',
        ],
      },
    },
  },
  required: ['ringkasanHari', 'jadwal'],
};

function getGeminiClient(): GoogleGenAI {
  const apiKey = (process.env.GEMINI_API_KEY || process.env.API_KEY || '').trim();
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY_MISSING');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function sanitizeTime(value: unknown, fallback: string): string {
  if (typeof value === 'string' && TIME_PATTERN.test(value.trim())) {
    return value.trim();
  }
  return fallback;
}

function sanitizeScheduleOutput(raw: unknown): {
  ringkasanHari: string;
  jadwal: ScheduleItemPayload[];
} {
  const obj = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const ringkasanHari =
    typeof obj.ringkasanHari === 'string' && obj.ringkasanHari.trim().length > 0
      ? obj.ringkasanHari.trim()
      : 'Jadwal harianmu sudah siap. Jalani satu blok fokus demi satu langkah kecil hari ini.';

  const validCategories = new Set(['Belajar/Kerja', 'Ibadah', 'Istirahat', 'Pribadi']);
  const rawList = Array.isArray(obj.jadwal) ? obj.jadwal : [];

  const jadwal: ScheduleItemPayload[] = rawList
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item, idx) => {
      const kategoriRaw = typeof item.kategori === 'string' ? item.kategori.trim() : 'Pribadi';
      const kategori = (validCategories.has(kategoriRaw)
        ? kategoriRaw
        : 'Pribadi') as ScheduleItemPayload['kategori'];

      const waktuMulai = sanitizeTime(item.waktuMulai, '08:00');
      const waktuSelesai = sanitizeTime(item.waktuSelesai, '09:00');

      return {
        id:
          typeof item.id === 'string' && item.id.trim().length > 0
            ? item.id.trim()
            : `item-${Date.now()}-${idx + 1}`,
        waktuMulai,
        waktuSelesai,
        judul:
          typeof item.judul === 'string' && item.judul.trim().length > 0
            ? item.judul.trim()
            : 'Kegiatan Terjadwal',
        kategori,
        deskripsiSingkat:
          typeof item.deskripsiSingkat === 'string' && item.deskripsiSingkat.trim().length > 0
            ? item.deskripsiSingkat.trim()
            : 'Fokus pada target kegiatan ini.',
        selesai: Boolean(item.selesai),
      };
    })
    .sort((a, b) => a.waktuMulai.localeCompare(b.waktuMulai));

  return { ringkasanHari, jadwal };
}

function extractTechnicalDetail(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  let detail = raw;

  try {
    const parsed = JSON.parse(raw) as {
      error?: { code?: number; status?: string; message?: string };
    };
    if (parsed?.error) {
      const codePart = parsed.error.code ? `[${parsed.error.code}` : '[';
      const statusPart = parsed.error.status ? ` ${parsed.error.status}]` : ']';
      const prefix = parsed.error.code || parsed.error.status ? `${codePart}${statusPart} ` : '';
      detail = `${prefix}${parsed.error.message || raw}`;
    }
  } catch {
    const status =
      typeof (err as { status?: unknown })?.status === 'number'
        ? `[${(err as { status: number }).status}] `
        : '';
    detail = `${status}${raw}`;
  }

  return detail.replace(/AIza[0-9A-Za-z_-]{20,}/g, '[REDACTED]').slice(0, 260);
}

function formatGeminiError(err: unknown): {
  status: number;
  message: string;
  details: string;
} {
  if (err instanceof Error && err.message === 'GEMINI_API_KEY_MISSING') {
    return {
      status: 500,
      message:
        'Konfigurasi GEMINI_API_KEY / API_KEY belum tersedia di server. Silakan atur di Settings > Secrets.',
      details: 'ENV_MISSING: GEMINI_API_KEY dan API_KEY kosong.',
    };
  }
  const details = extractTechnicalDetail(err);
  const msg = err instanceof Error ? err.message : String(err);
  const statusCode =
    typeof (err as { status?: unknown })?.status === 'number'
      ? (err as { status: number }).status
      : 500;

  if (statusCode === 429 || msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      message: 'Batas permintaan AI sementara tercapai. Mohon tunggu beberapa detik lalu coba lagi.',
      details,
    };
  }
  if (
    statusCode === 403 ||
    msg.includes('403') ||
    msg.includes('PERMISSION_DENIED') ||
    msg.includes('API_KEY_INVALID')
  ) {
    return {
      status: 403,
      message: 'Kunci API Gemini tidak valid atau tidak memiliki izin. Periksa pengaturan Secrets.',
      details,
    };
  }
  if (statusCode === 404 || msg.includes('404') || msg.includes('NOT_FOUND')) {
    return {
      status: 404,
      message: `Model AI (${MODEL_NAME}) tidak ditemukan atau tidak tersedia untuk kunci API ini.`,
      details,
    };
  }
  if (statusCode === 400 || msg.includes('400') || msg.includes('INVALID_ARGUMENT')) {
    return {
      status: 400,
      message: 'Permintaan ke AI tidak valid (format teks, gambar, atau konfigurasi).',
      details,
    };
  }
  if (statusCode === 503 || msg.includes('503') || msg.includes('UNAVAILABLE')) {
    return {
      status: 503,
      message: 'Layanan AI sedang sibuk sementara. Silakan coba klik ulang beberapa detik lagi.',
      details,
    };
  }
  return {
    status: statusCode >= 400 && statusCode < 600 ? statusCode : 500,
    message: 'Terjadi kendala saat menyusun jadwal dengan AI.',
    details,
  };
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '10mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, model: MODEL_NAME });
  });

  app.post('/api/schedule/generate', async (req: Request, res: Response) => {
    try {
      const body = req.body as {
        rencana?: unknown;
        config?: PlannerConfig;
        image?: { mimeType?: unknown; data?: unknown } | null;
      };

      const rencana = typeof body.rencana === 'string' ? body.rencana.trim() : '';
      const hasImage = Boolean(
        body.image &&
          typeof body.image === 'object' &&
          typeof body.image.data === 'string' &&
          body.image.data.length > 0
      );

      if (!rencana && !hasImage) {
        res.status(400).json({
          error: 'Masukkan teks rencana kegiatan atau unggah foto catatan terlebih dahulu.',
        });
        return;
      }

      if (rencana.length > 5000) {
        res.status(400).json({
          error: 'Teks rencana terlalu panjang (maksimal 5000 karakter).',
        });
        return;
      }

      const jamMulai = sanitizeTime(body.config?.jamMulai, '05:00');
      const jamTidur = sanitizeTime(body.config?.jamTidur, '22:30');
      const sisipkanIbadah = body.config?.sisipkanIbadah !== false;
      const sisipkanIstirahat = body.config?.sisipkanIstirahat !== false;

      const parts: Array<
        | { text: string }
        | { inlineData: { mimeType: string; data: string } }
      > = [];

      if (hasImage && body.image) {
        const mimeType =
          typeof body.image.mimeType === 'string' ? body.image.mimeType.trim() : '';
        const base64Data = typeof body.image.data === 'string' ? body.image.data.trim() : '';

        if (!ALLOWED_IMAGE_MIME_TYPES.has(mimeType)) {
          res.status(400).json({
            error: 'Format gambar tidak didukung. Gunakan JPG, PNG, WEBP, atau GIF.',
          });
          return;
        }
        if (base64Data.length > 8_000_000) {
          res.status(400).json({
            error: 'Ukuran gambar terlalu besar. Maksimal sekitar 5 MB.',
          });
          return;
        }

        parts.push({
          inlineData: {
            mimeType,
            data: base64Data,
          },
        });
      }

      const promptText = [
        'Buatkan jadwal harian terstruktur berdasarkan informasi berikut:',
        `- Jam mulai hari: ${jamMulai}`,
        `- Jam tidur / selesai aktivitas: ${jamTidur}`,
        `- Otomatis sisipkan Waktu Ibadah (Subuh, Dzuhur, Ashar, Maghrib, Isya): ${sisipkanIbadah ? 'YA' : 'TIDAK'}`,
        `- Otomatis sisipkan Istirahat & Makan: ${sisipkanIstirahat ? 'YA' : 'TIDAK'}`,
        '',
        rencana
          ? `Rencana & target dari pengguna:\n"""\n${rencana}\n"""`
          : 'Pengguna tidak menuliskan teks tambahan. Bacalah seluruh daftar kegiatan atau catatan dari gambar terlampir secara teliti dan susun menjadi jadwal harian.',
        hasImage && rencana
          ? 'Catatan: Pengguna juga melampirkan gambar catatan/jadwal. Gabungkan seluruh item dari gambar dan teks di atas tanpa bentrok.'
          : '',
      ]
        .filter(Boolean)
        .join('\n');

      const contentsPayload = hasImage ? { parts } : promptText;

      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: contentsPayload,
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          responseMimeType: 'application/json',
          responseSchema: SCHEDULE_RESPONSE_SCHEMA,
        },
      });

      const rawText = (response.text ?? '{}').trim();
      const parsed = JSON.parse(rawText);
      const sanitized = sanitizeScheduleOutput(parsed);

      if (sanitized.jadwal.length === 0) {
        res.status(502).json({
          error: 'AI belum berhasil menyusun item jadwal. Coba jelaskan kegiatan lebih spesifik.',
          details: 'EMPTY_SCHEDULE_OUTPUT: Model mengembalikan daftar jadwal kosong.',
        });
        return;
      }

      res.json(sanitized);
    } catch (err) {
      console.error('Error generating schedule:', err);
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({
        error: formatted.message,
        details: formatted.details,
      });
    }
  });

  app.post('/api/schedule/revise', async (req: Request, res: Response) => {
    try {
      const body = req.body as {
        instruksi?: unknown;
        jadwalSaatIni?: unknown;
        ringkasanSaatIni?: unknown;
        config?: PlannerConfig;
      };

      const instruksi = typeof body.instruksi === 'string' ? body.instruksi.trim() : '';
      if (!instruksi) {
        res.status(400).json({ error: 'Tuliskan instruksi revisi jadwal terlebih dahulu.' });
        return;
      }
      if (instruksi.length > 2000) {
        res.status(400).json({ error: 'Instruksi revisi terlalu panjang (maksimal 2000 karakter).' });
        return;
      }

      const jadwalSaatIni = Array.isArray(body.jadwalSaatIni) ? body.jadwalSaatIni : [];
      if (jadwalSaatIni.length === 0) {
        res.status(400).json({ error: 'Belum ada jadwal aktif untuk direvisi.' });
        return;
      }

      const jamMulai = sanitizeTime(body.config?.jamMulai, '05:00');
      const jamTidur = sanitizeTime(body.config?.jamTidur, '22:30');
      const sisipkanIbadah = body.config?.sisipkanIbadah !== false;
      const sisipkanIstirahat = body.config?.sisipkanIstirahat !== false;

      const revisionPrompt = `Pengguna meminta revisi pada jadwal harian yang sudah ada.

Preferensi harian saat ini:
- Jam mulai hari: ${jamMulai}
- Jam tidur: ${jamTidur}
- Sisipkan Waktu Ibadah: ${sisipkanIbadah ? 'YA' : 'TIDAK'}
- Sisipkan Istirahat & Makan: ${sisipkanIstirahat ? 'YA' : 'TIDAK'}

Ringkasan saat ini:
${typeof body.ringkasanSaatIni === 'string' ? body.ringkasanSaatIni : ''}

Jadwal saat ini (JSON):
${JSON.stringify(jadwalSaatIni, null, 2)}

Instruksi revisi dari pengguna:
"""
${instruksi}
"""

Lakukan penyesuaian yang diminta pengguna dengan menjaga jadwal tetap realistis, urut kronologis, tidak bentrok waktu, dan mempertahankan status "selesai" pada kegiatan yang tidak terdampak perubahan.`;

      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: revisionPrompt,
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          responseMimeType: 'application/json',
          responseSchema: SCHEDULE_RESPONSE_SCHEMA,
        },
      });

      const rawText = (response.text ?? '{}').trim();
      const parsed = JSON.parse(rawText);
      const sanitized = sanitizeScheduleOutput(parsed);

      res.json(sanitized);
    } catch (err) {
      console.error('Error revising schedule:', err);
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({
        error: formatted.message,
        details: formatted.details,
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AturHari AI server running on http://0.0.0.0:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
