export type UserRole = 'admin' | 'guru';

export interface UserAccount {
  id: string;
  username: string;
  password: string;
  role: UserRole;
  fullName: string;
  createdAt: string;
}

export interface SessionUser {
  id: string;
  username: string;
  role: UserRole;
  fullName: string;
  loginTime: string;
}

export type TingkatKelas = 'X' | 'XI' | 'XII';
export type JurusanSMK = 'AKL' | 'MP' | 'PPLG';
export type NomorRombel = '1' | '2' | '3' | '4' | '5';

export interface Student {
  id: string;
  nama: string;
  jenisKelamin: 'Laki-laki' | 'Perempuan';
  tingkat: TingkatKelas;
  jurusan: JurusanSMK;
  rombel: NomorRombel;
  kelas: string; // e.g. "X PPLG 1"
}

export interface Teacher {
  id: string;
  nama: string;
  jenisKelamin: 'Laki-laki' | 'Perempuan';
  mataPelajaran: string;
}

export interface SubjectItem {
  id: string;
  kodeMapel: string;
  pelajaran: string;
}

export interface ClassRoomItem {
  id: string;
  kodeKelas: string;
  rombel: string;
  kelas: string; // e.g. "X PPLG 1"
}

export interface SubjectTeacherAssignment {
  id: string;
  teacherId: string;
  namaGuru: string;
  jenisKelamin: 'Laki-laki' | 'Perempuan';
  mataPelajaran: string;
  kodeMapel: string;
  kelas: string;
  tugasTambahan: string;
}

export interface HomeroomTeacherAssignment {
  id: string;
  kodeKelas: string;
  rombel: string;
  kelas: string;
  teacherId: string;
  namaGuru: string;
  jenisKelamin: 'Laki-laki' | 'Perempuan';
  mataPelajaran: string;
  tugasTambahan: string;
}

export interface SchoolProfile {
  namaSekolah: string;
  namaKepalaSekolah: string;
  nuptk: string;
  npsn: string;
  akreditasi: 'A' | 'B' | 'C';
  kurikulum: string;
  kodePos: string;
  alamatSekolah: string;
  telp: string;
  logoDataUrl: string;
  gasWebAppUrl?: string;
  spreadsheetId?: string;
  spreadsheetUrl?: string;
  lastSyncAt?: string;
}

export interface JournalEntry {
  id: string;
  guruNama: string;
  hariTanggal: string;
  kelas: string;
  jamKe: string;
  mataPelajaran: string;
  capaianPembelajaran: string;
  tujuanPembelajaran: string;
  kbm: string;
  refleksiAsesmen: string;
  siswaTidakHadir: string;
}

export interface KKTPSetting {
  key: string; // `${tahunPelajaran}|${semester}|${kelas}|${mataPelajaran}`
  nilaiMinimum: number;
  intervalPerluBimbingan: string;
  intervalCukup: string;
  intervalBaik: string;
  intervalSangatBaik: string;
  capaianPembelajaranDasar: string;
}

export interface StudentGradeRecord {
  key: string; // `${tahunPelajaran}|${semester}|${kelas}|${mataPelajaran}|${studentId}`
  tahunPelajaran: string;
  semester: 'Ganjil' | 'Genap';
  kelas: string;
  mataPelajaran: string;
  guruNama: string;
  studentId: string;
  studentName: string;
  sumatif1: number | null;
  sumatif1Saved: boolean;
  sumatif2: number | null;
  sumatif2Saved: boolean;
  sumatif3: number | null;
  sumatif3Saved: boolean;
  sts: number | null;
  stsSaved: boolean;
  sas: number | null;
  sasSaved: boolean;
  nilaiSisipan: number | null;
  capaianSisipan: string;
  nilaiAkhir: number | null;
  capaianAkhir: string;
  nilaiSikap: string;
}

export type AttendanceStatus = 'H' | 'S' | 'I' | 'A';

export interface AttendanceRecord {
  id: string; // `${tanggal}|${kelas}|${studentId}`
  tanggal: string; // YYYY-MM-DD
  kelas: string;
  studentId: string;
  studentName: string;
  status: AttendanceStatus;
  saved: boolean;
}

export interface AppDatabase {
  users: UserAccount[];
  schoolProfile: SchoolProfile;
  students: Student[];
  teachers: Teacher[];
  subjects: SubjectItem[];
  classRooms: ClassRoomItem[];
  subjectTeachers: SubjectTeacherAssignment[];
  homeroomTeachers: HomeroomTeacherAssignment[];
  journals: JournalEntry[];
  kktpSettings: KKTPSetting[];
  grades: StudentGradeRecord[];
  attendance: AttendanceRecord[];
}
