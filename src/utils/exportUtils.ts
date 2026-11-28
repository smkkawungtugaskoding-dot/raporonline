import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type {
  AppDatabase,
  AttendanceStatus,
  JurusanSMK,
  NomorRombel,
  SchoolProfile,
  Student,
  StudentGradeRecord,
  Teacher,
  TingkatKelas,
  UserAccount,
} from '../types';

export function exportStudentsToXlsx(students: Student[]): void {
  const rows = students.map((s, idx) => ({
    No: idx + 1,
    'Nama Siswa': s.nama,
    'Jenis Kelamin': s.jenisKelamin,
    Kelas: s.kelas,
  }));
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Data Siswa');
  XLSX.writeFile(wb, 'Data_Siswa_AroSMK.xlsx');
}

function parseKelasComponents(kelasStr: string): {
  tingkat: TingkatKelas;
  jurusan: JurusanSMK;
  rombel: NomorRombel;
  kelas: string;
} {
  const cleaned = (kelasStr || '').trim().toUpperCase();
  const parts = cleaned.split(/\s+/);
  const tingkat: TingkatKelas = parts[0] === 'XI' || parts[0] === 'XII' ? parts[0] : 'X';
  const jurusan: JurusanSMK =
    parts[1] === 'AKL' || parts[1] === 'MP' || parts[1] === 'PPLG' ? parts[1] : 'PPLG';
  const rombel: NomorRombel =
    parts[2] === '1' || parts[2] === '2' || parts[2] === '3' || parts[2] === '4' || parts[2] === '5'
      ? parts[2]
      : '1';
  return {
    tingkat,
    jurusan,
    rombel,
    kelas: `${tingkat} ${jurusan} ${rombel}`,
  };
}

export async function importStudentsFromXlsx(file: File): Promise<Student[]> {
  const buffer = await file.arrayBuffer();
  const wb = XLSX.read(buffer, { type: 'array' });
  const sheet = wb.Sheets[wb.SheetNames[0]];
  const raw = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet);
  return raw
    .map((row, idx): Student | null => {
      const nama = String(row['Nama Siswa'] || row['nama'] || row['Nama'] || '').trim();
      if (!nama) return null;
      const jkRaw = String(row['Jenis Kelamin'] || row['JK'] || row['jenisKelamin'] || 'Laki-laki').trim();
      const jenisKelamin: 'Laki-laki' | 'Perempuan' =
        jkRaw.toLowerCase().startsWith('p') ? 'Perempuan' : 'Laki-laki';
      const kelasRaw = String(row['Kelas'] || row['kelas'] || 'X PPLG 1');
      const parsed = parseKelasComponents(kelasRaw);
      return {
        id: `std-imp-${Date.now()}-${idx}`,
        nama,
        jenisKelamin,
        ...parsed,
      };
    })
    .filter((item): item is Student => item !== null);
}

export function exportTeachersToXlsx(teachers: Teacher[]): void {
  const rows = teachers.map((t, idx) => ({
    No: idx + 1,
    'Nama Guru': t.nama,
    'Jenis Kelamin': t.jenisKelamin,
    'Guru Mata Pelajaran': t.mataPelajaran,
  }));
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Data Guru');
  XLSX.writeFile(wb, 'Data_Guru_AroSMK.xlsx');
}

export async function importTeachersFromXlsx(file: File): Promise<Teacher[]> {
  const buffer = await file.arrayBuffer();
  const wb = XLSX.read(buffer, { type: 'array' });
  const sheet = wb.Sheets[wb.SheetNames[0]];
  const raw = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet);
  return raw
    .map((row, idx): Teacher | null => {
      const nama = String(row['Nama Guru'] || row['nama'] || row['Nama'] || '').trim();
      if (!nama) return null;
      const jkRaw = String(row['Jenis Kelamin'] || row['JK'] || 'Laki-laki').trim();
      const jenisKelamin: 'Laki-laki' | 'Perempuan' =
        jkRaw.toLowerCase().startsWith('p') ? 'Perempuan' : 'Laki-laki';
      const mataPelajaran = String(
        row['Guru Mata Pelajaran'] || row['Mata Pelajaran'] || row['Mapel'] || 'Umum'
      ).trim();
      return {
        id: `tch-imp-${Date.now()}-${idx}`,
        nama,
        jenisKelamin,
        mataPelajaran,
      };
    })
    .filter((item): item is Teacher => item !== null);
}

export interface AttendanceRecapRow {
  no: number;
  studentName: string;
  H: number;
  S: number;
  I: number;
  A: number;
  selectedStatus: AttendanceStatus;
}

export function exportAttendancePdf(params: {
  profile: SchoolProfile;
  kelas: string;
  periodeLabel: string;
  waliKelasName: string;
  rows: AttendanceRecapRow[];
}): void {
  const { profile, kelas, periodeLabel, waliKelasName, rows } = params;
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text(profile.namaSekolah.toUpperCase(), 105, 16, { align: 'center' });

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text(
    `${profile.alamatSekolah} · Telp: ${profile.telp} · NPSN: ${profile.npsn}`,
    105,
    22,
    { align: 'center' }
  );
  doc.line(14, 26, 196, 26);

  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('REKAPITULASI ABSENSI SISWA', 105, 34, { align: 'center' });

  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text(`Kelas: ${kelas}`, 14, 42);
  doc.text(`Periode: ${periodeLabel}`, 14, 48);
  doc.text(`Wali Kelas: ${waliKelasName || '-'}`, 14, 54);

  autoTable(doc, {
    startY: 60,
    head: [['No', 'Nama Siswa', 'Hadir (H)', 'Sakit (S)', 'Ijin (I)', 'Alpha (A)', 'Keterangan']],
    body: rows.map((r) => [
      r.no,
      r.studentName,
      r.H,
      r.S,
      r.I,
      r.A,
      r.selectedStatus === 'H'
        ? 'Hadir'
        : r.selectedStatus === 'S'
        ? 'Sakit'
        : r.selectedStatus === 'I'
        ? 'Ijin'
        : 'Alpha',
    ]),
    styles: { fontSize: 9, cellPadding: 2.5 },
    headStyles: { fillColor: [15, 118, 110], textColor: 255 },
    columnStyles: {
      0: { halign: 'center', cellWidth: 12 },
      2: { halign: 'center', cellWidth: 20 },
      3: { halign: 'center', cellWidth: 20 },
      4: { halign: 'center', cellWidth: 20 },
      5: { halign: 'center', cellWidth: 20 },
      6: { halign: 'center', cellWidth: 26 },
    },
  });

  const finalY = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY || 140;
  const sigY = Math.min(finalY + 18, 255);

  doc.setFontSize(10);
  doc.text('Mengetahui,', 14, sigY);
  doc.text('Kepala Sekolah', 14, sigY + 5);
  doc.setFont('helvetica', 'bold');
  doc.text(profile.namaKepalaSekolah || '-', 14, sigY + 26);
  doc.setFont('helvetica', 'normal');
  doc.text(`NUPTK. ${profile.nuptk || '-'}`, 14, sigY + 31);

  doc.text('Wali Kelas,', 138, sigY + 5);
  doc.setFont('helvetica', 'bold');
  doc.text(waliKelasName || '-', 138, sigY + 26);

  doc.save(`Absensi_${kelas.replace(/\s+/g, '_')}.pdf`);
}

export interface RaporSubjectRow {
  no: number;
  mataPelajaran: string;
  guruNama: string;
  nilaiAkhir: number | string;
  capaianKompetensi: string;
}

export interface RaporAttendanceSummary {
  H: number;
  S: number;
  I: number;
  A: number;
}

export interface RaporPdfParams {
  profile: SchoolProfile;
  student: Student;
  tahunPelajaran: string;
  semester: string;
  waliKelasName: string;
  subjectRows: RaporSubjectRow[];
  attendanceSummary: RaporAttendanceSummary;
}

function sanitizeFilePart(value: string): string {
  return (value || 'Dokumen')
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

function buildRaporPdfFilename(
  student: Student,
  tahunPelajaran: string,
  semester: string
): string {
  return `Rapor_${sanitizeFilePart(student.nama)}_${sanitizeFilePart(student.kelas)}_${sanitizeFilePart(semester)}_${sanitizeFilePart(tahunPelajaran)}.pdf`;
}

function formatTanggalIndonesia(date: Date): string {
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

function renderStudentRaporToDoc(doc: jsPDF, params: RaporPdfParams): void {
  const { profile, student, tahunPelajaran, semester, waliKelasName, subjectRows, attendanceSummary } =
    params;

  const schoolName = (profile.namaSekolah || 'SMK').trim();
  const schoolAddress = (profile.alamatSekolah || '-').trim();
  const kodePos = (profile.kodePos || '-').trim();
  const telp = (profile.telp || '-').trim();
  const npsn = (profile.npsn || '-').trim();
  const akreditasi = (profile.akreditasi || '-').trim();
  const kurikulum = (profile.kurikulum || 'Kurikulum Merdeka').trim();

  // Optional school logo in Kop Surat (top-left)
  let hasLogo = false;
  if (profile.logoDataUrl && profile.logoDataUrl.startsWith('data:image/')) {
    try {
      const upper = profile.logoDataUrl.slice(0, 40).toUpperCase();
      const format = upper.includes('PNG')
        ? 'PNG'
        : upper.includes('WEBP')
        ? 'WEBP'
        : 'JPEG';
      doc.addImage(profile.logoDataUrl, format, 14, 11, 18, 18);
      hasLogo = true;
    } catch {
      hasLogo = false;
    }
  }

  const headerCenterX = hasLogo ? 112 : 105;

  doc.setTextColor(15, 23, 42);
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('LAPORAN HASIL BELAJAR (RAPOR) PESERTA DIDIK', headerCenterX, 15, {
    align: 'center',
  });

  doc.setFontSize(11);
  doc.text(schoolName.toUpperCase(), headerCenterX, 21, { align: 'center' });

  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);
  doc.text(
    `${schoolAddress} · Kode Pos ${kodePos} · Telp ${telp}`,
    headerCenterX,
    25.5,
    { align: 'center', maxWidth: hasLogo ? 156 : 180 }
  );
  doc.text(`NPSN: ${npsn} · Akreditasi: ${akreditasi}`, headerCenterX, 29.5, {
    align: 'center',
  });

  // Standard double line under Kop Surat
  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(0.6);
  doc.line(14, 33, 196, 33);
  doc.setLineWidth(0.2);
  doc.line(14, 34.2, 196, 34.2);

  // Student Metadata Block
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(9.5);
  doc.setFont('helvetica', 'normal');
  doc.text(`Nama Peserta Didik : ${student.nama}`, 14, 41);
  doc.text(`Jenis Kelamin      : ${student.jenisKelamin}`, 14, 46.5);
  doc.text(`Kelas / Kompetensi : ${student.kelas}`, 14, 52);

  doc.text(`Tahun Pelajaran : ${tahunPelajaran}`, 124, 41);
  doc.text(`Semester        : ${semester}`, 124, 46.5);
  doc.text(`Kurikulum       : ${kurikulum}`, 124, 52);

  const tableRows =
    subjectRows.length > 0
      ? subjectRows.map((r) => [
          r.no,
          `${r.mataPelajaran}\n(${r.guruNama || '-'})`,
          r.nilaiAkhir,
          r.capaianKompetensi,
        ])
      : [['-', 'Belum ada mata pelajaran terhubung ke kelas ini.', '-', '-']];

  autoTable(doc, {
    startY: 58,
    head: [['No', 'Mata Pelajaran', 'Nilai Akhir', 'Capaian Kompetensi']],
    body: tableRows,
    showHead: 'everyPage',
    styles: {
      fontSize: 8.5,
      cellPadding: 2.8,
      valign: 'top',
      textColor: [30, 41, 59],
      lineColor: [203, 213, 225],
      lineWidth: 0.2,
    },
    headStyles: {
      fillColor: [15, 118, 110],
      textColor: 255,
      fontStyle: 'bold',
    },
    columnStyles: {
      0: { halign: 'center', cellWidth: 10 },
      1: { cellWidth: 48 },
      2: { halign: 'center', cellWidth: 22, fontStyle: 'bold' },
      3: { cellWidth: 102 },
    },
    margin: { left: 14, right: 14, bottom: 20 },
  });

  let currentY =
    (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY || 130;

  // Ensure enough space for attendance recap table (~45mm)
  if (currentY + 46 > 280) {
    doc.addPage();
    currentY = 18;
  } else {
    currentY += 8;
  }

  autoTable(doc, {
    startY: currentY,
    head: [['Rekapitulasi Ketidakhadiran', 'Jumlah Hari']],
    body: [
      ['Hadir (H)', `${attendanceSummary.H} hari`],
      ['Sakit (S)', `${attendanceSummary.S} hari`],
      ['Ijin (I)', `${attendanceSummary.I} hari`],
      ['Tanpa Keterangan (Alpha)', `${attendanceSummary.A} hari`],
    ],
    styles: {
      fontSize: 8.5,
      cellPadding: 2.2,
      textColor: [30, 41, 59],
      lineColor: [203, 213, 225],
      lineWidth: 0.2,
    },
    headStyles: { fillColor: [51, 65, 85], textColor: 255, fontStyle: 'bold' },
    columnStyles: {
      0: { cellWidth: 56 },
      1: { halign: 'right', cellWidth: 29 },
    },
    tableWidth: 85,
    margin: { left: 14, right: 14, bottom: 18 },
  });

  const afterAttendanceY =
    (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ||
    currentY + 34;

  // Ensure enough space for signature block (~40mm) so it never overlaps tables
  let sigY = afterAttendanceY + 12;
  if (sigY + 36 > 282) {
    doc.addPage();
    sigY = 24;
  }

  const tanggalCetak = formatTanggalIndonesia(new Date());

  doc.setTextColor(15, 23, 42);
  doc.setFontSize(9.5);
  doc.setFont('helvetica', 'normal');
  doc.text('Mengetahui,', 14, sigY);
  doc.text('Kepala Sekolah', 14, sigY + 5);
  doc.setFont('helvetica', 'bold');
  doc.text(profile.namaKepalaSekolah || '-', 14, sigY + 25);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(`NUPTK. ${profile.nuptk || '-'}`, 14, sigY + 30);

  doc.setFontSize(9.5);
  doc.text(`Dicetak pada ${tanggalCetak}`, 132, sigY);
  doc.text(`Wali Kelas ${student.kelas},`, 132, sigY + 5);
  doc.setFont('helvetica', 'bold');
  doc.text(waliKelasName || '-', 132, sigY + 25);
}

function buildSingleRaporDocument(params: RaporPdfParams): {
  doc: jsPDF;
  filename: string;
} {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  doc.setProperties({
    title: `Rapor ${params.student.nama} - ${params.student.kelas}`,
    subject: `Laporan Hasil Belajar Semester ${params.semester} ${params.tahunPelajaran}`,
    author: params.waliKelasName || 'Wali Kelas',
    creator: 'AroSMK - Aplikasi Rapor Online SMK',
  });
  renderStudentRaporToDoc(doc, params);
  return {
    doc,
    filename: buildRaporPdfFilename(params.student, params.tahunPelajaran, params.semester),
  };
}

export function exportRaporPdf(params: RaporPdfParams): string {
  const { doc, filename } = buildSingleRaporDocument(params);
  doc.save(filename);
  return filename;
}

export async function shareRaporPdf(
  params: RaporPdfParams
): Promise<{ shared: boolean; filename: string }> {
  const { doc, filename } = buildSingleRaporDocument(params);
  const pdfBlob = doc.output('blob');
  const pdfFile = new File([pdfBlob], filename, { type: 'application/pdf' });

  const canShareFiles =
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof navigator.canShare === 'function' &&
    navigator.canShare({ files: [pdfFile] });

  if (canShareFiles) {
    await navigator.share({
      title: `Rapor ${params.student.nama} (${params.student.kelas})`,
      text: `Laporan Hasil Belajar ${params.student.nama} - Semester ${params.semester} Tahun Pelajaran ${params.tahunPelajaran}`,
      files: [pdfFile],
    });
    return { shared: true, filename };
  }

  doc.save(filename);
  return { shared: false, filename };
}

export function exportClassRaporPdf(params: {
  profile: SchoolProfile;
  kelas: string;
  tahunPelajaran: string;
  semester: string;
  waliKelasName: string;
  entries: Array<{
    student: Student;
    subjectRows: RaporSubjectRow[];
    attendanceSummary: RaporAttendanceSummary;
  }>;
}): string {
  const { profile, kelas, tahunPelajaran, semester, waliKelasName, entries } = params;
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  doc.setProperties({
    title: `Rekap Rapor PDF Kelas ${kelas}`,
    subject: `Laporan Hasil Belajar Kelas ${kelas} Semester ${semester} ${tahunPelajaran}`,
    author: waliKelasName || 'Wali Kelas',
    creator: 'AroSMK - Aplikasi Rapor Online SMK',
  });

  entries.forEach((entry, idx) => {
    if (idx > 0) doc.addPage();
    renderStudentRaporToDoc(doc, {
      profile,
      student: entry.student,
      tahunPelajaran,
      semester,
      waliKelasName,
      subjectRows: entry.subjectRows,
      attendanceSummary: entry.attendanceSummary,
    });
  });

  const filename = `Rapor_Kelas_${sanitizeFilePart(kelas)}_${sanitizeFilePart(semester)}_${sanitizeFilePart(tahunPelajaran)}.pdf`;
  doc.save(filename);
  return filename;
}

export function exportRaporToXlsx(params: {
  kelas: string;
  tahunPelajaran: string;
  semester: string;
  students: Student[];
  grades: StudentGradeRecord[];
  subjects: string[];
}): void {
  const { kelas, tahunPelajaran, semester, students, grades, subjects } = params;
  const rows = students.map((s, idx) => {
    const base: Record<string, string | number> = {
      No: idx + 1,
      'Nama Siswa': s.nama,
      Kelas: s.kelas,
      'Tahun Pelajaran': tahunPelajaran,
      Semester: semester,
    };
    subjects.forEach((subj) => {
      const rec = grades.find(
        (g) =>
          g.studentId === s.id &&
          g.kelas === kelas &&
          g.tahunPelajaran === tahunPelajaran &&
          g.semester === semester &&
          g.mataPelajaran === subj
      );
      base[`${subj} (Nilai Akhir)`] = rec?.nilaiAkhir ?? '-';
      base[`${subj} (Capaian)`] = rec?.capaianAkhir || '-';
    });
    return base;
  });

  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Rekap Rapor');
  XLSX.writeFile(wb, `Rekap_Rapor_${kelas.replace(/\s+/g, '_')}.xlsx`);
}

export function exportFullDatabaseXlsx(db: Omit<AppDatabase, 'users'>): void {
  const wb = XLSX.utils.book_new();
  const safeSheet = (name: string, data: unknown[]) => {
    const rows = data.length > 0 ? (data as Array<Record<string, unknown>>) : [{ Info: 'Kosong' }];
    const ws = XLSX.utils.json_to_sheet(rows);
    XLSX.utils.book_append_sheet(wb, ws, name);
  };

  safeSheet('SchoolProfile', [
    {
      namaSekolah: db.schoolProfile.namaSekolah,
      namaKepalaSekolah: db.schoolProfile.namaKepalaSekolah,
      nuptk: db.schoolProfile.nuptk,
      npsn: db.schoolProfile.npsn,
      akreditasi: db.schoolProfile.akreditasi,
      kurikulum: db.schoolProfile.kurikulum,
      kodePos: db.schoolProfile.kodePos,
      alamatSekolah: db.schoolProfile.alamatSekolah,
      telp: db.schoolProfile.telp,
    },
  ]);
  safeSheet('Students', db.students);
  safeSheet('Teachers', db.teachers);
  safeSheet('Subjects', db.subjects);
  safeSheet('ClassRooms', db.classRooms);
  safeSheet('SubjectTeachers', db.subjectTeachers);
  safeSheet('HomeroomTeachers', db.homeroomTeachers);
  safeSheet('Journals', db.journals);
  safeSheet('KKTP', db.kktpSettings);
  safeSheet('Grades', db.grades);
  safeSheet('Attendance', db.attendance);

  XLSX.writeFile(wb, 'Database_AroSMK_Spreadsheet.xlsx');
}

export type BackupDatabaseInput = Omit<AppDatabase, 'users'> & {
  users?: Array<Omit<UserAccount, 'password'>>;
};

export function triggerJsonBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportDatabaseToJson(db: BackupDatabaseInput): string {
  const now = new Date();
  const dateTag = now.toISOString().slice(0, 10);
  const filename = `Backup_Database_AroSMK_${dateTag}.json`;
  const payload = {
    backupMeta: {
      app: 'AroSMK - Aplikasi Rapor Online SMK',
      exportedAt: now.toISOString(),
      formatVersion: '1.0',
    },
    users: db.users ?? [],
    schoolProfile: db.schoolProfile,
    students: db.students,
    teachers: db.teachers,
    subjects: db.subjects,
    classRooms: db.classRooms,
    subjectTeachers: db.subjectTeachers,
    homeroomTeachers: db.homeroomTeachers,
    journals: db.journals,
    kktpSettings: db.kktpSettings,
    grades: db.grades,
    attendance: db.attendance,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  triggerJsonBlobDownload(blob, filename);
  return filename;
}
