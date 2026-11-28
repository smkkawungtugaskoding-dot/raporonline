import { useEffect, useState, type FormEvent } from 'react';
import { Clock, Eye, EyeOff, LogIn, ShieldCheck, UserPlus, School } from 'lucide-react';
import type { SchoolProfile, SessionUser, Teacher, UserRole } from '../types';
import { CaptchaBox, generateCaptchaCode } from './CaptchaBox';
import { DownloadAppButton } from './IntegrationActions';

function formatRealLocalDateTime(date: Date): string {
  return date.toLocaleString('id-ID', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

interface LoginViewProps {
  schoolProfile: SchoolProfile;
  teachers: Teacher[];
  hasRegisteredUsers: boolean;
  onLoginSuccess: (user: SessionUser) => void;
  onRefreshState: () => Promise<void>;
  onToast: (message: string, type?: 'success' | 'error') => void;
}

export function LoginView({
  schoolProfile,
  teachers,
  hasRegisteredUsers,
  onLoginSuccess,
  onRefreshState,
  onToast,
}: LoginViewProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [role, setRole] = useState<UserRole>('admin');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [inputsUnlocked, setInputsUnlocked] = useState(false);
  const [captchaCode, setCaptchaCode] = useState(() => generateCaptchaCode());
  const [captchaInput, setCaptchaInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [logoError, setLogoError] = useState(false);
  const [currentTime, setCurrentTime] = useState<Date>(() => new Date());

  useEffect(() => {
    const intervalId = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(intervalId);
  }, []);

  const resetAllFields = () => {
    setUsername('');
    setPassword('');
    setFullName('');
    setCaptchaInput('');
    setShowPassword(false);
    setInputsUnlocked(false);
    setErrorMsg('');
    setCaptchaCode(generateCaptchaCode());
  };

  const switchMode = (nextMode: 'login' | 'register') => {
    setMode(nextMode);
    resetAllFields();
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const cleanUsername = username.trim();
    if (!cleanUsername || !password) {
      setErrorMsg('Username dan password wajib diisi.');
      return;
    }

    if (mode === 'register') {
      if (!fullName.trim()) {
        setErrorMsg('Nama lengkap wajib diisi untuk pendaftaran akun baru.');
        return;
      }
      if (password.length < 4) {
        setErrorMsg('Password minimal 4 karakter.');
        return;
      }
    }

    if (captchaInput.trim().toUpperCase() !== captchaCode) {
      setErrorMsg('Kode Captcha tidak sesuai. Silakan periksa kembali.');
      setCaptchaCode(generateCaptchaCode());
      setCaptchaInput('');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'login') {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username: cleanUsername, password }),
        });
        const data = await res.json();
        if (!res.ok) {
          setErrorMsg(data.error || 'Gagal masuk ke sistem.');
          setPassword('');
          setCaptchaCode(generateCaptchaCode());
          setCaptchaInput('');
          return;
        }
        const realLoginTime = formatRealLocalDateTime(new Date());
        // Kosongkan kembali username dan password setelah masuk
        resetAllFields();
        onLoginSuccess({
          ...data.user,
          loginTime: realLoginTime,
        });
      } else {
        const res = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            username: cleanUsername,
            password,
            role,
            fullName: fullName.trim(),
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setErrorMsg(data.error || 'Gagal mendaftar akun baru.');
          setCaptchaCode(generateCaptchaCode());
          setCaptchaInput('');
          return;
        }
        await onRefreshState();
        onToast('Akun baru berhasil disimpan! Silakan masuk dengan username & password Anda.', 'success');
        // Kembali ke tampilan login dengan pengisian username dan password kembali kosong
        setMode('login');
        resetAllFields();
      }
    } catch {
      setErrorMsg('Terjadi kesalahan koneksi ke server.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#EEF4F3] via-[#F5F7FA] to-[#EDF2F7] flex items-center justify-center p-4 sm:p-8">
      <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200/90 shadow-sm p-7 sm:p-9">
        {/* Logo Sekolah & Judul di bagian atas */}
        <div className="flex flex-col items-center text-center mb-6">
          <div className="w-20 h-20 rounded-2xl bg-slate-50 border border-slate-200/90 flex items-center justify-center overflow-hidden mb-3.5 shadow-xs">
            {schoolProfile.logoDataUrl && !logoError ? (
              <img
                src={schoolProfile.logoDataUrl}
                alt={`Logo ${schoolProfile.namaSekolah}`}
                referrerPolicy="no-referrer"
                onError={() => setLogoError(true)}
                className="w-full h-full object-contain p-1.5"
              />
            ) : (
              <School className="w-9 h-9 text-teal-700" />
            )}
          </div>
          <p className="text-xs font-semibold text-teal-700 tracking-wide">
            Aplikasi Rapor Online SMK (AroSMK)
          </p>
          <h1 className="text-xl font-bold text-slate-900 mt-1">
            {schoolProfile.namaSekolah || 'AroSMK'}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            {mode === 'login'
              ? 'Masukkan username dan password Anda untuk masuk.'
              : 'Lengkapi data di bawah ini untuk membuat akun baru.'}
          </p>
          <div className="mt-3 w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-center gap-2 text-xs text-slate-700 font-mono-tabular">
            <Clock className="w-3.5 h-3.5 text-teal-700 shrink-0" />
            <span>{formatRealLocalDateTime(currentTime)}</span>
          </div>
        </div>

        <div>
          <div>
            {/* Mode Segmented Control */}
            <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-xl mb-6">
              <button
                type="button"
                onClick={() => switchMode('login')}
                className={`py-2 px-3 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap ${
                  mode === 'login'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Masuk
              </button>
              <button
                type="button"
                onClick={() => switchMode('register')}
                className={`py-2 px-3 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap ${
                  mode === 'register'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Pengguna Baru
              </button>
            </div>

            {!hasRegisteredUsers && mode === 'login' && !errorMsg && (
              <div className="mb-4 px-4 py-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs leading-relaxed flex flex-col gap-2">
                <span>
                  Belum ada akun tersimpan di database. Silakan buat akun Admin atau Guru terlebih dahulu.
                </span>
                <button
                  type="button"
                  onClick={() => switchMode('register')}
                  className="self-start font-semibold text-teal-800 hover:text-teal-900 underline underline-offset-2 cursor-pointer"
                >
                  Buat Akun di Pengguna Baru
                </button>
              </div>
            )}

            {errorMsg && (
              <div
                role="alert"
                className="mb-4 px-4 py-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm"
              >
                {errorMsg}
              </div>
            )}

            <form key={mode} onSubmit={handleSubmit} className="space-y-4" autoComplete="off">
              {/* Role Dropdown & Full Name (hanya untuk Pengguna Baru) */}
              {mode === 'register' && (
                <div>
                  <label htmlFor="auth-role" className="block text-sm font-medium text-slate-700 mb-1.5">
                    Role Pengguna
                  </label>
                  <select
                    id="auth-role"
                    value={role}
                    onChange={(e) => setRole(e.target.value as UserRole)}
                    className="w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-slate-50/70 text-slate-900 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600/25 focus:border-teal-600"
                  >
                    <option value="admin">Admin</option>
                    <option value="guru">Guru</option>
                  </select>
                </div>
              )}

              {/* Full Name for Register */}
              {mode === 'register' && (
                <div>
                  <label htmlFor="auth-fullname" className="block text-sm font-medium text-slate-700 mb-1.5">
                    {role === 'guru' ? 'Nama Lengkap Guru (Sesuai Data Guru)' : 'Nama Lengkap Admin'}
                  </label>
                  <input
                    id="auth-fullname"
                    type="text"
                    list={role === 'guru' ? 'registered-teachers-list' : undefined}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder={
                      role === 'guru'
                        ? 'Masukkan nama lengkap guru'
                        : 'Masukkan nama lengkap admin'
                    }
                    className="w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-slate-50/70 text-slate-900 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600/25 focus:border-teal-600"
                  />
                  {role === 'guru' && teachers.length > 0 && (
                    <datalist id="registered-teachers-list">
                      {teachers.map((t) => (
                        <option key={t.id} value={t.nama} />
                      ))}
                    </datalist>
                  )}
                </div>
              )}

              {/* Username */}
              <div>
                <label htmlFor="auth-username" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Username
                </label>
                <input
                  id="auth-username"
                  name={`arosmk_user_${mode}`}
                  type="text"
                  readOnly={!inputsUnlocked}
                  onFocus={() => setInputsUnlocked(true)}
                  onPointerDown={() => setInputsUnlocked(true)}
                  autoComplete="off"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Masukkan username"
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-slate-50/70 text-slate-900 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600/25 focus:border-teal-600"
                />
              </div>

              {/* Password with Eye Toggle */}
              <div>
                <label htmlFor="auth-password" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <input
                    id="auth-password"
                    name={`arosmk_pass_${mode}`}
                    type={showPassword ? 'text' : 'password'}
                    readOnly={!inputsUnlocked}
                    onFocus={() => setInputsUnlocked(true)}
                    onPointerDown={() => setInputsUnlocked(true)}
                    autoComplete="new-password"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={mode === 'register' ? 'Minimal 4 karakter' : 'Masukkan password'}
                    className="w-full h-11 pl-3.5 pr-11 rounded-xl border border-slate-200 bg-slate-50/70 text-slate-900 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600/25 focus:border-teal-600"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                    className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 inline-flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-200/60 transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Captcha Security */}
              <div>
                <label htmlFor="auth-captcha" className="flex items-center gap-1.5 text-sm font-medium text-slate-700 mb-1.5">
                  <ShieldCheck className="w-4 h-4 text-teal-700" />
                  <span>Verifikasi Keamanan (Captcha)</span>
                </label>
                <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
                  <CaptchaBox
                    code={captchaCode}
                    onRefresh={() => {
                      setCaptchaCode(generateCaptchaCode());
                      setCaptchaInput('');
                    }}
                  />
                  <input
                    id="auth-captcha"
                    type="text"
                    value={captchaInput}
                    onChange={(e) => setCaptchaInput(e.target.value.toUpperCase())}
                    placeholder="Ketik kode"
                    maxLength={6}
                    className="flex-1 h-11 px-3.5 rounded-xl border border-slate-200 bg-slate-50/70 font-mono-tabular uppercase tracking-widest text-slate-900 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600/25 focus:border-teal-600"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full h-11 mt-2 inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-60 text-white font-semibold text-sm transition-colors cursor-pointer"
              >
                {mode === 'login' ? (
                  <>
                    <LogIn className="w-4 h-4" />
                    <span>{loading ? 'Memproses...' : 'Masuk Aplikasi'}</span>
                  </>
                ) : (
                  <>
                    <UserPlus className="w-4 h-4" />
                    <span>{loading ? 'Menyimpan...' : 'Simpan & Daftar Baru'}</span>
                  </>
                )}
              </button>
            </form>

            <div className="mt-4 pt-4 border-t border-slate-100">
              <DownloadAppButton
                variant="primary"
                schoolProfile={schoolProfile}
                onSyncCompleted={() => {
                  void onRefreshState();
                }}
                onToast={onToast}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
