import { useEffect, useMemo, useState } from 'react';
import type { SchoolProfile, SessionUser, Student, Teacher } from '../types';

interface DashboardHomeProps {
  user: SessionUser;
  students: Student[];
  teachers: Teacher[];
  schoolProfile: SchoolProfile;
}

const SOFT_BOX_PALETTES = [
  { bg: 'bg-sky-50/90 border-sky-200/80', title: 'text-sky-900', num: 'text-sky-950', sub: 'text-sky-700' },
  { bg: 'bg-emerald-50/90 border-emerald-200/80', title: 'text-emerald-900', num: 'text-emerald-950', sub: 'text-emerald-700' },
  { bg: 'bg-amber-50/90 border-amber-200/80', title: 'text-amber-900', num: 'text-amber-950', sub: 'text-amber-700' },
  { bg: 'bg-indigo-50/90 border-indigo-200/80', title: 'text-indigo-900', num: 'text-indigo-950', sub: 'text-indigo-700' },
  { bg: 'bg-rose-50/90 border-rose-200/80', title: 'text-rose-900', num: 'text-rose-950', sub: 'text-rose-700' },
  { bg: 'bg-teal-50/90 border-teal-200/80', title: 'text-teal-900', num: 'text-teal-950', sub: 'text-teal-700' },
  { bg: 'bg-violet-50/90 border-violet-200/80', title: 'text-violet-900', num: 'text-violet-950', sub: 'text-violet-700' },
  { bg: 'bg-orange-50/90 border-orange-200/80', title: 'text-orange-900', num: 'text-orange-950', sub: 'text-orange-700' },
];

export function DashboardHome({ user, students, teachers, schoolProfile }: DashboardHomeProps) {
  const [currentTime, setCurrentTime] = useState<Date>(() => new Date());

  useEffect(() => {
    const intervalId = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(intervalId);
  }, []);

  const liveClockText = useMemo(
    () =>
      currentTime.toLocaleString('id-ID', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      }),
    [currentTime]
  );

  const stats = useMemo(() => {
    const classSet = new Set(students.map((s) => s.kelas));
    const tingkatX = students.filter((s) => s.tingkat === 'X').length;
    const tingkatXI = students.filter((s) => s.tingkat === 'XI').length;
    const tingkatXII = students.filter((s) => s.tingkat === 'XII').length;

    const akl = students.filter((s) => s.jurusan === 'AKL').length;
    const mp = students.filter((s) => s.jurusan === 'MP').length;
    const pplg = students.filter((s) => s.jurusan === 'PPLG').length;

    const putra = students.filter((s) => s.jenisKelamin === 'Laki-laki').length;
    const putri = students.filter((s) => s.jenisKelamin === 'Perempuan').length;

    const perKelasMap = new Map<string, number>();
    students.forEach((s) => {
      perKelasMap.set(s.kelas, (perKelasMap.get(s.kelas) || 0) + 1);
    });
    const perKelas = Array.from(perKelasMap.entries())
      .map(([kelas, count]) => ({ kelas, count }))
      .sort((a, b) => a.kelas.localeCompare(b.kelas, 'id'));

    return {
      totalSiswa: students.length,
      totalKelas: classSet.size,
      totalGuru: teachers.length,
      tingkatX,
      tingkatXI,
      tingkatXII,
      akl,
      mp,
      pplg,
      putra,
      putri,
      perKelas,
    };
  }, [students, teachers]);

  // Shuffled soft palettes on mount for "random warna" requirement while keeping high contrast
  const shuffledPalettes = useMemo(() => {
    const copy = [...SOFT_BOX_PALETTES];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }, []);

  const cards = [
    {
      label: 'Total Peserta Didik',
      value: stats.totalSiswa,
      detail: `${stats.putra} Putra · ${stats.putri} Putri`,
    },
    {
      label: 'Total Kelas Aktif',
      value: stats.totalKelas,
      detail: 'Tersinkron dari Data Siswa',
    },
    {
      label: 'Siswa Tingkat X / XI / XII',
      value: `${stats.tingkatX} / ${stats.tingkatXI} / ${stats.tingkatXII}`,
      detail: 'Distribusi jenjang SMK',
    },
    {
      label: 'Jurusan AKL · MP · PPLG',
      value: `${stats.akl} · ${stats.mp} · ${stats.pplg}`,
      detail: `${stats.totalGuru} Guru Terdaftar`,
    },
  ];

  const maxKelasCount = Math.max(...stats.perKelas.map((k) => k.count), 1);
  const jurusanChart = [
    { label: 'AKL (Akuntansi & Keuangan Lembaga)', count: stats.akl, color: '#0F766E' },
    { label: 'MP (Manajemen Perkantoran)', count: stats.mp, color: '#2563EB' },
    { label: 'PPLG (Pengembangan Perangkat Lunak & Gim)', count: stats.pplg, color: '#D97706' },
  ];
  const maxJurusanCount = Math.max(...jurusanChart.map((j) => j.count), 1);

  return (
    <div className="space-y-6">
      {/* Greeting & App Description Banner */}
      <section className="bg-white rounded-2xl border border-slate-200/90 p-6 sm:p-8">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-5 border-b border-slate-100">
          <div>
            <p className="text-xs font-medium text-teal-700 mb-1">
              {user.role === 'admin' ? 'Panel Administrator' : 'Panel Guru & Pengajar'}
              {schoolProfile.namaSekolah ? ` · ${schoolProfile.namaSekolah}` : ''}
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
              Hi, {user.fullName}!
            </h1>
          </div>
          <div className="text-left lg:text-right">
            <p className="text-xs text-slate-500">Waktu Login</p>
            <p className="text-sm font-mono-tabular font-medium text-slate-800">{user.loginTime}</p>
            <p className="text-[11px] font-mono-tabular text-slate-500 mt-0.5">
              Waktu Sekarang: {liveClockText}
            </p>
          </div>
        </div>

        <div className="pt-5">
          <h2 className="text-sm font-semibold text-slate-800 mb-1.5">
            Tentang Aplikasi Rapor Online SMK (AroSMK)
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed max-w-4xl">
            AroSMK adalah sistem informasi akademik berbasis spreadsheet untuk Sekolah Menengah Kejuruan yang
            menghubungkan Administrator, Guru Mata Pelajaran, dan Wali Kelas secara langsung. Seluruh data
            peserta didik, rombongan belajar, jurnal pembelajaran harian, interval KKTP, nilai sumatif &
            asesmen akhir semester, absensi harian, hingga pencetakan rapor PDF dan rekap XLSX tersimpan
            terpusat dan diperbarui otomatis di setiap modul.
          </p>
        </div>
      </section>

      {/* Colorful Soft Stat Boxes Connected to Siswa Data */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {cards.map((card, idx) => {
          const palette = shuffledPalettes[idx % shuffledPalettes.length];
          return (
            <div
              key={card.label}
              className={`rounded-2xl border p-5 transition-transform duration-150 hover:-translate-y-0.5 ${palette.bg}`}
            >
              <p className={`text-xs font-semibold ${palette.title}`}>{card.label}</p>
              <p className={`text-2xl sm:text-3xl font-bold font-mono-tabular mt-2 mb-1 ${palette.num}`}>
                {card.value}
              </p>
              <p className={`text-xs ${palette.sub}`}>{card.detail}</p>
            </div>
          );
        })}
      </section>

      {/* Statistics Visual Charts (Data Siswa & Kelas) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Statistik Siswa per Kelas */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/90 p-6">
          <div className="flex items-center justify-between gap-4 mb-5">
            <div>
              <h3 className="text-base font-bold text-slate-900">Statistik Data Siswa per Kelas</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Jumlah siswa aktif pada masing-masing rombel ({stats.totalKelas} kelas)
              </p>
            </div>
            <span className="text-xs font-mono-tabular font-semibold text-slate-600">
              Total: {stats.totalSiswa} siswa
            </span>
          </div>

          {stats.perKelas.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500 border border-dashed border-slate-200 rounded-xl">
              Belum ada data siswa. Tambahkan siswa melalui Menu Siswa.
            </div>
          ) : (
            <div className="space-y-3">
              {stats.perKelas.map((item, idx) => {
                const pct = Math.round((item.count / maxKelasCount) * 100);
                const barColors = ['bg-teal-600', 'bg-sky-600', 'bg-indigo-600', 'bg-amber-600', 'bg-rose-500'];
                return (
                  <div key={item.kelas} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-800">{item.kelas}</span>
                      <span className="font-mono-tabular text-slate-600">{item.count} siswa</span>
                    </div>
                    <div className="h-3 w-full bg-slate-100 rounded-md overflow-hidden">
                      <div
                        className={`h-full rounded-md transition-all duration-300 ${barColors[idx % barColors.length]}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Statistik Kompetensi Keahlian & Tingkat */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/90 p-6 flex flex-col justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900">Statistik Jurusan & Tingkat</h3>
            <p className="text-xs text-slate-500 mt-0.5 mb-5">
              Perbandingan populasi siswa berdasarkan kompetensi keahlian
            </p>

            <div className="space-y-4">
              {jurusanChart.map((j) => {
                const widthPct = stats.totalSiswa > 0 ? Math.round((j.count / maxJurusanCount) * 100) : 0;
                return (
                  <div key={j.label}>
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="font-medium text-slate-700 truncate pr-2">{j.label}</span>
                      <span className="font-mono-tabular font-semibold text-slate-900 shrink-0">
                        {j.count} siswa
                      </span>
                    </div>
                    <div className="h-3.5 bg-slate-100 rounded-md overflow-hidden">
                      <div
                        className="h-full rounded-md transition-all duration-300"
                        style={{ width: `${widthPct}%`, backgroundColor: j.color }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Ringkasan Tingkat */}
          <div className="mt-6 pt-5 border-t border-slate-100 grid grid-cols-3 gap-3 text-center">
            <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-3">
              <p className="text-xs text-slate-500">Kelas X</p>
              <p className="text-lg font-bold font-mono-tabular text-slate-900 mt-0.5">{stats.tingkatX}</p>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-3">
              <p className="text-xs text-slate-500">Kelas XI</p>
              <p className="text-lg font-bold font-mono-tabular text-slate-900 mt-0.5">{stats.tingkatXI}</p>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-3">
              <p className="text-xs text-slate-500">Kelas XII</p>
              <p className="text-lg font-bold font-mono-tabular text-slate-900 mt-0.5">{stats.tingkatXII}</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
