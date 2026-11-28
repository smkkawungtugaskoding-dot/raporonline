import { useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  DatabaseBackup,
  Download,
  Edit3,
  FileJson,
  HardDriveDownload,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
  Save,
  School,
} from 'lucide-react';
import type {
  AppDatabase,
  ClassRoomItem,
  HomeroomTeacherAssignment,
  JurusanSMK,
  NomorRombel,
  SchoolProfile,
  Student,
  SubjectItem,
  SubjectTeacherAssignment,
  Teacher,
  TingkatKelas,
  UserAccount,
} from '../types';
import {
  exportDatabaseToJson,
  exportStudentsToXlsx,
  exportTeachersToXlsx,
  importStudentsFromXlsx,
  importTeachersFromXlsx,
  triggerJsonBlobDownload,
} from '../utils/exportUtils';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
}

function ConfirmDialog({ open, title, message, onConfirm, onCancel }: ConfirmDialogProps) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[1px] flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 shadow-lg">
        <h3 className="text-base font-bold text-slate-900">{title}</h3>
        <p className="text-sm text-slate-600 mt-2">{message}</p>
        <div className="flex items-center justify-end gap-2 mt-6">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 text-sm font-medium rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="px-4 py-2 text-sm font-semibold rounded-xl bg-rose-600 hover:bg-rose-700 text-white"
          >
            Ya, Hapus
          </button>
        </div>
      </div>
    </div>
  );
}

/* =========================================================
   1. MENU SISWA
   ========================================================= */
interface MenuSiswaProps {
  students: Student[];
  onSaveStudents: (next: Student[]) => Promise<void>;
  onToast: (msg: string, type?: 'success' | 'error') => void;
}

export function MenuSiswa({ students, onSaveStudents, onToast }: MenuSiswaProps) {
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [nama, setNama] = useState('');
  const [jenisKelamin, setJenisKelamin] = useState<'Laki-laki' | 'Perempuan'>('Laki-laki');
  const [tingkat, setTingkat] = useState<TingkatKelas>('X');
  const [jurusan, setJurusan] = useState<JurusanSMK>('PPLG');
  const [rombel, setRombel] = useState<NomorRombel>('1');
  const [filterNama, setFilterNama] = useState('');
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const sortedFiltered = useMemo(() => {
    const q = filterNama.trim().toLowerCase();
    return [...students]
      .sort((a, b) => a.nama.localeCompare(b.nama, 'id', { sensitivity: 'base' }))
      .filter((s) => (!q ? true : s.nama.toLowerCase().includes(q)));
  }, [students, filterNama]);

  const resetForm = () => {
    setEditingId(null);
    setNama('');
    setJenisKelamin('Laki-laki');
    setTingkat('X');
    setJurusan('PPLG');
    setRombel('1');
    setShowForm(false);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!nama.trim()) {
      onToast('Nama siswa wajib diisi.', 'error');
      return;
    }
    const kelas = `${tingkat} ${jurusan} ${rombel}`;
    if (editingId) {
      const updated = students.map((s) =>
        s.id === editingId
          ? { ...s, nama: nama.trim(), jenisKelamin, tingkat, jurusan, rombel, kelas }
          : s
      );
      await onSaveStudents(updated);
      onToast('Data siswa berhasil diperbarui.', 'success');
    } else {
      const created: Student = {
        id: `std-${Date.now()}`,
        nama: nama.trim(),
        jenisKelamin,
        tingkat,
        jurusan,
        rombel,
        kelas,
      };
      await onSaveStudents([...students, created]);
      onToast('Siswa baru berhasil ditambahkan dan diurutkan.', 'success');
    }
    resetForm();
  };

  const handleEdit = (s: Student) => {
    setEditingId(s.id);
    setNama(s.nama);
    setJenisKelamin(s.jenisKelamin);
    setTingkat(s.tingkat);
    setJurusan(s.jurusan);
    setRombel(s.rombel);
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    await onSaveStudents(students.filter((s) => s.id !== id));
    onToast('Data siswa dihapus.', 'success');
  };

  const handleImport = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const imported = await importStudentsFromXlsx(file);
      if (imported.length === 0) {
        onToast('Tidak ada baris siswa yang valid pada file XLSX.', 'error');
        return;
      }
      await onSaveStudents([...students, ...imported]);
      onToast(`${imported.length} data siswa berhasil diimpor dari XLSX.`, 'success');
    } catch {
      onToast('Gagal membaca file XLSX. Pastikan format kolom benar.', 'error');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200/90 p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-slate-900">Manajemen Data Siswa</h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Kelola peserta didik per tingkat (X, XI, XII), jurusan (AKL, MP, PPLG), dan rombel (1–5).
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (showForm) {
                  resetForm();
                } else {
                  setShowForm(true);
                }
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-xl bg-teal-700 hover:bg-teal-800 text-white whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah</span>
            </button>
            {showForm && (
              <button
                type="button"
                onClick={resetForm}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                <X className="w-4 h-4" />
                <span>Cancel</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => exportStudentsToXlsx(sortedFiltered)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <Download className="w-4 h-4 text-teal-700" />
              <span>Export XLSX</span>
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <Upload className="w-4 h-4 text-sky-700" />
              <span>Import XLSX</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls"
              onChange={handleImport}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => setConfirmClearAll(true)}
              disabled={students.length === 0}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-xl bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <Trash2 className="w-4 h-4" />
              <span>Hapus Semua Data</span>
            </button>
          </div>
        </div>

        {/* Add / Edit Student Form */}
        {showForm && (
          <form onSubmit={handleSubmit} className="mt-6 pt-6 border-t border-slate-100 grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
            <div className="md:col-span-4">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Nama Siswa</label>
              <input
                type="text"
                value={nama}
                onChange={(e) => setNama(e.target.value)}
                placeholder="Nama lengkap siswa"
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600/25 focus:border-teal-600"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Jenis Kelamin</label>
              <select
                value={jenisKelamin}
                onChange={(e) => setJenisKelamin(e.target.value as 'Laki-laki' | 'Perempuan')}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-600/25 focus:border-teal-600"
              >
                <option value="Laki-laki">Laki-laki</option>
                <option value="Perempuan">Perempuan</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Tingkat Kelas</label>
              <select
                value={tingkat}
                onChange={(e) => setTingkat(e.target.value as TingkatKelas)}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-600/25 focus:border-teal-600"
              >
                <option value="X">X</option>
                <option value="XI">XI</option>
                <option value="XII">XII</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Jurusan</label>
              <select
                value={jurusan}
                onChange={(e) => setJurusan(e.target.value as JurusanSMK)}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-600/25 focus:border-teal-600"
              >
                <option value="AKL">AKL</option>
                <option value="MP">MP</option>
                <option value="PPLG">PPLG</option>
              </select>
            </div>
            <div className="md:col-span-1">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Rombel</label>
              <select
                value={rombel}
                onChange={(e) => setRombel(e.target.value as NomorRombel)}
                className="w-full h-10 px-2 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-600/25 focus:border-teal-600"
              >
                <option value="1">1</option>
                <option value="2">2</option>
                <option value="3">3</option>
                <option value="4">4</option>
                <option value="5">5</option>
              </select>
            </div>
            <div className="md:col-span-1">
              <button
                type="submit"
                className="w-full h-10 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold transition-colors"
              >
                {editingId ? 'Update' : 'Simpan'}
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Filter & Student Table */}
      <div className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden">
        <div className="p-4 sm:px-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="relative max-w-sm w-full">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={filterNama}
              onChange={(e) => setFilterNama(e.target.value)}
              aria-label="Cari nama siswa"
              placeholder="Cari nama siswa..."
              className="w-full h-10 pl-10 pr-9 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600/25 focus:border-teal-600"
            />
            {filterNama && (
              <button
                type="button"
                onClick={() => setFilterNama('')}
                aria-label="Hapus pencarian nama siswa"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <span className="text-xs font-mono-tabular text-slate-500">
            Menampilkan {sortedFiltered.length} dari {students.length} siswa (urut abjad A–Z)
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50/80 border-b border-slate-200 text-xs font-semibold text-slate-600">
              <tr>
                <th className="py-3 px-4 w-14 text-center">No</th>
                <th className="py-3 px-4">Nama Siswa</th>
                <th className="py-3 px-4">Jenis Kelamin</th>
                <th className="py-3 px-4">Kelas</th>
                <th className="py-3 px-4 text-right w-36">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sortedFiltered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-slate-500">
                    {filterNama.trim()
                      ? `Tidak ada siswa dengan nama "${filterNama.trim()}".`
                      : 'Belum ada data siswa.'}
                  </td>
                </tr>
              ) : (
                sortedFiltered.map((s, idx) => (
                  <tr key={s.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-2.5 px-4 text-center font-mono-tabular text-slate-500">{idx + 1}</td>
                    <td className="py-2.5 px-4 font-medium text-slate-900">{s.nama}</td>
                    <td className="py-2.5 px-4 text-slate-600">{s.jenisKelamin}</td>
                    <td className="py-2.5 px-4 font-mono-tabular font-semibold text-slate-800">{s.kelas}</td>
                    <td className="py-2.5 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleEdit(s)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(s.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-rose-700 bg-rose-50 hover:bg-rose-100"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Hapus</span>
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

      <ConfirmDialog
        open={confirmClearAll}
        title="Hapus Semua Data Siswa?"
        message="Tindakan ini akan menghapus seluruh daftar siswa yang tersimpan di spreadsheet database. Lanjutkan?"
        onCancel={() => setConfirmClearAll(false)}
        onConfirm={async () => {
          await onSaveStudents([]);
          setConfirmClearAll(false);
          onToast('Semua data siswa telah dihapus.', 'success');
        }}
      />
    </div>
  );
}

/* =========================================================
   2. MENU GURU
   ========================================================= */
interface MenuGuruProps {
  teachers: Teacher[];
  onSaveTeachers: (next: Teacher[]) => Promise<void>;
  onToast: (msg: string, type?: 'success' | 'error') => void;
}

export function MenuGuru({ teachers, onSaveTeachers, onToast }: MenuGuruProps) {
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [nama, setNama] = useState('');
  const [jenisKelamin, setJenisKelamin] = useState<'Laki-laki' | 'Perempuan'>('Laki-laki');
  const [mataPelajaran, setMataPelajaran] = useState('');
  const [filterNama, setFilterNama] = useState('');
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const sortedFiltered = useMemo(() => {
    const q = filterNama.trim().toLowerCase();
    return [...teachers]
      .sort((a, b) => a.nama.localeCompare(b.nama, 'id', { sensitivity: 'base' }))
      .filter(
        (t) =>
          !q ||
          t.nama.toLowerCase().includes(q) ||
          t.mataPelajaran.toLowerCase().includes(q)
      );
  }, [teachers, filterNama]);

  const resetForm = () => {
    setEditingId(null);
    setNama('');
    setJenisKelamin('Laki-laki');
    setMataPelajaran('');
    setShowForm(false);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!nama.trim() || !mataPelajaran.trim()) {
      onToast('Nama guru dan guru mata pelajaran wajib diisi.', 'error');
      return;
    }
    if (editingId) {
      const updated = teachers.map((t) =>
        t.id === editingId
          ? { ...t, nama: nama.trim(), jenisKelamin, mataPelajaran: mataPelajaran.trim() }
          : t
      );
      await onSaveTeachers(updated);
      onToast('Data guru berhasil diperbarui.', 'success');
    } else {
      const created: Teacher = {
        id: `tch-${Date.now()}`,
        nama: nama.trim(),
        jenisKelamin,
        mataPelajaran: mataPelajaran.trim(),
      };
      await onSaveTeachers([...teachers, created]);
      onToast('Data guru berhasil ditambahkan dan diurutkan.', 'success');
    }
    resetForm();
  };

  const handleImport = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const imported = await importTeachersFromXlsx(file);
      if (imported.length === 0) {
        onToast('Tidak ada baris guru yang valid pada file XLSX.', 'error');
        return;
      }
      await onSaveTeachers([...teachers, ...imported]);
      onToast(`${imported.length} data guru berhasil diimpor dari XLSX.`, 'success');
    } catch {
      onToast('Gagal membaca file XLSX.', 'error');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200/90 p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-slate-900">Manajemen Data Guru</h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Tambahkan pendidik, mata pelajaran utama, serta impor atau ekspor spreadsheet XLSX.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => (showForm ? resetForm() : setShowForm(true))}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-xl bg-teal-700 hover:bg-teal-800 text-white whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah</span>
            </button>
            {showForm && (
              <button
                type="button"
                onClick={resetForm}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                <X className="w-4 h-4" />
                <span>Cancel</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => exportTeachersToXlsx(sortedFiltered)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <Download className="w-4 h-4 text-teal-700" />
              <span>Export XLSX</span>
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <Upload className="w-4 h-4 text-sky-700" />
              <span>Import XLSX</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls"
              onChange={handleImport}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => setConfirmClearAll(true)}
              disabled={teachers.length === 0}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-xl bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <Trash2 className="w-4 h-4" />
              <span>Hapus Semua Data</span>
            </button>
          </div>
        </div>

        {showForm && (
          <form onSubmit={handleSubmit} className="mt-6 pt-6 border-t border-slate-100 grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
            <div className="md:col-span-5">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Nama Guru</label>
              <input
                type="text"
                value={nama}
                onChange={(e) => setNama(e.target.value)}
                placeholder="Contoh: Budi Santoso, S.Pd"
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600/25 focus:border-teal-600"
              />
            </div>
            <div className="md:col-span-3">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Jenis Kelamin</label>
              <select
                value={jenisKelamin}
                onChange={(e) => setJenisKelamin(e.target.value as 'Laki-laki' | 'Perempuan')}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-600/25 focus:border-teal-600"
              >
                <option value="Laki-laki">Laki-laki</option>
                <option value="Perempuan">Perempuan</option>
              </select>
            </div>
            <div className="md:col-span-3">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Guru Mata Pelajaran</label>
              <input
                type="text"
                value={mataPelajaran}
                onChange={(e) => setMataPelajaran(e.target.value)}
                placeholder="Contoh: Pemrograman Dasar"
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600/25 focus:border-teal-600"
              />
            </div>
            <div className="md:col-span-1">
              <button
                type="submit"
                className="w-full h-10 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold transition-colors"
              >
                {editingId ? 'Update' : 'Simpan'}
              </button>
            </div>
          </form>
        )}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden">
        <div className="p-4 sm:px-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="relative max-w-sm w-full">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={filterNama}
              onChange={(e) => setFilterNama(e.target.value)}
              placeholder="Filter nama guru..."
              className="w-full h-10 pl-10 pr-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600/25 focus:border-teal-600"
            />
          </div>
          <span className="text-xs font-mono-tabular text-slate-500">
            {sortedFiltered.length} guru terdaftar (urut abjad A–Z)
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50/80 border-b border-slate-200 text-xs font-semibold text-slate-600">
              <tr>
                <th className="py-3 px-4 w-14 text-center">No</th>
                <th className="py-3 px-4">Nama Guru</th>
                <th className="py-3 px-4">Jenis Kelamin</th>
                <th className="py-3 px-4">Guru Mata Pelajaran</th>
                <th className="py-3 px-4 text-right w-36">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sortedFiltered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-slate-500">
                    Belum ada data guru.
                  </td>
                </tr>
              ) : (
                sortedFiltered.map((t, idx) => (
                  <tr key={t.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-2.5 px-4 text-center font-mono-tabular text-slate-500">{idx + 1}</td>
                    <td className="py-2.5 px-4 font-medium text-slate-900">{t.nama}</td>
                    <td className="py-2.5 px-4 text-slate-600">{t.jenisKelamin}</td>
                    <td className="py-2.5 px-4 text-slate-800">{t.mataPelajaran}</td>
                    <td className="py-2.5 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(t.id);
                            setNama(t.nama);
                            setJenisKelamin(t.jenisKelamin);
                            setMataPelajaran(t.mataPelajaran);
                            setShowForm(true);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await onSaveTeachers(teachers.filter((x) => x.id !== t.id));
                            onToast('Data guru dihapus.', 'success');
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-rose-700 bg-rose-50 hover:bg-rose-100"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Hapus</span>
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

      <ConfirmDialog
        open={confirmClearAll}
        title="Hapus Semua Data Guru?"
        message="Seluruh daftar guru akan dihapus dari database. Lanjutkan?"
        onCancel={() => setConfirmClearAll(false)}
        onConfirm={async () => {
          await onSaveTeachers([]);
          setConfirmClearAll(false);
          onToast('Semua data guru telah dihapus.', 'success');
        }}
      />
    </div>
  );
}

/* =========================================================
   3. MENU GURU MATA PELAJARAN
   ========================================================= */
interface MenuGuruMapelProps {
  teachers: Teacher[];
  students: Student[];
  subjects: SubjectItem[];
  classRooms: ClassRoomItem[];
  subjectTeachers: SubjectTeacherAssignment[];
  onSaveSubjects: (next: SubjectItem[]) => Promise<void>;
  onSaveClassRooms: (next: ClassRoomItem[]) => Promise<void>;
  onSaveSubjectTeachers: (next: SubjectTeacherAssignment[]) => Promise<void>;
  onToast: (msg: string, type?: 'success' | 'error') => void;
}

export function MenuGuruMapel({
  teachers,
  students,
  subjects,
  classRooms,
  subjectTeachers,
  onSaveSubjects,
  onSaveClassRooms,
  onSaveSubjectTeachers,
  onToast,
}: MenuGuruMapelProps) {
  const [kodeMapel, setKodeMapel] = useState('');
  const [pelajaran, setPelajaran] = useState('');

  const availableClassesFromSiswa = useMemo(() => {
    const set = new Set(students.map((s) => s.kelas));
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'id'));
  }, [students]);

  const [selectedKelasSiswa, setSelectedKelasSiswa] = useState(availableClassesFromSiswa[0] || '');
  const [rombelInput, setRombelInput] = useState('1');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [selectedTeacherId, setSelectedTeacherId] = useState(teachers[0]?.id || '');
  const [selectedSubjectId, setSelectedSubjectId] = useState(subjects[0]?.id || '');
  const [selectedClassName, setSelectedClassName] = useState(classRooms[0]?.kelas || availableClassesFromSiswa[0] || '');
  const [tugasTambahan, setTugasTambahan] = useState('-');

  const sortedAssignments = useMemo(
    () =>
      [...subjectTeachers].sort((a, b) =>
        a.namaGuru.localeCompare(b.namaGuru, 'id', { sensitivity: 'base' })
      ),
    [subjectTeachers]
  );

  const handleAddSubject = async () => {
    if (!kodeMapel.trim() || !pelajaran.trim()) {
      onToast('Kode Mapel dan Pelajaran wajib diisi.', 'error');
      return;
    }
    const next: SubjectItem = {
      id: `sub-${Date.now()}`,
      kodeMapel: kodeMapel.trim().toUpperCase(),
      pelajaran: pelajaran.trim(),
    };
    await onSaveSubjects([...subjects, next]);
    setKodeMapel('');
    setPelajaran('');
    setSelectedSubjectId(next.id);
    onToast('Mata Pelajaran berhasil ditambahkan.', 'success');
  };

  const handleAddClassRoom = async () => {
    const kelasVal = selectedKelasSiswa.trim();
    if (!kelasVal) {
      onToast('Pilih kelas yang tersimpan pada menu siswa.', 'error');
      return;
    }
    const exists = classRooms.some((c) => c.kelas === kelasVal);
    if (exists) {
      onToast('Kelas tersebut sudah ada dalam daftar.', 'error');
      return;
    }
    const next: ClassRoomItem = {
      id: `cls-${Date.now()}`,
      kodeKelas: kelasVal.replace(/\s+/g, '-'),
      rombel: rombelInput.trim() || '1',
      kelas: kelasVal,
    };
    await onSaveClassRooms([...classRooms, next]);
    setSelectedClassName(next.kelas);
    onToast('Data Kelas berhasil ditambahkan.', 'success');
  };

  const handleSaveAssignment = async (e: FormEvent) => {
    e.preventDefault();
    const teacher = teachers.find((t) => t.id === selectedTeacherId) || teachers[0];
    const subject = subjects.find((s) => s.id === selectedSubjectId) || subjects[0];
    if (!teacher || !subject || !selectedClassName) {
      onToast('Pastikan Data Guru, Mata Pelajaran, dan Kelas sudah dipilih.', 'error');
      return;
    }

    if (editingId) {
      const updated = subjectTeachers.map((st) =>
        st.id === editingId
          ? {
              ...st,
              teacherId: teacher.id,
              namaGuru: teacher.nama,
              jenisKelamin: teacher.jenisKelamin,
              mataPelajaran: subject.pelajaran,
              kodeMapel: subject.kodeMapel,
              kelas: selectedClassName,
              tugasTambahan: tugasTambahan.trim() || '-',
            }
          : st
      );
      await onSaveSubjectTeachers(updated);
      setEditingId(null);
      onToast('Penugasan Guru Mata Pelajaran diperbarui.', 'success');
    } else {
      const created: SubjectTeacherAssignment = {
        id: `st-${Date.now()}`,
        teacherId: teacher.id,
        namaGuru: teacher.nama,
        jenisKelamin: teacher.jenisKelamin,
        mataPelajaran: subject.pelajaran,
        kodeMapel: subject.kodeMapel,
        kelas: selectedClassName,
        tugasTambahan: tugasTambahan.trim() || '-',
      };
      await onSaveSubjectTeachers([...subjectTeachers, created]);
      onToast('Guru Mata Pelajaran otomatis tersimpan.', 'success');
    }
    setTugasTambahan('-');
  };

  return (
    <div className="space-y-6">
      {/* Master Mata Pelajaran & Kelas */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Form Mata Pelajaran */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-6">
          <h2 className="text-base font-bold text-slate-900 mb-1">1. Data Mata Pelajaran</h2>
          <p className="text-xs text-slate-500 mb-4">Tambahkan Kode Mapel dan nama Mata Pelajaran.</p>
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 mb-4">
            <input
              type="text"
              value={kodeMapel}
              onChange={(e) => setKodeMapel(e.target.value)}
              placeholder="Kode Mapel (mis. PPLG-01)"
              className="sm:col-span-4 h-10 px-3 rounded-xl border border-slate-200 text-sm"
            />
            <input
              type="text"
              value={pelajaran}
              onChange={(e) => setPelajaran(e.target.value)}
              placeholder="Nama Mata Pelajaran"
              className="sm:col-span-5 h-10 px-3 rounded-xl border border-slate-200 text-sm"
            />
            <button
              type="button"
              onClick={handleAddSubject}
              className="sm:col-span-3 h-10 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold inline-flex items-center justify-center gap-1"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah</span>
            </button>
          </div>
          <div className="max-h-48 overflow-y-auto divide-y divide-slate-100 border border-slate-100 rounded-xl">
            {subjects.map((s) => (
              <div key={s.id} className="flex items-center justify-between px-3.5 py-2 text-sm">
                <div>
                  <span className="font-mono-tabular text-xs font-semibold text-teal-800 mr-2">{s.kodeMapel}</span>
                  <span className="text-slate-800">{s.pelajaran}</span>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await onSaveSubjects(subjects.filter((x) => x.id !== s.id));
                    onToast('Mata pelajaran dihapus.', 'success');
                  }}
                  className="text-xs text-rose-600 hover:text-rose-800 font-medium inline-flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Hapus</span>
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Form Data Kelas dari Menu Siswa */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-6">
          <h2 className="text-base font-bold text-slate-900 mb-1">2. Data Kelas & Rombel (Dari Data Siswa)</h2>
          <p className="text-xs text-slate-500 mb-4">Pilih kelas yang tersimpan pada menu siswa untuk diampu.</p>
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 mb-4">
            <select
              value={selectedKelasSiswa}
              onChange={(e) => setSelectedKelasSiswa(e.target.value)}
              className="sm:col-span-6 h-10 px-3 rounded-xl border border-slate-200 text-sm bg-white"
            >
              {availableClassesFromSiswa.length === 0 ? (
                <option value="">Belum ada kelas di Menu Siswa</option>
              ) : (
                availableClassesFromSiswa.map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))
              )}
            </select>
            <input
              type="text"
              value={rombelInput}
              onChange={(e) => setRombelInput(e.target.value)}
              placeholder="Rombel"
              className="sm:col-span-3 h-10 px-3 rounded-xl border border-slate-200 text-sm"
            />
            <button
              type="button"
              onClick={handleAddClassRoom}
              className="sm:col-span-3 h-10 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold inline-flex items-center justify-center gap-1"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah</span>
            </button>
          </div>
          <div className="max-h-48 overflow-y-auto divide-y divide-slate-100 border border-slate-100 rounded-xl">
            {classRooms.map((c) => (
              <div key={c.id} className="flex items-center justify-between px-3.5 py-2 text-sm">
                <div>
                  <span className="font-semibold text-slate-800">{c.kelas}</span>
                  <span className="text-xs text-slate-500 ml-2">Rombel {c.rombel}</span>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await onSaveClassRooms(classRooms.filter((x) => x.id !== c.id));
                    onToast('Kelas dihapus.', 'success');
                  }}
                  className="text-xs text-rose-600 hover:text-rose-800 font-medium inline-flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Hapus</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Penugasan Guru Mata Pelajaran */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-6">
        <h2 className="text-base font-bold text-slate-900 mb-4">
          3. Penugasan Guru Mata Pelajaran
        </h2>
        <form onSubmit={handleSaveAssignment} className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
          <div className="md:col-span-3">
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Nama Guru</label>
            <select
              value={selectedTeacherId}
              onChange={(e) => setSelectedTeacherId(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm bg-white"
            >
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.nama}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-3">
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Mata Pelajaran</label>
            <select
              value={selectedSubjectId}
              onChange={(e) => setSelectedSubjectId(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm bg-white"
            >
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.kodeMapel} — {s.pelajaran}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Kelas Diampu</label>
            <select
              value={selectedClassName}
              onChange={(e) => setSelectedClassName(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm bg-white"
            >
              {Array.from(new Set([...classRooms.map((c) => c.kelas), ...availableClassesFromSiswa])).map(
                (k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                )
              )}
            </select>
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Tugas Tambahan</label>
            <input
              type="text"
              value={tugasTambahan}
              onChange={(e) => setTugasTambahan(e.target.value)}
              placeholder="Mis. Kepala Lab / -"
              className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <div className="md:col-span-2 flex gap-2">
            <button
              type="submit"
              className="flex-1 h-10 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold"
            >
              {editingId ? 'Simpan Edit' : 'Tambah Tugas'}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={() => setEditingId(null)}
                className="h-10 px-3 rounded-xl border border-slate-200 text-sm text-slate-700"
              >
                Batal
              </button>
            )}
          </div>
        </form>

        <div className="mt-6 overflow-x-auto border border-slate-200/80 rounded-xl">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50/80 border-b border-slate-200 text-xs font-semibold text-slate-600">
              <tr>
                <th className="py-3 px-4 w-12 text-center">No</th>
                <th className="py-3 px-4">Nama Guru</th>
                <th className="py-3 px-4">Jenis Kelamin</th>
                <th className="py-3 px-4">Guru Mata Pelajaran</th>
                <th className="py-3 px-4">Kelas</th>
                <th className="py-3 px-4">Tugas Tambahan</th>
                <th className="py-3 px-4 text-right w-36">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sortedAssignments.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-500">
                    Belum ada penugasan guru mata pelajaran.
                  </td>
                </tr>
              ) : (
                sortedAssignments.map((st, idx) => (
                  <tr key={st.id} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-4 text-center font-mono-tabular text-slate-500">{idx + 1}</td>
                    <td className="py-2.5 px-4 font-medium text-slate-900">{st.namaGuru}</td>
                    <td className="py-2.5 px-4 text-slate-600">{st.jenisKelamin}</td>
                    <td className="py-2.5 px-4 text-slate-800">
                      {st.mataPelajaran} <span className="text-xs text-slate-400">({st.kodeMapel})</span>
                    </td>
                    <td className="py-2.5 px-4 font-mono-tabular font-semibold text-teal-800">{st.kelas}</td>
                    <td className="py-2.5 px-4 text-slate-600">{st.tugasTambahan}</td>
                    <td className="py-2.5 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(st.id);
                            setSelectedTeacherId(st.teacherId);
                            const sub = subjects.find((s) => s.pelajaran === st.mataPelajaran);
                            if (sub) setSelectedSubjectId(sub.id);
                            setSelectedClassName(st.kelas);
                            setTugasTambahan(st.tugasTambahan);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await onSaveSubjectTeachers(subjectTeachers.filter((x) => x.id !== st.id));
                            onToast('Penugasan guru mapel dihapus.', 'success');
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-rose-700 bg-rose-50 hover:bg-rose-100"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Hapus</span>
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
   4. MENU WALI KELAS
   ========================================================= */
interface MenuWaliKelasProps {
  teachers: Teacher[];
  classRooms: ClassRoomItem[];
  homeroomTeachers: HomeroomTeacherAssignment[];
  onSaveTeachers: (next: Teacher[]) => Promise<void>;
  onSaveClassRooms: (next: ClassRoomItem[]) => Promise<void>;
  onSaveHomeroomTeachers: (next: HomeroomTeacherAssignment[]) => Promise<void>;
  onToast: (msg: string, type?: 'success' | 'error') => void;
}

export function MenuWaliKelas({
  teachers,
  classRooms,
  homeroomTeachers,
  onSaveTeachers,
  onSaveClassRooms,
  onSaveHomeroomTeachers,
  onToast,
}: MenuWaliKelasProps) {
  const [kodeKelas, setKodeKelas] = useState('');
  const [rombel, setRombel] = useState('1');
  const [newTeacherName, setNewTeacherName] = useState('');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [selectedClassId, setSelectedClassId] = useState(classRooms[0]?.id || '');
  const [selectedTeacherId, setSelectedTeacherId] = useState(teachers[0]?.id || '');

  const sortedHomerooms = useMemo(
    () =>
      [...homeroomTeachers].sort((a, b) =>
        a.namaGuru.localeCompare(b.namaGuru, 'id', { sensitivity: 'base' })
      ),
    [homeroomTeachers]
  );

  const handleAddClass = async () => {
    if (!kodeKelas.trim()) {
      onToast('Kode Kelas wajib diisi.', 'error');
      return;
    }
    const formatted = kodeKelas.trim().toUpperCase().replace(/-/g, ' ');
    const next: ClassRoomItem = {
      id: `cls-${Date.now()}`,
      kodeKelas: kodeKelas.trim().toUpperCase(),
      rombel: rombel.trim() || '1',
      kelas: formatted,
    };
    await onSaveClassRooms([...classRooms, next]);
    setSelectedClassId(next.id);
    setKodeKelas('');
    onToast('Kelas & Rombel ditambahkan.', 'success');
  };

  const handleAddTeacherQuick = async () => {
    if (!newTeacherName.trim()) {
      onToast('Nama Guru wajib diisi.', 'error');
      return;
    }
    const next: Teacher = {
      id: `tch-${Date.now()}`,
      nama: newTeacherName.trim(),
      jenisKelamin: 'Laki-laki',
      mataPelajaran: 'Umum / Kejuruan',
    };
    await onSaveTeachers([...teachers, next]);
    setSelectedTeacherId(next.id);
    setNewTeacherName('');
    onToast('Nama Guru ditambahkan.', 'success');
  };

  const handleSaveWaliKelas = async (e: FormEvent) => {
    e.preventDefault();
    const cls = classRooms.find((c) => c.id === selectedClassId) || classRooms[0];
    const tch = teachers.find((t) => t.id === selectedTeacherId) || teachers[0];
    if (!cls || !tch) {
      onToast('Pilih Kelas/Rombel dan Nama Guru terlebih dahulu.', 'error');
      return;
    }
    if (editingId) {
      const updated = homeroomTeachers.map((hr) =>
        hr.id === editingId
          ? {
              ...hr,
              kodeKelas: cls.kodeKelas,
              rombel: cls.rombel,
              kelas: cls.kelas,
              teacherId: tch.id,
              namaGuru: tch.nama,
              jenisKelamin: tch.jenisKelamin,
              mataPelajaran: tch.mataPelajaran,
              tugasTambahan: `Wali Kelas ${cls.kelas}`,
            }
          : hr
      );
      await onSaveHomeroomTeachers(updated);
      setEditingId(null);
      onToast('Data Wali Kelas berhasil diperbarui.', 'success');
    } else {
      const created: HomeroomTeacherAssignment = {
        id: `hr-${Date.now()}`,
        kodeKelas: cls.kodeKelas,
        rombel: cls.rombel,
        kelas: cls.kelas,
        teacherId: tch.id,
        namaGuru: tch.nama,
        jenisKelamin: tch.jenisKelamin,
        mataPelajaran: tch.mataPelajaran,
        tugasTambahan: `Wali Kelas ${cls.kelas}`,
      };
      await onSaveHomeroomTeachers([...homeroomTeachers, created]);
      onToast('Wali Kelas otomatis tersimpan.', 'success');
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Input Kelas dan Rombel */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-6">
          <h2 className="text-base font-bold text-slate-900 mb-1">1. Data Kelas & Rombel</h2>
          <p className="text-xs text-slate-500 mb-4">Tambah atau hapus daftar Kode Kelas dan Rombel.</p>
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 mb-4">
            <input
              type="text"
              value={kodeKelas}
              onChange={(e) => setKodeKelas(e.target.value)}
              placeholder="Kode Kelas (mis. X PPLG 2)"
              className="sm:col-span-6 h-10 px-3 rounded-xl border border-slate-200 text-sm"
            />
            <input
              type="text"
              value={rombel}
              onChange={(e) => setRombel(e.target.value)}
              placeholder="Rombel"
              className="sm:col-span-3 h-10 px-3 rounded-xl border border-slate-200 text-sm"
            />
            <button
              type="button"
              onClick={handleAddClass}
              className="sm:col-span-3 h-10 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold inline-flex items-center justify-center gap-1"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah</span>
            </button>
          </div>
          <div className="max-h-44 overflow-y-auto divide-y divide-slate-100 border border-slate-100 rounded-xl">
            {classRooms.map((c) => (
              <div key={c.id} className="flex items-center justify-between px-3.5 py-2 text-sm">
                <span className="font-medium text-slate-800">
                  {c.kodeKelas} <span className="text-xs text-slate-500">(Rombel {c.rombel})</span>
                </span>
                <button
                  type="button"
                  onClick={async () => {
                    await onSaveClassRooms(classRooms.filter((x) => x.id !== c.id));
                    onToast('Kelas dihapus.', 'success');
                  }}
                  className="text-xs text-rose-600 hover:text-rose-800 font-medium inline-flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Hapus</span>
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Input Data Nama Guru */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-6">
          <h2 className="text-base font-bold text-slate-900 mb-1">2. Data Nama Guru</h2>
          <p className="text-xs text-slate-500 mb-4">Tambah atau hapus daftar Nama Guru untuk penunjukan Wali Kelas.</p>
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 mb-4">
            <input
              type="text"
              value={newTeacherName}
              onChange={(e) => setNewTeacherName(e.target.value)}
              placeholder="Nama Guru lengkap"
              className="sm:col-span-9 h-10 px-3 rounded-xl border border-slate-200 text-sm"
            />
            <button
              type="button"
              onClick={handleAddTeacherQuick}
              className="sm:col-span-3 h-10 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold inline-flex items-center justify-center gap-1"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah</span>
            </button>
          </div>
          <div className="max-h-44 overflow-y-auto divide-y divide-slate-100 border border-slate-100 rounded-xl">
            {teachers.map((t) => (
              <div key={t.id} className="flex items-center justify-between px-3.5 py-2 text-sm">
                <span className="font-medium text-slate-800">{t.nama}</span>
                <button
                  type="button"
                  onClick={async () => {
                    await onSaveTeachers(teachers.filter((x) => x.id !== t.id));
                    onToast('Nama guru dihapus.', 'success');
                  }}
                  className="text-xs text-rose-600 hover:text-rose-800 font-medium inline-flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Hapus</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Penunjukan Wali Kelas */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-6">
        <h2 className="text-base font-bold text-slate-900 mb-4">3. Penunjukan Wali Kelas</h2>
        <form onSubmit={handleSaveWaliKelas} className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
          <div className="md:col-span-4">
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Pilih Kelas & Rombel</label>
            <select
              value={selectedClassId}
              onChange={(e) => setSelectedClassId(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm bg-white"
            >
              {classRooms.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.kelas} (Rombel {c.rombel})
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-5">
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Pilih Nama Guru</label>
            <select
              value={selectedTeacherId}
              onChange={(e) => setSelectedTeacherId(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm bg-white"
            >
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.nama}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-3 flex gap-2">
            <button
              type="submit"
              className="flex-1 h-10 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold"
            >
              {editingId ? 'Simpan Perubahan' : 'Tetapkan Wali Kelas'}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={() => setEditingId(null)}
                className="h-10 px-3 rounded-xl border border-slate-200 text-sm"
              >
                Batal
              </button>
            )}
          </div>
        </form>

        <div className="mt-6 overflow-x-auto border border-slate-200/80 rounded-xl">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50/80 border-b border-slate-200 text-xs font-semibold text-slate-600">
              <tr>
                <th className="py-3 px-4 w-12 text-center">No</th>
                <th className="py-3 px-4">Nama Guru</th>
                <th className="py-3 px-4">Jenis Kelamin</th>
                <th className="py-3 px-4">Guru Mata Pelajaran</th>
                <th className="py-3 px-4">Tugas Tambahan</th>
                <th className="py-3 px-4 text-right w-36">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sortedHomerooms.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-500">
                    Belum ada Wali Kelas yang ditetapkan.
                  </td>
                </tr>
              ) : (
                sortedHomerooms.map((hr, idx) => (
                  <tr key={hr.id} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-4 text-center font-mono-tabular text-slate-500">{idx + 1}</td>
                    <td className="py-2.5 px-4 font-medium text-slate-900">{hr.namaGuru}</td>
                    <td className="py-2.5 px-4 text-slate-600">{hr.jenisKelamin}</td>
                    <td className="py-2.5 px-4 text-slate-700">{hr.mataPelajaran}</td>
                    <td className="py-2.5 px-4 font-semibold text-teal-800">{hr.tugasTambahan}</td>
                    <td className="py-2.5 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(hr.id);
                            const c = classRooms.find((x) => x.kelas === hr.kelas);
                            if (c) setSelectedClassId(c.id);
                            setSelectedTeacherId(hr.teacherId);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await onSaveHomeroomTeachers(homeroomTeachers.filter((x) => x.id !== hr.id));
                            onToast('Wali Kelas dihapus.', 'success');
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-rose-700 bg-rose-50 hover:bg-rose-100"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Hapus</span>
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
   5. MENU SETTING PROFIL
   ========================================================= */
interface MenuSettingProfilProps {
  schoolProfile: SchoolProfile;
  onSaveProfile: (next: SchoolProfile) => Promise<void>;
  onToast: (msg: string, type?: 'success' | 'error') => void;
}

export function MenuSettingProfil({ schoolProfile, onSaveProfile, onToast }: MenuSettingProfilProps) {
  const [form, setForm] = useState<SchoolProfile>(schoolProfile);
  const [saving, setSaving] = useState(false);

  const handleLogoUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const validTypes = ['image/jpeg', 'image/jpg', 'image/png'];
    if (!validTypes.includes(file.type)) {
      onToast('Format logo harus JPEG, JPG, atau PNG.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setForm((prev) => ({ ...prev, logoDataUrl: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveProfile(form);
      onToast('Profil sekolah disimpan & favicon.ico diperbarui otomatis.', 'success');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-slate-200/90 p-6 sm:p-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-5 border-b border-slate-100">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Setting Profil Sekolah</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Data kepala sekolah, kurikulum, alamat, serta logo sekolah yang otomatis menjadi favicon aplikasi.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold whitespace-nowrap shrink-0"
        >
          <Save className="w-4 h-4" />
          <span>{saving ? 'Menyimpan...' : 'Simpan Profil Sekolah'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Upload Logo Sekolah */}
        <div className="lg:col-span-4">
          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-6 text-center">
            <div className="w-32 h-32 mx-auto rounded-2xl bg-white border border-slate-200 flex items-center justify-center overflow-hidden mb-4">
              {form.logoDataUrl ? (
                <img
                  src={form.logoDataUrl}
                  alt="Preview Logo Sekolah"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain p-2"
                />
              ) : (
                <School className="w-12 h-12 text-slate-400" />
              )}
            </div>
            <h3 className="text-sm font-semibold text-slate-900 mb-1">Logo Sekolah</h3>
            <p className="text-xs text-slate-500 mb-4">
              Format yang didukung: JPEG, JPG, PNG. Otomatis tampil di Login, Sidebar, dan Favicon.
            </p>
            <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-xs font-semibold text-slate-800 cursor-pointer">
              <Upload className="w-4 h-4 text-teal-700" />
              <span>Upload Logo</span>
              <input
                type="file"
                accept=".jpeg,.jpg,.png,image/jpeg,image/png"
                onChange={handleLogoUpload}
                className="hidden"
              />
            </label>
          </div>
        </div>

        {/* Form Fields */}
        <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Nama Sekolah</label>
            <input
              type="text"
              value={form.namaSekolah}
              onChange={(e) => setForm({ ...form, namaSekolah: e.target.value })}
              className="w-full h-10 px-3.5 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Nama Kepala Sekolah</label>
            <input
              type="text"
              value={form.namaKepalaSekolah}
              onChange={(e) => setForm({ ...form, namaKepalaSekolah: e.target.value })}
              className="w-full h-10 px-3.5 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">NUPTK</label>
            <input
              type="text"
              value={form.nuptk}
              onChange={(e) => setForm({ ...form, nuptk: e.target.value })}
              className="w-full h-10 px-3.5 rounded-xl border border-slate-200 text-sm font-mono-tabular"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">NPSN</label>
            <input
              type="text"
              value={form.npsn}
              onChange={(e) => setForm({ ...form, npsn: e.target.value })}
              className="w-full h-10 px-3.5 rounded-xl border border-slate-200 text-sm font-mono-tabular"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Akreditasi</label>
            <select
              value={form.akreditasi}
              onChange={(e) => setForm({ ...form, akreditasi: e.target.value as 'A' | 'B' | 'C' })}
              className="w-full h-10 px-3.5 rounded-xl border border-slate-200 text-sm bg-white"
            >
              <option value="A">A</option>
              <option value="B">B</option>
              <option value="C">C</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Kurikulum</label>
            <select
              value={form.kurikulum}
              onChange={(e) => setForm({ ...form, kurikulum: e.target.value })}
              className="w-full h-10 px-3.5 rounded-xl border border-slate-200 text-sm bg-white"
            >
              <option value="Kurikulum Merdeka">Kurikulum Merdeka</option>
              <option value="Kurikulum Merdeka SMK PK">Kurikulum Merdeka SMK PK</option>
              <option value="Kurikulum 2013">Kurikulum 2013</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Kode Pos</label>
            <input
              type="text"
              value={form.kodePos}
              onChange={(e) => setForm({ ...form, kodePos: e.target.value })}
              className="w-full h-10 px-3.5 rounded-xl border border-slate-200 text-sm font-mono-tabular"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Telepon</label>
            <input
              type="text"
              value={form.telp}
              onChange={(e) => setForm({ ...form, telp: e.target.value })}
              className="w-full h-10 px-3.5 rounded-xl border border-slate-200 text-sm font-mono-tabular"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Alamat Sekolah</label>
            <textarea
              rows={2}
              value={form.alamatSekolah}
              onChange={(e) => setForm({ ...form, alamatSekolah: e.target.value })}
              className="w-full p-3.5 rounded-xl border border-slate-200 text-sm"
            />
          </div>
        </div>
      </div>
    </form>
  );
}

/* =========================================================
   6. MENU BACKUP DATABASE (EXPORT JSON LOKAL)
   ========================================================= */
interface MenuBackupDatabaseProps {
  db: Omit<AppDatabase, 'users'> & { users?: Array<Omit<UserAccount, 'password'>> };
  onToast: (msg: string, type?: 'success' | 'error') => void;
}

export function MenuBackupDatabase({ db, onToast }: MenuBackupDatabaseProps) {
  const [downloading, setDownloading] = useState(false);
  const [lastBackupInfo, setLastBackupInfo] = useState<{
    filename: string;
    time: string;
  } | null>(null);

  const summaryItems = useMemo(
    () => [
      { label: 'Profil Sekolah', value: db.schoolProfile.namaSekolah ? 'Terisi' : 'Kosong' },
      { label: 'Akun Pengguna', value: `${db.users?.length ?? 0} akun` },
      { label: 'Data Siswa', value: `${db.students.length} data` },
      { label: 'Data Guru', value: `${db.teachers.length} data` },
      { label: 'Mata Pelajaran', value: `${db.subjects.length} mapel` },
      { label: 'Data Kelas', value: `${db.classRooms.length} kelas` },
      { label: 'Guru Mapel', value: `${db.subjectTeachers.length} penugasan` },
      { label: 'Wali Kelas', value: `${db.homeroomTeachers.length} penugasan` },
      { label: 'Jurnal Pembelajaran', value: `${db.journals.length} entri` },
      { label: 'Setting KKTP', value: `${db.kktpSettings.length} aturan` },
      { label: 'Nilai Rapor', value: `${db.grades.length} rekaman` },
      { label: 'Absensi Siswa', value: `${db.attendance.length} rekaman` },
    ],
    [db]
  );

  const handleDownloadBackupJson = async () => {
    setDownloading(true);
    const fallbackName = `Backup_Database_AroSMK_${new Date().toISOString().slice(0, 10)}.json`;
    try {
      const res = await fetch('/api/backup');
      if (res.ok) {
        const disposition = res.headers.get('Content-Disposition') || '';
        const match = disposition.match(/filename="([^"]+)"/);
        const filename = match?.[1] || fallbackName;
        const blob = await res.blob();
        triggerJsonBlobDownload(blob, filename);
        setLastBackupInfo({
          filename,
          time: new Date().toLocaleString('id-ID', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
          }),
        });
        onToast(`Cadangan database (${filename}) berhasil diunduh.`, 'success');
        return;
      }
      throw new Error('Server backup unavailable');
    } catch {
      const filename = exportDatabaseToJson(db);
      setLastBackupInfo({
        filename,
        time: new Date().toLocaleString('id-ID', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        }),
      });
      onToast(`Cadangan database (${filename}) berhasil diunduh dari cache lokal.`, 'success');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200/90 p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-teal-50 border border-teal-100 flex items-center justify-center shrink-0">
            <DatabaseBackup className="w-5 h-5 text-teal-700" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">Backup Database</h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Unduh seluruh data aplikasi saat ini dalam bentuk file JSON sebagai cadangan lokal di perangkat Anda.
            </p>
          </div>
        </div>
        <button
          type="button"
          disabled={downloading}
          onClick={handleDownloadBackupJson}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-60 text-white text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer"
        >
          <HardDriveDownload className="w-4 h-4" />
          <span>{downloading ? 'Menyiapkan Backup...' : 'Download Backup JSON'}</span>
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/90 p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <FileJson className="w-4 h-4 text-teal-700" />
            <span>Ringkasan Data yang Akan Dicadangkan</span>
          </div>
          {lastBackupInfo && (
            <span className="text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-lg">
              Terakhir diunduh: {lastBackupInfo.filename} ({lastBackupInfo.time})
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {summaryItems.map((item) => (
            <div
              key={item.label}
              className="rounded-xl border border-slate-200/80 bg-slate-50/70 px-4 py-3"
            >
              <p className="text-xs text-slate-500">{item.label}</p>
              <p className="text-sm font-bold text-slate-900 mt-1 font-mono-tabular">
                {item.value}
              </p>
            </div>
          ))}
        </div>

        <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-4 text-xs text-slate-600 leading-relaxed">
          File cadangan berformat <strong className="text-slate-800">.json</strong> mencakup Profil Sekolah, Data Siswa, Data Guru, Mata Pelajaran, Kelas, Penugasan Guru Mapel &amp; Wali Kelas, Jurnal Pembelajaran, Setting KKTP, Nilai Rapor, Absensi Siswa, serta daftar akun pengguna (tanpa menyertakan hash kata sandi demi keamanan).
        </div>
      </div>
    </div>
  );
}
