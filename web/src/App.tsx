import React, { useState, useEffect } from 'react';
import { 
  Video, CheckCircle2, FileText, ShieldCheck, Activity, 
  UserCheck, Search, LogOut, ScanFace, Settings, BarChart3, 
  GraduationCap, Calendar, Briefcase, Bell, HelpCircle, Menu, X
} from 'lucide-react';

import LoginScreen from './components/LoginScreen';
import FaceScannerModal from './components/FaceScannerModal';
import FaceEnrollmentModal from './components/FaceEnrollmentModal';
import StudentDashboard from './components/StudentDashboard';
import TeacherDashboard from './components/TeacherDashboard';
import AdminDashboard from './components/AdminDashboard';
import ParentDashboard from './components/ParentDashboard';
import ReportsView from './components/ReportsView';
import ManageFacesView from './components/ManageFacesView';
import StudentManagementView from './components/StudentManagementView';
import TeacherManagementView from './components/TeacherManagementView';
import ScheduleTimetableView from './components/ScheduleTimetableView';
import AccountSettingsModal from './components/AccountSettingsModal';
import RbacMatrixView from './components/RbacMatrixView';
import RbacUserAccessModal from './components/RbacUserAccessModal';
import HelpTutorialModal from './components/HelpTutorialModal';
import { 
  UserRole, 
  ROLE_DEFINITIONS, 
  ROLE_PERMISSIONS, 
  hasPermission, 
  hasAnyPermission, 
  canAccessTab 
} from './utils/rbac';

interface CurrentUser {
  id: string;
  nomor_induk: string;
  nama: string;
  role: UserRole;
  permissions?: string[];
  email?: string;
  nama_kelas?: string;
}

export default function App() {
  const [currentUser, setCurrentUser] = useState<CurrentUser | null>(() => {
    try {
      const stored = sessionStorage.getItem('auth_user') || localStorage.getItem('auth_user');
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });

  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [wsConnected, setWsConnected] = useState(false);

  // Modals state
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [scannerDirection, setScannerDirection] = useState<'IN' | 'OUT'>('IN');
  const [scannerTargetStudent, setScannerTargetStudent] = useState<any>(null);
  const [lastAttendanceEvent, setLastAttendanceEvent] = useState<any>(null);
  const [isEnrollmentOpen, setIsEnrollmentOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isRbacModalOpen, setIsRbacModalOpen] = useState(false);
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [headerSearch, setHeaderSearch] = useState('');

  // Leave request form state (for students)
  const [leaveCategory, setLeaveCategory] = useState<'SAKIT' | 'IZIN' | 'DISPENSASI'>('SAKIT');
  const [leaveStartDate, setLeaveStartDate] = useState('');
  const [leaveEndDate, setLeaveEndDate] = useState('');
  const [leaveReason, setLeaveReason] = useState('');
  const [leaveSubmitSuccess, setLeaveSubmitSuccess] = useState(false);

  const handleLoginSuccess = (authData: { token: string; user: any }) => {
    sessionStorage.setItem('auth_token', authData.token);
    sessionStorage.setItem('auth_user', JSON.stringify(authData.user));
    localStorage.setItem('auth_token', authData.token);
    localStorage.setItem('auth_user', JSON.stringify(authData.user));
    setCurrentUser(authData.user);
    setActiveTab('dashboard');
  };

  const handleLogout = () => {
    sessionStorage.removeItem('auth_token');
    sessionStorage.removeItem('auth_user');
    localStorage.removeItem('auth_token');
    localStorage.removeItem('auth_user');
    setCurrentUser(null);
  };

  const handleSimulateRole = (targetRole: UserRole) => {
    const updatedUser: CurrentUser = {
      ...currentUser!,
      role: targetRole,
      permissions: ROLE_PERMISSIONS[targetRole] || [],
    };
    sessionStorage.setItem('auth_user', JSON.stringify(updatedUser));
    localStorage.setItem('auth_user', JSON.stringify(updatedUser));
    setCurrentUser(updatedUser);
    setActiveTab('dashboard');
  };

  const handleOpenScanner = (direction: 'IN' | 'OUT' = 'IN', targetStudent?: any) => {
    setScannerDirection(direction);
    setScannerTargetStudent(targetStudent || null);
    setIsScannerOpen(true);
  };

  // WebSocket Live Monitor integration
  useEffect(() => {
    let ws: WebSocket;
    try {
      ws = new WebSocket(`ws://${window.location.host}/ws/live`);
      ws.onopen = () => setWsConnected(true);
      ws.onclose = () => setWsConnected(false);
    } catch {
      console.warn('WebSocket connection not available');
    }

    return () => {
      if (ws) ws.close();
    };
  }, []);

  if (!currentUser) {
    return <LoginScreen onLoginSuccess={handleLoginSuccess} />;
  }

  const role = currentUser.role || 'ADMIN';
  const roleLabelText = role === 'ADMIN' ? 'Admin Sekolah' : role === 'GURU' ? 'Dewan Guru' : role === 'ORANG_TUA' ? 'Orang Tua' : 'Siswa';

  const navigateTab = (tab: string) => {
    setActiveTab(tab);
    setIsMobileSidebarOpen(false);
  };

  return (
    <div className="min-h-screen donezo-canvas d-flex flex-column flex-md-row font-['Plus_Jakarta_Sans',sans-serif]">
      {/* Mobile Sidebar Backdrop */}
      {isMobileSidebarOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-40 d-md-none"
          onClick={() => setIsMobileSidebarOpen(false)}
        />
      )}

      {/* LEFT SIDEBAR (Donezo Style) */}
      <aside
        className={`donezo-sidebar d-flex flex-column justify-content-between p-4 shrink-0 ${
          isMobileSidebarOpen
            ? 'position-fixed top-0 start-0 bottom-0 z-50 w-64 shadow-lg'
            : 'd-none d-md-flex w-64'
        }`}
        style={{ minHeight: '100vh' }}
      >
        <div>
          {/* Brand Logo */}
          <div className="d-flex align-items-center justify-content-between mb-4 pb-2">
            <div className="d-flex align-items-center gap-2.5">
              <div
                className="d-flex align-items-center justify-content-center rounded-circle text-white shadow-sm"
                style={{ width: '36px', height: '36px', backgroundColor: '#14532D' }}
              >
                <ScanFace className="w-5 h-5" />
              </div>
              <div>
                <div className="fw-bold text-dark leading-none" style={{ fontSize: '18px', letterSpacing: '-0.02em' }}>
                  SmartFace
                </div>
                <div className="text-muted" style={{ fontSize: '10px' }}>
                  SMP Ma'arif 2 Pamekasan
                </div>
              </div>
            </div>
            {isMobileSidebarOpen && (
              <button
                type="button"
                onClick={() => setIsMobileSidebarOpen(false)}
                className="btn btn-sm btn-light rounded-circle p-1 d-md-none"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* SECTION: MENU */}
          <div className="text-uppercase fw-bold text-muted mb-2 px-2" style={{ fontSize: '10px', letterSpacing: '0.08em' }}>
            MENU
          </div>

          <div className="d-flex flex-column gap-1 mb-4">
            <button
              onClick={() => navigateTab('dashboard')}
              className={`donezo-nav-btn ${activeTab === 'dashboard' ? 'active' : ''}`}
            >
              <Activity className={`w-4 h-4 ${activeTab === 'dashboard' ? 'text-success' : ''}`} style={{ color: activeTab === 'dashboard' ? '#14532D' : undefined }} />
              <span>Dashboard</span>
            </button>

            <button
              onClick={() => {
                setIsMobileSidebarOpen(false);
                handleOpenScanner('IN');
              }}
              className="donezo-nav-btn"
            >
              <ScanFace className="w-4 h-4" />
              <span>Absensi (Scan Wajah)</span>
              <span className="ms-auto badge rounded-pill text-white" style={{ backgroundColor: '#14532D', fontSize: '10px' }}>
                Auto
              </span>
            </button>

            {role === 'ADMIN' && (
              <button
                onClick={() => {
                  setIsMobileSidebarOpen(false);
                  setIsEnrollmentOpen(true);
                }}
                className="donezo-nav-btn"
              >
                <Video className="w-4 h-4" />
                <span>Perekaman Wajah</span>
              </button>
            )}

            <button
              onClick={() => navigateTab('schedule')}
              className={`donezo-nav-btn ${activeTab === 'schedule' ? 'active' : ''}`}
            >
              <Calendar className="w-4 h-4" style={{ color: activeTab === 'schedule' ? '#14532D' : undefined }} />
              <span>Jadwal</span>
            </button>

            {(role === 'GURU' || role === 'ADMIN') && (
              <>
                <button
                  onClick={() => navigateTab('reports')}
                  className={`donezo-nav-btn ${activeTab === 'reports' ? 'active' : ''}`}
                >
                  <BarChart3 className="w-4 h-4" style={{ color: activeTab === 'reports' ? '#14532D' : undefined }} />
                  <span>Analitik & Laporan</span>
                </button>

                <button
                  onClick={() => navigateTab('leave')}
                  className={`donezo-nav-btn ${activeTab === 'leave' ? 'active' : ''}`}
                >
                  <FileText className="w-4 h-4" style={{ color: activeTab === 'leave' ? '#14532D' : undefined }} />
                  <span>Perizinan</span>
                </button>
              </>
            )}

            {role === 'ADMIN' && (
              <>
                <button
                  onClick={() => navigateTab('students')}
                  className={`donezo-nav-btn ${activeTab === 'students' ? 'active' : ''}`}
                >
                  <GraduationCap className="w-4 h-4" style={{ color: activeTab === 'students' ? '#14532D' : undefined }} />
                  <span>Data Siswa</span>
                </button>

                <button
                  onClick={() => navigateTab('teachers')}
                  className={`donezo-nav-btn ${activeTab === 'teachers' ? 'active' : ''}`}
                >
                  <Briefcase className="w-4 h-4" style={{ color: activeTab === 'teachers' ? '#14532D' : undefined }} />
                  <span>Dewan Guru</span>
                  <span className="ms-auto badge rounded-pill text-white" style={{ backgroundColor: '#14532D', fontSize: '10px' }}>
                    17
                  </span>
                </button>

                <button
                  onClick={() => navigateTab('manage_faces')}
                  className={`donezo-nav-btn ${activeTab === 'manage_faces' ? 'active' : ''}`}
                >
                  <UserCheck className="w-4 h-4" style={{ color: activeTab === 'manage_faces' ? '#14532D' : undefined }} />
                  <span>Kelola Wajah</span>
                </button>

                <button
                  onClick={() => navigateTab('rbac_matrix')}
                  className={`donezo-nav-btn ${activeTab === 'rbac_matrix' ? 'active' : ''}`}
                >
                  <ShieldCheck className="w-4 h-4" style={{ color: activeTab === 'rbac_matrix' ? '#14532D' : undefined }} />
                  <span>Hak Akses RBAC</span>
                </button>
              </>
            )}

            {(role === 'ORANG_TUA' || role === 'SISWA') && (
              <button
                onClick={() => navigateTab('leave')}
                className={`donezo-nav-btn ${activeTab === 'leave' ? 'active' : ''}`}
              >
                <FileText className="w-4 h-4" style={{ color: activeTab === 'leave' ? '#14532D' : undefined }} />
                <span>{role === 'ORANG_TUA' ? 'Izin Sakit Anak' : 'Pengajuan Izin'}</span>
              </button>
            )}
          </div>

          {/* SECTION: GENERAL */}
          <div className="text-uppercase fw-bold text-muted mb-2 px-2" style={{ fontSize: '10px', letterSpacing: '0.08em' }}>
            GENERAL
          </div>

          <div className="d-flex flex-column gap-1">
            <button
              onClick={() => {
                setIsMobileSidebarOpen(false);
                setIsSettingsOpen(true);
              }}
              className="donezo-nav-btn"
            >
              <Settings className="w-4 h-4" />
              <span>Pengaturan</span>
            </button>

            <button
              onClick={() => {
                setIsMobileSidebarOpen(false);
                setIsHelpOpen(true);
              }}
              className="donezo-nav-btn"
            >
              <HelpCircle className="w-4 h-4" />
              <span>Bantuan</span>
            </button>

            <button
              onClick={handleLogout}
              className="donezo-nav-btn text-danger"
            >
              <LogOut className="w-4 h-4" />
              <span>Keluar</span>
            </button>
          </div>
        </div>

        {/* Bottom Dark Emerald Card (Donezo App Promo Card Style) */}
        <div className="donezo-tracker-card p-3 mt-4">
          <svg
            className="position-absolute top-0 end-0 opacity-25 pointer-events-none"
            width="130"
            height="130"
            viewBox="0 0 120 120"
            fill="none"
          >
            <circle cx="95" cy="25" r="55" stroke="#86EFAC" strokeWidth="1.2" />
            <circle cx="95" cy="25" r="40" stroke="#86EFAC" strokeWidth="1.2" />
            <circle cx="95" cy="25" r="25" stroke="#86EFAC" strokeWidth="1.2" />
          </svg>
          <div className="position-relative">
            <div className="d-inline-flex align-items-center justify-content-center rounded-circle bg-white bg-opacity-10 p-1.5 mb-2">
              <ScanFace className="w-4 h-4 text-emerald-300" />
            </div>
            <div className="fw-bold text-white" style={{ fontSize: '13px', lineHeight: '1.3' }}>
              Absensi Kamera<br />Otomatis
            </div>
            <div className="text-white-50 mt-1 mb-2.5" style={{ fontSize: '10px' }}>
              Deteksi multi-wajah & kacamata
            </div>
            <button
              type="button"
              onClick={() => handleOpenScanner('IN')}
              className="btn btn-sm w-100 rounded-pill fw-semibold text-white py-1.5"
              style={{ backgroundColor: '#15803D', border: 'none', fontSize: '12px' }}
            >
              Buka Scanner
            </button>
          </div>
        </div>
      </aside>

      {/* RIGHT MAIN AREA */}
      <div className="flex-1 d-flex flex-column min-w-0">
        {/* Top Floating Search & User Header Bar */}
        <header className="px-4 px-md-5 pt-3 pb-2">
          <div className="donezo-card px-3 px-sm-4 py-2.5 d-flex align-items-center justify-content-between gap-3">
            {/* Left: Mobile Menu Toggle + Pill Search */}
            <div className="d-flex align-items-center gap-2 flex-grow-1" style={{ maxWidth: '420px' }}>
              <button
                type="button"
                onClick={() => setIsMobileSidebarOpen(true)}
                className="btn btn-sm btn-light rounded-circle p-2 d-md-none border"
                aria-label="Menu"
              >
                <Menu className="w-4 h-4 text-dark" />
              </button>

              <div className="position-relative flex-grow-1">
                <Search
                  className="w-4 h-4 text-muted position-absolute top-50 translate-middle-y"
                  style={{ left: '14px' }}
                />
                <input
                  type="text"
                  value={headerSearch}
                  onChange={(e) => setHeaderSearch(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && headerSearch.trim() && role === 'ADMIN') {
                      setActiveTab('students');
                    }
                  }}
                  placeholder="Cari siswa, guru, atau menu..."
                  className="form-control form-control-sm rounded-pill bg-light border-0 ps-5 pe-5 py-2"
                  style={{ fontSize: '13px' }}
                />
                <span
                  className="position-absolute top-50 translate-middle-y badge bg-white text-muted border fw-semibold d-none d-sm-inline"
                  style={{ right: '10px', fontSize: '10px' }}
                >
                  ⌘ F
                </span>
              </div>
            </div>

            {/* Right: RBAC Info Icon + Status Bell + Profile Avatar */}
            <div className="d-flex align-items-center gap-2.5">
              <button
                type="button"
                onClick={() => setIsRbacModalOpen(true)}
                title={`Masuk Sebagai: ${roleLabelText} (Klik lihat hak akses)`}
                className="btn btn-sm btn-light rounded-circle border d-flex align-items-center justify-content-center"
                style={{ width: '38px', height: '38px' }}
              >
                <ShieldCheck className="w-4 h-4" style={{ color: '#14532D' }} />
              </button>

              <button
                type="button"
                onClick={() => handleOpenScanner('IN')}
                title={wsConnected ? 'Server Real-Time Terhubung' : 'Sistem Siap - Klik buka scanner'}
                className="btn btn-sm btn-light rounded-circle border d-flex align-items-center justify-content-center position-relative"
                style={{ width: '38px', height: '38px' }}
              >
                <Bell className="w-4 h-4 text-dark" />
                <span
                  className="position-absolute rounded-circle border border-white"
                  style={{ width: '8px', height: '8px', top: '7px', right: '8px', backgroundColor: '#16A34A' }}
                />
              </button>

              <div
                onClick={() => setIsRbacModalOpen(true)}
                className="d-flex align-items-center gap-2.5 ps-1 cursor-pointer"
                title="Klik untuk info peran & hak akses"
              >
                <div
                  className="rounded-circle d-flex align-items-center justify-content-center text-white fw-bold shadow-xs"
                  style={{
                    width: '38px',
                    height: '38px',
                    fontSize: '12px',
                    backgroundColor: role === 'ADMIN' ? '#14532D' : role === 'GURU' ? '#15803D' : '#0F766E',
                  }}
                >
                  {currentUser.nama ? currentUser.nama.substring(0, 2).toUpperCase() : 'U'}
                </div>
                <div className="d-none sm:block text-start d-none d-sm-block">
                  <div className="fw-bold text-dark text-truncate" style={{ fontSize: '13px', maxWidth: '150px', lineHeight: '1.2' }}>
                    {currentUser.nama}
                  </div>
                  <div className="text-muted text-truncate" style={{ fontSize: '11px', maxWidth: '150px' }}>
                    {currentUser.email || `Masuk Sebagai: ${roleLabelText}`}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Content Viewport */}
        <main className="flex-1 px-4 px-md-5 py-3 overflow-y-auto w-full" style={{ maxWidth: '1440px', margin: '0 auto' }}>
          {!canAccessTab(currentUser, activeTab) ? (
            <div className="card shadow-sm border rounded-3 p-5 bg-white text-center my-4">
              <div className="d-inline-flex align-items-center justify-content-center bg-danger-subtle text-danger rounded-circle p-3 mx-auto mb-3" style={{ width: '64px', height: '64px' }}>
                <ShieldCheck className="w-8 h-8 text-danger" />
              </div>
              <h5 className="fw-bold text-dark mb-1">Akses Dibatasi oleh Kebijakan RBAC</h5>
              <p className="text-muted small mb-3 mx-auto" style={{ maxWidth: '460px' }}>
                Peran akun Anda saat ini (<strong>{currentUser.role}</strong>) tidak memiliki hak akses untuk membuka modul <code>{activeTab}</code>. Hubungi Administrator jika Anda membutuhkan otorisasi tambahan.
              </p>
              <div>
                <button 
                  onClick={() => setActiveTab('dashboard')}
                  className="btn btn-sm btn-primary px-3 py-1.5 fw-semibold"
                >
                  Kembali ke Dashboard Utama
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* TAB 1: ROLE-SPECIFIC DASHBOARDS */}
              {activeTab === 'dashboard' && (
                <>
                  {role === 'ORANG_TUA' && (
                    <ParentDashboard currentUser={currentUser} />
                  )}
                  {role === 'SISWA' && (
                    <StudentDashboard
                      currentUser={currentUser}
                      onOpenScanner={handleOpenScanner}
                      onOpenLeaveModal={() => setActiveTab('leave')}
                    />
                  )}
                  {role === 'GURU' && (
                    <TeacherDashboard
                      currentUser={currentUser}
                      onOpenScanner={handleOpenScanner}
                      lastAttendanceEvent={lastAttendanceEvent}
                      onNavigateToSchedule={() => setActiveTab('schedule')}
                    />
                  )}
                  {role === 'ADMIN' && (
                    <AdminDashboard
                      currentUser={currentUser}
                      onOpenScanner={handleOpenScanner}
                      onOpenEnrollment={() => setIsEnrollmentOpen(true)}
                      onNavigateTab={(tab) => setActiveTab(tab)}
                      lastAttendanceEvent={lastAttendanceEvent}
                    />
                  )}
                </>
              )}

          {/* TAB JADWAL PELAJARAN RESMI SMP MA'ARIF 2 PAMEKASAN */}
          {activeTab === 'schedule' && (
            <ScheduleTimetableView 
              onSelectScheduleForAttendance={() => {
                setActiveTab('dashboard');
              }}
            />
          )}

          {/* TAB 2: LAPORAN & GRAFIK KEHADIRAN */}
          {activeTab === 'reports' && (
            <ReportsView />
          )}

          {/* TAB 3: KELOLA DATA WAJAH SISWA */}
          {activeTab === 'manage_faces' && (
            <ManageFacesView onOpenEnrollment={() => setIsEnrollmentOpen(true)} />
          )}

          {/* TAB 4: MASTER DATA SISWA (Dikosongkan dummy-nya, tambah manual & rekam wajah) */}
          {activeTab === 'students' && (
            <StudentManagementView />
          )}

          {/* TAB MASTER DATA DEWAN GURU (17 Guru Resmi SMP Ma'arif 2 Pamekasan - Terpisah dari Siswa) */}
          {activeTab === 'teachers' && (
            <TeacherManagementView />
          )}

          {/* TAB 5: PERIZINAN / SAKIT */}
          {activeTab === 'leave' && (
            role === 'ORANG_TUA' ? (
              <ParentDashboard currentUser={currentUser} />
            ) : role === 'GURU' ? (
              <TeacherDashboard
                currentUser={currentUser}
                onOpenScanner={handleOpenScanner}
                lastAttendanceEvent={lastAttendanceEvent}
                onNavigateToSchedule={() => setActiveTab('schedule')}
              />
            ) : (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-extrabold text-slate-800">
                  {role === 'SISWA' ? 'Formulir Pengajuan Izin / Sakit' : 'Persetujuan Izin / Sakit Siswa'}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {role === 'SISWA' ? 'Kirim surat permohonan tidak masuk langsung ke wali kelas.' : 'Daftar permohonan izin siswa yang membutuhkan verifikasi guru.'}
                </p>
              </div>

              {role === 'SISWA' ? (
                /* Form Siswa */
                <div className="bg-white rounded-3xl border border-slate-200/80 p-6 md:p-8 shadow-sm max-w-2xl space-y-5">
                  {leaveSubmitSuccess && (
                    <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
                      <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                      <span>Permohonan izin berhasil dikirimkan ke wali kelas!</span>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Pilih Jenis Izin</label>
                    <div className="grid grid-cols-3 gap-2">
                      {(['SAKIT', 'IZIN', 'DISPENSASI'] as const).map(cat => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setLeaveCategory(cat)}
                          className={`py-2.5 rounded-xl text-xs font-bold border transition ${
                            leaveCategory === cat
                              ? 'bg-blue-600 text-white border-blue-600'
                              : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Mulai Tanggal</label>
                      <input
                        type="date"
                        value={leaveStartDate}
                        onChange={(e) => setLeaveStartDate(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs bg-slate-50 font-medium"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Sampai Tanggal</label>
                      <input
                        type="date"
                        value={leaveEndDate}
                        onChange={(e) => setLeaveEndDate(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs bg-slate-50 font-medium"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Alasan Ketidakhadiran</label>
                    <textarea
                      rows={3}
                      value={leaveReason}
                      onChange={(e) => setLeaveReason(e.target.value)}
                      placeholder="Jelaskan alasan izin / sakit..."
                      className="w-full p-3 rounded-xl border border-slate-200 text-xs bg-slate-50"
                    />
                  </div>

                  <button
                    onClick={() => {
                      setLeaveSubmitSuccess(true);
                      setTimeout(() => setLeaveSubmitSuccess(false), 3000);
                    }}
                    className="w-full py-3 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md transition"
                  >
                    Kirim Permohonan Izin
                  </button>
                </div>
              ) : (
                /* Tabel Guru/Admin */
                <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-sm">
                  <table className="w-full text-left text-sm font-medium">
                    <thead>
                      <tr className="border-b border-slate-100 text-slate-400 font-bold text-xs uppercase tracking-wider">
                        <th className="pb-3.5">Siswa</th>
                        <th className="pb-3.5">Kategori</th>
                        <th className="pb-3.5">Periode</th>
                        <th className="pb-3.5">Alasan</th>
                        <th className="pb-3.5">Status</th>
                        <th className="pb-3.5 text-right">Tindakan</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      <tr>
                        <td className="py-3.5 font-bold text-slate-800">Ahmad Rizky Pratama (X RPL 1)</td>
                        <td className="py-3.5"><span className="px-2 py-0.5 rounded text-xs font-bold bg-amber-50 text-amber-700">SAKIT</span></td>
                        <td className="py-3.5 text-xs text-slate-600">17 Nov - 18 Nov 2026</td>
                        <td className="py-3.5 text-xs text-slate-600">Demam dan istirahat dokter</td>
                        <td className="py-3.5"><span className="px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800">PENDING</span></td>
                        <td className="py-3.5 text-right space-x-2">
                          <button onClick={() => alert('Izin disetujui.')} className="px-3 py-1 bg-emerald-600 text-white rounded-xl text-xs font-bold">Setujui</button>
                          <button onClick={() => alert('Izin ditolak.')} className="px-3 py-1 bg-rose-50 text-rose-600 rounded-xl text-xs font-bold">Tolak</button>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              )}
            </div>
            )
          )}

          {/* TAB 6: MANAJEMEN HAK AKSES RBAC */}
          {activeTab === 'rbac_matrix' && (
            <RbacMatrixView 
              currentUser={currentUser} 
              onSimulateRole={handleSimulateRole} 
            />
          )}
        </>
      )}
    </main>
      </div>

      {/* MODALS */}
      <FaceScannerModal
        isOpen={isScannerOpen}
        onClose={() => {
          setIsScannerOpen(false);
          setScannerTargetStudent(null);
        }}
        defaultDirection={scannerDirection}
        currentUser={currentUser}
        targetStudent={scannerTargetStudent}
        onAttendanceSuccess={(data) => setLastAttendanceEvent(data)}
      />

      <FaceEnrollmentModal
        isOpen={isEnrollmentOpen}
        onClose={() => setIsEnrollmentOpen(false)}
      />

      <AccountSettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        currentUser={currentUser}
      />

      <RbacUserAccessModal
        isOpen={isRbacModalOpen}
        onClose={() => setIsRbacModalOpen(false)}
        currentUser={currentUser}
      />

      <HelpTutorialModal
        isOpen={isHelpOpen}
        onClose={() => setIsHelpOpen(false)}
      />
    </div>
  );
}
