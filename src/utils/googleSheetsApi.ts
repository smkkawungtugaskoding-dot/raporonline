import type {
  AppDatabase,
  AttendanceRecord,
  AttendanceStatus,
  ClassRoomItem,
  HomeroomTeacherAssignment,
  JournalEntry,
  JurusanSMK,
  KKTPSetting,
  NomorRombel,
  SchoolProfile,
  Student,
  StudentGradeRecord,
  SubjectItem,
  SubjectTeacherAssignment,
  Teacher,
  TingkatKelas,
} from '../types';

type ClientDatabasePayload = Omit<AppDatabase, 'users'>;

const SHEET_SCHEMAS: Record<string, string[]> = {
  SchoolProfile: [
    'namaSekolah',
    'namaKepalaSekolah',
    'nuptk',
    'npsn',
    'akreditasi',
    'kurikulum',
    'kodePos',
    'alamatSekolah',
    'telp',
    'logoDataUrl',
    'gasWebAppUrl',
    'spreadsheetId',
    'lastSyncAt',
    'spreadsheetUrl',
  ],
  Students: ['id', 'nama', 'jenisKelamin', 'tingkat', 'jurusan', 'rombel', 'kelas'],
  Teachers: ['id', 'nama', 'jenisKelamin', 'mataPelajaran'],
  Subjects: ['id', 'kodeMapel', 'pelajaran'],
  ClassRooms: ['id', 'kodeKelas', 'rombel', 'kelas'],
  SubjectTeachers: [
    'id',
    'teacherId',
    'namaGuru',
    'jenisKelamin',
    'mataPelajaran',
    'kodeMapel',
    'kelas',
    'tugasTambahan',
  ],
  HomeroomTeachers: [
    'id',
    'kodeKelas',
    'rombel',
    'kelas',
    'teacherId',
    'namaGuru',
    'jenisKelamin',
    'mataPelajaran',
    'tugasTambahan',
  ],
  Journals: [
    'id',
    'guruNama',
    'hariTanggal',
    'kelas',
    'jamKe',
    'mataPelajaran',
    'capaianPembelajaran',
    'tujuanPembelajaran',
    'kbm',
    'refleksiAsesmen',
    'siswaTidakHadir',
  ],
  KKTP: [
    'key',
    'nilaiMinimum',
    'intervalPerluBimbingan',
    'intervalCukup',
    'intervalBaik',
    'intervalSangatBaik',
    'capaianPembelajaranDasar',
  ],
  Grades: [
    'key',
    'tahunPelajaran',
    'semester',
    'kelas',
    'mataPelajaran',
    'guruNama',
    'studentId',
    'studentName',
    'sumatif1',
    'sumatif1Saved',
    'sumatif2',
    'sumatif2Saved',
    'sumatif3',
    'sumatif3Saved',
    'sts',
    'stsSaved',
    'sas',
    'sasSaved',
    'nilaiSisipan',
    'capaianSisipan',
    'nilaiAkhir',
    'capaianAkhir',
    'nilaiSikap',
  ],
  Attendance: ['id', 'tanggal', 'kelas', 'studentId', 'studentName', 'status', 'saved'],
};

const ALL_SHEET_NAMES = Object.keys(SHEET_SCHEMAS);

export function extractSpreadsheetId(input: string): string {
  const trimmed = (input || '').trim();
  if (!trimmed) return '';
  const match = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (match && match[1]) return match[1];
  if (/^[a-zA-Z0-9-_]{20,}$/.test(trimmed)) return trimmed;
  return '';
}

async function sheetsFetch<T>(
  url: string,
  accessToken: string,
  init?: RequestInit
): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
  });
  const text = await res.text();
  let json: Record<string, unknown> = {};
  try {
    json = JSON.parse(text) as Record<string, unknown>;
  } catch {
    throw new Error(`Respon Google Sheets tidak valid (${res.status}).`);
  }
  if (!res.ok) {
    const errObj = json.error as { message?: string } | undefined;
    throw new Error(errObj?.message || `Google Sheets API error (${res.status}).`);
  }
  return json as T;
}

export interface SpreadsheetMetadata {
  spreadsheetId: string;
  spreadsheetUrl: string;
  title: string;
  sheetTitles: string[];
}

export async function getSpreadsheetMetadata(
  accessToken: string,
  spreadsheetId: string
): Promise<SpreadsheetMetadata> {
  const data = await sheetsFetch<{
    spreadsheetId: string;
    spreadsheetUrl: string;
    properties?: { title?: string };
    sheets?: Array<{ properties?: { title?: string } }>;
  }>(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}?fields=spreadsheetId,spreadsheetUrl,properties.title,sheets.properties.title`,
    accessToken
  );

  return {
    spreadsheetId: data.spreadsheetId,
    spreadsheetUrl: data.spreadsheetUrl,
    title: data.properties?.title || 'Google Spreadsheet',
    sheetTitles: (data.sheets || [])
      .map((s) => s.properties?.title || '')
      .filter(Boolean),
  };
}

export async function createAroSmkSpreadsheet(
  accessToken: string,
  schoolName?: string
): Promise<SpreadsheetMetadata> {
  const title = schoolName?.trim()
    ? `Database AroSMK - ${schoolName.trim()}`
    : 'Database_AroSMK';

  const data = await sheetsFetch<{
    spreadsheetId: string;
    spreadsheetUrl: string;
    properties?: { title?: string };
    sheets?: Array<{ properties?: { sheetId?: number; title?: string } }>;
  }>('https://sheets.googleapis.com/v4/spreadsheets', accessToken, {
    method: 'POST',
    body: JSON.stringify({
      properties: { title, locale: 'id_ID' },
      sheets: ALL_SHEET_NAMES.map((sheetTitle) => ({
        properties: {
          title: sheetTitle,
          gridProperties: { frozenRowCount: 1 },
        },
      })),
    }),
  });

  // Format header rows cleanly across created tabs
  const headerRequests = (data.sheets || []).flatMap((s) => {
    const sheetId = s.properties?.sheetId;
    const sheetTitle = s.properties?.title || '';
    const cols = SHEET_SCHEMAS[sheetTitle]?.length || 1;
    if (sheetId === undefined) return [];
    return [
      {
        repeatCell: {
          range: {
            sheetId,
            startRowIndex: 0,
            endRowIndex: 1,
            startColumnIndex: 0,
            endColumnIndex: cols,
          },
          cell: {
            userEnteredFormat: {
              backgroundColor: { red: 0.059, green: 0.463, blue: 0.431 },
              textFormat: {
                bold: true,
                foregroundColor: { red: 1, green: 1, blue: 1 },
              },
            },
          },
          fields: 'userEnteredFormat(backgroundColor,textFormat)',
        },
      },
    ];
  });

  if (headerRequests.length > 0) {
    await sheetsFetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
        data.spreadsheetId
      )}:batchUpdate`,
      accessToken,
      {
        method: 'POST',
        body: JSON.stringify({ requests: headerRequests }),
      }
    );
  }

  return {
    spreadsheetId: data.spreadsheetId,
    spreadsheetUrl: data.spreadsheetUrl,
    title: data.properties?.title || title,
    sheetTitles: ALL_SHEET_NAMES,
  };
}

function toSheetValues(sheetName: string, rows: Array<Record<string, unknown>>): string[][] {
  const headers = SHEET_SCHEMAS[sheetName];
  const body = rows.map((obj) =>
    headers.map((h) => {
      const val = obj[h];
      if (val === undefined || val === null) return '';
      return String(val);
    })
  );
  return [headers, ...body];
}

export async function pushDatabaseToGoogleSheets(
  accessToken: string,
  spreadsheetId: string,
  db: ClientDatabasePayload
): Promise<SpreadsheetMetadata> {
  const meta = await getSpreadsheetMetadata(accessToken, spreadsheetId);
  const missingTabs = ALL_SHEET_NAMES.filter((t) => !meta.sheetTitles.includes(t));

  if (missingTabs.length > 0) {
    await sheetsFetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
        spreadsheetId
      )}:batchUpdate`,
      accessToken,
      {
        method: 'POST',
        body: JSON.stringify({
          requests: missingTabs.map((title) => ({
            addSheet: {
              properties: { title, gridProperties: { frozenRowCount: 1 } },
            },
          })),
        }),
      }
    );
  }

  await sheetsFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}/values:batchClear`,
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({
        ranges: ALL_SHEET_NAMES.map((t) => `'${t}'!A:Z`),
      }),
    }
  );

  const profileRow: Record<string, unknown> = {
    ...db.schoolProfile,
    spreadsheetId,
    spreadsheetUrl: meta.spreadsheetUrl,
    lastSyncAt: new Date().toLocaleString('id-ID', {
      timeZone: 'Asia/Jakarta',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }),
  };

  const dataPayload = [
    {
      range: `'SchoolProfile'!A1`,
      values: toSheetValues('SchoolProfile', [profileRow]),
    },
    {
      range: `'Students'!A1`,
      values: toSheetValues('Students', db.students as unknown as Array<Record<string, unknown>>),
    },
    {
      range: `'Teachers'!A1`,
      values: toSheetValues('Teachers', db.teachers as unknown as Array<Record<string, unknown>>),
    },
    {
      range: `'Subjects'!A1`,
      values: toSheetValues('Subjects', db.subjects as unknown as Array<Record<string, unknown>>),
    },
    {
      range: `'ClassRooms'!A1`,
      values: toSheetValues('ClassRooms', db.classRooms as unknown as Array<Record<string, unknown>>),
    },
    {
      range: `'SubjectTeachers'!A1`,
      values: toSheetValues(
        'SubjectTeachers',
        db.subjectTeachers as unknown as Array<Record<string, unknown>>
      ),
    },
    {
      range: `'HomeroomTeachers'!A1`,
      values: toSheetValues(
        'HomeroomTeachers',
        db.homeroomTeachers as unknown as Array<Record<string, unknown>>
      ),
    },
    {
      range: `'Journals'!A1`,
      values: toSheetValues('Journals', db.journals as unknown as Array<Record<string, unknown>>),
    },
    {
      range: `'KKTP'!A1`,
      values: toSheetValues('KKTP', db.kktpSettings as unknown as Array<Record<string, unknown>>),
    },
    {
      range: `'Grades'!A1`,
      values: toSheetValues('Grades', db.grades as unknown as Array<Record<string, unknown>>),
    },
    {
      range: `'Attendance'!A1`,
      values: toSheetValues('Attendance', db.attendance as unknown as Array<Record<string, unknown>>),
    },
  ];

  await sheetsFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}/values:batchUpdate`,
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({
        valueInputOption: 'RAW',
        data: dataPayload,
      }),
    }
  );

  return {
    ...meta,
    sheetTitles: Array.from(new Set([...meta.sheetTitles, ...ALL_SHEET_NAMES])),
  };
}

function parseRows(values?: string[][]): Array<Record<string, string>> {
  if (!values || values.length < 2) return [];
  const headers = values[0].map((h) => String(h || '').trim());
  return values.slice(1).map((row) => {
    const obj: Record<string, string> = {};
    headers.forEach((h, i) => {
      if (h) obj[h] = row[i] !== undefined ? String(row[i]) : '';
    });
    return obj;
  });
}

function toBool(v: string | undefined): boolean {
  return String(v || '').toLowerCase() === 'true';
}

function toNumOrNull(v: string | undefined): number | null {
  if (v === undefined || v === null || String(v).trim() === '') return null;
  const parsed = Number(v);
  return Number.isFinite(parsed) ? parsed : null;
}

export async function pullDatabaseFromGoogleSheets(
  accessToken: string,
  spreadsheetId: string
): Promise<{
  metadata: SpreadsheetMetadata;
  data: Partial<ClientDatabasePayload>;
}> {
  const metadata = await getSpreadsheetMetadata(accessToken, spreadsheetId);
  const availableTabs = ALL_SHEET_NAMES.filter((t) => metadata.sheetTitles.includes(t));

  if (availableTabs.length === 0) {
    throw new Error(
      'Spreadsheet belum memiliki tab AroSMK (Students, Teachers, Grades, dll). Gunakan "Kirim ke Google Sheets" terlebih dahulu.'
    );
  }

  const query = availableTabs.map((t) => `ranges=${encodeURIComponent(`'${t}'!A:Z`)}`).join('&');
  const res = await sheetsFetch<{
    valueRanges?: Array<{ range?: string; values?: string[][] }>;
  }>(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}/values:batchGet?${query}`,
    accessToken
  );

  const bySheet: Record<string, Array<Record<string, string>>> = {};
  (res.valueRanges || []).forEach((vr, idx) => {
    const tabName = availableTabs[idx];
    if (tabName) {
      bySheet[tabName] = parseRows(vr.values);
    }
  });

  const data: Partial<ClientDatabasePayload> = {};

  if (bySheet.SchoolProfile && bySheet.SchoolProfile[0]) {
    const sp = bySheet.SchoolProfile[0];
    data.schoolProfile = {
      namaSekolah: sp.namaSekolah || '',
      namaKepalaSekolah: sp.namaKepalaSekolah || '',
      nuptk: sp.nuptk || '',
      npsn: sp.npsn || '',
      akreditasi:
        sp.akreditasi === 'B' || sp.akreditasi === 'C' ? sp.akreditasi : 'A',
      kurikulum: sp.kurikulum || 'Kurikulum Merdeka',
      kodePos: sp.kodePos || '',
      alamatSekolah: sp.alamatSekolah || '',
      telp: sp.telp || '',
      logoDataUrl: sp.logoDataUrl || '',
      gasWebAppUrl: sp.gasWebAppUrl || undefined,
      spreadsheetId,
      spreadsheetUrl: metadata.spreadsheetUrl,
      lastSyncAt: sp.lastSyncAt || undefined,
    } as SchoolProfile;
  }

  if (bySheet.Students) {
    data.students = bySheet.Students.filter((r) => r.nama).map(
      (r, idx): Student => ({
        id: r.id || `std-${idx}`,
        nama: r.nama,
        jenisKelamin: r.jenisKelamin === 'Perempuan' ? 'Perempuan' : 'Laki-laki',
        tingkat: (r.tingkat === 'XI' || r.tingkat === 'XII' ? r.tingkat : 'X') as TingkatKelas,
        jurusan: (r.jurusan === 'AKL' || r.jurusan === 'MP' ? r.jurusan : 'PPLG') as JurusanSMK,
        rombel: (['1', '2', '3', '4', '5'].includes(r.rombel) ? r.rombel : '1') as NomorRombel,
        kelas: r.kelas || `${r.tingkat || 'X'} ${r.jurusan || 'PPLG'} ${r.rombel || '1'}`,
      })
    );
  }

  if (bySheet.Teachers) {
    data.teachers = bySheet.Teachers.filter((r) => r.nama).map(
      (r, idx): Teacher => ({
        id: r.id || `tch-${idx}`,
        nama: r.nama,
        jenisKelamin: r.jenisKelamin === 'Perempuan' ? 'Perempuan' : 'Laki-laki',
        mataPelajaran: r.mataPelajaran || '',
      })
    );
  }

  if (bySheet.Subjects) {
    data.subjects = bySheet.Subjects.filter((r) => r.pelajaran).map(
      (r, idx): SubjectItem => ({
        id: r.id || `sub-${idx}`,
        kodeMapel: r.kodeMapel || '',
        pelajaran: r.pelajaran,
      })
    );
  }

  if (bySheet.ClassRooms) {
    data.classRooms = bySheet.ClassRooms.filter((r) => r.kelas).map(
      (r, idx): ClassRoomItem => ({
        id: r.id || `cls-${idx}`,
        kodeKelas: r.kodeKelas || '',
        rombel: r.rombel || '',
        kelas: r.kelas,
      })
    );
  }

  if (bySheet.SubjectTeachers) {
    data.subjectTeachers = bySheet.SubjectTeachers.filter((r) => r.namaGuru).map(
      (r, idx): SubjectTeacherAssignment => ({
        id: r.id || `st-${idx}`,
        teacherId: r.teacherId || '',
        namaGuru: r.namaGuru,
        jenisKelamin: r.jenisKelamin === 'Perempuan' ? 'Perempuan' : 'Laki-laki',
        mataPelajaran: r.mataPelajaran || '',
        kodeMapel: r.kodeMapel || '',
        kelas: r.kelas || '',
        tugasTambahan: r.tugasTambahan || '',
      })
    );
  }

  if (bySheet.HomeroomTeachers) {
    data.homeroomTeachers = bySheet.HomeroomTeachers.filter((r) => r.namaGuru).map(
      (r, idx): HomeroomTeacherAssignment => ({
        id: r.id || `hr-${idx}`,
        kodeKelas: r.kodeKelas || '',
        rombel: r.rombel || '',
        kelas: r.kelas || '',
        teacherId: r.teacherId || '',
        namaGuru: r.namaGuru,
        jenisKelamin: r.jenisKelamin === 'Perempuan' ? 'Perempuan' : 'Laki-laki',
        mataPelajaran: r.mataPelajaran || '',
        tugasTambahan: r.tugasTambahan || '',
      })
    );
  }

  if (bySheet.Journals) {
    data.journals = bySheet.Journals.filter((r) => r.guruNama).map(
      (r, idx): JournalEntry => ({
        id: r.id || `jrn-${idx}`,
        guruNama: r.guruNama,
        hariTanggal: r.hariTanggal || '',
        kelas: r.kelas || '',
        jamKe: r.jamKe || '',
        mataPelajaran: r.mataPelajaran || '',
        capaianPembelajaran: r.capaianPembelajaran || '',
        tujuanPembelajaran: r.tujuanPembelajaran || '',
        kbm: r.kbm || '',
        refleksiAsesmen: r.refleksiAsesmen || '',
        siswaTidakHadir: r.siswaTidakHadir || '',
      })
    );
  }

  if (bySheet.KKTP) {
    data.kktpSettings = bySheet.KKTP.filter((r) => r.key).map(
      (r): KKTPSetting => ({
        key: r.key,
        nilaiMinimum: Number(r.nilaiMinimum) || 75,
        intervalPerluBimbingan: r.intervalPerluBimbingan || '',
        intervalCukup: r.intervalCukup || '',
        intervalBaik: r.intervalBaik || '',
        intervalSangatBaik: r.intervalSangatBaik || '',
        capaianPembelajaranDasar: r.capaianPembelajaranDasar || '',
      })
    );
  }

  if (bySheet.Grades) {
    data.grades = bySheet.Grades.filter((r) => r.key).map(
      (r): StudentGradeRecord => ({
        key: r.key,
        tahunPelajaran: r.tahunPelajaran || '',
        semester: r.semester === 'Genap' ? 'Genap' : 'Ganjil',
        kelas: r.kelas || '',
        mataPelajaran: r.mataPelajaran || '',
        guruNama: r.guruNama || '',
        studentId: r.studentId || '',
        studentName: r.studentName || '',
        sumatif1: toNumOrNull(r.sumatif1),
        sumatif1Saved: toBool(r.sumatif1Saved),
        sumatif2: toNumOrNull(r.sumatif2),
        sumatif2Saved: toBool(r.sumatif2Saved),
        sumatif3: toNumOrNull(r.sumatif3),
        sumatif3Saved: toBool(r.sumatif3Saved),
        sts: toNumOrNull(r.sts),
        stsSaved: toBool(r.stsSaved),
        sas: toNumOrNull(r.sas),
        sasSaved: toBool(r.sasSaved),
        nilaiSisipan: toNumOrNull(r.nilaiSisipan),
        capaianSisipan: r.capaianSisipan || '',
        nilaiAkhir: toNumOrNull(r.nilaiAkhir),
        capaianAkhir: r.capaianAkhir || '',
        nilaiSikap: r.nilaiSikap || '',
      })
    );
  }

  if (bySheet.Attendance) {
    data.attendance = bySheet.Attendance.filter((r) => r.id).map(
      (r): AttendanceRecord => ({
        id: r.id,
        tanggal: r.tanggal || '',
        kelas: r.kelas || '',
        studentId: r.studentId || '',
        studentName: r.studentName || '',
        status: (['H', 'S', 'I', 'A'].includes(r.status) ? r.status : 'H') as AttendanceStatus,
        saved: toBool(r.saved),
      })
    );
  }

  return { metadata, data };
}
