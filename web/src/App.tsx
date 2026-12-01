import React, { useState, useEffect } from 'react';
import { 
  Users, Video, CheckCircle2, Clock, 
  FileText, Camera, ShieldCheck, ChevronRight, Activity, 
  UserCheck, Sparkles, Plus, Search, LogOut, ScanFace, 
  Settings, BarChart3, GraduationCap, School, Calendar, Briefcase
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

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-['Plus_Jakarta_Sans',sans-serif]">
      {/* Top Header Bar */}
      <header className="bg-white border-b border-slate-200/90 sticky top-0 z-30 px-4 md:px-8 py-3.5 flex items-center justify-between shadow-xs">
        {/* Brand & Logo SmartFace */}
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-emerald-700 to-teal-500 flex items-center justify-center text-white shadow-md shadow-emerald-700/25">
            <ScanFace className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-black text-lg sm:text-xl text-slate-800 tracking-tight leading-none">
                SmartFace
              </h1>
              <span className="text-[10px] bg-emerald-50 text-emerald-800 font-extrabold px-2 py-0.5 rounded-full border border-emerald-200">
                2026/2027
              </span>
            </div>
            <p className="text-[11px] font-semibold text-slate-500 mt-0.5">
              SMP Ma'arif 2 Pamekasan &bull; Absensi Wajah Cerdas & Perizinan
            </p>
          </div>
        </div>

        {/* Center / Right Header Controls */}
        <div className="flex items-center gap-2.5 sm:gap-4">
          {/* Quick Scanner Launch Button */}
          <button
            onClick={() => handleOpenScanner('IN')}
            className="hidden sm:flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md shadow-blue-500/20 transition-all transform active:scale-95"
          >
            <Camera className="w-4 h-4 text-emerald-300" />
            <span>Buka SmartFace Scanner</span>
          </button>

          {/* Connection Status indicator */}
          <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-100 text-xs font-semibold text-slate-600">
            <span className={`w-2 h-2 rounded-full ${wsConnected ? 'bg-emerald-500 animate-pulse' : 'bg-emerald-500'}`}></span>
            <span>{wsConnected ? 'Server Terhubung' : 'Sistem Siap'}</span>
          </div>

          <div className="h-5 w-[1px] bg-slate-200 hidden sm:block"></div>

          {/* RBAC Masuk Sebagai & Hak Akses Pill */}
          <button
            onClick={() => setIsRbacModalOpen(true)}
            className="hidden lg:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-xs font-semibold text-indigo-700 border border-indigo-200 transition"
            title="Klik untuk melihat modul apa saja yang bisa Anda akses"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-indigo-600" />
            <span>Masuk Sebagai: <strong>{role === 'ADMIN' ? 'Admin Sekolah' : role === 'GURU' ? 'Guru' : 'Orang Tua'}</strong></span>
          </button>

          {/* Settings Icon Button */}
          <button
            onClick={() => setIsSettingsOpen(true)}
            title="Pengaturan Akun"
            className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 transition border border-slate-200"
          >
            <Settings className="w-5 h-5" />
          </button>

          {/* User Badge Profile */}
          <div className="flex items-center gap-2.5 pl-1">
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center font-extrabold text-xs text-white ${
              role === 'SISWA' ? 'bg-blue-600' : role === 'GURU' ? 'bg-emerald-600' : role === 'ORANG_TUA' ? 'bg-teal-600' : 'bg-indigo-700'
            }`}>
              {currentUser.nama ? currentUser.nama.substring(0, 2).toUpperCase() : 'U'}
            </div>
            <div className="text-left hidden md:block">
              <p className="font-bold text-xs text-slate-800 leading-tight truncate max-w-[150px]">
                {currentUser.nama}
              </p>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className={`text-[10px] font-extrabold px-1.5 py-0.2 rounded-md ${
                  role === 'SISWA' ? 'bg-blue-100 text-blue-800' : role === 'GURU' ? 'bg-emerald-100 text-emerald-800' : role === 'ORANG_TUA' ? 'bg-teal-100 text-teal-800' : 'bg-indigo-100 text-indigo-800'
                }`}>
                  {role === 'ORANG_TUA' ? 'ORANG TUA' : role}
                </span>
                {currentUser.nama_kelas && (
                  <span className="text-[10px] text-slate-400 font-semibold">{currentUser.nama_kelas}</span>
                )}
              </div>
            </div>

            {/* Ganti Role / Logout Button */}
            <button
              onClick={handleLogout}
              title="Ganti Role / Keluar ke Halaman Login"
              className="ml-2 flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Ganti Role</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <div className="flex flex-1">
        {/* Dynamic Sidebar Nav based on Role */}
        <aside className="w-64 bg-white border-r border-slate-200/90 p-4 space-y-1.5 hidden md:block shrink-0">
          <div className="text-[11px] font-extrabold text-slate-400 uppercase tracking-wider px-3 mb-2">
            Menu {role === 'SISWA' ? 'Siswa' : role === 'GURU' ? 'Guru' : role === 'ORANG_TUA' ? 'Orang Tua' : 'Admin'}
          </div>

          <button 
            onClick={() => setActiveTab('dashboard')}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-xs font-bold transition ${
              activeTab === 'dashboard' ? 'bg-emerald-600 text-white shadow-md shadow-emerald-500/20' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Activity className="w-4 h-4" />
            <span>Dashboard {role === 'SISWA' ? 'Siswa' : role === 'GURU' ? 'Kelas & Izin' : role === 'ORANG_TUA' ? 'Anak' : 'Eksekutif'}</span>
          </button>

          <button 
            onClick={() => handleOpenScanner('IN')}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-xs font-bold text-slate-700 hover:bg-blue-50 hover:text-blue-700 transition"
          >
            <ScanFace className="w-4 h-4 text-blue-600" />
            <span>Scan Wajah Absensi</span>
          </button>

          <button 
            onClick={() => setActiveTab('schedule')}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-xs font-bold transition ${
              activeTab === 'schedule' ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Calendar className="w-4 h-4 text-emerald-600" />
            <span>Jadwal Pelajaran SMP</span>
            <span className="ml-auto text-[9px] bg-emerald-100 text-emerald-800 font-extrabold px-1.5 py-0.5 rounded-full">Resmi</span>
          </button>

          {/* Navigasi Khusus GURU & ADMIN */}
          {(role === 'GURU' || role === 'ADMIN') && (
            <>
              <div className="text-[11px] font-extrabold text-slate-400 uppercase tracking-wider px-3 pt-4 mb-2">
                Manajemen Kehadiran
              </div>

              <button 
                onClick={() => setActiveTab('reports')}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-xs font-bold transition ${
                  activeTab === 'reports' ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <BarChart3 className="w-4 h-4" />
                <span>Laporan & Grafik</span>
              </button>

              <button 
                onClick={() => setActiveTab('leave')}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-xs font-bold transition ${
                  activeTab === 'leave' ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <FileText className="w-4 h-4" />
                <span>Persetujuan Izin Siswa</span>
              </button>
            </>
          )}

          {/* Navigasi Khusus ADMIN */}
          {role === 'ADMIN' && (
            <>
              <div className="text-[11px] font-extrabold text-slate-400 uppercase tracking-wider px-3 pt-4 mb-2">
                Master Data Sekolah
              </div>

              <button 
                onClick={() => setActiveTab('students')}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-xs font-bold transition ${
                  activeTab === 'students' ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <GraduationCap className="w-4 h-4 text-blue-500" />
                <span>Master Data Siswa</span>
              </button>

              <button 
                onClick={() => setActiveTab('teachers')}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-xs font-bold transition ${
                  activeTab === 'teachers' ? 'bg-emerald-600 text-white shadow-md shadow-emerald-500/20' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Briefcase className="w-4 h-4 text-emerald-500" />
                <span>Master Dewan Guru</span>
                <span className="ml-auto text-[9px] bg-emerald-100 text-emerald-800 font-extrabold px-1.5 py-0.5 rounded-full">17 Guru</span>
              </button>

              <div className="text-[11px] font-extrabold text-slate-400 uppercase tracking-wider px-3 pt-4 mb-2">
                Perekaman Wajah
              </div>

              <button 
                onClick={() => setIsEnrollmentOpen(true)}
                className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-xs font-bold text-slate-700 hover:bg-blue-50 hover:text-blue-700 transition"
              >
                <Camera className="w-4 h-4 text-blue-600" />
                <span>Perekaman Foto Wajah</span>
              </button>

              <button 
                onClick={() => setActiveTab('manage_faces')}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-xs font-bold transition ${
                  activeTab === 'manage_faces' ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <UserCheck className="w-4 h-4" />
                <span>Kelola Data Wajah</span>
              </button>

              <div className="text-[11px] font-extrabold text-slate-400 uppercase tracking-wider px-3 pt-4 mb-2">
                Keamanan & Akses
              </div>

              <button 
                onClick={() => setActiveTab('rbac_matrix')}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-xs font-bold transition ${
                  activeTab === 'rbac_matrix' ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/20' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <ShieldCheck className="w-4 h-4 text-indigo-500" />
                <span>Hak Akses & Role (RBAC)</span>
                <span className="ml-auto text-[9px] bg-indigo-100 text-indigo-800 font-extrabold px-1.5 py-0.5 rounded-full">4 Peran</span>
              </button>
            </>
          )}

          {/* Navigasi Khusus ORANG TUA */}
          {role === 'ORANG_TUA' && (
            <>
              <div className="text-[11px] font-extrabold text-slate-400 uppercase tracking-wider px-3 pt-4 mb-2">
                Layanan Orang Tua
              </div>
              <button 
                onClick={() => setActiveTab('leave')}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-xs font-bold transition ${
                  activeTab === 'leave' ? 'bg-emerald-600 text-white shadow-md shadow-emerald-500/20' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <FileText className="w-4 h-4" />
                <span>Pengajuan Izin / Sakit Anak</span>
              </button>
            </>
          )}

          {/* Navigasi Khusus SISWA */}
          {role === 'SISWA' && (
            <>
              <div className="text-[11px] font-extrabold text-slate-400 uppercase tracking-wider px-3 pt-4 mb-2">
                Layanan Mandiri
              </div>
              <button 
                onClick={() => setActiveTab('leave')}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-xs font-bold transition ${
                  activeTab === 'leave' ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <FileText className="w-4 h-4" />
                <span>Pengajuan Izin / Sakit</span>
              </button>
            </>
          )}
        </aside>

        {/* Content Viewport */}
        <main className="flex-1 p-4 md:p-8 overflow-y-auto max-w-7xl mx-auto w-full">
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
    </div>
  );
}
