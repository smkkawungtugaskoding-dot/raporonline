import crypto from 'crypto';
import express from 'express';
import fs from 'fs';
import path from 'path';
import type { AppDatabase, UserAccount, UserRole } from '../src/types';

const IS_VERCEL = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
const DATA_DIR = IS_VERCEL
  ? path.join('/tmp', 'arosmk-data')
  : path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'arosmk-db.json');

let memoryDbCache: AppDatabase | null = null;
let initialHydrationPromise: Promise<void> | null = null;

function hashPassword(password: string, salt?: string): string {
  const usedSalt = salt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, usedSalt, 64).toString('hex');
  return `${usedSalt}:${derived}`;
}

function verifyPassword(password: string, stored: string): boolean {
  if (!stored.includes(':')) return password === stored;
  const [salt, key] = stored.split(':');
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(key, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

export function createSeedDatabase(): AppDatabase {
  const envGasUrl = (process.env.GAS_WEBAPP_URL || '').trim();
  const envSpreadsheetId = (process.env.AROSMK_SPREADSHEET_ID || '').trim();
  const envSpreadsheetUrl = (process.env.AROSMK_SPREADSHEET_URL || '').trim();

  return {
    users: [],
    schoolProfile: {
      namaSekolah: '',
      namaKepalaSekolah: '',
      nuptk: '',
      npsn: '',
      akreditasi: 'A',
      kurikulum: 'Kurikulum Merdeka',
      kodePos: '',
      alamatSekolah: '',
      telp: '',
      logoDataUrl: '',
      gasWebAppUrl: envGasUrl || undefined,
      spreadsheetId: envSpreadsheetId || undefined,
      spreadsheetUrl: envSpreadsheetUrl || undefined,
    },
    students: [],
    teachers: [],
    subjects: [],
    classRooms: [],
    subjectTeachers: [],
    homeroomTeachers: [],
    journals: [],
    kktpSettings: [],
    grades: [],
    attendance: [],
  };
}

function applyEnvDefaults(db: AppDatabase): AppDatabase {
  const envGasUrl = (process.env.GAS_WEBAPP_URL || '').trim();
  const envSpreadsheetId = (process.env.AROSMK_SPREADSHEET_ID || '').trim();
  const envSpreadsheetUrl = (process.env.AROSMK_SPREADSHEET_URL || '').trim();

  if (envGasUrl && !db.schoolProfile.gasWebAppUrl) {
    db.schoolProfile.gasWebAppUrl = envGasUrl;
  }
  if (envSpreadsheetId && !db.schoolProfile.spreadsheetId) {
    db.schoolProfile.spreadsheetId = envSpreadsheetId;
  }
  if (envSpreadsheetUrl && !db.schoolProfile.spreadsheetUrl) {
    db.schoolProfile.spreadsheetUrl = envSpreadsheetUrl;
  }
  return db;
}

export function loadDb(): AppDatabase {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(DB_FILE)) {
      const seed = memoryDbCache ? applyEnvDefaults(memoryDbCache) : createSeedDatabase();
      fs.writeFileSync(DB_FILE, JSON.stringify(seed, null, 2), 'utf-8');
      memoryDbCache = seed;
      return seed;
    }
    const raw = fs.readFileSync(DB_FILE, 'utf-8');
    const parsed = applyEnvDefaults(JSON.parse(raw) as AppDatabase);
    memoryDbCache = parsed;
    return parsed;
  } catch {
    const fallback = memoryDbCache ? applyEnvDefaults(memoryDbCache) : createSeedDatabase();
    memoryDbCache = fallback;
    return fallback;
  }
}

export function saveDb(db: AppDatabase): void {
  memoryDbCache = db;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf-8');
  } catch {
    // Keep memoryDbCache even if filesystem is read-only
  }
}

function sanitizeDbForClient(db: AppDatabase) {
  return {
    ...db,
    users: db.users.map(({ password: _p, ...rest }) => rest),
  };
}

function isValidGasWebAppUrl(rawUrl: string): boolean {
  try {
    const parsedUrl = new URL(rawUrl.trim());
    return (
      parsedUrl.protocol === 'https:' &&
      (parsedUrl.hostname === 'script.google.com' ||
        parsedUrl.hostname.endsWith('.googleusercontent.com'))
    );
  } catch {
    return false;
  }
}

function formatSyncTime(): string {
  return new Date().toLocaleString('id-ID', {
    timeZone: 'Asia/Jakarta',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

async function pushDatabaseToGas(
  targetUrl: string,
  db: AppDatabase
): Promise<{ ok: boolean; spreadsheetUrl?: string; error?: string }> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 9000);
    const response = await fetch(targetUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'syncPush',
        data: {
          ...sanitizeDbForClient(db),
          users: db.users.map((u) => ({
            id: u.id,
            username: u.username,
            passwordHash: '[synced-from-server]',
            role: u.role,
            fullName: u.fullName,
            createdAt: u.createdAt,
          })),
        },
      }),
      redirect: 'follow',
      signal: controller.signal,
    });
    clearTimeout(timer);

    const text = await response.text();
    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(text) as Record<string, unknown>;
    } catch {
      return {
        ok: false,
        error:
          'Respon Google Apps Script bukan JSON. Pastikan Web App di-deploy dengan akses "Anyone" dan kode Code.gs terbaru.',
      };
    }

    if (!parsed.ok) {
      return {
        ok: false,
        error: String(parsed.error || 'Sinkronisasi ditolak oleh Spreadsheet.'),
      };
    }

    return {
      ok: true,
      spreadsheetUrl:
        typeof parsed.spreadsheetUrl === 'string' ? parsed.spreadsheetUrl : undefined,
    };
  } catch {
    return {
      ok: false,
      error:
        'Gagal menghubungi URL Web App Google Apps Script. Periksa koneksi internet dan izin deployment.',
    };
  }
}

async function pullDatabaseFromGas(
  targetUrl: string,
  db: AppDatabase
): Promise<{ ok: boolean; spreadsheetUrl?: string; error?: string }> {
  try {
    const pullUrl = new URL(targetUrl);
    pullUrl.searchParams.set('action', 'pull');
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 9000);
    const response = await fetch(pullUrl.toString(), {
      method: 'GET',
      redirect: 'follow',
      signal: controller.signal,
    });
    clearTimeout(timer);

    const text = await response.text();
    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(text) as Record<string, unknown>;
    } catch {
      return {
        ok: false,
        error:
          'Respon Google Apps Script bukan JSON. Pastikan Web App di-deploy dengan akses "Anyone" dan kode Code.gs terbaru.',
      };
    }

    if (!parsed.ok) {
      return {
        ok: false,
        error: String(parsed.error || 'Sinkronisasi ditolak oleh Spreadsheet.'),
      };
    }

    let pulledSpreadsheetUrl: string | undefined;
    if (parsed.data && typeof parsed.data === 'object') {
      const remote = parsed.data as Partial<AppDatabase> & { spreadsheetUrl?: string };
      pulledSpreadsheetUrl =
        typeof remote.spreadsheetUrl === 'string' ? remote.spreadsheetUrl : undefined;
      if (remote.schoolProfile) {
        db.schoolProfile = { ...db.schoolProfile, ...remote.schoolProfile };
      }
      if (Array.isArray(remote.students)) db.students = remote.students;
      if (Array.isArray(remote.teachers)) db.teachers = remote.teachers;
      if (Array.isArray(remote.subjects)) db.subjects = remote.subjects;
      if (Array.isArray(remote.classRooms)) db.classRooms = remote.classRooms;
      if (Array.isArray(remote.subjectTeachers)) db.subjectTeachers = remote.subjectTeachers;
      if (Array.isArray(remote.homeroomTeachers)) db.homeroomTeachers = remote.homeroomTeachers;
      if (Array.isArray(remote.journals)) db.journals = remote.journals;
      if (Array.isArray(remote.kktpSettings)) db.kktpSettings = remote.kktpSettings;
      if (Array.isArray(remote.grades)) db.grades = remote.grades;
      if (Array.isArray(remote.attendance)) db.attendance = remote.attendance;
    }

    return { ok: true, spreadsheetUrl: pulledSpreadsheetUrl };
  } catch {
    return {
      ok: false,
      error:
        'Gagal menghubungi URL Web App Google Apps Script. Periksa koneksi internet dan izin deployment.',
    };
  }
}

async function ensureVercelHydrated(): Promise<AppDatabase> {
  const db = loadDb();
  const envGasUrl = (process.env.GAS_WEBAPP_URL || '').trim();
  const isEmpty =
    db.students.length === 0 &&
    db.teachers.length === 0 &&
    !db.schoolProfile.namaSekolah;

  if (IS_VERCEL && isEmpty && envGasUrl && isValidGasWebAppUrl(envGasUrl)) {
    if (!initialHydrationPromise) {
      initialHydrationPromise = (async () => {
        const result = await pullDatabaseFromGas(envGasUrl, db);
        if (result.ok) {
          db.schoolProfile.gasWebAppUrl = envGasUrl;
          if (result.spreadsheetUrl) {
            db.schoolProfile.spreadsheetUrl = result.spreadsheetUrl;
          }
          db.schoolProfile.lastSyncAt = formatSyncTime();
          saveDb(db);
        }
      })().finally(() => {
        initialHydrationPromise = null;
      });
    }
    await initialHydrationPromise;
    return loadDb();
  }
  return db;
}

async function syncGasAfterMutation(awaitSync: boolean): Promise<void> {
  const currentDb = loadDb();
  const targetUrl = (
    currentDb.schoolProfile.gasWebAppUrl ||
    process.env.GAS_WEBAPP_URL ||
    ''
  ).trim();
  if (!targetUrl || !isValidGasWebAppUrl(targetUrl)) return;

  const job = pushDatabaseToGas(targetUrl, currentDb).then((result) => {
    if (!result.ok) return;
    const latest = loadDb();
    latest.schoolProfile.lastSyncAt = formatSyncTime();
    if (result.spreadsheetUrl) {
      latest.schoolProfile.spreadsheetUrl = result.spreadsheetUrl;
    }
    saveDb(latest);
  });

  if (awaitSync) {
    await job;
  } else {
    void job;
  }
}

export function createApiApp(): express.Express {
  const app = express();
  app.use(express.json({ limit: '15mb' }));

  // Platform & Vercel + Spreadsheet status
  app.get('/api/platform/status', async (_req, res) => {
    const db = await ensureVercelHydrated();
    const activeGasUrl = (
      db.schoolProfile.gasWebAppUrl ||
      process.env.GAS_WEBAPP_URL ||
      ''
    ).trim();
    res.json({
      runtime: IS_VERCEL ? 'vercel' : 'node',
      vercelUrl: process.env.VERCEL_URL || null,
      vercelEnv: process.env.VERCEL_ENV || null,
      gasEnvConfigured: Boolean((process.env.GAS_WEBAPP_URL || '').trim()),
      gasWebAppUrlConfigured: Boolean(activeGasUrl),
      spreadsheetId: db.schoolProfile.spreadsheetId || null,
      spreadsheetUrl: db.schoolProfile.spreadsheetUrl || null,
      lastSyncAt: db.schoolProfile.lastSyncAt || null,
    });
  });

  // Get full application state (without password hashes)
  app.get('/api/state', async (_req, res) => {
    const db = await ensureVercelHydrated();
    res.json(sanitizeDbForClient(db));
  });

  // Download full database backup as JSON (sanitized without password hashes)
  app.get('/api/backup', async (_req, res) => {
    const db = await ensureVercelHydrated();
    const sanitized = sanitizeDbForClient(db);
    const now = new Date();
    const dateTag = now.toISOString().slice(0, 10);
    const filename = `Backup_Database_AroSMK_${dateTag}.json`;
    const backupPayload = {
      backupMeta: {
        app: 'AroSMK - Aplikasi Rapor Online SMK',
        exportedAt: now.toISOString(),
        formatVersion: '1.0',
      },
      ...sanitized,
    };
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(JSON.stringify(backupPayload, null, 2));
  });

  // Login endpoint
  app.post('/api/auth/login', async (req, res) => {
    const { username, password, role } = req.body as {
      username?: string;
      password?: string;
      role?: UserRole;
    };
    const cleanUsername = typeof username === 'string' ? username.trim() : '';
    const cleanPassword = typeof password === 'string' ? password : '';
    if (!cleanUsername || !cleanPassword) {
      res.status(400).json({ error: 'Username dan password wajib diisi.' });
      return;
    }
    const db = await ensureVercelHydrated();
    if (db.users.length === 0) {
      res.status(401).json({
        error:
          'Belum ada akun terdaftar di database. Silakan daftar terlebih dahulu di menu Pengguna Baru.',
      });
      return;
    }
    const found = db.users.find(
      (u) =>
        u.username.trim().toLowerCase() === cleanUsername.toLowerCase() &&
        (!role || u.role === role)
    );
    if (!found || !verifyPassword(cleanPassword, found.password)) {
      res.status(401).json({ error: 'Username atau password tidak sesuai.' });
      return;
    }
    res.json({
      user: {
        id: found.id,
        username: found.username,
        role: found.role,
        fullName: found.fullName,
        loginTime: new Date().toLocaleString('id-ID', {
          timeZone: 'Asia/Jakarta',
          weekday: 'long',
          year: 'numeric',
          month: 'long',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        }),
      },
    });
  });

  // Register ("Daftar Baru") endpoint
  app.post('/api/auth/register', async (req, res) => {
    const { username, password, role, fullName } = req.body as {
      username?: string;
      password?: string;
      role?: UserRole;
      fullName?: string;
    };
    if (!username?.trim() || !password || !role || !fullName?.trim()) {
      res.status(400).json({ error: 'Semua kolom pendaftaran wajib diisi.' });
      return;
    }
    if (password.length < 4) {
      res.status(400).json({ error: 'Password minimal 4 karakter.' });
      return;
    }
    const db = await ensureVercelHydrated();
    const exists = db.users.some(
      (u) => u.username.toLowerCase() === username.trim().toLowerCase()
    );
    if (exists) {
      res.status(409).json({ error: 'Username sudah terdaftar. Gunakan username lain.' });
      return;
    }
    const newUser: UserAccount = {
      id: `usr-${Date.now()}`,
      username: username.trim(),
      password: hashPassword(password),
      role,
      fullName: fullName.trim(),
      createdAt: new Date().toISOString(),
    };
    db.users.push(newUser);
    saveDb(db);
    await syncGasAfterMutation(IS_VERCEL);
    res.json({
      message: 'Pendaftaran berhasil! Silakan masuk dengan akun baru Anda.',
      user: {
        id: newUser.id,
        username: newUser.username,
        role: newUser.role,
        fullName: newUser.fullName,
      },
    });
  });

  // Sync collection updates cleanly
  app.put('/api/collection/:name', async (req, res) => {
    const name = req.params.name as keyof AppDatabase;
    const allowed: (keyof AppDatabase)[] = [
      'schoolProfile',
      'students',
      'teachers',
      'subjects',
      'classRooms',
      'subjectTeachers',
      'homeroomTeachers',
      'journals',
      'kktpSettings',
      'grades',
      'attendance',
    ];
    if (!allowed.includes(name)) {
      res.status(400).json({ error: 'Koleksi data tidak valid.' });
      return;
    }
    const db = await ensureVercelHydrated();
    if (name === 'schoolProfile' && req.body.data && typeof req.body.data === 'object') {
      db.schoolProfile = {
        ...db.schoolProfile,
        ...req.body.data,
        gasWebAppUrl:
          req.body.data.gasWebAppUrl !== undefined
            ? req.body.data.gasWebAppUrl
            : db.schoolProfile.gasWebAppUrl,
        spreadsheetId:
          req.body.data.spreadsheetId !== undefined
            ? req.body.data.spreadsheetId
            : db.schoolProfile.spreadsheetId,
        spreadsheetUrl:
          req.body.data.spreadsheetUrl !== undefined
            ? req.body.data.spreadsheetUrl
            : db.schoolProfile.spreadsheetUrl,
        lastSyncAt:
          req.body.data.lastSyncAt !== undefined
            ? req.body.data.lastSyncAt
            : db.schoolProfile.lastSyncAt,
      };
    } else {
      (db[name] as unknown) = req.body.data;
    }
    saveDb(db);
    await syncGasAfterMutation(IS_VERCEL);
    res.json({ ok: true, data: db[name] });
  });

  // Save pulled state from direct Google Sheets API into backend state
  app.post('/api/spreadsheet/import-state', async (req, res) => {
    const incoming = req.body as Partial<AppDatabase>;
    if (!incoming || typeof incoming !== 'object') {
      res.status(400).json({ error: 'Payload data Spreadsheet tidak valid.' });
      return;
    }
    const db = await ensureVercelHydrated();
    if (incoming.schoolProfile && typeof incoming.schoolProfile === 'object') {
      db.schoolProfile = { ...db.schoolProfile, ...incoming.schoolProfile };
    }
    if (Array.isArray(incoming.students)) db.students = incoming.students;
    if (Array.isArray(incoming.teachers)) db.teachers = incoming.teachers;
    if (Array.isArray(incoming.subjects)) db.subjects = incoming.subjects;
    if (Array.isArray(incoming.classRooms)) db.classRooms = incoming.classRooms;
    if (Array.isArray(incoming.subjectTeachers)) db.subjectTeachers = incoming.subjectTeachers;
    if (Array.isArray(incoming.homeroomTeachers)) db.homeroomTeachers = incoming.homeroomTeachers;
    if (Array.isArray(incoming.journals)) db.journals = incoming.journals;
    if (Array.isArray(incoming.kktpSettings)) db.kktpSettings = incoming.kktpSettings;
    if (Array.isArray(incoming.grades)) db.grades = incoming.grades;
    if (Array.isArray(incoming.attendance)) db.attendance = incoming.attendance;

    db.schoolProfile.lastSyncAt = formatSyncTime();
    saveDb(db);
    await syncGasAfterMutation(IS_VERCEL);
    res.json({ ok: true, state: sanitizeDbForClient(db) });
  });

  // Auto-save Google Apps Script Web App URL or Google Sheet metadata
  app.put('/api/spreadsheet/config', async (req, res) => {
    const { gasWebAppUrl, spreadsheetId, spreadsheetUrl, lastSyncAt } = req.body as {
      gasWebAppUrl?: string;
      spreadsheetId?: string;
      spreadsheetUrl?: string;
      lastSyncAt?: string;
    };

    const db = await ensureVercelHydrated();

    if (gasWebAppUrl !== undefined) {
      const cleaned = String(gasWebAppUrl || '').trim();
      if (cleaned && !isValidGasWebAppUrl(cleaned)) {
        res.status(400).json({
          error:
            'URL harus berasal dari deployment Web App Google Apps Script (https://script.google.com/...).',
        });
        return;
      }
      const changed = (db.schoolProfile.gasWebAppUrl || '') !== cleaned;
      db.schoolProfile.gasWebAppUrl = cleaned;
      if (!cleaned && changed) {
        db.schoolProfile.spreadsheetUrl = '';
      }
    }

    if (spreadsheetId !== undefined) {
      db.schoolProfile.spreadsheetId = String(spreadsheetId || '').trim();
    }
    if (spreadsheetUrl !== undefined) {
      db.schoolProfile.spreadsheetUrl = String(spreadsheetUrl || '').trim();
    }
    if (lastSyncAt !== undefined) {
      db.schoolProfile.lastSyncAt = String(lastSyncAt || '').trim();
    }

    saveDb(db);
    res.json({
      ok: true,
      schoolProfile: db.schoolProfile,
      state: sanitizeDbForClient(db),
    });
  });

  // Serve Code.gs & Index.html download or raw text preview
  app.get('/api/gas-files/:filename', (req, res) => {
    const file = req.params.filename;
    if (file !== 'Code.gs' && file !== 'Index.html') {
      res.status(404).json({ error: 'File tidak ditemukan' });
      return;
    }
    const candidates = [
      path.resolve(process.cwd(), file),
      path.resolve(__dirname, '..', file),
    ];
    const filePath = candidates.find((p) => fs.existsSync(p));
    if (!filePath) {
      res.status(404).json({ error: 'File belum tersedia' });
      return;
    }
    if (req.query.raw === '1') {
      res.type('text/plain; charset=utf-8').send(fs.readFileSync(filePath, 'utf-8'));
      return;
    }
    res.download(filePath, file);
  });

  // Sync database with Google Apps Script Spreadsheet Web App URL
  app.post('/api/spreadsheet/sync', async (req, res) => {
    const { gasWebAppUrl, direction } = req.body as {
      gasWebAppUrl?: string;
      direction?: 'push' | 'pull';
    };

    const db = await ensureVercelHydrated();
    const targetUrl = (
      gasWebAppUrl ||
      db.schoolProfile.gasWebAppUrl ||
      process.env.GAS_WEBAPP_URL ||
      ''
    ).trim();

    if (!targetUrl) {
      res.status(400).json({
        error: 'URL Web App Google Apps Script belum diisi.',
      });
      return;
    }

    if (!isValidGasWebAppUrl(targetUrl)) {
      res.status(400).json({
        error:
          'URL harus berasal dari deployment Web App Google Apps Script (https://script.google.com/...).',
      });
      return;
    }

    try {
      const mode = direction === 'pull' ? 'pull' : 'push';
      const nowIso = formatSyncTime();

      if (mode === 'pull') {
        const pullResult = await pullDatabaseFromGas(targetUrl, db);
        if (!pullResult.ok) {
          res.status(502).json({ error: pullResult.error || 'Sinkronisasi ditolak oleh Spreadsheet.' });
          return;
        }
        db.schoolProfile.gasWebAppUrl = targetUrl;
        if (pullResult.spreadsheetUrl) db.schoolProfile.spreadsheetUrl = pullResult.spreadsheetUrl;
        db.schoolProfile.lastSyncAt = nowIso;
        saveDb(db);

        res.json({
          ok: true,
          spreadsheetUrl: db.schoolProfile.spreadsheetUrl || null,
          lastSyncAt: nowIso,
          state: sanitizeDbForClient(db),
        });
        return;
      }

      const pushResult = await pushDatabaseToGas(targetUrl, db);
      if (!pushResult.ok) {
        res.status(502).json({ error: pushResult.error || 'Gagal melakukan sinkronisasi.' });
        return;
      }

      db.schoolProfile.gasWebAppUrl = targetUrl;
      if (pushResult.spreadsheetUrl) {
        db.schoolProfile.spreadsheetUrl = pushResult.spreadsheetUrl;
      }
      db.schoolProfile.lastSyncAt = nowIso;
      saveDb(db);

      res.json({
        ok: true,
        spreadsheetUrl: db.schoolProfile.spreadsheetUrl || null,
        lastSyncAt: nowIso,
        state: sanitizeDbForClient(db),
      });
    } catch {
      res.status(502).json({
        error:
          'Gagal menghubungi URL Web App Google Apps Script. Periksa koneksi internet dan izin deployment.',
      });
    }
  });

  return app;
}
