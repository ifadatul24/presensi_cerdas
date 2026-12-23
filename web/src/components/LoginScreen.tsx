import React, { useState } from 'react';
import { 
  ScanFace, Lock, User, Eye, EyeOff, AlertCircle, ArrowRight,
  CheckCircle2, Mail, UserCheck, UserPlus
} from 'lucide-react';
import { UserRole, ROLE_PERMISSIONS } from '../utils/rbac';

interface LoginScreenProps {
  onLoginSuccess: (authData: { token: string; user: any }) => void;
}

type AccountRoleOption = 'GURU' | 'ORANG_TUA' | 'ADMIN';

interface LocalRegisteredAccount {
  id: string;
  nomor_induk: string;
  nama: string;
  email?: string;
  role: UserRole;
  password: string;
}

const LOCAL_ACCOUNTS_KEY = 'smartface_registered_accounts';

export default function LoginScreen({ onLoginSuccess }: LoginScreenProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');

  // Login state (kosong secara default, harus punya akun terdaftar)
  const [identitas, setIdentitas] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Register state
  const [regNama, setRegNama] = useState('');
  const [regIdentitas, setRegIdentitas] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regRole, setRegRole] = useState<AccountRoleOption>('GURU');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const switchMode = (target: 'login' | 'register') => {
    setMode(target);
    setErrorMessage(null);
    if (target === 'register') {
      setSuccessMessage(null);
    }
  };

  const getLocalAccounts = (): LocalRegisteredAccount[] => {
    try {
      const raw = localStorage.getItem(LOCAL_ACCOUNTS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  };

  const saveLocalAccount = (acc: LocalRegisteredAccount) => {
    const current = getLocalAccounts();
    const filtered = current.filter(
      a => a.nomor_induk.toLowerCase() !== acc.nomor_induk.toLowerCase()
    );
    localStorage.setItem(LOCAL_ACCOUNTS_KEY, JSON.stringify([...filtered, acc]));
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identitas.trim() || !password.trim()) {
      setErrorMessage('Username dan kata sandi wajib diisi.');
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    const entered = identitas.trim();

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: entered,
          password: password.trim(),
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (response.ok) {
        const detectedRole = (data.user.role || 'GURU') as UserRole;
        const userObj = {
          ...data.user,
          role: detectedRole,
          permissions: data.user.permissions || ROLE_PERMISSIONS[detectedRole] || [],
        };

        localStorage.setItem('auth_token', data.token);
        localStorage.setItem('auth_user', JSON.stringify(userObj));
        sessionStorage.setItem('auth_token', data.token);
        sessionStorage.setItem('auth_user', JSON.stringify(userObj));

        onLoginSuccess({
          token: data.token,
          user: userObj,
        });
        setIsLoading(false);
        return;
      } else {
        setErrorMessage(data.error || 'Gagal masuk. Periksa kembali identitas dan kata sandi Anda.');
        setIsLoading(false);
        return;
      }
    } catch (err: any) {
      console.warn('Backend login endpoint unreachable, checking local registered accounts', err);
    }

    // Fallback offline: HANYA izinkan akun yang sudah terdaftar secara lokal
    const localAccounts = getLocalAccounts();
    const matched = localAccounts.find(
      a =>
        a.nomor_induk.toLowerCase() === entered.toLowerCase() ||
        a.nama.toLowerCase() === entered.toLowerCase() ||
        (a.email && a.email.toLowerCase() === entered.toLowerCase())
    );

    if (!matched) {
      setErrorMessage(`Akun "${entered}" belum terdaftar. Silakan daftar akun terlebih dahulu.`);
      setIsLoading(false);
      return;
    }

    if (matched.password !== password.trim()) {
      setErrorMessage('Kata sandi tidak valid. Periksa kembali huruf besar/kecil.');
      setIsLoading(false);
      return;
    }

    const userObj = {
      id: matched.id,
      nomor_induk: matched.nomor_induk,
      nama: matched.nama,
      role: matched.role,
      permissions: ROLE_PERMISSIONS[matched.role] || [],
      email: matched.email,
      nama_kelas: matched.role === 'GURU' ? 'Dewan Guru' : undefined,
    };

    const dummyToken = 'session-token-' + Date.now();
    localStorage.setItem('auth_token', dummyToken);
    localStorage.setItem('auth_user', JSON.stringify(userObj));
    sessionStorage.setItem('auth_token', dummyToken);
    sessionStorage.setItem('auth_user', JSON.stringify(userObj));

    onLoginSuccess({
      token: dummyToken,
      user: userObj,
    });
    setIsLoading(false);
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!regNama.trim() || !regIdentitas.trim() || !regPassword.trim()) {
      setErrorMessage('Nama lengkap, username, dan kata sandi wajib diisi.');
      return;
    }

    if (regIdentitas.trim().length < 3) {
      setErrorMessage('Username minimal 3 karakter.');
      return;
    }

    if (regPassword.length < 6) {
      setErrorMessage('Kata sandi minimal 6 karakter.');
      return;
    }

    if (regPassword !== regConfirmPassword) {
      setErrorMessage('Konfirmasi kata sandi tidak cocok.');
      return;
    }

    setIsLoading(true);

    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nama: regNama.trim(),
          username: regIdentitas.trim(),
          email: regEmail.trim(),
          role: regRole,
          password: regPassword,
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (response.ok) {
        saveLocalAccount({
          id: data.user?.id || `u-${Date.now()}`,
          nomor_induk: regIdentitas.trim(),
          nama: regNama.trim(),
          email: regEmail.trim() || undefined,
          role: regRole as UserRole,
          password: regPassword,
        });

        setSuccessMessage('Pendaftaran akun berhasil! Silakan masuk dengan akun yang baru dibuat.');
        setIdentitas(regIdentitas.trim());
        setPassword('');
        setRegNama('');
        setRegIdentitas('');
        setRegEmail('');
        setRegPassword('');
        setRegConfirmPassword('');
        setMode('login');
        setIsLoading(false);
        return;
      } else {
        setErrorMessage(data.error || 'Pendaftaran gagal. Periksa kembali data yang dimasukkan.');
        setIsLoading(false);
        return;
      }
    } catch (err) {
      console.warn('Backend register endpoint unreachable, saving account locally', err);
    }

    // Fallback offline register
    const existing = getLocalAccounts().find(
      a => a.nomor_induk.toLowerCase() === regIdentitas.trim().toLowerCase()
    );
    if (existing) {
      setErrorMessage('Username tersebut sudah terdaftar. Silakan langsung masuk.');
      setIsLoading(false);
      return;
    }

    saveLocalAccount({
      id: `u-${Date.now()}`,
      nomor_induk: regIdentitas.trim(),
      nama: regNama.trim(),
      email: regEmail.trim() || undefined,
      role: regRole as UserRole,
      password: regPassword,
    });

    setSuccessMessage('Pendaftaran akun berhasil! Silakan masuk dengan akun yang baru dibuat.');
    setIdentitas(regIdentitas.trim());
    setPassword('');
    setRegNama('');
    setRegIdentitas('');
    setRegEmail('');
    setRegPassword('');
    setRegConfirmPassword('');
    setMode('login');
    setIsLoading(false);
  };

  return (
    <div className="min-vh-100 donezo-canvas d-flex align-items-center justify-content-center p-3">
      <div className="w-100" style={{ maxWidth: '410px' }}>
        {/* Brand Header */}
        <div className="text-center mb-3">
          <div className="d-inline-flex align-items-center justify-content-center text-white rounded-circle shadow-sm mb-2" style={{ width: '50px', height: '50px', backgroundColor: '#14532d' }}>
            <ScanFace className="w-6 h-6" />
          </div>
          <h4 className="fw-bold mb-1 text-dark" style={{ letterSpacing: '-0.02em' }}>
            SmartFace
          </h4>
          <p className="text-muted small mb-0" style={{ fontSize: '12px' }}>
            SMP Ma'arif 2 Pamekasan &bull; Absensi Wajah Cerdas 2026/2027
          </p>
        </div>

        {/* Clean Bento Card */}
        <div className="donezo-card p-3 p-sm-4 bg-white">
          <div className="card-body p-0">
            {/* Switch Tabs Masuk / Daftar */}
            <ul className="nav nav-pills nav-fill mb-3 p-1 bg-light rounded-pill border" style={{ fontSize: '13px' }}>
              <li className="nav-item">
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className={`nav-link py-1.5 fw-semibold ${mode === 'login' ? 'active' : 'text-secondary'}`}
                >
                  Masuk
                </button>
              </li>
              <li className="nav-item">
                <button
                  type="button"
                  onClick={() => switchMode('register')}
                  className={`nav-link py-1.5 fw-semibold ${mode === 'register' ? 'active' : 'text-secondary'}`}
                >
                  Daftar Akun
                </button>
              </li>
            </ul>

            {successMessage && (
              <div className="alert alert-success py-2 px-3 small d-flex align-items-center gap-2 mb-3" role="alert">
                <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                <span style={{ fontSize: '12px' }}>{successMessage}</span>
              </div>
            )}

            {errorMessage && (
              <div className="alert alert-danger py-2 px-3 small d-flex align-items-center gap-2 mb-3" role="alert">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span style={{ fontSize: '12px' }}>{errorMessage}</span>
              </div>
            )}

            {mode === 'login' ? (
              /* FORM LOGIN */
              <form onSubmit={handleLoginSubmit}>
                <div className="mb-3">
                  <label className="form-label text-muted fw-semibold small mb-1" style={{ fontSize: '12px' }}>
                    Username / Nama Pengguna
                  </label>
                  <div className="input-group input-group-sm">
                    <span className="input-group-text bg-light border-end-0">
                      <User className="w-4 h-4 text-muted" />
                    </span>
                    <input
                      type="text"
                      required
                      value={identitas}
                      onChange={(e) => setIdentitas(e.target.value)}
                      placeholder="Masukkan username atau nama terdaftar..."
                      className="form-control border-start-0"
                      style={{ fontSize: '13px' }}
                    />
                  </div>
                </div>

                <div className="mb-3">
                  <label className="form-label text-muted fw-semibold small mb-1" style={{ fontSize: '12px' }}>
                    Kata Sandi (Password)
                  </label>
                  <div className="input-group input-group-sm">
                    <span className="input-group-text bg-light border-end-0">
                      <Lock className="w-4 h-4 text-muted" />
                    </span>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Masukkan kata sandi..."
                      className="form-control border-start-0 border-end-0 font-monospace"
                      style={{ fontSize: '13px' }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="btn btn-outline-secondary border-start-0"
                    >
                      {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5 text-muted" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="btn btn-primary w-100 py-2 fw-semibold d-flex align-items-center justify-content-center gap-1.5 mt-2"
                  style={{ fontSize: '13px' }}
                >
                  {isLoading ? (
                    <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
                  ) : (
                    <>
                      <span>Masuk ke SmartFace</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>

                <div className="text-center mt-3 pt-2 border-top">
                  <span className="text-muted small" style={{ fontSize: '12px' }}>
                    Belum punya akun?{' '}
                    <button
                      type="button"
                      onClick={() => switchMode('register')}
                      className="btn btn-link btn-sm p-0 fw-semibold text-decoration-none"
                      style={{ fontSize: '12px' }}
                    >
                      Daftar terlebih dahulu
                    </button>
                  </span>
                </div>
              </form>
            ) : (
              /* FORM DAFTAR AKUN */
              <form onSubmit={handleRegisterSubmit}>
                <div className="mb-2.5">
                  <label className="form-label text-muted fw-semibold small mb-1" style={{ fontSize: '12px' }}>
                    Nama Lengkap
                  </label>
                  <div className="input-group input-group-sm">
                    <span className="input-group-text bg-light border-end-0">
                      <User className="w-4 h-4 text-muted" />
                    </span>
                    <input
                      type="text"
                      required
                      value={regNama}
                      onChange={(e) => setRegNama(e.target.value)}
                      placeholder="Contoh: Budi Santoso, S.Pd"
                      className="form-control border-start-0"
                      style={{ fontSize: '13px' }}
                    />
                  </div>
                </div>

                <div className="mb-2.5">
                  <label className="form-label text-muted fw-semibold small mb-1" style={{ fontSize: '12px' }}>
                    Username
                  </label>
                  <div className="input-group input-group-sm">
                    <span className="input-group-text bg-light border-end-0">
                      <UserCheck className="w-4 h-4 text-muted" />
                    </span>
                    <input
                      type="text"
                      required
                      value={regIdentitas}
                      onChange={(e) => setRegIdentitas(e.target.value)}
                      placeholder="Contoh: budi.santoso"
                      className="form-control border-start-0"
                      style={{ fontSize: '13px' }}
                    />
                  </div>
                </div>

                <div className="mb-2.5">
                  <label className="form-label text-muted fw-semibold small mb-1" style={{ fontSize: '12px' }}>
                    Email <span className="text-muted fw-normal">(Opsional)</span>
                  </label>
                  <div className="input-group input-group-sm">
                    <span className="input-group-text bg-light border-end-0">
                      <Mail className="w-4 h-4 text-muted" />
                    </span>
                    <input
                      type="email"
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      placeholder="nama@email.com"
                      className="form-control border-start-0"
                      style={{ fontSize: '13px' }}
                    />
                  </div>
                </div>

                <div className="mb-2.5">
                  <label className="form-label text-muted fw-semibold small mb-1" style={{ fontSize: '12px' }}>
                    Daftar Sebagai
                  </label>
                  <select
                    className="form-select form-select-sm"
                    value={regRole}
                    onChange={(e) => setRegRole(e.target.value as AccountRoleOption)}
                    style={{ fontSize: '13px' }}
                  >
                    <option value="GURU">Guru</option>
                    <option value="ORANG_TUA">Orang Tua</option>
                    <option value="ADMIN">Admin Sekolah</option>
                  </select>
                </div>

                <div className="mb-2.5">
                  <label className="form-label text-muted fw-semibold small mb-1" style={{ fontSize: '12px' }}>
                    Kata Sandi (Minimal 6 karakter)
                  </label>
                  <div className="input-group input-group-sm">
                    <span className="input-group-text bg-light border-end-0">
                      <Lock className="w-4 h-4 text-muted" />
                    </span>
                    <input
                      type={showRegPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      placeholder="Buat kata sandi..."
                      className="form-control border-start-0 border-end-0 font-monospace"
                      style={{ fontSize: '13px' }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowRegPassword(!showRegPassword)}
                      className="btn btn-outline-secondary border-start-0"
                    >
                      {showRegPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5 text-muted" />}
                    </button>
                  </div>
                </div>

                <div className="mb-3">
                  <label className="form-label text-muted fw-semibold small mb-1" style={{ fontSize: '12px' }}>
                    Konfirmasi Kata Sandi
                  </label>
                  <div className="input-group input-group-sm">
                    <span className="input-group-text bg-light border-end-0">
                      <Lock className="w-4 h-4 text-muted" />
                    </span>
                    <input
                      type={showRegPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={regConfirmPassword}
                      onChange={(e) => setRegConfirmPassword(e.target.value)}
                      placeholder="Ulangi kata sandi..."
                      className="form-control border-start-0 font-monospace"
                      style={{ fontSize: '13px' }}
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="btn btn-primary w-100 py-2 fw-semibold d-flex align-items-center justify-content-center gap-1.5"
                  style={{ fontSize: '13px' }}
                >
                  {isLoading ? (
                    <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
                  ) : (
                    <>
                      <UserPlus className="w-4 h-4" />
                      <span>Daftar Akun</span>
                    </>
                  )}
                </button>

                <div className="text-center mt-3 pt-2 border-top">
                  <span className="text-muted small" style={{ fontSize: '12px' }}>
                    Sudah punya akun?{' '}
                    <button
                      type="button"
                      onClick={() => switchMode('login')}
                      className="btn btn-link btn-sm p-0 fw-semibold text-decoration-none"
                      style={{ fontSize: '12px' }}
                    >
                      Masuk sekarang
                    </button>
                  </span>
                </div>
              </form>
            )}
          </div>
        </div>

        {/* Footer info */}
        <div className="text-center mt-3 text-muted" style={{ fontSize: '11px' }}>
          SMP Ma'arif 2 Pamekasan &bull; Tahun Ajaran 2026/2027
        </div>
      </div>
    </div>
  );
}
