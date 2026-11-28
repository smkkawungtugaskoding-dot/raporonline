import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CalendarCheck,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  DatabaseBackup,
  FileSpreadsheet,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  Printer,
  School,
  Settings,
  UserCheck,
  Users,
} from 'lucide-react';
import type {
  AppDatabase,
  AttendanceRecord,
  ClassRoomItem,
  HomeroomTeacherAssignment,
  JournalEntry,
  KKTPSetting,
  SchoolProfile,
  SessionUser,
  Student,
  StudentGradeRecord,
  SubjectItem,
  SubjectTeacherAssignment,
  Teacher,
  UserAccount,
} from './types';
import { LoginView } from './components/LoginView';
import { DashboardHome } from './components/DashboardHome';
import {
  MenuBackupDatabase,
  MenuGuru,
  MenuGuruMapel,
  MenuSettingProfil,
  MenuSiswa,
  MenuWaliKelas,
} from './components/AdminModules';
import {
  MenuAbsensi,
  MenuCetakAbsen,
  MenuCetakRapor,
  MenuDataPenilaian,
  MenuJurnalPembelajaran,
} from './components/GuruModules';
import { DownloadAppButton, SpreadsheetIntegrationBar } from './components/IntegrationActions';
import { useOnlineStatus } from './hooks/usePWAInstall';

type AdminRoute =
  | 'dashboard'
  | 'siswa'
  | 'guru'
  | 'guru_mapel'
  | 'wali_kelas'
  | 'setting_profil'
  | 'backup_database';

type GuruRoute =
  | 'dashboard'
  | 'jurnal'
  | 'penilaian'
  | 'absensi'
  | 'cetak_absen'
  | 'cetak_rapor';

interface ToastState {
  id: number;
  message: string;
  type: 'success' | 'error';
}

type ClientDatabase = Omit<AppDatabase, 'users'> & {
  users?: Array<Omit<UserAccount, 'password'>>;
};

type SyncableCollection = keyof Omit<AppDatabase, 'users'>;

const AROSMK_DB_CACHE_KEY = 'arosmk_db_cache_v1';
const AROSMK_PENDING_SYNC_KEY = 'arosmk_pending_collections_v1';

function createEmptyClientDatabase(): ClientDatabase {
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

function readCachedDb(): ClientDatabase | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(AROSMK_DB_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ClientDatabase>;
    if (!parsed || typeof parsed !== 'object' || !parsed.schoolProfile) return null;
    const base = createEmptyClientDatabase();
    return {
      ...base,
      ...parsed,
      schoolProfile: {
        ...base.schoolProfile,
        ...parsed.schoolProfile,
      },
      users: Array.isArray(parsed.users) ? parsed.users : [],
      students: Array.isArray(parsed.students) ? parsed.students : [],
      teachers: Array.isArray(parsed.teachers) ? parsed.teachers : [],
      subjects: Array.isArray(parsed.subjects) ? parsed.subjects : [],
      classRooms: Array.isArray(parsed.classRooms) ? parsed.classRooms : [],
      subjectTeachers: Array.isArray(parsed.subjectTeachers) ? parsed.subjectTeachers : [],
      homeroomTeachers: Array.isArray(parsed.homeroomTeachers) ? parsed.homeroomTeachers : [],
      journals: Array.isArray(parsed.journals) ? parsed.journals : [],
      kktpSettings: Array.isArray(parsed.kktpSettings) ? parsed.kktpSettings : [],
      grades: Array.isArray(parsed.grades) ? parsed.grades : [],
      attendance: Array.isArray(parsed.attendance) ? parsed.attendance : [],
    };
  } catch {
    return null;
  }
}

function writeCachedDb(nextDb: ClientDatabase): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(AROSMK_DB_CACHE_KEY, JSON.stringify(nextDb));
  } catch {
    // Ignore localStorage quota or restricted-mode errors
  }
}

function readPendingCollections(): SyncableCollection[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(AROSMK_PENDING_SYNC_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SyncableCollection[]) : [];
  } catch {
    return [];
  }
}

function writePendingCollections(items: SyncableCollection[]): void {
  if (typeof window === 'undefined') return;
  try {
    if (items.length === 0) {
      window.localStorage.removeItem(AROSMK_PENDING_SYNC_KEY);
    } else {
      window.localStorage.setItem(AROSMK_PENDING_SYNC_KEY, JSON.stringify(items));
    }
  } catch {
    // Ignore localStorage errors
  }
}

export default function App() {
  const [db, setDb] = useState<ClientDatabase | null>(() => readCachedDb());
  const dbRef = useRef<ClientDatabase | null>(db);
  dbRef.current = db;
  const [pendingSyncCount, setPendingSyncCount] = useState<number>(() => readPendingCollections().length);
  const [sessionUser, setSessionUser] = useState<SessionUser | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [adminRoute, setAdminRoute] = useState<AdminRoute>('dashboard');
  const [guruRoute, setGuruRoute] = useState<GuruRoute>('dashboard');
  const [raporMenuOpen, setRaporMenuOpen] = useState(true);
  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toastCounterRef = useRef(0);
  const sidebarRef = useRef<HTMLElement | null>(null);
  const isOnline = useOnlineStatus();

  const applyDbState = useCallback((nextDb: ClientDatabase) => {
    dbRef.current = nextDb;
    setDb(nextDb);
    writeCachedDb(nextDb);
  }, []);

  const showToast = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    toastCounterRef.current += 1;
    const id = toastCounterRef.current;
    setToast({ id, message, type });
    toastTimerRef.current = setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
      toastTimerRef.current = null;
    }, 2800);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!sidebarOpen) return;
    const handlePointerDownOutside = (event: MouseEvent | TouchEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target) return;
      if (sidebarRef.current?.contains(target)) return;
      if (target.closest('[data-sidebar-toggle="true"]')) return;
      setSidebarOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDownOutside);
    document.addEventListener('touchstart', handlePointerDownOutside);
    return () => {
      document.removeEventListener('mousedown', handlePointerDownOutside);
      document.removeEventListener('touchstart', handlePointerDownOutside);
    };
  }, [sidebarOpen]);

  const flushPendingCollections = useCallback(async (): Promise<number> => {
    const pending = readPendingCollections();
    const cached = dbRef.current ?? readCachedDb();
    if (pending.length === 0 || !cached) return 0;

    const remaining: SyncableCollection[] = [];
    let syncedCount = 0;

    for (const colName of pending) {
      try {
        const res = await fetch(`/api/collection/${colName}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ data: cached[colName] }),
        });
        if (res.ok) {
          syncedCount += 1;
        } else {
          remaining.push(colName);
        }
      } catch {
        remaining.push(colName);
      }
    }

    writePendingCollections(remaining);
    setPendingSyncCount(remaining.length);
    return syncedCount;
  }, []);

  const fetchState = useCallback(async () => {
    try {
      if (typeof navigator === 'undefined' || navigator.onLine) {
        await flushPendingCollections();
      }
      const res = await fetch('/api/state');
      if (res.ok) {
        const data = (await res.json()) as ClientDatabase;
        applyDbState(data);
        return;
      }
    } catch {
      // Fallback to localStorage cache when offline or server unreachable
    }

    const fallbackDb = readCachedDb() ?? dbRef.current ?? createEmptyClientDatabase();
    applyDbState(fallbackDb);
  }, [applyDbState, flushPendingCollections]);

  useEffect(() => {
    void fetchState();
  }, [fetchState]);

  useEffect(() => {
    if (!isOnline) return;
    let active = true;
    const syncOnReconnect = async () => {
      const hadPending = readPendingCollections().length > 0;
      if (!hadPending) return;
      const synced = await flushPendingCollections();
      if (!active) return;
      if (synced > 0) {
        await fetchState();
        showToast(
          'Koneksi kembali online — data cadangan lokal berhasil disinkronkan.',
          'success'
        );
      }
    };
    void syncOnReconnect();
    return () => {
      active = false;
    };
  }, [isOnline, flushPendingCollections, fetchState, showToast]);

  // Dynamic Favicon update whenever school logo changes
  useEffect(() => {
    if (!db?.schoolProfile?.logoDataUrl) return;
    const iconUrl = db.schoolProfile.logoDataUrl;
    const iconLink = document.getElementById('app-favicon') as HTMLLinkElement | null;
    const shortcutLink = document.getElementById('app-shortcut-favicon') as HTMLLinkElement | null;
    if (iconLink) iconLink.href = iconUrl;
    if (shortcutLink) shortcutLink.href = iconUrl;
    document.title = `AroSMK — ${db.schoolProfile.namaSekolah || 'Aplikasi Rapor Online SMK'}`;
  }, [db?.schoolProfile?.logoDataUrl, db?.schoolProfile?.namaSekolah]);

  const updateCollection = async <K extends SyncableCollection>(
    name: K,
    data: Omit<AppDatabase, 'users'>[K]
  ) => {
    const baseDb = dbRef.current ?? readCachedDb() ?? createEmptyClientDatabase();
    const nextDb: ClientDatabase = { ...baseDb, [name]: data };
    applyDbState(nextDb);

    try {
      const res = await fetch(`/api/collection/${name}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ data }),
      });
      if (res.ok) {
        const currentPending = readPendingCollections().filter((item) => item !== name);
        writePendingCollections(currentPending);
        setPendingSyncCount(currentPending.length);
        return;
      }
      throw new Error('Request failed');
    } catch {
      const currentPending = readPendingCollections();
      if (!currentPending.includes(name)) {
        const nextPending = [...currentPending, name];
        writePendingCollections(nextPending);
        setPendingSyncCount(nextPending.length);
      }
      if (!isOnline || (typeof navigator !== 'undefined' && !navigator.onLine)) {
        showToast('Offline: perubahan disimpan di cache lokal dan menunggu sinkronisasi.', 'success');
      } else {
        showToast('Tersimpan di cache lokal. Sinkronisasi server tertunda.', 'error');
      }
    }
  };

  // Determine if logged-in guru is assigned as Wali Kelas
  const guruHomeroom = useMemo(() => {
    if (!sessionUser || sessionUser.role !== 'guru' || !db) return null;
    return (
      db.homeroomTeachers.find(
        (hr) => hr.namaGuru.trim().toLowerCase() === sessionUser.fullName.trim().toLowerCase()
      ) || null
    );
  }, [sessionUser, db]);

  const handleLogout = () => {
    setSessionUser(null);
    setAdminRoute('dashboard');
    setGuruRoute('dashboard');
    showToast('Anda telah keluar aplikasi.', 'success');
  };

  if (!db) {
    return (
      <div className="min-h-screen bg-[#F6F8FA] flex items-center justify-center p-6">
        <div className="bg-white rounded-2xl border border-slate-200 px-8 py-6 text-sm text-slate-600">
          Memuat basis data AroSMK...
        </div>
      </div>
    );
  }

  if (!sessionUser) {
    return (
      <>
        <LoginView
          schoolProfile={db.schoolProfile}
          teachers={db.teachers}
          hasRegisteredUsers={(db.users?.length ?? 0) > 0}
          onLoginSuccess={(user) => {
            setSessionUser(user);
            setAdminRoute('dashboard');
            setGuruRoute('dashboard');
          }}
          onRefreshState={fetchState}
          onToast={showToast}
        />
        {toast && (
          <div className="no-print fixed top-5 right-5 z-[70] max-w-sm">
            <div
              role="status"
              aria-live="polite"
              className={`flex items-center gap-2.5 px-4 py-3 rounded-xl border text-sm font-medium shadow-lg ${
                toast.type === 'error'
                  ? 'bg-rose-50 border-rose-200 text-rose-800'
                  : 'bg-emerald-50 border-emerald-200 text-emerald-900'
              }`}
            >
              {toast.type === 'error' ? (
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              ) : (
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
              )}
              <span>{toast.message}</span>
            </div>
          </div>
        )}
      </>
    );
  }

  const adminNavItems: Array<{ id: AdminRoute; label: string; icon: typeof LayoutDashboard }> = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'siswa', label: 'Menu Siswa', icon: GraduationCap },
    { id: 'guru', label: 'Menu Guru', icon: Users },
    { id: 'guru_mapel', label: 'Guru Mata Pelajaran', icon: BookOpen },
    { id: 'wali_kelas', label: 'Wali Kelas', icon: UserCheck },
    { id: 'setting_profil', label: 'Setting Profil', icon: Settings },
    { id: 'backup_database', label: 'Backup Database', icon: DatabaseBackup },
  ];

  const raporSubItems: Array<{ id: GuruRoute; label: string; shortLabel: string; icon: typeof LayoutDashboard }> = [
    { id: 'penilaian', label: 'Data Penilaian', shortLabel: 'Data Penilaian', icon: FileSpreadsheet },
    ...(guruHomeroom
      ? [
          { id: 'absensi' as const, label: 'Menu Absensi', shortLabel: 'Absensi', icon: CalendarCheck },
          { id: 'cetak_absen' as const, label: 'Cetak Absen Siswa', shortLabel: 'Cetak Absensi', icon: ClipboardCheck },
          { id: 'cetak_rapor' as const, label: 'Cetak Rapor', shortLabel: 'Cetak Rapor', icon: Printer },
        ]
      : []),
  ];

  const isRaporOnlineRoute =
    guruRoute === 'penilaian' ||
    guruRoute === 'absensi' ||
    guruRoute === 'cetak_absen' ||
    guruRoute === 'cetak_rapor';

  return (
    <div className="min-h-screen bg-[#F6F8FA] flex">
      {/* Mobile Backdrop */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
          className="no-print fixed inset-0 z-30 bg-slate-900/35 lg:hidden"
        />
      )}

      {/* Sidebar */}
      <aside
        ref={sidebarRef}
        className={`no-print fixed lg:sticky top-0 left-0 z-40 h-screen bg-white border-r border-slate-200/90 flex flex-col transition-all duration-200 overflow-hidden shrink-0 ${
          sidebarOpen ? 'w-64 translate-x-0' : 'w-0 -translate-x-full lg:w-0 lg:translate-x-0 border-r-0'
        }`}
      >
        <div className="w-64 h-full flex flex-col">
          {/* School Logo, Identity & Garis Tiga Toggle */}
          <div className="px-4 py-4 border-b border-slate-100 flex items-center justify-between gap-2">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-center overflow-hidden shrink-0">
                {db.schoolProfile.logoDataUrl ? (
                  <img
                    src={db.schoolProfile.logoDataUrl}
                    alt="Logo Sekolah"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain p-1"
                  />
                ) : (
                  <School className="w-5 h-5 text-teal-700" />
                )}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-teal-800 truncate">AroSMK</p>
                <p className="text-xs font-semibold text-slate-900 truncate">
                  {db.schoolProfile.namaSekolah || 'Belum diatur'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              aria-label="Tutup sidebar"
              title="Tutup sidebar"
              className="w-9 h-9 inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 shrink-0 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>

          {/* Registered Name on Sidebar (Guru / Admin) */}
          <div className="px-5 py-3.5 border-b border-slate-100 bg-slate-50/70">
            <p className="text-[11px] text-slate-500">
              {sessionUser.role === 'admin' ? 'Masuk sebagai Admin' : 'Nama Guru Terdaftar'}
            </p>
            <p className="text-sm font-bold text-slate-900 truncate">{sessionUser.fullName}</p>
            {sessionUser.role === 'guru' && guruHomeroom && (
              <p className="text-xs text-teal-700 font-medium truncate mt-0.5">
                {guruHomeroom.tugasTambahan}
              </p>
            )}
          </div>

          {/* Navigation Links */}
          <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
            {sessionUser.role === 'admin'
              ? adminNavItems.map((item) => {
                  const Icon = item.icon;
                  const active = adminRoute === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setAdminRoute(item.id)}
                      className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-teal-50 text-teal-900 font-semibold'
                          : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900'
                      }`}
                    >
                      <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-teal-700' : 'text-slate-400'}`} />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })
              : (
                  <>
                    <button
                      type="button"
                      onClick={() => setGuruRoute('dashboard')}
                      className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
                        guruRoute === 'dashboard'
                          ? 'bg-teal-50 text-teal-900 font-semibold'
                          : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900'
                      }`}
                    >
                      <LayoutDashboard
                        className={`w-4 h-4 shrink-0 ${
                          guruRoute === 'dashboard' ? 'text-teal-700' : 'text-slate-400'
                        }`}
                      />
                      <span className="truncate">Dashboard</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setGuruRoute('jurnal')}
                      className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
                        guruRoute === 'jurnal'
                          ? 'bg-teal-50 text-teal-900 font-semibold'
                          : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900'
                      }`}
                    >
                      <BookOpen
                        className={`w-4 h-4 shrink-0 ${
                          guruRoute === 'jurnal' ? 'text-teal-700' : 'text-slate-400'
                        }`}
                      />
                      <span className="truncate">Jurnal Pembelajaran</span>
                    </button>

                    <div className="pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setRaporMenuOpen((prev) => !prev);
                          if (!isRaporOnlineRoute) {
                            setGuruRoute('penilaian');
                          }
                        }}
                        className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap ${
                          isRaporOnlineRoute
                            ? 'bg-teal-700 text-white'
                            : 'text-slate-700 hover:bg-slate-100/80 hover:text-slate-900'
                        }`}
                      >
                        <span className="flex items-center gap-3 min-w-0">
                          <FileSpreadsheet
                            className={`w-4 h-4 shrink-0 ${
                              isRaporOnlineRoute ? 'text-white' : 'text-teal-700'
                            }`}
                          />
                          <span className="truncate">Rapor Online</span>
                        </span>
                        {raporMenuOpen ? (
                          <ChevronDown className="w-4 h-4 shrink-0" />
                        ) : (
                          <ChevronRight className="w-4 h-4 shrink-0" />
                        )}
                      </button>

                      {raporMenuOpen && (
                        <div className="mt-1 ml-4 pl-2.5 border-l-2 border-teal-100 space-y-1">
                          {raporSubItems.map((item) => {
                            const Icon = item.icon;
                            const active = guruRoute === item.id;
                            return (
                              <button
                                key={item.id}
                                type="button"
                                onClick={() => setGuruRoute(item.id)}
                                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
                                  active
                                    ? 'bg-teal-50 text-teal-900 font-semibold'
                                    : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900'
                                }`}
                              >
                                <Icon
                                  className={`w-4 h-4 shrink-0 ${
                                    active ? 'text-teal-700' : 'text-slate-400'
                                  }`}
                                />
                                <span className="truncate">{item.label}</span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </>
                )}
          </nav>

          {/* Download Aplikasi & Keluar Aplikasi */}
          <div className="p-3 border-t border-slate-100 space-y-2">
            <DownloadAppButton
              variant="sidebar"
              schoolProfile={db.schoolProfile}
              onSyncCompleted={applyDbState}
              onToast={showToast}
            />
            <button
              type="button"
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-rose-700 hover:bg-rose-50 transition-colors whitespace-nowrap"
            >
              <LogOut className="w-4 h-4 shrink-0" />
              <span>Keluar Aplikasi</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar with 3-line Hamburger Toggle */}
        <header className="no-print sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-xs border-b border-slate-200/90 px-4 sm:px-6 flex items-center justify-between gap-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              data-sidebar-toggle="true"
              onClick={() => setSidebarOpen((prev) => !prev)}
              aria-label="Buka atau tutup sidebar"
              className="w-10 h-10 inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 shrink-0 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="text-base font-bold text-slate-900 whitespace-nowrap truncate">
              AroSMK
            </span>
          </div>

          <div className="hidden md:flex items-center gap-2 text-xs text-slate-500 whitespace-nowrap">
            <span>{db.schoolProfile.namaSekolah || 'AroSMK'}</span>
            <span aria-hidden="true">·</span>
            <span>{db.schoolProfile.kurikulum}</span>
          </div>

          <div className="shrink-0">
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 whitespace-nowrap shrink-0"
            >
              <LogOut className="w-3.5 h-3.5 text-rose-600" />
              <span>Keluar</span>
            </button>
          </div>
        </header>

        {/* Active Page Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {sessionUser.role === 'admin' ? (
            <>
              {adminRoute === 'dashboard' && (
                <div className="space-y-6">
                  <SpreadsheetIntegrationBar
                    db={db}
                    onSyncCompleted={applyDbState}
                    onToast={showToast}
                  />
                  <DashboardHome
                    user={sessionUser}
                    students={db.students}
                    teachers={db.teachers}
                    schoolProfile={db.schoolProfile}
                  />
                </div>
              )}
              {adminRoute === 'siswa' && (
                <MenuSiswa
                  students={db.students}
                  onSaveStudents={(next: Student[]) => updateCollection('students', next)}
                  onToast={showToast}
                />
              )}
              {adminRoute === 'guru' && (
                <MenuGuru
                  teachers={db.teachers}
                  onSaveTeachers={(next: Teacher[]) => updateCollection('teachers', next)}
                  onToast={showToast}
                />
              )}
              {adminRoute === 'guru_mapel' && (
                <MenuGuruMapel
                  teachers={db.teachers}
                  students={db.students}
                  subjects={db.subjects}
                  classRooms={db.classRooms}
                  subjectTeachers={db.subjectTeachers}
                  onSaveSubjects={(next: SubjectItem[]) => updateCollection('subjects', next)}
                  onSaveClassRooms={(next: ClassRoomItem[]) => updateCollection('classRooms', next)}
                  onSaveSubjectTeachers={(next: SubjectTeacherAssignment[]) =>
                    updateCollection('subjectTeachers', next)
                  }
                  onToast={showToast}
                />
              )}
              {adminRoute === 'wali_kelas' && (
                <MenuWaliKelas
                  teachers={db.teachers}
                  classRooms={db.classRooms}
                  homeroomTeachers={db.homeroomTeachers}
                  onSaveTeachers={(next: Teacher[]) => updateCollection('teachers', next)}
                  onSaveClassRooms={(next: ClassRoomItem[]) => updateCollection('classRooms', next)}
                  onSaveHomeroomTeachers={(next: HomeroomTeacherAssignment[]) =>
                    updateCollection('homeroomTeachers', next)
                  }
                  onToast={showToast}
                />
              )}
              {adminRoute === 'setting_profil' && (
                <div className="space-y-6">
                  <SpreadsheetIntegrationBar
                    db={db}
                    onSyncCompleted={applyDbState}
                    onToast={showToast}
                  />
                  <MenuSettingProfil
                    schoolProfile={db.schoolProfile}
                    onSaveProfile={(next: SchoolProfile) => updateCollection('schoolProfile', next)}
                    onToast={showToast}
                  />
                </div>
              )}
              {adminRoute === 'backup_database' && (
                <MenuBackupDatabase db={db} onToast={showToast} />
              )}
            </>
          ) : (
            <>
              {guruRoute === 'dashboard' && (
                <DashboardHome
                  user={sessionUser}
                  students={db.students}
                  teachers={db.teachers}
                  schoolProfile={db.schoolProfile}
                />
              )}
              {guruRoute === 'jurnal' && (
                <MenuJurnalPembelajaran
                  user={sessionUser}
                  journals={db.journals}
                  subjectTeachers={db.subjectTeachers}
                  students={db.students}
                  onSaveJournals={(next: JournalEntry[]) => updateCollection('journals', next)}
                  onToast={showToast}
                />
              )}
              {isRaporOnlineRoute && (
                <div className="mb-6 bg-white rounded-2xl border border-slate-200/90 p-3 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    {raporSubItems.map((item) => {
                      const Icon = item.icon;
                      const active = guruRoute === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setGuruRoute(item.id)}
                          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                            active
                              ? 'bg-teal-700 text-white'
                              : 'bg-slate-50 border border-slate-200 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          <Icon className="w-4 h-4 shrink-0" />
                          <span>{item.shortLabel}</span>
                        </button>
                      );
                    })}
                  </div>
                  <span className="text-xs text-slate-500 px-2">
                    {guruHomeroom
                      ? `Wali Kelas ${guruHomeroom.kelas}`
                      : 'Guru Mata Pelajaran'}
                  </span>
                </div>
              )}
              {guruRoute === 'penilaian' && (
                <MenuDataPenilaian
                  user={sessionUser}
                  schoolProfile={db.schoolProfile}
                  students={db.students}
                  subjectTeachers={db.subjectTeachers}
                  homeroomTeachers={db.homeroomTeachers}
                  kktpSettings={db.kktpSettings}
                  grades={db.grades}
                  onSaveKktp={(next: KKTPSetting[]) => updateCollection('kktpSettings', next)}
                  onSaveGrades={(next: StudentGradeRecord[]) => updateCollection('grades', next)}
                  onToast={showToast}
                />
              )}
              {guruRoute === 'absensi' && guruHomeroom && (
                <MenuAbsensi
                  homeroom={guruHomeroom}
                  students={db.students}
                  attendance={db.attendance}
                  onSaveAttendance={(next: AttendanceRecord[]) => updateCollection('attendance', next)}
                  onToast={showToast}
                />
              )}
              {guruRoute === 'cetak_absen' && guruHomeroom && (
                <MenuCetakAbsen
                  homeroom={guruHomeroom}
                  schoolProfile={db.schoolProfile}
                  students={db.students}
                  attendance={db.attendance}
                  onToast={showToast}
                />
              )}
              {guruRoute === 'cetak_rapor' && guruHomeroom && (
                <MenuCetakRapor
                  homeroom={guruHomeroom}
                  schoolProfile={db.schoolProfile}
                  students={db.students}
                  subjectTeachers={db.subjectTeachers}
                  grades={db.grades}
                  attendance={db.attendance}
                  onToast={showToast}
                />
              )}
            </>
          )}
        </main>
      </div>

      {/* Offline Mode Indicator */}
      {!isOnline && (
        <div className="no-print fixed bottom-5 left-5 z-50 px-4 py-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-semibold shadow-md">
          Mode Offline — Data tersimpan di cache lokal
          {pendingSyncCount > 0 ? ` (${pendingSyncCount} perubahan menunggu sinkronisasi)` : ''} hingga koneksi kembali online.
        </div>
      )}

      {/* Toast Notification (Pojok Kanan Atas) */}
      {toast && (
        <div className="no-print fixed top-5 right-5 z-[70] max-w-sm">
          <div
            role="status"
            aria-live="polite"
            className={`flex items-center gap-2.5 px-4 py-3 rounded-xl border text-sm font-medium shadow-lg ${
              toast.type === 'error'
                ? 'bg-rose-50 border-rose-200 text-rose-800'
                : 'bg-emerald-50 border-emerald-200 text-emerald-900'
            }`}
          >
            {toast.type === 'error' ? (
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
            )}
            <span>{toast.message}</span>
          </div>
        </div>
      )}
    </div>
  );
}
