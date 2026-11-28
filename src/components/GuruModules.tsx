import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Calculator,
  Check,
  Download,
  Edit3,
  Eye,
  FileSpreadsheet,
  FileText,
  Plus,
  Printer,
  Save,
  Share2,
  Trash2,
  X,
} from 'lucide-react';
import type {
  AttendanceRecord,
  AttendanceStatus,
  HomeroomTeacherAssignment,
  JournalEntry,
  KKTPSetting,
  SchoolProfile,
  SessionUser,
  Student,
  StudentGradeRecord,
  SubjectTeacherAssignment,
} from '../types';
import {
  exportAttendancePdf,
  exportClassRaporPdf,
  exportRaporPdf,
  exportRaporToXlsx,
  shareRaporPdf,
} from '../utils/exportUtils';

/* =========================================================
   1. MENU JURNAL PEMBELAJARAN
   ========================================================= */
interface MenuJurnalProps {
  user: SessionUser;
  journals: JournalEntry[];
  subjectTeachers: SubjectTeacherAssignment[];
  students: Student[];
  onSaveJournals: (next: JournalEntry[]) => Promise<void>;
  onToast: (msg: string, type?: 'success' | 'error') => void;
}

export function MenuJurnalPembelajaran({
  user,
  journals,
  subjectTeachers,
  students,
  onSaveJournals,
  onToast,
}: MenuJurnalProps) {
  const teacherClasses = useMemo(() => {
    const mine = subjectTeachers.filter(
      (st) => st.namaGuru.toLowerCase() === user.fullName.toLowerCase()
    );
    if (mine.length > 0) return Array.from(new Set(mine.map((m) => m.kelas)));
    return Array.from(new Set(students.map((s) => s.kelas))).sort();
  }, [subjectTeachers, students, user.fullName]);

  const teacherSubjects = useMemo(() => {
    const mine = subjectTeachers.filter(
      (st) => st.namaGuru.toLowerCase() === user.fullName.toLowerCase()
    );
    if (mine.length > 0) return Array.from(new Set(mine.map((m) => m.mataPelajaran)));
    return Array.from(new Set(subjectTeachers.map((s) => s.mataPelajaran)));
  }, [subjectTeachers, user.fullName]);

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [hariTanggal, setHariTanggal] = useState(new Date().toISOString().slice(0, 10));
  const [kelas, setKelas] = useState(teacherClasses[0] || '');
  const [jamKe, setJamKe] = useState('1 - 2');
  const [mataPelajaran, setMataPelajaran] = useState(teacherSubjects[0] || '');
  const [capaianPembelajaran, setCapaianPembelajaran] = useState('');
  const [tujuanPembelajaran, setTujuanPembelajaran] = useState('');
  const [kbm, setKbm] = useState('');
  const [refleksiAsesmen, setRefleksiAsesmen] = useState('');
  const [siswaTidakHadir, setSiswaTidakHadir] = useState('-');
  const [filterKelas, setFilterKelas] = useState('');

  const filteredJournals = useMemo(() => {
    return [...journals]
      .sort((a, b) => b.hariTanggal.localeCompare(a.hariTanggal))
      .filter((j) => (!filterKelas ? true : j.kelas === filterKelas));
  }, [journals, filterKelas]);

  const resetForm = () => {
    setEditingId(null);
    setHariTanggal(new Date().toISOString().slice(0, 10));
    setKelas(teacherClasses[0] || '');
    setJamKe('1 - 2');
    setMataPelajaran(teacherSubjects[0] || '');
    setCapaianPembelajaran('');
    setTujuanPembelajaran('');
    setKbm('');
    setRefleksiAsesmen('');
    setSiswaTidakHadir('-');
    setShowForm(false);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!capaianPembelajaran.trim() || !tujuanPembelajaran.trim() || !kbm.trim()) {
      onToast('Capaian Pembelajaran, Tujuan Pembelajaran, dan KBM wajib diisi.', 'error');
      return;
    }
    if (editingId) {
      const updated = journals.map((j) =>
        j.id === editingId
          ? {
              ...j,
              hariTanggal,
              kelas,
              jamKe,
              mataPelajaran,
              capaianPembelajaran: capaianPembelajaran.trim(),
              tujuanPembelajaran: tujuanPembelajaran.trim(),
              kbm: kbm.trim(),
              refleksiAsesmen: refleksiAsesmen.trim(),
              siswaTidakHadir: siswaTidakHadir.trim() || '-',
            }
          : j
      );
      await onSaveJournals(updated);
      onToast('Jurnal pembelajaran berhasil diperbarui.', 'success');
    } else {
      const entry: JournalEntry = {
        id: `jrn-${Date.now()}`,
        guruNama: user.fullName,
        hariTanggal,
        kelas,
        jamKe,
        mataPelajaran,
        capaianPembelajaran: capaianPembelajaran.trim(),
        tujuanPembelajaran: tujuanPembelajaran.trim(),
        kbm: kbm.trim(),
        refleksiAsesmen: refleksiAsesmen.trim(),
        siswaTidakHadir: siswaTidakHadir.trim() || '-',
      };
      await onSaveJournals([entry, ...journals]);
      onToast('Jurnal pembelajaran berhasil disimpan.', 'success');
    }
    resetForm();
  };

  return (
    <div className="space-y-6">
      {/* Jadwal Pelajaran Ringkas */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-slate-900">Jurnal Pembelajaran & Jadwal Mengajar</h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Catat kegiatan pembelajaran harian, refleksi guru, asesmen, dan ketidakhadiran siswa.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => (showForm ? resetForm() : setShowForm(true))}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>{showForm ? 'Tutup Form' : 'Isi Jurnal Mengajar'}</span>
            </button>
          </div>
        </div>

        {/* Jadwal Diampu Guru */}
        {subjectTeachers.length > 0 && (
          <div className="mt-4 pt-4 border-t border-slate-100">
            <p className="text-xs font-semibold text-slate-600 mb-2">Jadwal & Penugasan Mata Pelajaran Terdaftar:</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {subjectTeachers.map((st) => (
                <div
                  key={st.id}
                  className="rounded-xl border border-slate-200/80 bg-slate-50/70 px-3.5 py-2.5 text-xs"
                >
                  <p className="font-bold text-slate-900">{st.kelas} · {st.mataPelajaran}</p>
                  <p className="text-slate-500 mt-0.5">{st.namaGuru}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Form Input Jurnal */}
        {showForm && (
          <form onSubmit={handleSubmit} className="mt-6 pt-6 border-t border-slate-100 grid grid-cols-1 md:grid-cols-12 gap-4">
            <div className="md:col-span-3">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Hari / Tanggal</label>
              <input
                type="date"
                value={hariTanggal}
                onChange={(e) => setHariTanggal(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm font-mono-tabular"
              />
            </div>
            <div className="md:col-span-3">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Kelas</label>
              <select
                value={kelas}
                onChange={(e) => setKelas(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm bg-white"
              >
                {Array.from(new Set([...teacherClasses, ...students.map((s) => s.kelas)])).map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Jam Ke-</label>
              <input
                type="text"
                value={jamKe}
                onChange={(e) => setJamKe(e.target.value)}
                placeholder="1 - 3"
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm font-mono-tabular"
              />
            </div>
            <div className="md:col-span-4">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Mata Pelajaran</label>
              <input
                type="text"
                value={mataPelajaran}
                onChange={(e) => setMataPelajaran(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div className="md:col-span-6">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Capaian Pembelajaran</label>
              <textarea
                rows={2}
                value={capaianPembelajaran}
                onChange={(e) => setCapaianPembelajaran(e.target.value)}
                className="w-full p-3 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div className="md:col-span-6">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Tujuan Pembelajaran</label>
              <textarea
                rows={2}
                value={tujuanPembelajaran}
                onChange={(e) => setTujuanPembelajaran(e.target.value)}
                className="w-full p-3 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div className="md:col-span-4">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">KBM (Kegiatan Belajar Mengajar)</label>
              <textarea
                rows={2}
                value={kbm}
                onChange={(e) => setKbm(e.target.value)}
                className="w-full p-3 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div className="md:col-span-5">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Refleksi Guru dan Asesmen Pembelajaran
              </label>
              <textarea
                rows={2}
                value={refleksiAsesmen}
                onChange={(e) => setRefleksiAsesmen(e.target.value)}
                className="w-full p-3 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div className="md:col-span-3">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Siswa Tidak Hadir</label>
              <textarea
                rows={2}
                value={siswaTidakHadir}
                onChange={(e) => setSiswaTidakHadir(e.target.value)}
                placeholder="Nama siswa atau -"
                className="w-full p-3 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div className="md:col-span-12 flex justify-end gap-2">
              <button
                type="button"
                onClick={resetForm}
                className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold"
              >
                {editingId ? 'Perbarui Jurnal' : 'Simpan Jurnal'}
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Tabel Jurnal Pembelajaran */}
      <div className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden">
        <div className="p-4 sm:px-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-3">
            <label className="text-xs font-semibold text-slate-600">Filter Kelas:</label>
            <select
              value={filterKelas}
              onChange={(e) => setFilterKelas(e.target.value)}
              className="h-9 px-3 rounded-xl border border-slate-200 text-sm bg-white"
            >
              <option value="">Semua Kelas</option>
              {Array.from(new Set(journals.map((j) => j.kelas))).map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>
          </div>
          <span className="text-xs font-mono-tabular text-slate-500">{filteredJournals.length} entri jurnal</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs sm:text-sm text-left">
            <thead className="bg-slate-50/80 border-b border-slate-200 text-xs font-semibold text-slate-600">
              <tr>
                <th className="py-3 px-3 text-center w-10">No</th>
                <th className="py-3 px-3 whitespace-nowrap">Hari/Tanggal</th>
                <th className="py-3 px-3 whitespace-nowrap">Kelas</th>
                <th className="py-3 px-3 whitespace-nowrap">Jam Ke-</th>
                <th className="py-3 px-3 min-w-[180px]">Capaian Pembelajaran</th>
                <th className="py-3 px-3 min-w-[180px]">Tujuan Pembelajaran</th>
                <th className="py-3 px-3 min-w-[160px]">KBM</th>
                <th className="py-3 px-3 min-w-[180px]">Refleksi Guru & Asesmen</th>
                <th className="py-3 px-3 min-w-[120px]">Siswa Tidak Hadir</th>
                <th className="py-3 px-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 align-top">
              {filteredJournals.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-12 text-center text-slate-500">
                    Belum ada jurnal pembelajaran tercatat.
                  </td>
                </tr>
              ) : (
                filteredJournals.map((j, idx) => (
                  <tr key={j.id} className="hover:bg-slate-50/60">
                    <td className="py-3 px-3 text-center font-mono-tabular text-slate-500">{idx + 1}</td>
                    <td className="py-3 px-3 font-mono-tabular whitespace-nowrap text-slate-800">
                      <div>{j.hariTanggal}</div>
                      <div className="text-xs text-slate-500">{j.guruNama}</div>
                    </td>
                    <td className="py-3 px-3 font-semibold text-teal-800 whitespace-nowrap">
                      <div>{j.kelas}</div>
                      <div className="text-xs font-normal text-slate-500">{j.mataPelajaran}</div>
                    </td>
                    <td className="py-3 px-3 font-mono-tabular whitespace-nowrap text-slate-700">{j.jamKe}</td>
                    <td className="py-3 px-3 text-slate-700">{j.capaianPembelajaran}</td>
                    <td className="py-3 px-3 text-slate-700">{j.tujuanPembelajaran}</td>
                    <td className="py-3 px-3 text-slate-700">{j.kbm}</td>
                    <td className="py-3 px-3 text-slate-700">{j.refleksiAsesmen}</td>
                    <td className="py-3 px-3 text-slate-700">{j.siswaTidakHadir}</td>
                    <td className="py-3 px-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(j.id);
                            setHariTanggal(j.hariTanggal);
                            setKelas(j.kelas);
                            setJamKe(j.jamKe);
                            setMataPelajaran(j.mataPelajaran);
                            setCapaianPembelajaran(j.capaianPembelajaran);
                            setTujuanPembelajaran(j.tujuanPembelajaran);
                            setKbm(j.kbm);
                            setRefleksiAsesmen(j.refleksiAsesmen);
                            setSiswaTidakHadir(j.siswaTidakHadir);
                            setShowForm(true);
                          }}
                          className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700"
                          title="Edit"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await onSaveJournals(journals.filter((x) => x.id !== j.id));
                            onToast('Jurnal dihapus.', 'success');
                          }}
                          className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700"
                          title="Hapus"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* =========================================================
   2. RAPOR ONLINE — DATA PENILAIAN
   ========================================================= */
interface DataPenilaianProps {
  user: SessionUser;
  schoolProfile: SchoolProfile;
  students: Student[];
  subjectTeachers: SubjectTeacherAssignment[];
  homeroomTeachers: HomeroomTeacherAssignment[];
  kktpSettings: KKTPSetting[];
  grades: StudentGradeRecord[];
  onSaveKktp: (next: KKTPSetting[]) => Promise<void>;
  onSaveGrades: (next: StudentGradeRecord[]) => Promise<void>;
  onToast: (msg: string, type?: 'success' | 'error') => void;
}

function buildCapaianKompetensi(score: number, kktp: KKTPSetting, kurikulum: string): string {
  const materi = kktp.capaianPembelajaranDasar || 'materi kompetensi kejuruan pada semester berjalan';
  if (score >= 88) {
    return `[${kurikulum}] Menunjukkan penguasaan yang sangat baik dan melampaui target dalam ${materi}.`;
  }
  if (score >= kktp.nilaiMinimum) {
    return `[${kurikulum}] Menunjukkan penguasaan yang baik dan tuntas dalam ${materi}.`;
  }
  if (score >= 65) {
    return `[${kurikulum}] Cukup menguasai ${materi}, namun perlu penguatan pada beberapa indikator praktik.`;
  }
  return `[${kurikulum}] Perlu bimbingan dan pendampingan lebih lanjut dalam ${materi}.`;
}

export function MenuDataPenilaian({
  user,
  schoolProfile,
  students,
  subjectTeachers,
  homeroomTeachers,
  kktpSettings,
  grades,
  onSaveKktp,
  onSaveGrades,
  onToast,
}: DataPenilaianProps) {
  const [tahunPelajaran, setTahunPelajaran] = useState('2025/2026');
  const [semester, setSemester] = useState<'Ganjil' | 'Genap'>('Ganjil');

  // Classes taught by this teacher from Admin Guru Mapel
  const myAssignments = useMemo(() => {
    const exact = subjectTeachers.filter(
      (st) => st.namaGuru.trim().toLowerCase() === user.fullName.trim().toLowerCase()
    );
    return exact;
  }, [subjectTeachers, user.fullName]);

  const [selectedAssignmentId, setSelectedAssignmentId] = useState<string>(
    myAssignments[0]?.id || ''
  );

  const activeAssignment = useMemo(
    () => myAssignments.find((a) => a.id === selectedAssignmentId) || myAssignments[0] || null,
    [myAssignments, selectedAssignmentId]
  );

  // Wali Kelas detection automatically from Admin Menu Wali Kelas
  const myHomeroom = useMemo(
    () =>
      homeroomTeachers.find(
        (hr) => hr.namaGuru.trim().toLowerCase() === user.fullName.trim().toLowerCase()
      ) || null,
    [homeroomTeachers, user.fullName]
  );

  const classHomeroom = useMemo(() => {
    if (!activeAssignment) return null;
    return (
      homeroomTeachers.find(
        (hr) => hr.kelas.trim().toLowerCase() === activeAssignment.kelas.trim().toLowerCase()
      ) || null
    );
  }, [homeroomTeachers, activeAssignment]);

  const [activeTab, setActiveTab] = useState<
    'ruang_lingkup' | 'akhir_semester' | 'hasil_sisipan' | 'hasil_akhir'
  >('ruang_lingkup');
  const [lingkupTab, setLingkupTab] = useState<'sumatif1' | 'sumatif2' | 'sumatif3'>('sumatif1');
  const [akhirTab, setAkhirTab] = useState<'sts' | 'sas'>('sts');

  const kktpKey = activeAssignment
    ? `${tahunPelajaran}|${semester}|${activeAssignment.kelas}|${activeAssignment.mataPelajaran}`
    : '';

  const currentKktp = useMemo<KKTPSetting>(() => {
    const existing = kktpSettings.find((k) => k.key === kktpKey);
    return (
      existing || {
        key: kktpKey,
        nilaiMinimum: 75,
        intervalPerluBimbingan: '0 - 69',
        intervalCukup: '70 - 74',
        intervalBaik: '75 - 87',
        intervalSangatBaik: '88 - 100',
        capaianPembelajaranDasar: `kompetensi inti mata pelajaran ${activeAssignment?.mataPelajaran || ''}`,
      }
    );
  }, [kktpSettings, kktpKey, activeAssignment]);

  const [kktpDraft, setKktpDraft] = useState<KKTPSetting>(currentKktp);

  useEffect(() => {
    setKktpDraft(currentKktp);
  }, [currentKktp]);

  // Sync KKTP draft when assignment changes
  const syncKktpDraft = (assignment: SubjectTeacherAssignment, tp: string, sem: 'Ganjil' | 'Genap') => {
    const key = `${tp}|${sem}|${assignment.kelas}|${assignment.mataPelajaran}`;
    const existing = kktpSettings.find((k) => k.key === key);
    setKktpDraft(
      existing || {
        key,
        nilaiMinimum: 75,
        intervalPerluBimbingan: '0 - 69',
        intervalCukup: '70 - 74',
        intervalBaik: '75 - 87',
        intervalSangatBaik: '88 - 100',
        capaianPembelajaranDasar: `kompetensi inti mata pelajaran ${assignment.mataPelajaran}`,
      }
    );
  };

  // Students in the selected class sorted alphabetically
  const classStudents = useMemo(() => {
    if (!activeAssignment) return [];
    return students
      .filter((s) => s.kelas === activeAssignment.kelas)
      .sort((a, b) => a.nama.localeCompare(b.nama, 'id', { sensitivity: 'base' }));
  }, [students, activeAssignment]);

  // Local editable score inputs
  const [draftScores, setDraftScores] = useState<Record<string, string>>({});
  const [sisipanComputed, setSisipanComputed] = useState(false);
  const [akhirComputed, setAkhirComputed] = useState(false);

  const getGradeRecord = (student: Student): StudentGradeRecord => {
    if (!activeAssignment) {
      throw new Error('No active assignment');
    }
    const key = `${tahunPelajaran}|${semester}|${activeAssignment.kelas}|${activeAssignment.mataPelajaran}|${student.id}`;
    const found = grades.find((g) => g.key === key);
    return (
      found || {
        key,
        tahunPelajaran,
        semester,
        kelas: activeAssignment.kelas,
        mataPelajaran: activeAssignment.mataPelajaran,
        guruNama: activeAssignment.namaGuru,
        studentId: student.id,
        studentName: student.nama,
        sumatif1: null,
        sumatif1Saved: false,
        sumatif2: null,
        sumatif2Saved: false,
        sumatif3: null,
        sumatif3Saved: false,
        sts: null,
        stsSaved: false,
        sas: null,
        sasSaved: false,
        nilaiSisipan: null,
        capaianSisipan: '',
        nilaiAkhir: null,
        capaianAkhir: '',
        nilaiSikap: 'Baik',
      }
    );
  };

  const handleSaveSingleField = async (
    student: Student,
    field: 'sumatif1' | 'sumatif2' | 'sumatif3' | 'sts' | 'sas'
  ) => {
    if (!activeAssignment) return;
    const rec = getGradeRecord(student);
    const inputKey = `${rec.key}|${field}`;
    const rawVal = draftScores[inputKey] ?? (rec[field] !== null ? String(rec[field]) : '');
    const num = Number(rawVal);
    if (rawVal.trim() === '' || Number.isNaN(num) || num < 0 || num > 100) {
      onToast('Masukkan rentang nilai valid 0 - 100.', 'error');
      return;
    }

    const savedFlagKey = `${field}Saved` as
      | 'sumatif1Saved'
      | 'sumatif2Saved'
      | 'sumatif3Saved'
      | 'stsSaved'
      | 'sasSaved';

    const updatedRec: StudentGradeRecord = {
      ...rec,
      [field]: Math.round(num),
      [savedFlagKey]: true,
    };

    const nextGrades = grades.some((g) => g.key === rec.key)
      ? grades.map((g) => (g.key === rec.key ? updatedRec : g))
      : [...grades, updatedRec];

    await onSaveGrades(nextGrades);
    onToast(`Nilai ${field.toUpperCase()} untuk ${student.nama} tersimpan.`, 'success');
  };

  const handleHitungHasilSisipan = async (silent = false) => {
    if (!activeAssignment) return;
    const kktpUsed = kktpSettings.find((k) => k.key === kktpKey) || kktpDraft;
    const nextGrades = [...grades];

    classStudents.forEach((student) => {
      const rec = getGradeRecord(student);
      const sumatifs = [rec.sumatif1, rec.sumatif2, rec.sumatif3].filter(
        (v): v is number => typeof v === 'number'
      );
      const naSumatif =
        sumatifs.length > 0 ? sumatifs.reduce((acc, v) => acc + v, 0) / sumatifs.length : 0;
      const sts = rec.sts ?? 0;
      const nilaiSisipan = Math.round((naSumatif + sts) / 2);
      const capaianSisipan = buildCapaianKompetensi(nilaiSisipan, kktpUsed, schoolProfile.kurikulum);

      const updated: StudentGradeRecord = {
        ...rec,
        nilaiSisipan,
        capaianSisipan,
      };
      const idx = nextGrades.findIndex((g) => g.key === rec.key);
      if (idx >= 0) nextGrades[idx] = updated;
      else nextGrades.push(updated);
    });

    await onSaveGrades(nextGrades);
    setSisipanComputed(true);
    if (!silent) {
      onToast('Nilai Hasil Sisipan & Capaian Kompetensi berhasil dihitung.', 'success');
    }
  };

  const handleHitungHasilAkhir = async (updateSikap = false) => {
    if (!activeAssignment) return;
    const kktpUsed = kktpSettings.find((k) => k.key === kktpKey) || kktpDraft;
    const nextGrades = [...grades];

    classStudents.forEach((student) => {
      const rec = getGradeRecord(student);
      const sumatifs = [rec.sumatif1, rec.sumatif2, rec.sumatif3].filter(
        (v): v is number => typeof v === 'number'
      );
      const naSumatif =
        sumatifs.length > 0 ? sumatifs.reduce((acc, v) => acc + v, 0) / sumatifs.length : 0;

      const akhirList = [rec.sts, rec.sas].filter((v): v is number => typeof v === 'number');
      const naAkhirSemester =
        akhirList.length > 0 ? akhirList.reduce((acc, v) => acc + v, 0) / akhirList.length : 0;

      const nilaiAkhir = Math.round((naSumatif + naAkhirSemester) / 2);
      const capaianAkhir = buildCapaianKompetensi(nilaiAkhir, kktpUsed, schoolProfile.kurikulum);
      const nilaiSikap = nilaiAkhir >= 85 ? 'Sangat Baik' : nilaiAkhir >= 75 ? 'Baik' : 'Cukup';

      const updated: StudentGradeRecord = {
        ...rec,
        nilaiAkhir,
        capaianAkhir,
        nilaiSikap: updateSikap ? nilaiSikap : rec.nilaiSikap || nilaiSikap,
      };
      const idx = nextGrades.findIndex((g) => g.key === rec.key);
      if (idx >= 0) nextGrades[idx] = updated;
      else nextGrades.push(updated);
    });

    await onSaveGrades(nextGrades);
    setAkhirComputed(true);
    onToast(
      updateSikap
        ? 'Nilai sikap dan nilai akhir berhasil diperbarui.'
        : 'Nilai Akhir & Capaian Kompetensi berhasil dihitung.',
      'success'
    );
  };

  const handleSaveKktpForm = async () => {
    if (!kktpKey) return;
    const payload = { ...kktpDraft, key: kktpKey };
    const next = kktpSettings.some((k) => k.key === kktpKey)
      ? kktpSettings.map((k) => (k.key === kktpKey ? payload : k))
      : [...kktpSettings, payload];
    await onSaveKktp(next);
    onToast('Setting Interval KKTP berhasil disimpan.', 'success');
  };

  return (
    <div className="space-y-6">
      {/* Header Filters: Tahun Pelajaran, Semester & Status Wali Kelas */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-slate-900">Rapor Online — Data Penilaian</h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Pilih tahun pelajaran, semester, dan kelas mengajar untuk menginput nilai & capaian kompetensi.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Tahun Pelajaran</label>
              <select
                value={tahunPelajaran}
                onChange={(e) => {
                  setTahunPelajaran(e.target.value);
                  if (activeAssignment) syncKktpDraft(activeAssignment, e.target.value, semester);
                }}
                className="h-10 px-3 rounded-xl border border-slate-200 text-sm bg-white font-mono-tabular"
              >
                <option value="2024/2025">2024/2025</option>
                <option value="2025/2026">2025/2026</option>
                <option value="2026/2027">2026/2027</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Semester</label>
              <select
                value={semester}
                onChange={(e) => {
                  const sem = e.target.value as 'Ganjil' | 'Genap';
                  setSemester(sem);
                  if (activeAssignment) syncKktpDraft(activeAssignment, tahunPelajaran, sem);
                }}
                className="h-10 px-3 rounded-xl border border-slate-200 text-sm bg-white"
              >
                <option value="Ganjil">Ganjil</option>
                <option value="Genap">Genap</option>
              </select>
            </div>
          </div>
        </div>

        {/* Status Wali Kelas (Otomatis dari Menu Wali Kelas Admin) */}
        <div className="rounded-xl border border-teal-200/80 bg-teal-50/70 px-4 py-3 text-sm text-teal-950 space-y-1">
          <div>
            <span className="font-semibold">Wali Kelas: </span>
            {myHomeroom ? (
              <span>
                <strong>{myHomeroom.namaGuru}</strong> (Anda terdaftar sebagai Wali Kelas{' '}
                <strong>{myHomeroom.kelas}</strong> secara otomatis dari menu Wali Kelas Admin).
              </span>
            ) : classHomeroom ? (
              <span>
                <strong>{classHomeroom.namaGuru}</strong> — Wali Kelas untuk kelas{' '}
                <strong>{classHomeroom.kelas}</strong> (tersimpan otomatis dari menu Wali Kelas Admin).
              </span>
            ) : (
              <span>
                {homeroomTeachers.length > 0
                  ? homeroomTeachers.map((h) => `${h.namaGuru} (${h.kelas})`).join(', ')
                  : 'Belum ada Wali Kelas yang ditetapkan pada menu Wali Kelas Admin.'}
              </span>
            )}
          </div>
          {myHomeroom && classHomeroom && classHomeroom.kelas !== myHomeroom.kelas && (
            <div className="text-xs text-teal-900">
              Wali Kelas untuk kelas terpilih ({classHomeroom.kelas}):{' '}
              <strong>{classHomeroom.namaGuru}</strong>
            </div>
          )}
        </div>

        {/* Mengajar: Button Ukuran Agak Besar Berjajar ke Kanan */}
        <div>
          <p className="text-xs font-semibold text-slate-600 mb-2.5">
            Mengajar (Pilih Kelas & Kurikulum):
          </p>
          {myAssignments.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 p-6 text-sm text-slate-600">
              Belum ada kelas yang ditugaskan kepada <strong>{user.fullName}</strong>. Minta Admin
              menambahkan penugasan pada <strong>Menu Guru Mata Pelajaran</strong>.
            </div>
          ) : (
            <div className="flex flex-wrap gap-3">
              {myAssignments.map((assign) => {
                const isSelected = activeAssignment?.id === assign.id;
                return (
                  <button
                    key={assign.id}
                    type="button"
                    onClick={() => {
                      setSelectedAssignmentId(assign.id);
                      syncKktpDraft(assign, tahunPelajaran, semester);
                      setSisipanComputed(false);
                      setAkhirComputed(false);
                    }}
                    className={`min-w-[210px] px-5 py-4 rounded-2xl border text-left transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-teal-700 border-teal-800 text-white shadow-sm'
                        : 'bg-slate-50 border-slate-200 text-slate-800 hover:bg-teal-50 hover:border-teal-300'
                    }`}
                  >
                    <div className="text-base font-bold font-mono-tabular">{assign.kelas}</div>
                    <div className={`text-xs mt-0.5 ${isSelected ? 'text-teal-100' : 'text-slate-500'}`}>
                      {schoolProfile.kurikulum}
                    </div>
                    <div className={`text-xs font-medium mt-1.5 ${isSelected ? 'text-white' : 'text-teal-800'}`}>
                      {assign.mataPelajaran}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Workspace Penilaian Kelas Terpilih */}
      {activeAssignment && (
        <div className="space-y-6">
          {/* Identitas Penilaian Otomatis dari Admin */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-6">
            <h2 className="text-base font-bold text-slate-900">
              Penilaian untuk: {activeAssignment.mataPelajaran} · Pengajar: {activeAssignment.namaGuru} ·{' '}
              {schoolProfile.kurikulum} · Kelas {activeAssignment.kelas} · Semester {semester} ({tahunPelajaran})
            </h2>

            {/* Setting Interval KKTP */}
            <div className="mt-5 pt-5 border-t border-slate-100">
              <div className="flex items-center justify-between gap-4 mb-3">
                <h3 className="text-sm font-bold text-slate-800">Setting Interval KKTP</h3>
                <button
                  type="button"
                  onClick={handleSaveKktpForm}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Simpan KKTP</span>
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Nilai Minimum KKTP</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={kktpDraft.nilaiMinimum}
                    onChange={(e) => setKktpDraft({ ...kktpDraft, nilaiMinimum: Number(e.target.value) })}
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm font-mono-tabular"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Perlu Bimbingan</label>
                  <input
                    type="text"
                    value={kktpDraft.intervalPerluBimbingan}
                    onChange={(e) => setKktpDraft({ ...kktpDraft, intervalPerluBimbingan: e.target.value })}
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm font-mono-tabular"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Cukup</label>
                  <input
                    type="text"
                    value={kktpDraft.intervalCukup}
                    onChange={(e) => setKktpDraft({ ...kktpDraft, intervalCukup: e.target.value })}
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm font-mono-tabular"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Baik</label>
                  <input
                    type="text"
                    value={kktpDraft.intervalBaik}
                    onChange={(e) => setKktpDraft({ ...kktpDraft, intervalBaik: e.target.value })}
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm font-mono-tabular"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Sangat Baik</label>
                  <input
                    type="text"
                    value={kktpDraft.intervalSangatBaik}
                    onChange={(e) => setKktpDraft({ ...kktpDraft, intervalSangatBaik: e.target.value })}
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm font-mono-tabular"
                  />
                </div>
                <div className="sm:col-span-2 lg:col-span-5">
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Deskripsi Capaian Pembelajaran ({schoolProfile.kurikulum})
                  </label>
                  <input
                    type="text"
                    value={kktpDraft.capaianPembelajaranDasar}
                    onChange={(e) => setKktpDraft({ ...kktpDraft, capaianPembelajaranDasar: e.target.value })}
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* 4 Main Assessment Tabs */}
          <div className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden">
            <div className="p-3 border-b border-slate-200 bg-slate-50/70 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setActiveTab('ruang_lingkup')}
                className={`px-4 py-2 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap ${
                  activeTab === 'ruang_lingkup'
                    ? 'bg-teal-700 text-white'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                1. Ruang Lingkup
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('akhir_semester')}
                className={`px-4 py-2 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap ${
                  activeTab === 'akhir_semester'
                    ? 'bg-teal-700 text-white'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                2. Akhir Semester (Asesmen)
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('hasil_sisipan');
                  void handleHitungHasilSisipan(true);
                }}
                className={`px-4 py-2 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap ${
                  activeTab === 'hasil_sisipan'
                    ? 'bg-teal-700 text-white'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                3. Hasil Sisipan
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('hasil_akhir');
                  setAkhirComputed(true);
                }}
                className={`px-4 py-2 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap ${
                  activeTab === 'hasil_akhir'
                    ? 'bg-teal-700 text-white'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                4. Hasil Akhir
              </button>
            </div>

            {/* TAB 1: RUANG LINGKUP (Sumatif 1, Sumatif 2, Sumatif 3) */}
            {activeTab === 'ruang_lingkup' && (
              <div className="p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="inline-flex p-1 rounded-xl bg-slate-100 gap-1">
                    {(['sumatif1', 'sumatif2', 'sumatif3'] as const).map((key, idx) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setLingkupTab(key)}
                        className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                          lingkupTab === key
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        Sumatif {idx + 1}
                      </button>
                    ))}
                  </div>
                  <p className="text-xs text-slate-500">
                    Rentang nilai 0–100. Klik <strong>Simpan</strong> pada baris siswa untuk menyimpan & menandai kotak nilai hijau.
                  </p>
                </div>

                <div className="overflow-x-auto border border-slate-200 rounded-xl">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                      <tr>
                        <th className="py-3 px-4 w-12 text-center">No</th>
                        <th className="py-3 px-4">Nama Siswa</th>
                        <th className="py-3 px-4 w-48">
                          {lingkupTab === 'sumatif1'
                            ? 'Nilai Sumatif 1 (Tugas Siswa)'
                            : lingkupTab === 'sumatif2'
                            ? 'Nilai Sumatif 2 (Ulangan Siswa)'
                            : 'Nilai Sumatif 3 (Ulangan Siswa)'}
                        </th>
                        <th className="py-3 px-4 w-32 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {classStudents.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="py-10 text-center text-slate-500">
                            Belum ada siswa terdaftar di kelas {activeAssignment.kelas}.
                          </td>
                        </tr>
                      ) : (
                        classStudents.map((s, idx) => {
                          const rec = getGradeRecord(s);
                          const inputKey = `${rec.key}|${lingkupTab}`;
                          const val =
                            draftScores[inputKey] ??
                            (rec[lingkupTab] !== null ? String(rec[lingkupTab]) : '');
                          const savedFlag =
                            lingkupTab === 'sumatif1'
                              ? rec.sumatif1Saved
                              : lingkupTab === 'sumatif2'
                              ? rec.sumatif2Saved
                              : rec.sumatif3Saved;

                          return (
                            <tr key={s.id} className="hover:bg-slate-50/60">
                              <td className="py-2.5 px-4 text-center font-mono-tabular text-slate-500">{idx + 1}</td>
                              <td className="py-2.5 px-4 font-medium text-slate-900">{s.nama}</td>
                              <td className="py-2.5 px-4">
                                <input
                                  type="number"
                                  min={0}
                                  max={100}
                                  value={val}
                                  onChange={(e) =>
                                    setDraftScores((prev) => ({ ...prev, [inputKey]: e.target.value }))
                                  }
                                  placeholder="0 - 100"
                                  className={`w-32 h-9 px-3 rounded-lg border text-sm font-mono-tabular transition-colors focus:outline-none ${
                                    savedFlag
                                      ? 'bg-emerald-100 border-emerald-600 text-emerald-950 font-bold'
                                      : 'bg-white border-slate-200 text-slate-900'
                                  }`}
                                />
                              </td>
                              <td className="py-2.5 px-4 text-right">
                                <button
                                  type="button"
                                  onClick={() => handleSaveSingleField(s, lingkupTab)}
                                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                  <span>Simpan</span>
                                </button>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* TAB 2: AKHIR SEMESTER (STS & SAS) */}
            {activeTab === 'akhir_semester' && (
              <div className="p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="inline-flex p-1 rounded-xl bg-slate-100 gap-1">
                    <button
                      type="button"
                      onClick={() => setAkhirTab('sts')}
                      className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                        akhirTab === 'sts'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      STS (Sumatif Tengah Semester)
                    </button>
                    <button
                      type="button"
                      onClick={() => setAkhirTab('sas')}
                      className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                        akhirTab === 'sas'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      SAS (Sumatif Akhir Semester)
                    </button>
                  </div>
                  <p className="text-xs text-slate-500">
                    Rentang nilai 0–100. Klik <strong>Simpan</strong> untuk menyimpan nilai ulangan siswa.
                  </p>
                </div>

                <div className="overflow-x-auto border border-slate-200 rounded-xl">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                      <tr>
                        <th className="py-3 px-4 w-12 text-center">No</th>
                        <th className="py-3 px-4">Nama Siswa</th>
                        <th className="py-3 px-4 w-48">
                          {akhirTab === 'sts' ? 'Nilai STS (Ulangan Siswa)' : 'Nilai SAS (Ulangan Siswa)'}
                        </th>
                        <th className="py-3 px-4 w-32 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {classStudents.map((s, idx) => {
                        const rec = getGradeRecord(s);
                        const inputKey = `${rec.key}|${akhirTab}`;
                        const val =
                          draftScores[inputKey] ??
                          (rec[akhirTab] !== null ? String(rec[akhirTab]) : '');
                        const savedFlag = akhirTab === 'sts' ? rec.stsSaved : rec.sasSaved;

                        return (
                          <tr key={s.id} className="hover:bg-slate-50/60">
                            <td className="py-2.5 px-4 text-center font-mono-tabular text-slate-500">{idx + 1}</td>
                            <td className="py-2.5 px-4 font-medium text-slate-900">{s.nama}</td>
                            <td className="py-2.5 px-4">
                              <input
                                type="number"
                                min={0}
                                max={100}
                                value={val}
                                onChange={(e) =>
                                  setDraftScores((prev) => ({ ...prev, [inputKey]: e.target.value }))
                                }
                                placeholder="0 - 100"
                                className={`w-32 h-9 px-3 rounded-lg border text-sm font-mono-tabular transition-colors focus:outline-none ${
                                  savedFlag
                                    ? 'bg-emerald-100 border-emerald-600 text-emerald-950 font-bold'
                                    : 'bg-white border-slate-200 text-slate-900'
                                }`}
                              />
                            </td>
                            <td className="py-2.5 px-4 text-right">
                              <button
                                type="button"
                                onClick={() => handleSaveSingleField(s, akhirTab)}
                                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold"
                              >
                                <Check className="w-3.5 h-3.5" />
                                <span>Simpan</span>
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* TAB 3: HASIL SISIPAN */}
            {activeTab === 'hasil_sisipan' && (
              <div className="p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 rounded-xl bg-amber-50/80 border border-amber-200 p-4">
                  <ul className="text-xs text-amber-950 space-y-1 list-disc list-inside">
                    <li>Nilai diambil dari (rata-rata lingkup materi (NA Sumatif) + STS)/2</li>
                    <li>
                      Jika Capaian Kompetensi tidak muncul bisa klik Hitung ulang nilai akhir atau klik Tab Hasil Sisipan lagi.
                    </li>
                  </ul>
                  <button
                    type="button"
                    onClick={() => void handleHitungHasilSisipan(false)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold whitespace-nowrap shrink-0"
                  >
                    <Calculator className="w-4 h-4" />
                    <span>Hitung Nilai Akhir</span>
                  </button>
                </div>

                <div className="overflow-x-auto border border-slate-200 rounded-xl">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                      <tr>
                        <th className="py-3 px-4 w-12 text-center">No</th>
                        <th className="py-3 px-4">Siswa</th>
                        <th className="py-3 px-4 w-32 text-center">Nilai Sisipan</th>
                        <th className="py-3 px-4">Capaian Kompetensi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {classStudents.map((s, idx) => {
                        const rec = getGradeRecord(s);
                        return (
                          <tr key={s.id} className="hover:bg-slate-50/60">
                            <td className="py-3 px-4 text-center font-mono-tabular text-slate-500">{idx + 1}</td>
                            <td className="py-3 px-4 font-medium text-slate-900">{s.nama}</td>
                            <td className="py-3 px-4 text-center font-mono-tabular font-bold text-teal-800">
                              {sisipanComputed || rec.nilaiSisipan !== null ? rec.nilaiSisipan ?? '-' : '-'}
                            </td>
                            <td className="py-3 px-4 text-slate-700 text-xs sm:text-sm">
                              {rec.capaianSisipan || 'Klik "Hitung Nilai Akhir" untuk menampilkan capaian.'}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* TAB 4: HASIL AKHIR */}
            {activeTab === 'hasil_akhir' && (
              <div className="p-6 space-y-4">
                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 rounded-xl bg-sky-50/80 border border-sky-200 p-4">
                  <ul className="text-xs text-sky-950 space-y-1 list-disc list-inside">
                    <li>Hasil yg ditampilkan adalah data perhitungan sebelum ada perubahan nilai.</li>
                    <li>Klik tombol Hitung ulang nilai sikap, untuk memperbarui nilai.</li>
                    <li>
                      Nilai diambil dari (rata-rata lingkup materi (NA Sumatif)+Rata-rata akhir semester (NA Sumatif Akhir Semester))/2
                    </li>
                    <li>Jika Capaian Kompetensi tidak muncul bisa klik Hitung ulang nilai akhir</li>
                  </ul>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleHitungHasilAkhir(true)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold whitespace-nowrap"
                    >
                      <Calculator className="w-3.5 h-3.5" />
                      <span>Hitung Ulang Nilai Sikap</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleHitungHasilAkhir(false)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold whitespace-nowrap"
                    >
                      <Calculator className="w-3.5 h-3.5" />
                      <span>Hitung Nilai Akhir</span>
                    </button>
                  </div>
                </div>

                <div className="overflow-x-auto border border-slate-200 rounded-xl">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                      <tr>
                        <th className="py-3 px-4 w-12 text-center">No</th>
                        <th className="py-3 px-4">Siswa</th>
                        <th className="py-3 px-4 w-32 text-center">Nilai Akhir</th>
                        <th className="py-3 px-4">Capaian Kompetensi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {classStudents.map((s, idx) => {
                        const rec = getGradeRecord(s);
                        return (
                          <tr key={s.id} className="hover:bg-slate-50/60">
                            <td className="py-3 px-4 text-center font-mono-tabular text-slate-500">{idx + 1}</td>
                            <td className="py-3 px-4 font-medium text-slate-900">{s.nama}</td>
                            <td className="py-3 px-4 text-center font-mono-tabular font-bold text-teal-800">
                              {akhirComputed || rec.nilaiAkhir !== null ? rec.nilaiAkhir ?? '-' : '-'}
                            </td>
                            <td className="py-3 px-4 text-slate-700 text-xs sm:text-sm">
                              {rec.capaianAkhir || 'Klik "Hitung Nilai Akhir" untuk menampilkan capaian.'}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/* =========================================================
   3. MENU ABSENSI (HANYA WALI KELAS)
   ========================================================= */
interface MenuAbsensiProps {
  homeroom: HomeroomTeacherAssignment;
  students: Student[];
  attendance: AttendanceRecord[];
  onSaveAttendance: (next: AttendanceRecord[]) => Promise<void>;
  onToast: (msg: string, type?: 'success' | 'error') => void;
}

export function MenuAbsensi({
  homeroom,
  students,
  attendance,
  onSaveAttendance,
  onToast,
}: MenuAbsensiProps) {
  const [tanggal, setTanggal] = useState(new Date().toISOString().slice(0, 10));
  const [draftStatus, setDraftStatus] = useState<Record<string, AttendanceStatus>>({});

  const classStudents = useMemo(
    () =>
      students
        .filter((s) => s.kelas === homeroom.kelas)
        .sort((a, b) => a.nama.localeCompare(b.nama, 'id', { sensitivity: 'base' })),
    [students, homeroom.kelas]
  );

  const getStatusFor = (s: Student): { status: AttendanceStatus; saved: boolean } => {
    const id = `${tanggal}|${homeroom.kelas}|${s.id}`;
    const found = attendance.find((a) => a.id === id);
    return {
      status: draftStatus[id] ?? found?.status ?? 'H',
      saved: Boolean(found?.saved),
    };
  };

  const handleSaveStudentAttendance = async (s: Student) => {
    const id = `${tanggal}|${homeroom.kelas}|${s.id}`;
    const current = getStatusFor(s);
    const rec: AttendanceRecord = {
      id,
      tanggal,
      kelas: homeroom.kelas,
      studentId: s.id,
      studentName: s.nama,
      status: current.status,
      saved: true,
    };
    const next = attendance.some((a) => a.id === id)
      ? attendance.map((a) => (a.id === id ? rec : a))
      : [...attendance, rec];
    await onSaveAttendance(next);
    onToast(`Absensi ${s.nama} (${current.status}) disimpan.`, 'success');
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200/90 p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Absensi Siswa Harian — Kelas {homeroom.kelas}</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Wali Kelas: {homeroom.namaGuru} · Pilih Hadir, Sakit, Ijin, atau Alpha lalu klik Simpan pada tiap siswa.
          </p>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Tanggal Absensi</label>
          <input
            type="date"
            value={tanggal}
            onChange={(e) => setTanggal(e.target.value)}
            className="h-10 px-3 rounded-xl border border-slate-200 text-sm font-mono-tabular"
          />
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
              <tr>
                <th className="py-3 px-4 w-12 text-center">No</th>
                <th className="py-3 px-4">Nama Siswa</th>
                <th className="py-3 px-4 text-center">Hadir</th>
                <th className="py-3 px-4 text-center">Sakit</th>
                <th className="py-3 px-4 text-center">Ijin</th>
                <th className="py-3 px-4 text-center">Alpha</th>
                <th className="py-3 px-4 text-right w-32">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {classStudents.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500">
                    Belum ada siswa pada kelas {homeroom.kelas}.
                  </td>
                </tr>
              ) : (
                classStudents.map((s, idx) => {
                  const id = `${tanggal}|${homeroom.kelas}|${s.id}`;
                  const { status, saved } = getStatusFor(s);
                  return (
                    <tr key={s.id} className={saved ? 'bg-emerald-50/40' : 'hover:bg-slate-50/70'}>
                      <td className="py-2.5 px-4 text-center font-mono-tabular text-slate-500">{idx + 1}</td>
                      <td className="py-2.5 px-4 font-medium text-slate-900">
                        {s.nama}
                        {saved && (
                          <span className="ml-2 text-xs font-medium text-emerald-700">· Tersimpan</span>
                        )}
                      </td>
                      {(['H', 'S', 'I', 'A'] as AttendanceStatus[]).map((st) => (
                        <td key={st} className="py-2.5 px-4 text-center">
                          <input
                            type="radio"
                            name={`absen-${s.id}`}
                            checked={status === st}
                            onChange={() => setDraftStatus((prev) => ({ ...prev, [id]: st }))}
                            className="w-4 h-4 accent-teal-700 cursor-pointer"
                          />
                        </td>
                      ))}
                      <td className="py-2.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => handleSaveStudentAttendance(s)}
                          className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold"
                        >
                          <Save className="w-3.5 h-3.5" />
                          <span>Simpan</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* =========================================================
   4. MENU CETAK ABSEN SISWA (HANYA WALI KELAS)
   ========================================================= */
interface MenuCetakAbsenProps {
  homeroom: HomeroomTeacherAssignment;
  schoolProfile: SchoolProfile;
  students: Student[];
  attendance: AttendanceRecord[];
  onToast: (msg: string, type?: 'success' | 'error') => void;
}

export function MenuCetakAbsen({
  homeroom,
  schoolProfile,
  students,
  attendance,
  onToast,
}: MenuCetakAbsenProps) {
  const [filterKelas, setFilterKelas] = useState(homeroom.kelas);
  const [periodeMode, setPeriodeMode] = useState<'mingguan' | 'bulanan'>('bulanan');
  const [selectedBulan, setSelectedBulan] = useState(new Date().toISOString().slice(0, 7));
  const [selectedMinggu, setSelectedMinggu] = useState('Minggu 1');
  const [filterStudentId, setFilterStudentId] = useState('ALL');
  const [manualKeterangan, setManualKeterangan] = useState<Record<string, AttendanceStatus>>({});

  const classStudents = useMemo(
    () =>
      students
        .filter((s) => s.kelas === filterKelas)
        .sort((a, b) => a.nama.localeCompare(b.nama, 'id', { sensitivity: 'base' })),
    [students, filterKelas]
  );

  const displayedStudents = useMemo(() => {
    if (filterStudentId === 'ALL') return classStudents;
    return classStudents.filter((s) => s.id === filterStudentId);
  }, [classStudents, filterStudentId]);

  const recapRows = useMemo(() => {
    return displayedStudents.map((s, idx) => {
      const records = attendance.filter((a) => {
        if (a.studentId !== s.id || a.kelas !== filterKelas) return false;
        if (!a.tanggal.startsWith(selectedBulan)) return false;
        if (periodeMode === 'mingguan') {
          const day = Number(a.tanggal.slice(8, 10));
          if (Number.isNaN(day)) return false;
          if (selectedMinggu === 'Minggu 1') return day >= 1 && day <= 7;
          if (selectedMinggu === 'Minggu 2') return day >= 8 && day <= 14;
          if (selectedMinggu === 'Minggu 3') return day >= 15 && day <= 21;
          return day >= 22;
        }
        return true;
      });
      const H = records.filter((r) => r.status === 'H').length;
      const S = records.filter((r) => r.status === 'S').length;
      const I = records.filter((r) => r.status === 'I').length;
      const A = records.filter((r) => r.status === 'A').length;
      return {
        no: idx + 1,
        studentId: s.id,
        studentName: s.nama,
        H,
        S,
        I,
        A,
        selectedStatus: manualKeterangan[s.id] || 'H',
      };
    });
  }, [displayedStudents, attendance, filterKelas, periodeMode, selectedBulan, selectedMinggu, manualKeterangan]);

  const periodeLabel =
    periodeMode === 'bulanan' ? `Bulan ${selectedBulan}` : `${selectedMinggu} (${selectedBulan})`;

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200/90 p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-5">
          <div>
            <h1 className="text-xl font-bold text-slate-900">Cetak Rekap Absen Siswa</h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Rekap absensi mingguan atau bulanan beserta persetujuan Kepala Sekolah berformat PDF.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              exportAttendancePdf({
                profile: schoolProfile,
                kelas: filterKelas,
                periodeLabel,
                waliKelasName: homeroom.namaGuru,
                rows: recapRows,
              });
              onToast('File PDF Absensi Siswa berhasil diunduh.', 'success');
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold whitespace-nowrap shrink-0"
          >
            <Printer className="w-4 h-4" />
            <span>Cetak Absensi (PDF)</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-4 border-t border-slate-100">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Filter Kelas</label>
            <select
              value={filterKelas}
              onChange={(e) => setFilterKelas(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm bg-white"
            >
              <option value={homeroom.kelas}>{homeroom.kelas}</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Mode Rekap</label>
            <select
              value={periodeMode}
              onChange={(e) => setPeriodeMode(e.target.value as 'mingguan' | 'bulanan')}
              className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm bg-white"
            >
              <option value="mingguan">Mingguan</option>
              <option value="bulanan">Bulanan</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              {periodeMode === 'mingguan' ? 'Pilih Minggu & Bulan' : 'Pilih Bulan'}
            </label>
            <div className="flex gap-2">
              {periodeMode === 'mingguan' && (
                <select
                  value={selectedMinggu}
                  onChange={(e) => setSelectedMinggu(e.target.value)}
                  className="h-10 px-2 rounded-xl border border-slate-200 text-xs bg-white"
                >
                  <option value="Minggu 1">Minggu 1</option>
                  <option value="Minggu 2">Minggu 2</option>
                  <option value="Minggu 3">Minggu 3</option>
                  <option value="Minggu 4">Minggu 4</option>
                </select>
              )}
              <input
                type="month"
                value={selectedBulan}
                onChange={(e) => setSelectedBulan(e.target.value)}
                className="flex-1 h-10 px-3 rounded-xl border border-slate-200 text-sm font-mono-tabular"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Filter Nama Siswa</label>
            <select
              value={filterStudentId}
              onChange={(e) => setFilterStudentId(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm bg-white"
            >
              <option value="ALL">Seluruh Siswa ({classStudents.length})</option>
              {classStudents.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nama}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Preview Tabel & Mengetahui Kepala Sekolah */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-6 space-y-6">
        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
              <tr>
                <th className="py-3 px-4 w-12 text-center">No</th>
                <th className="py-3 px-4">Nama Siswa</th>
                <th className="py-3 px-4 text-center">Hadir (H)</th>
                <th className="py-3 px-4 text-center">Sakit (S)</th>
                <th className="py-3 px-4 text-center">Ijin (I)</th>
                <th className="py-3 px-4 text-center">Alpha (A)</th>
                <th className="py-3 px-4 text-center w-44">Keterangan (H/I/S/A)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {recapRows.map((row) => (
                <tr key={row.studentId} className="hover:bg-slate-50/70">
                  <td className="py-2.5 px-4 text-center font-mono-tabular text-slate-500">{row.no}</td>
                  <td className="py-2.5 px-4 font-medium text-slate-900">{row.studentName}</td>
                  <td className="py-2.5 px-4 text-center font-mono-tabular font-semibold text-emerald-700">{row.H}</td>
                  <td className="py-2.5 px-4 text-center font-mono-tabular text-amber-700">{row.S}</td>
                  <td className="py-2.5 px-4 text-center font-mono-tabular text-sky-700">{row.I}</td>
                  <td className="py-2.5 px-4 text-center font-mono-tabular text-rose-700">{row.A}</td>
                  <td className="py-2.5 px-4 text-center">
                    <select
                      value={row.selectedStatus}
                      onChange={(e) =>
                        setManualKeterangan((prev) => ({
                          ...prev,
                          [row.studentId]: e.target.value as AttendanceStatus,
                        }))
                      }
                      className="h-8 px-2.5 rounded-lg border border-slate-200 text-xs bg-white font-semibold"
                    >
                      <option value="H">H (Hadir)</option>
                      <option value="I">I (Ijin)</option>
                      <option value="S">S (Sakit)</option>
                      <option value="A">A (Alpha)</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Blok Tanda Tangan Otomatis dari Setting Profil */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-4 border-t border-slate-100 text-sm text-slate-800">
          <div>
            <p className="text-slate-600">Mengetahui,</p>
            <p className="font-semibold">Kepala Sekolah</p>
            <div className="mt-10">
              <p className="font-bold underline">{schoolProfile.namaKepalaSekolah}</p>
              <p className="text-xs font-mono-tabular text-slate-500">NUPTK. {schoolProfile.nuptk}</p>
            </div>
          </div>
          <div className="sm:text-right">
            <p className="text-slate-600">Wali Kelas {filterKelas},</p>
            <div className="mt-14">
              <p className="font-bold underline">{homeroom.namaGuru}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* =========================================================
   5. MENU CETAK RAPOR (HANYA WALI KELAS)
   ========================================================= */
interface MenuCetakRaporProps {
  homeroom: HomeroomTeacherAssignment;
  schoolProfile: SchoolProfile;
  students: Student[];
  subjectTeachers: SubjectTeacherAssignment[];
  grades: StudentGradeRecord[];
  attendance: AttendanceRecord[];
  onToast: (msg: string, type?: 'success' | 'error') => void;
}

export function MenuCetakRapor({
  homeroom,
  schoolProfile,
  students,
  subjectTeachers,
  grades,
  attendance,
  onToast,
}: MenuCetakRaporProps) {
  const [selectedKelas, setSelectedKelas] = useState(homeroom.kelas);
  const [tahunPelajaran, setTahunPelajaran] = useState('2025/2026');
  const [semester, setSemester] = useState<'Ganjil' | 'Genap'>('Ganjil');
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [isSharingPdf, setIsSharingPdf] = useState(false);

  const classStudents = useMemo(
    () =>
      students
        .filter((s) => s.kelas === selectedKelas)
        .sort((a, b) => a.nama.localeCompare(b.nama, 'id', { sensitivity: 'base' })),
    [students, selectedKelas]
  );

  const [selectedStudentId, setSelectedStudentId] = useState(classStudents[0]?.id || '');

  const selectedStudent = useMemo(
    () => classStudents.find((s) => s.id === selectedStudentId) || classStudents[0] || null,
    [classStudents, selectedStudentId]
  );

  // All subjects taught in this class (from Admin Guru Mapel + Grades)
  const classSubjects = useMemo(() => {
    const map = new Map<string, string>();
    subjectTeachers
      .filter((st) => st.kelas === selectedKelas)
      .forEach((st) => map.set(st.mataPelajaran, st.namaGuru));
    grades
      .filter(
        (g) =>
          g.kelas === selectedKelas &&
          g.tahunPelajaran === tahunPelajaran &&
          g.semester === semester
      )
      .forEach((g) => {
        if (!map.has(g.mataPelajaran)) map.set(g.mataPelajaran, g.guruNama);
      });
    return Array.from(map.entries()).map(([mataPelajaran, guruNama]) => ({
      mataPelajaran,
      guruNama,
    }));
  }, [subjectTeachers, grades, selectedKelas, tahunPelajaran, semester]);

  const buildStudentReportRows = (student: Student) =>
    classSubjects.map((sub, idx) => {
      const rec = grades.find(
        (g) =>
          g.studentId === student.id &&
          g.kelas === selectedKelas &&
          g.tahunPelajaran === tahunPelajaran &&
          g.semester === semester &&
          g.mataPelajaran === sub.mataPelajaran
      );
      return {
        no: idx + 1,
        mataPelajaran: sub.mataPelajaran,
        guruNama: sub.guruNama,
        nilaiAkhir: rec?.nilaiAkhir ?? '-',
        capaianKompetensi:
          rec?.capaianAkhir || 'Nilai akhir belum dihitung oleh guru mata pelajaran.',
      };
    });

  const buildStudentAttendance = (student: Student) => {
    const list = attendance.filter(
      (a) => a.studentId === student.id && a.kelas === selectedKelas
    );
    return {
      H: list.filter((a) => a.status === 'H').length,
      S: list.filter((a) => a.status === 'S').length,
      I: list.filter((a) => a.status === 'I').length,
      A: list.filter((a) => a.status === 'A').length,
    };
  };

  const studentReportRows = useMemo(() => {
    if (!selectedStudent) return [];
    return buildStudentReportRows(selectedStudent);
  }, [selectedStudent, classSubjects, grades, selectedKelas, tahunPelajaran, semester]);

  const attendanceSummary = useMemo(() => {
    if (!selectedStudent) return { H: 0, S: 0, I: 0, A: 0 };
    return buildStudentAttendance(selectedStudent);
  }, [attendance, selectedStudent, selectedKelas]);

  const handleSaveSinglePdf = () => {
    if (!selectedStudent) return;
    try {
      exportRaporPdf({
        profile: schoolProfile,
        student: selectedStudent,
        tahunPelajaran,
        semester,
        waliKelasName: homeroom.namaGuru,
        subjectRows: studentReportRows,
        attendanceSummary,
      });
      onToast(`Rapor PDF ${selectedStudent.nama} berhasil disimpan.`, 'success');
    } catch {
      onToast('Gagal membuat file PDF rapor.', 'error');
    }
  };

  const handleShareSinglePdf = async () => {
    if (!selectedStudent || isSharingPdf) return;
    setIsSharingPdf(true);
    try {
      const result = await shareRaporPdf({
        profile: schoolProfile,
        student: selectedStudent,
        tahunPelajaran,
        semester,
        waliKelasName: homeroom.namaGuru,
        subjectRows: studentReportRows,
        attendanceSummary,
      });
      if (result.shared) {
        onToast(`Rapor PDF ${selectedStudent.nama} siap dibagikan.`, 'success');
      } else {
        onToast(
          `Perangkat tidak mendukung bagikan langsung; PDF ${selectedStudent.nama} telah diunduh untuk dibagikan.`,
          'success'
        );
      }
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        return;
      }
      onToast('Gagal membagikan file PDF rapor.', 'error');
    } finally {
      setIsSharingPdf(false);
    }
  };

  const handleExportAllClassPdf = () => {
    if (classStudents.length === 0) return;
    try {
      exportClassRaporPdf({
        profile: schoolProfile,
        kelas: selectedKelas,
        tahunPelajaran,
        semester,
        waliKelasName: homeroom.namaGuru,
        entries: classStudents.map((student) => ({
          student,
          subjectRows: buildStudentReportRows(student),
          attendanceSummary: buildStudentAttendance(student),
        })),
      });
      onToast(
        `PDF Rapor seluruh siswa kelas ${selectedKelas} (${classStudents.length} siswa) berhasil disimpan.`,
        'success'
      );
    } catch {
      onToast('Gagal mengekspor PDF rapor kelas.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200/90 p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-5">
          <div>
            <h1 className="text-xl font-bold text-slate-900">Cetak Rapor Peserta Didik</h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Rekap nilai seluruh mata pelajaran otomatis terintegrasi dari input nilai guru pengampu.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={!selectedStudent}
              onClick={() => setShowPreviewModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-sm font-semibold disabled:opacity-50 whitespace-nowrap"
            >
              <Eye className="w-4 h-4 text-sky-700" />
              <span>Print Preview</span>
            </button>
            <button
              type="button"
              disabled={!selectedStudent}
              onClick={handleSaveSinglePdf}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold disabled:opacity-50 whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              <span>Simpan PDF</span>
            </button>
            <button
              type="button"
              disabled={!selectedStudent || isSharingPdf}
              onClick={() => void handleShareSinglePdf()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-teal-200 bg-teal-50/70 hover:bg-teal-100/80 text-teal-900 text-sm font-semibold disabled:opacity-50 whitespace-nowrap"
            >
              <Share2 className="w-4 h-4 text-teal-700" />
              <span>{isSharingPdf ? 'Menyiapkan...' : 'Bagikan PDF'}</span>
            </button>
            <button
              type="button"
              disabled={classStudents.length === 0}
              onClick={handleExportAllClassPdf}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-sm font-semibold disabled:opacity-50 whitespace-nowrap"
            >
              <FileText className="w-4 h-4 text-rose-700" />
              <span>PDF Semua Siswa</span>
            </button>
            <button
              type="button"
              disabled={classStudents.length === 0}
              onClick={() => {
                exportRaporToXlsx({
                  kelas: selectedKelas,
                  tahunPelajaran,
                  semester,
                  students: classStudents,
                  grades,
                  subjects: classSubjects.map((c) => c.mataPelajaran),
                });
                onToast(`Rekap Rapor ${selectedKelas} berhasil diunduh (XLSX).`, 'success');
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-sm font-semibold disabled:opacity-50 whitespace-nowrap"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
              <span>Download XLSX</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-4 border-t border-slate-100">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Kelas</label>
            <select
              value={selectedKelas}
              onChange={(e) => setSelectedKelas(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm bg-white"
            >
              <option value={homeroom.kelas}>{homeroom.kelas}</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Pilih Siswa</label>
            <select
              value={selectedStudent?.id || ''}
              onChange={(e) => setSelectedStudentId(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm bg-white"
            >
              {classStudents.length === 0 ? (
                <option value="">Belum ada siswa di kelas ini</option>
              ) : (
                classStudents.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.nama}
                  </option>
                ))
              )}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Tahun Pelajaran</label>
            <select
              value={tahunPelajaran}
              onChange={(e) => setTahunPelajaran(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm bg-white font-mono-tabular"
            >
              <option value="2024/2025">2024/2025</option>
              <option value="2025/2026">2025/2026</option>
              <option value="2026/2027">2026/2027</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Semester</label>
            <select
              value={semester}
              onChange={(e) => setSemester(e.target.value as 'Ganjil' | 'Genap')}
              className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm bg-white"
            >
              <option value="Ganjil">Ganjil</option>
              <option value="Genap">Genap</option>
            </select>
          </div>
        </div>
      </div>

      {/* Inline Rapor Preview Sheet */}
      {!selectedStudent ? (
        <div className="bg-white rounded-2xl border border-slate-200/90 p-10 text-center text-sm text-slate-500">
          Belum ada data peserta didik pada kelas {selectedKelas}. Tambahkan siswa pada menu Admin terlebih dahulu.
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/90 p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200">
            <div className="flex items-center gap-4">
              {schoolProfile.logoDataUrl && (
                <img
                  src={schoolProfile.logoDataUrl}
                  alt="Logo Sekolah"
                  referrerPolicy="no-referrer"
                  className="w-14 h-14 object-contain"
                />
              )}
              <div>
                <h2 className="text-lg font-bold text-slate-900">{schoolProfile.namaSekolah}</h2>
                <p className="text-xs text-slate-500">
                  {schoolProfile.alamatSekolah} · NPSN {schoolProfile.npsn} · Akreditasi {schoolProfile.akreditasi}
                </p>
              </div>
            </div>
            <div className="text-xs text-slate-600 sm:text-right">
              <p className="font-semibold text-slate-900">{selectedStudent.nama}</p>
              <p>
                {selectedStudent.kelas} · Semester {semester} {tahunPelajaran}
              </p>
            </div>
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="py-3 px-4 w-12 text-center">No</th>
                  <th className="py-3 px-4">Mata Pelajaran</th>
                  <th className="py-3 px-4 w-28 text-center">Nilai Akhir</th>
                  <th className="py-3 px-4">Capaian Kompetensi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {studentReportRows.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-10 text-center text-slate-500">
                      Belum ada mata pelajaran terhubung ke kelas {selectedKelas}.
                    </td>
                  </tr>
                ) : (
                  studentReportRows.map((row) => (
                    <tr key={row.mataPelajaran}>
                      <td className="py-3 px-4 text-center font-mono-tabular text-slate-500">{row.no}</td>
                      <td className="py-3 px-4">
                        <p className="font-semibold text-slate-900">{row.mataPelajaran}</p>
                        <p className="text-xs text-slate-500">{row.guruNama}</p>
                      </td>
                      <td className="py-3 px-4 text-center font-mono-tabular font-bold text-teal-800">
                        {row.nilaiAkhir}
                      </td>
                      <td className="py-3 px-4 text-slate-700 text-xs sm:text-sm">{row.capaianKompetensi}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Ketidakhadiran & Tanda Tangan Mengetahui Kepala Sekolah */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 pt-2">
            <div className="md:col-span-4 border border-slate-200 rounded-xl p-4 text-xs space-y-1.5">
              <p className="font-bold text-slate-900 mb-2">Rekap Kehadiran</p>
              <div className="flex justify-between">
                <span>Hadir (H)</span>
                <span className="font-mono-tabular font-semibold">{attendanceSummary.H} hari</span>
              </div>
              <div className="flex justify-between">
                <span>Sakit (S)</span>
                <span className="font-mono-tabular font-semibold">{attendanceSummary.S} hari</span>
              </div>
              <div className="flex justify-between">
                <span>Ijin (I)</span>
                <span className="font-mono-tabular font-semibold">{attendanceSummary.I} hari</span>
              </div>
              <div className="flex justify-between">
                <span>Alpha (A)</span>
                <span className="font-mono-tabular font-semibold">{attendanceSummary.A} hari</span>
              </div>
            </div>

            <div className="md:col-span-8 grid grid-cols-2 gap-6 text-sm text-slate-800 pt-2">
              <div>
                <p className="text-slate-600">Mengetahui,</p>
                <p className="font-semibold">Kepala Sekolah</p>
                <div className="mt-10">
                  <p className="font-bold underline">{schoolProfile.namaKepalaSekolah}</p>
                  <p className="text-xs font-mono-tabular text-slate-500">NUPTK. {schoolProfile.nuptk}</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-slate-600">Wali Kelas {selectedKelas},</p>
                <div className="mt-14">
                  <p className="font-bold underline">{homeroom.namaGuru}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Print Preview Modal */}
      {showPreviewModal && selectedStudent && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 overflow-y-auto p-4 sm:p-8 flex items-start justify-center">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-4xl w-full p-8 shadow-xl space-y-6 my-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4 no-print">
              <h3 className="text-base font-bold text-slate-900">
                Print Preview Rapor — {selectedStudent.nama}
              </h3>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold"
                >
                  <Printer className="w-4 h-4" />
                  <span>Cetak Halaman</span>
                </button>
                <button
                  type="button"
                  onClick={handleSaveSinglePdf}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold"
                >
                  <Download className="w-4 h-4" />
                  <span>Simpan PDF</span>
                </button>
                <button
                  type="button"
                  disabled={isSharingPdf}
                  onClick={() => void handleShareSinglePdf()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-teal-200 bg-teal-50 text-teal-900 text-xs font-semibold disabled:opacity-50"
                >
                  <Share2 className="w-4 h-4" />
                  <span>{isSharingPdf ? 'Menyiapkan...' : 'Bagikan PDF'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowPreviewModal(false)}
                  className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* A4 Printable Sheet Content */}
            <div className="space-y-6 text-slate-900">
              <div className="flex items-center gap-4 border-b-2 border-slate-800 pb-4">
                {schoolProfile.logoDataUrl && (
                  <img
                    src={schoolProfile.logoDataUrl}
                    alt="Logo Sekolah"
                    referrerPolicy="no-referrer"
                    className="w-16 h-16 object-contain"
                  />
                )}
                <div className="flex-1 text-center">
                  <p className="text-xs font-semibold tracking-wide uppercase">
                    Laporan Hasil Belajar Peserta Didik (Rapor)
                  </p>
                  <h2 className="text-xl font-bold uppercase">{schoolProfile.namaSekolah}</h2>
                  <p className="text-xs text-slate-600">
                    {schoolProfile.alamatSekolah} · Kode Pos {schoolProfile.kodePos} · Telp {schoolProfile.telp}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    NPSN: {schoolProfile.npsn} · Akreditasi: {schoolProfile.akreditasi}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 text-xs">
                <div className="space-y-1">
                  <p>
                    <span className="inline-block w-32 text-slate-500">Nama Siswa</span>: <strong>{selectedStudent.nama}</strong>
                  </p>
                  <p>
                    <span className="inline-block w-32 text-slate-500">Jenis Kelamin</span>: {selectedStudent.jenisKelamin}
                  </p>
                  <p>
                    <span className="inline-block w-32 text-slate-500">Kelas / Jurusan</span>: {selectedStudent.kelas}
                  </p>
                </div>
                <div className="space-y-1">
                  <p>
                    <span className="inline-block w-32 text-slate-500">Tahun Pelajaran</span>: {tahunPelajaran}
                  </p>
                  <p>
                    <span className="inline-block w-32 text-slate-500">Semester</span>: {semester}
                  </p>
                  <p>
                    <span className="inline-block w-32 text-slate-500">Kurikulum</span>: {schoolProfile.kurikulum}
                  </p>
                </div>
              </div>

              <table className="w-full text-xs border-collapse border border-slate-400">
                <thead>
                  <tr className="bg-slate-100">
                    <th className="border border-slate-400 py-2 px-2 text-center w-10">No</th>
                    <th className="border border-slate-400 py-2 px-3 text-left">Mata Pelajaran</th>
                    <th className="border border-slate-400 py-2 px-2 text-center w-20">Nilai Akhir</th>
                    <th className="border border-slate-400 py-2 px-3 text-left">Capaian Kompetensi</th>
                  </tr>
                </thead>
                <tbody>
                  {studentReportRows.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="border border-slate-400 py-4 px-3 text-center text-slate-500">
                        Belum ada mata pelajaran terhubung ke kelas {selectedKelas}.
                      </td>
                    </tr>
                  ) : (
                    studentReportRows.map((row) => (
                      <tr key={row.mataPelajaran}>
                        <td className="border border-slate-400 py-2 px-2 text-center font-mono-tabular">{row.no}</td>
                        <td className="border border-slate-400 py-2 px-3">
                          <div className="font-semibold">{row.mataPelajaran}</div>
                          <div className="text-[11px] text-slate-500">{row.guruNama}</div>
                        </td>
                        <td className="border border-slate-400 py-2 px-2 text-center font-mono-tabular font-bold">
                          {row.nilaiAkhir}
                        </td>
                        <td className="border border-slate-400 py-2 px-3">{row.capaianKompetensi}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>

              <table className="w-64 text-xs border-collapse border border-slate-400">
                <thead>
                  <tr className="bg-slate-100">
                    <th className="border border-slate-400 py-1.5 px-3 text-left">Ketidakhadiran</th>
                    <th className="border border-slate-400 py-1.5 px-3 text-right">Jumlah</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="border border-slate-400 py-1 px-3">Hadir (H)</td>
                    <td className="border border-slate-400 py-1 px-3 text-right font-mono-tabular">{attendanceSummary.H} hari</td>
                  </tr>
                  <tr>
                    <td className="border border-slate-400 py-1 px-3">Sakit (S)</td>
                    <td className="border border-slate-400 py-1 px-3 text-right font-mono-tabular">{attendanceSummary.S} hari</td>
                  </tr>
                  <tr>
                    <td className="border border-slate-400 py-1 px-3">Ijin (I)</td>
                    <td className="border border-slate-400 py-1 px-3 text-right font-mono-tabular">{attendanceSummary.I} hari</td>
                  </tr>
                  <tr>
                    <td className="border border-slate-400 py-1 px-3">Alpha (A)</td>
                    <td className="border border-slate-400 py-1 px-3 text-right font-mono-tabular">{attendanceSummary.A} hari</td>
                  </tr>
                </tbody>
              </table>

              <div className="grid grid-cols-2 gap-8 pt-4 text-xs">
                <div>
                  <p>Mengetahui,</p>
                  <p className="font-semibold">Kepala Sekolah</p>
                  <div className="mt-12">
                    <p className="font-bold underline">{schoolProfile.namaKepalaSekolah}</p>
                    <p>NUPTK. {schoolProfile.nuptk}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p>Wali Kelas {selectedKelas},</p>
                  <div className="mt-16">
                    <p className="font-bold underline">{homeroom.namaGuru}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
