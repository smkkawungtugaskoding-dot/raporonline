/**
 * AroSMK — Aplikasi Rapor Online SMK
 * Google Apps Script Backend (Database Spreadsheet Otomatis)
 */

const SHEET_SCHEMAS = {
  Users: ['id', 'username', 'passwordHash', 'role', 'fullName', 'createdAt'],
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

function getSpreadsheet_() {
  const props = PropertiesService.getScriptProperties();
  const ssId = props.getProperty('AROSMK_SPREADSHEET_ID');
  if (ssId) {
    try {
      return SpreadsheetApp.openById(ssId);
    } catch (e) {
      // Fallback if spreadsheet was moved/deleted
    }
  }
  const active = SpreadsheetApp.getActiveSpreadsheet();
  if (active) {
    props.setProperty('AROSMK_SPREADSHEET_ID', active.getId());
    return active;
  }
  const created = SpreadsheetApp.create('Database_AroSMK');
  props.setProperty('AROSMK_SPREADSHEET_ID', created.getId());
  return created;
}

function hashText_(text) {
  const raw = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, text);
  return raw
    .map(function (b) {
      const hex = (b < 0 ? b + 256 : b).toString(16);
      return hex.length === 1 ? '0' + hex : hex;
    })
    .join('');
}

/**
 * Jalankan fungsi ini sekali atau otomatis saat doGet() untuk membuat struktur tabel Spreadsheet.
 */
function setupDatabase() {
  const ss = getSpreadsheet_();
  Object.keys(SHEET_SCHEMAS).forEach(function (sheetName) {
    let sheet = ss.getSheetByName(sheetName);
    if (!sheet) {
      sheet = ss.insertSheet(sheetName);
    }
    const headers = SHEET_SCHEMAS[sheetName];
    if (sheet.getLastRow() === 0 || sheet.getLastColumn() < headers.length) {
      sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
      sheet
        .getRange(1, 1, 1, headers.length)
        .setFontWeight('bold')
        .setBackground('#0F766E')
        .setFontColor('#FFFFFF');
      sheet.setFrozenRows(1);
    }
  });

  return ss.getUrl();
}

function doGet(e) {
  setupDatabase();
  if (e && e.parameter && e.parameter.action === 'pull') {
    const stateData = getAppState();
    stateData.spreadsheetUrl = getSpreadsheet_().getUrl();
    return ContentService.createTextOutput(JSON.stringify({ ok: true, data: stateData }))
      .setMimeType(ContentService.MimeType.JSON);
  }
  const profile = readObjects_('SchoolProfile')[0] || {};
  const template = HtmlService.createTemplateFromFile('Index');
  template.initialSchoolLogo = profile.logoDataUrl || '';
  template.initialSchoolName = profile.namaSekolah || 'AroSMK';

  const output = template
    .evaluate()
    .setTitle('AroSMK — Aplikasi Rapor Online SMK')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1.0');

  if (profile.logoDataUrl && profile.logoDataUrl.indexOf('http') === 0) {
    output.setFaviconUrl(profile.logoDataUrl);
  }
  return output;
}

function readObjects_(sheetName) {
  const ss = getSpreadsheet_();
  const sheet = ss.getSheetByName(sheetName);
  if (!sheet || sheet.getLastRow() < 2) return [];
  const headers = SHEET_SCHEMAS[sheetName];
  const values = sheet.getRange(2, 1, sheet.getLastRow() - 1, headers.length).getValues();
  return values.map(function (row) {
    const obj = {};
    headers.forEach(function (h, i) {
      let val = row[i];
      if (val === 'true') val = true;
      else if (val === 'false') val = false;
      obj[h] = val;
    });
    return obj;
  });
}

function writeObjects_(sheetName, objects) {
  const ss = getSpreadsheet_();
  const sheet = ss.getSheetByName(sheetName);
  const headers = SHEET_SCHEMAS[sheetName];
  if (sheet.getLastRow() > 1) {
    sheet.getRange(2, 1, sheet.getLastRow() - 1, headers.length).clearContent();
  }
  if (!objects || objects.length === 0) return true;
  const rows = objects.map(function (obj) {
    return headers.map(function (h) {
      const v = obj[h];
      return v === undefined || v === null ? '' : v;
    });
  });
  sheet.getRange(2, 1, rows.length, headers.length).setValues(rows);
  return true;
}

function getAppState() {
  setupDatabase();
  return {
    schoolProfile: readObjects_('SchoolProfile')[0] || {},
    students: readObjects_('Students'),
    teachers: readObjects_('Teachers'),
    subjects: readObjects_('Subjects'),
    classRooms: readObjects_('ClassRooms'),
    subjectTeachers: readObjects_('SubjectTeachers'),
    homeroomTeachers: readObjects_('HomeroomTeachers'),
    journals: readObjects_('Journals'),
    kktpSettings: readObjects_('KKTP'),
    grades: readObjects_('Grades'),
    attendance: readObjects_('Attendance'),
  };
}

function loginUser(username, password, role) {
  const users = readObjects_('Users');
  if (users.length === 0) {
    return {
      ok: false,
      error: 'Belum ada akun terdaftar. Silakan buat akun terlebih dahulu di menu Pengguna Baru.',
    };
  }
  const hash = hashText_(String(password || ''));
  const target = String(username || '').trim().toLowerCase();
  const found = users.find(function (u) {
    return (
      String(u.username).trim().toLowerCase() === target &&
      (!role || u.role === role) &&
      u.passwordHash === hash
    );
  });
  if (!found) {
    return { ok: false, error: 'Username atau password tidak sesuai.' };
  }
  return {
    ok: true,
    user: {
      id: found.id,
      username: found.username,
      role: found.role,
      fullName: found.fullName,
      loginTime: Utilities.formatDate(
        new Date(),
        Session.getScriptTimeZone(),
        'EEEE, dd MMMM yyyy HH:mm'
      ),
    },
  };
}

function registerUser(username, password, role, fullName) {
  const cleanUser = String(username || '').trim();
  const cleanName = String(fullName || '').trim();
  if (!cleanUser || !password || !role || !cleanName) {
    return { ok: false, error: 'Semua kolom wajib diisi.' };
  }
  const users = readObjects_('Users');
  const exists = users.some(function (u) {
    return String(u.username).trim().toLowerCase() === cleanUser.toLowerCase();
  });
  if (exists) {
    return { ok: false, error: 'Username sudah terdaftar.' };
  }
  const ss = getSpreadsheet_();
  const sheet = ss.getSheetByName('Users');
  sheet.appendRow([
    'usr-' + Date.now(),
    cleanUser,
    hashText_(String(password)),
    role,
    cleanName,
    new Date().toISOString(),
  ]);
  return { ok: true };
}

function saveSchoolProfile(profile) {
  writeObjects_('SchoolProfile', [profile]);
  return { ok: true };
}

function saveCollection(sheetName, items) {
  if (!SHEET_SCHEMAS[sheetName] || sheetName === 'Users') {
    throw new Error('Sheet tidak diizinkan');
  }
  writeObjects_(sheetName, items);
  return { ok: true };
}

/**
 * Endpoint HTTP POST untuk sinkronisasi otomatis dari aplikasi web / HP ke Google Spreadsheet.
 */
function doPost(e) {
  setupDatabase();
  try {
    const payload = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (payload.action === 'syncPull') {
      const stateData = getAppState();
      stateData.spreadsheetUrl = getSpreadsheet_().getUrl();
      return ContentService.createTextOutput(JSON.stringify({ ok: true, data: stateData }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    const data = payload.data || payload;
    if (Array.isArray(data.users)) {
      const existingUsers = readObjects_('Users');
      const existingHashByUsername = {};
      existingUsers.forEach(function (u) {
        if (u.username) {
          existingHashByUsername[String(u.username).trim().toLowerCase()] = u.passwordHash || '';
        }
      });
      const mergedUsers = data.users.map(function (u) {
        const key = String(u.username || '').trim().toLowerCase();
        const incomingHash = u.passwordHash && u.passwordHash !== '[synced-from-server]' ? u.passwordHash : '';
        return {
          id: u.id || 'usr-' + Date.now(),
          username: u.username || '',
          passwordHash: incomingHash || existingHashByUsername[key] || '',
          role: u.role || 'guru',
          fullName: u.fullName || '',
          createdAt: u.createdAt || new Date().toISOString(),
        };
      });
      writeObjects_('Users', mergedUsers);
    }
    if (data.schoolProfile) writeObjects_('SchoolProfile', [data.schoolProfile]);
    if (Array.isArray(data.students)) writeObjects_('Students', data.students);
    if (Array.isArray(data.teachers)) writeObjects_('Teachers', data.teachers);
    if (Array.isArray(data.subjects)) writeObjects_('Subjects', data.subjects);
    if (Array.isArray(data.classRooms)) writeObjects_('ClassRooms', data.classRooms);
    if (Array.isArray(data.subjectTeachers)) writeObjects_('SubjectTeachers', data.subjectTeachers);
    if (Array.isArray(data.homeroomTeachers)) writeObjects_('HomeroomTeachers', data.homeroomTeachers);
    if (Array.isArray(data.journals)) writeObjects_('Journals', data.journals);
    if (Array.isArray(data.kktpSettings)) writeObjects_('KKTP', data.kktpSettings);
    if (Array.isArray(data.grades)) writeObjects_('Grades', data.grades);
    if (Array.isArray(data.attendance)) writeObjects_('Attendance', data.attendance);

    return ContentService.createTextOutput(
      JSON.stringify({
        ok: true,
        spreadsheetUrl: getSpreadsheet_().getUrl(),
        syncedAt: new Date().toISOString(),
      })
    ).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(
      JSON.stringify({ ok: false, error: String(err) })
    ).setMimeType(ContentService.MimeType.JSON);
  }
}
