import React, { useState, useEffect } from 'react';
import { 
  Users, CheckCircle2, Clock, FileText, 
  ChevronRight, Activity, UserCheck, Plus, 
  BarChart3, Camera, UserPlus, ShieldCheck, Briefcase, GraduationCap,
  Trash2, XCircle, UserX, CheckCheck, Search, Filter, RefreshCw
} from 'lucide-react';

interface AdminDashboardProps {
  currentUser: any;
  onOpenScanner: (direction: 'IN' | 'OUT') => void;
  onOpenEnrollment: () => void;
  onNavigateTab: (tab: string) => void;
  lastAttendanceEvent?: any;
}

export interface StoredAttendanceRecord {
  id: string;
  user_id?: string;
  nomor_induk: string;
  nama: string;
  role: 'SISWA' | 'GURU' | 'ADMIN';
  nama_kelas?: string;
  jam: string;
  tanggal: string;
  direction: 'IN' | 'OUT';
  status: string;
  keterangan?: 'TEPAT_WAKTU' | 'TERLAMBAT' | 'TIDAK_HADIR' | 'PULANG';
  actionLabel?: string;
  metode: string;
  confidence: number;
  liveness: boolean;
  timestamp: string;
}

const DEFAULT_ATTENDANCE_SEED: StoredAttendanceRecord[] = [
  {
    id: 'att-seed-1',
    nomor_induk: '0061234561',
    nama: 'Ahmad Dani Pratama',
    role: 'SISWA',
    nama_kelas: 'Kelas VII',
    jam: '06.58 WIB',
    tanggal: '17 November 2026',
    direction: 'IN',
    status: 'TEPAT_WAKTU',
    keterangan: 'TEPAT_WAKTU',
    actionLabel: 'TEPAT WAKTU',
    metode: 'WAJAH',
    confidence: 0.98,
    liveness: true,
    timestamp: new Date().toISOString(),
  },
  {
    id: 'att-seed-2',
    nomor_induk: '0061234562',
    nama: 'Bunga Citra Lestari',
    role: 'SISWA',
    nama_kelas: 'Kelas VII',
    jam: '07.12 WIB',
    tanggal: '17 November 2026',
    direction: 'IN',
    status: 'TERLAMBAT',
    keterangan: 'TERLAMBAT',
    actionLabel: 'TERLAMBAT',
    metode: 'WAJAH',
    confidence: 0.96,
    liveness: true,
    timestamp: new Date().toISOString(),
  },
  {
    id: 'att-seed-3',
    nomor_induk: 'GURU-03',
    nama: 'Dra. SITI FARIDAH',
    role: 'GURU',
    nama_kelas: 'Dewan Guru (PPKn)',
    jam: '06.45 WIB',
    tanggal: '17 November 2026',
    direction: 'IN',
    status: 'TEPAT_WAKTU',
    keterangan: 'TEPAT_WAKTU',
    actionLabel: 'TEPAT WAKTU',
    metode: 'WAJAH',
    confidence: 0.99,
    liveness: true,
    timestamp: new Date().toISOString(),
  },
  {
    id: 'att-seed-4',
    nomor_induk: 'GURU-04',
    nama: 'TARWIYATUL LAILAH, S.Pd',
    role: 'GURU',
    nama_kelas: 'Dewan Guru (Bhs. Indonesia)',
    jam: '06.50 WIB',
    tanggal: '17 November 2026',
    direction: 'IN',
    status: 'TEPAT_WAKTU',
    keterangan: 'TEPAT_WAKTU',
    actionLabel: 'TEPAT WAKTU',
    metode: 'WAJAH',
    confidence: 0.99,
    liveness: true,
    timestamp: new Date().toISOString(),
  },
];

export default function AdminDashboard({
  currentUser,
  onOpenScanner,
  onOpenEnrollment,
  onNavigateTab,
  lastAttendanceEvent,
}: AdminDashboardProps) {
  const [students, setStudents] = useState<any[]>(() => {
    try {
      const stored = localStorage.getItem('smartface_registered_students');
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  const [teachers, setTeachers] = useState<any[]>(() => {
    try {
      const stored = localStorage.getItem('smartface_registered_teachers');
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  // Database Presensi Wajah Terkini (Aksi Hadir di Admin)
  const [attendanceRecords, setAttendanceRecords] = useState<StoredAttendanceRecord[]>(() => {
    try {
      const stored = localStorage.getItem('smartface_attendance_records');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
      localStorage.setItem('smartface_attendance_records', JSON.stringify(DEFAULT_ATTENDANCE_SEED));
      return DEFAULT_ATTENDANCE_SEED;
    } catch {
      return DEFAULT_ATTENDANCE_SEED;
    }
  });

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'TEPAT_WAKTU' | 'TERLAMBAT' | 'TIDAK_HADIR' | 'PULANG'>('ALL');
  const [roleFilter, setRoleFilter] = useState<'ALL' | 'SISWA' | 'GURU'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Helper mendapatkan keterangan resmi
  const getRecordKeterangan = (rec: StoredAttendanceRecord): 'TEPAT_WAKTU' | 'TERLAMBAT' | 'TIDAK_HADIR' | 'PULANG' => {
    if (rec.keterangan) return rec.keterangan;
    if (rec.direction === 'OUT') return 'PULANG';
    if (rec.status === 'TERLAMBAT' || rec.actionLabel?.toUpperCase().includes('TERLAMBAT')) return 'TERLAMBAT';
    if (rec.status === 'TIDAK_HADIR' || rec.actionLabel?.toUpperCase().includes('TIDAK HADIR')) return 'TIDAK_HADIR';
    if (rec.jam) {
      const parts = rec.jam.split('.');
      if (parts.length >= 2) {
        const h = parseInt(parts[0], 10);
        const m = parseInt(parts[1], 10);
        if (h > 7 || (h === 7 && m > 0)) return 'TERLAMBAT';
      }
    }
    return 'TEPAT_WAKTU';
  };

  useEffect(() => {
    const handleStorage = () => {
      try {
        const storedS = localStorage.getItem('smartface_registered_students');
        if (storedS) setStudents(JSON.parse(storedS));
        const storedT = localStorage.getItem('smartface_registered_teachers');
        if (storedT) setTeachers(JSON.parse(storedT));
        const storedA = localStorage.getItem('smartface_attendance_records');
        if (storedA) setAttendanceRecords(JSON.parse(storedA));
      } catch {}
    };

    const handleCustomAttendance = (e: any) => {
      if (e.detail) {
        setAttendanceRecords(prev => [e.detail, ...prev.filter(r => r.id !== e.detail.id)]);
      }
    };

    window.addEventListener('storage', handleStorage);
    window.addEventListener('smartface_new_attendance', handleCustomAttendance);
    return () => {
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('smartface_new_attendance', handleCustomAttendance);
    };
  }, []);

  // Sync saat lastAttendanceEvent diterima dari scanner
  useEffect(() => {
    if (!lastAttendanceEvent) return;
    try {
      const storedA = localStorage.getItem('smartface_attendance_records');
      if (storedA) setAttendanceRecords(JSON.parse(storedA));
    } catch {}
  }, [lastAttendanceEvent]);

  // Hapus single record
  const handleDeleteRecord = (id: string, nama: string) => {
    if (window.confirm(`Apakah Anda yakin ingin menghapus catatan presensi untuk "${nama}"?`)) {
      const updated = attendanceRecords.filter(r => r.id !== id);
      setAttendanceRecords(updated);
      localStorage.setItem('smartface_attendance_records', JSON.stringify(updated));
      window.dispatchEvent(new Event('storage'));
      setToastMessage(`Catatan presensi "${nama}" berhasil dihapus.`);
      setTimeout(() => setToastMessage(null), 3000);
    }
  };

  // Hapus semua log
  const handleClearAllRecords = () => {
    if (window.confirm('PERINGATAN: Apakah Anda yakin ingin menghapus SEMUA data presensi yang tersimpan di admin?')) {
      setAttendanceRecords([]);
      localStorage.setItem('smartface_attendance_records', JSON.stringify([]));
      window.dispatchEvent(new Event('storage'));
      setToastMessage('Semua log data presensi berhasil dibersihkan.');
      setTimeout(() => setToastMessage(null), 3000);
    }
  };

  // Ubah status keterangan secara manual
  const handleUpdateKeterangan = (id: string, newKeterangan: 'TEPAT_WAKTU' | 'TERLAMBAT' | 'TIDAK_HADIR') => {
    const updated = attendanceRecords.map(r => {
      if (r.id === id) {
        return {
          ...r,
          keterangan: newKeterangan,
          status: newKeterangan,
          actionLabel: newKeterangan === 'TEPAT_WAKTU' ? 'TEPAT WAKTU' : newKeterangan === 'TERLAMBAT' ? 'TERLAMBAT' : 'TIDAK HADIR'
        };
      }
      return r;
    });
    setAttendanceRecords(updated);
    localStorage.setItem('smartface_attendance_records', JSON.stringify(updated));
    window.dispatchEvent(new Event('storage'));
    setToastMessage('Keterangan presensi berhasil diperbarui.');
    setTimeout(() => setToastMessage(null), 3000);
  };

  // Tambahkan siswa yang belum hadir secara manual
  const handleMarkPresentManual = (std: any, statusType: 'TEPAT_WAKTU' | 'TERLAMBAT') => {
    const now = new Date();
    const jamStr = now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WIB';
    const tglStr = now.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });

    const newRecord: StoredAttendanceRecord = {
      id: `att-manual-${Date.now()}`,
      user_id: std.id,
      nomor_induk: std.nomor_induk,
      nama: std.nama,
      role: 'SISWA',
      nama_kelas: std.nama_kelas || 'Kelas VII',
      jam: jamStr,
      tanggal: tglStr,
      direction: 'IN',
      status: statusType,
      keterangan: statusType,
      actionLabel: statusType === 'TEPAT_WAKTU' ? 'TEPAT WAKTU' : 'TERLAMBAT',
      metode: 'MANUAL ADMIN',
      confidence: 1.0,
      liveness: true,
      timestamp: now.toISOString(),
    };

    const updated = [newRecord, ...attendanceRecords];
    setAttendanceRecords(updated);
    localStorage.setItem('smartface_attendance_records', JSON.stringify(updated));
    window.dispatchEvent(new Event('storage'));
    setToastMessage(`Siswa "${std.nama}" ditandai hadir (${statusType === 'TEPAT_WAKTU' ? 'Tepat Waktu' : 'Terlambat'}).`);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const totalSiswa = students.length;
  const siswaWajah = students.filter(s => (s.enrolled_faces_count || 0) > 0).length;
  const totalGuru = teachers.length > 0 ? teachers.length : 17;
  const guruWajah = teachers.filter(t => (t.enrolled_faces_count || 0) > 0).length;

  // Perhitungan statistik keterangan
  const countTepatWaktu = attendanceRecords.filter(r => r.direction === 'IN' && getRecordKeterangan(r) === 'TEPAT_WAKTU').length;
  const countTerlambat = attendanceRecords.filter(r => r.direction === 'IN' && getRecordKeterangan(r) === 'TERLAMBAT').length;
  const countPulang = attendanceRecords.filter(r => r.direction === 'OUT' || getRecordKeterangan(r) === 'PULANG').length;

  // Siswa yang belum absen (Tidak Hadir)
  const absentStudents = students.filter(std => 
    !attendanceRecords.some(r => r.nomor_induk === std.nomor_induk || r.user_id === std.id)
  );
  const countTidakHadir = absentStudents.length;

  // Filter tampilan data presensi
  const filteredAttendance = attendanceRecords.filter(r => {
    // Role filter
    if (roleFilter === 'SISWA' && r.role !== 'SISWA') return false;
    if (roleFilter === 'GURU' && r.role !== 'GURU') return false;

    // Status filter
    const ket = getRecordKeterangan(r);
    if (statusFilter === 'TEPAT_WAKTU' && ket !== 'TEPAT_WAKTU') return false;
    if (statusFilter === 'TERLAMBAT' && ket !== 'TERLAMBAT') return false;
    if (statusFilter === 'PULANG' && ket !== 'PULANG') return false;

    // Search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchNama = r.nama.toLowerCase().includes(q);
      const matchNomer = r.nomor_induk.toLowerCase().includes(q);
      const matchKelas = r.nama_kelas?.toLowerCase().includes(q) || false;
      if (!matchNama && !matchNomer && !matchKelas) return false;
    }

    return true;
  });

  // Filtered absent students jika filter TIDAK_HADIR
  const filteredAbsentStudents = absentStudents.filter(s => {
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return s.nama.toLowerCase().includes(q) || s.nomor_induk.toLowerCase().includes(q);
    }
    return true;
  });

  return (
    <div className="container-fluid px-0 space-y-4">
      {/* Toast Notifikasi */}
      {toastMessage && (
        <div className="position-fixed top-0 end-0 p-3" style={{ zIndex: 1080 }}>
          <div className="alert alert-success alert-dismissible shadow-sm d-flex align-items-center gap-2 mb-0" role="alert">
            <CheckCircle2 className="w-5 h-5 flex-shrink-0 text-success" />
            <div className="small fw-semibold">{toastMessage}</div>
            <button type="button" className="btn-close" onClick={() => setToastMessage(null)} aria-label="Close"></button>
          </div>
        </div>
      )}

      {/* Hero Admin Header - Bootstrap Style */}
      <div className="card shadow-sm border bg-white mb-4">
        <div className="card-body p-4 p-md-5">
          <div className="d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3">
            <div>
              <span className="badge bg-primary text-uppercase px-3 py-1 mb-2">
                Portal Administrator Sekolah
              </span>
              <h3 className="fw-bold text-dark mt-1 mb-1">
                Pusat Kendali Presensi SmartFace 🛡️
              </h3>
              <p className="text-muted small mb-0">
                Monitoring presensi real-time, manajemen hapus/rekap data, serta rekapitulasi status Tepat Waktu, Terlambat, dan Tidak Hadir.
              </p>
            </div>

            <div className="d-flex flex-wrap gap-2">
              <button
                onClick={() => onNavigateTab('rbac_matrix')}
                className="btn btn-outline-primary btn-sm fw-bold px-3 py-2 d-flex align-items-center gap-1.5 shadow-xs"
                title="Kelola Peran & Hak Akses (RBAC)"
              >
                <ShieldCheck className="w-4 h-4 text-primary" />
                <span>Hak Akses (RBAC)</span>
              </button>

              <button
                onClick={() => onNavigateTab('students')}
                className="btn btn-primary btn-sm fw-bold px-3 py-2 d-flex align-items-center gap-2"
              >
                <UserPlus className="w-4 h-4" />
                <span>+ Daftarkan Siswa Baru</span>
              </button>

              <button
                onClick={() => onOpenScanner('IN')}
                className="btn btn-outline-secondary btn-sm fw-bold px-3 py-2 d-flex align-items-center gap-2"
              >
                <Camera className="w-4 h-4" />
                <span>Buka Scanner Wajah</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 4 Kartu Keterangan Kehadiran: Tepat Waktu, Terlambat, Tidak Hadir, Pulang */}
      <div className="row g-3 mb-4">
        {/* Tepat Waktu */}
        <div className="col-6 col-lg-3">
          <div 
            onClick={() => setStatusFilter('TEPAT_WAKTU')}
            className={`card shadow-sm h-100 border-start border-4 border-success cursor-pointer hover:shadow transition ${
              statusFilter === 'TEPAT_WAKTU' ? 'bg-success-subtle' : 'bg-white'
            }`}
          >
            <div className="card-body p-3">
              <div className="d-flex justify-content-between align-items-center mb-1">
                <span className="text-uppercase fw-bold text-muted small" style={{ fontSize: '11px' }}>Tepat Waktu</span>
                <span className="badge bg-success-subtle text-success p-1.5 rounded-2">
                  <CheckCircle2 className="w-4 h-4" />
                </span>
              </div>
              <h3 className="fw-bold mb-0 text-success">{countTepatWaktu} Orang</h3>
              <p className="small text-muted mb-0" style={{ fontSize: '11px' }}>Datang &le; 07.00 WIB</p>
            </div>
          </div>
        </div>

        {/* Terlambat */}
        <div className="col-6 col-lg-3">
          <div 
            onClick={() => setStatusFilter('TERLAMBAT')}
            className={`card shadow-sm h-100 border-start border-4 border-warning cursor-pointer hover:shadow transition ${
              statusFilter === 'TERLAMBAT' ? 'bg-warning-subtle' : 'bg-white'
            }`}
          >
            <div className="card-body p-3">
              <div className="d-flex justify-content-between align-items-center mb-1">
                <span className="text-uppercase fw-bold text-muted small" style={{ fontSize: '11px' }}>Terlambat</span>
                <span className="badge bg-warning-subtle text-warning-emphasis p-1.5 rounded-2">
                  <Clock className="w-4 h-4" />
                </span>
              </div>
              <h3 className="fw-bold mb-0 text-dark">{countTerlambat} Orang</h3>
              <p className="small text-muted mb-0" style={{ fontSize: '11px' }}>Datang &gt; 07.00 WIB</p>
            </div>
          </div>
        </div>

        {/* Tidak Hadir / Alpa */}
        <div className="col-6 col-lg-3">
          <div 
            onClick={() => setStatusFilter('TIDAK_HADIR')}
            className={`card shadow-sm h-100 border-start border-4 border-danger cursor-pointer hover:shadow transition ${
              statusFilter === 'TIDAK_HADIR' ? 'bg-danger-subtle' : 'bg-white'
            }`}
          >
            <div className="card-body p-3">
              <div className="d-flex justify-content-between align-items-center mb-1">
                <span className="text-uppercase fw-bold text-muted small" style={{ fontSize: '11px' }}>Tidak Hadir (Alpa)</span>
                <span className="badge bg-danger-subtle text-danger p-1.5 rounded-2">
                  <UserX className="w-4 h-4" />
                </span>
              </div>
              <h3 className="fw-bold mb-0 text-danger">{countTidakHadir} Siswa</h3>
              <p className="small text-muted mb-0" style={{ fontSize: '11px' }}>Belum melakukan presensi</p>
            </div>
          </div>
        </div>

        {/* Sudah Pulang */}
        <div className="col-6 col-lg-3">
          <div 
            onClick={() => setStatusFilter('PULANG')}
            className={`card shadow-sm h-100 border-start border-4 border-primary cursor-pointer hover:shadow transition ${
              statusFilter === 'PULANG' ? 'bg-primary-subtle' : 'bg-white'
            }`}
          >
            <div className="card-body p-3">
              <div className="d-flex justify-content-between align-items-center mb-1">
                <span className="text-uppercase fw-bold text-muted small" style={{ fontSize: '11px' }}>Sudah Pulang</span>
                <span className="badge bg-primary-subtle text-primary p-1.5 rounded-2">
                  <CheckCheck className="w-4 h-4" />
                </span>
              </div>
              <h3 className="fw-bold mb-0 text-primary">{countPulang} Orang</h3>
              <p className="small text-muted mb-0" style={{ fontSize: '11px' }}>Presensi kepulangan</p>
            </div>
          </div>
        </div>
      </div>

      {/* =============================================================
          TABEL DATA PRESENSI DI ADMIN (LENGKAP DENGAN HAPUS & KETERANGAN)
          ============================================================= */}
      <div className="card shadow-sm border bg-white mb-4">
        <div className="card-header bg-white border-bottom py-3">
          <div className="d-flex flex-column flex-lg-row align-items-lg-center justify-content-between gap-3">
            <div>
              <div className="d-flex align-items-center gap-2 mb-1">
                <span className="badge bg-primary">Monitoring Admin</span>
                <span className="badge bg-secondary">
                  Total {attendanceRecords.length} Data Tersimpan
                </span>
              </div>
              <h5 className="fw-bold mb-0 text-dark d-flex align-items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-success" />
                Daftar Presensi & Rekap Kehadiran
              </h5>
              <small className="text-muted">
                Admin dapat menghapus catatan presensi, mengubah keterangan, atau menandai kehadiran manual.
              </small>
            </div>

            {/* Filter Status & Tombol Hapus Semua */}
            <div className="d-flex flex-wrap align-items-center gap-2">
              {/* Tombol Hapus Semua */}
              {attendanceRecords.length > 0 && (
                <button
                  onClick={handleClearAllRecords}
                  className="btn btn-sm btn-outline-danger d-inline-flex align-items-center gap-1"
                  title="Bersihkan semua data presensi"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Hapus Semua Log</span>
                </button>
              )}

              <button
                onClick={() => onOpenScanner('IN')}
                className="btn btn-sm btn-success d-inline-flex align-items-center gap-1.5 fw-bold"
              >
                <Camera className="w-4 h-4" />
                <span>Scan Wajah</span>
              </button>
            </div>
          </div>

          {/* Filter Bar */}
          <div className="row g-2 mt-3 pt-3 border-top align-items-center justify-content-between">
            <div className="col-12 col-md-auto">
              <div className="btn-group btn-group-sm flex-wrap">
                <button
                  type="button"
                  onClick={() => setStatusFilter('ALL')}
                  className={`btn ${statusFilter === 'ALL' ? 'btn-primary fw-bold' : 'btn-outline-secondary'}`}
                >
                  Semua ({attendanceRecords.length})
                </button>
                <button
                  type="button"
                  onClick={() => setStatusFilter('TEPAT_WAKTU')}
                  className={`btn ${statusFilter === 'TEPAT_WAKTU' ? 'btn-success fw-bold' : 'btn-outline-secondary'}`}
                >
                  Tepat Waktu ({countTepatWaktu})
                </button>
                <button
                  type="button"
                  onClick={() => setStatusFilter('TERLAMBAT')}
                  className={`btn ${statusFilter === 'TERLAMBAT' ? 'btn-warning text-dark fw-bold' : 'btn-outline-secondary'}`}
                >
                  Terlambat ({countTerlambat})
                </button>
                <button
                  type="button"
                  onClick={() => setStatusFilter('TIDAK_HADIR')}
                  className={`btn ${statusFilter === 'TIDAK_HADIR' ? 'btn-danger fw-bold' : 'btn-outline-secondary'}`}
                >
                  Tidak Hadir ({countTidakHadir})
                </button>
                <button
                  type="button"
                  onClick={() => setStatusFilter('PULANG')}
                  className={`btn ${statusFilter === 'PULANG' ? 'btn-primary fw-bold' : 'btn-outline-secondary'}`}
                >
                  Pulang ({countPulang})
                </button>
              </div>
            </div>

            <div className="col-12 col-md-auto d-flex align-items-center gap-2">
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value as any)}
                className="form-select form-select-sm"
                style={{ width: '130px', fontSize: '12px' }}
              >
                <option value="ALL">Semua Peran</option>
                <option value="SISWA">Hanya Siswa</option>
                <option value="GURU">Hanya Guru</option>
              </select>

              <div className="input-group input-group-sm" style={{ width: '200px' }}>
                <span className="input-group-text bg-light"><Search className="w-3.5 h-3.5 text-muted" /></span>
                <input
                  type="text"
                  placeholder="Cari nama / NISN..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="form-control"
                  style={{ fontSize: '12px' }}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="card-body p-0">
          {/* JIKA MEMILIH TAB TIDAK HADIR: TAMPILKAN DAFTAR SISWA BELUM ABSEN */}
          {statusFilter === 'TIDAK_HADIR' ? (
            <div className="table-responsive">
              <table className="table table-hover table-striped align-middle mb-0 text-sm">
                <thead className="table-light">
                  <tr className="text-uppercase small text-muted">
                    <th className="ps-3 py-3" style={{ width: '50px' }}>NO</th>
                    <th className="py-3">Nama Siswa & NISN</th>
                    <th className="py-3">Kelas</th>
                    <th className="py-3">Waktu Presensi</th>
                    <th className="py-3">Keterangan</th>
                    <th className="py-3 text-end pe-3">Aksi Admin</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAbsentStudents.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="text-center py-5 text-muted">
                        <CheckCircle2 className="w-8 h-8 text-success mx-auto mb-2" />
                        <div className="fw-bold">Seluruh siswa sudah melakukan presensi hari ini!</div>
                        <small>Tidak ada siswa dengan status Tidak Hadir (Alpa).</small>
                      </td>
                    </tr>
                  ) : (
                    filteredAbsentStudents.map((std, idx) => (
                      <tr key={std.id || idx}>
                        <td className="ps-3 py-3 fw-bold text-muted">{idx + 1}</td>
                        <td className="py-3">
                          <div className="d-flex align-items-center gap-2">
                            <span className="badge bg-danger rounded-circle p-2" style={{ width: '32px', height: '32px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                              {std.nama.charAt(0)}
                            </span>
                            <div>
                              <div className="fw-bold text-dark">{std.nama}</div>
                              <small className="text-muted font-monospace">{std.nomor_induk}</small>
                            </div>
                          </div>
                        </td>
                        <td className="py-3">
                          <span className="badge bg-light text-dark border">{std.nama_kelas || 'Kelas VII'}</span>
                        </td>
                        <td className="py-3 text-muted font-monospace">-</td>
                        <td className="py-3">
                          <span className="badge bg-danger text-white">
                            <UserX className="w-3.5 h-3.5 d-inline me-1" />
                            Tidak Hadir (Alpa)
                          </span>
                        </td>
                        <td className="py-3 text-end pe-3">
                          <div className="btn-group btn-group-sm">
                            <button
                              onClick={() => handleMarkPresentManual(std, 'TEPAT_WAKTU')}
                              className="btn btn-sm btn-outline-success"
                              title="Tandai Hadir Tepat Waktu"
                            >
                              + Tepat Waktu
                            </button>
                            <button
                              onClick={() => handleMarkPresentManual(std, 'TERLAMBAT')}
                              className="btn btn-sm btn-outline-warning"
                              title="Tandai Hadir Terlambat"
                            >
                              + Terlambat
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          ) : (
            /* TABEL NORMAL DATA PRESENSI YANG TERSIMPAN */
            <div className="table-responsive">
              <table className="table table-hover table-striped align-middle mb-0 text-sm">
                <thead className="table-light">
                  <tr className="text-uppercase small text-muted">
                    <th className="ps-3 py-3" style={{ width: '40px' }}>NO</th>
                    <th className="py-3">Nama & Identitas</th>
                    <th className="py-3">Kelas / Unit</th>
                    <th className="py-3">Waktu Scan</th>
                    <th className="py-3">Keterangan Status</th>
                    <th className="py-3">Ubah Status</th>
                    <th className="py-3 text-end pe-3">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAttendance.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="p-5 text-center bg-light text-muted">
                        <Camera className="w-8 h-8 mx-auto mb-2 text-secondary" />
                        <h6 className="fw-bold text-dark mb-1">Tidak Ada Data Presensi yang Sesuai Filter</h6>
                        <p className="small mb-2">Presensi yang terekam kamera scan wajah akan otomatis tampil di sini.</p>
                      </td>
                    </tr>
                  ) : (
                    filteredAttendance.map((rec, idx) => {
                      const ket = getRecordKeterangan(rec);

                      return (
                        <tr key={rec.id}>
                          <td className="ps-3 py-3 fw-bold text-muted">{idx + 1}</td>
                          <td className="py-3">
                            <div className="d-flex align-items-center gap-2">
                              <span className={`badge ${rec.role === 'GURU' ? 'bg-success' : 'bg-primary'} rounded-circle p-2`} style={{ width: '32px', height: '32px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                                {rec.nama.charAt(0)}
                              </span>
                              <div>
                                <div className="fw-bold text-dark">{rec.nama}</div>
                                <small className="text-muted">
                                  {rec.nomor_induk} &bull; <span className={`fw-semibold ${rec.role === 'GURU' ? 'text-success' : 'text-primary'}`}>{rec.role === 'GURU' ? 'Guru' : 'Siswa'}</span>
                                </small>
                              </div>
                            </div>
                          </td>

                          <td className="py-3">
                            <span className="fw-semibold text-secondary">{rec.nama_kelas || 'Kelas VII'}</span>
                          </td>

                          <td className="py-3">
                            <div className="fw-bold font-monospace">{rec.jam}</div>
                            <small className="text-muted" style={{ fontSize: '11px' }}>{rec.tanggal}</small>
                          </td>

                          <td className="py-3">
                            {/* Keterangan: Tepat Waktu, Terlambat, Pulang, Tidak Hadir */}
                            {ket === 'TEPAT_WAKTU' && (
                              <span className="badge bg-success text-white px-2.5 py-1.5">
                                <CheckCircle2 className="w-3.5 h-3.5 d-inline me-1" />
                                Tepat Waktu
                              </span>
                            )}
                            {ket === 'TERLAMBAT' && (
                              <span className="badge bg-warning text-dark px-2.5 py-1.5">
                                <Clock className="w-3.5 h-3.5 d-inline me-1" />
                                Terlambat
                              </span>
                            )}
                            {ket === 'PULANG' && (
                              <span className="badge bg-primary text-white px-2.5 py-1.5">
                                <CheckCheck className="w-3.5 h-3.5 d-inline me-1" />
                                Pulang
                              </span>
                            )}
                            {ket === 'TIDAK_HADIR' && (
                              <span className="badge bg-danger text-white px-2.5 py-1.5">
                                <UserX className="w-3.5 h-3.5 d-inline me-1" />
                                Tidak Hadir
                              </span>
                            )}
                          </td>

                          <td className="py-3">
                            {/* Dropdown cepat ubah keterangan oleh admin */}
                            <select
                              value={ket}
                              onChange={(e) => handleUpdateKeterangan(rec.id, e.target.value as any)}
                              className="form-select form-select-sm"
                              style={{ width: '135px', fontSize: '11px' }}
                            >
                              <option value="TEPAT_WAKTU">Tepat Waktu</option>
                              <option value="TERLAMBAT">Terlambat</option>
                              <option value="TIDAK_HADIR">Tidak Hadir</option>
                            </select>
                          </td>

                          <td className="py-3 text-end pe-3">
                            {/* Tombol Hapus Record */}
                            <button
                              onClick={() => handleDeleteRecord(rec.id, rec.nama)}
                              className="btn btn-sm btn-outline-danger d-inline-flex align-items-center gap-1"
                              title="Hapus data presensi ini"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span className="d-none d-sm-inline">Hapus</span>
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Quick Navigation Cards: Siswa dan Guru */}
      <div className="row g-3">
        {/* Box Siswa */}
        <div className="col-12 col-md-6">
          <div className="card shadow-sm border rounded-3 h-100 bg-white">
            <div className="card-body d-flex flex-column justify-content-between p-4">
              <div>
                <div className="d-flex align-items-center gap-3 mb-3">
                  <div className="bg-primary-subtle text-primary p-3 rounded-3">
                    <GraduationCap className="w-6 h-6" />
                  </div>
                  <div>
                    <h5 className="fw-bold mb-1 text-dark">
                      Master Data Siswa Sekolah
                    </h5>
                    <p className="text-muted small mb-0">
                      Pendaftaran mandiri siswa baru, penetapan kelas (VII, VIII, IX A, IX B), dan perekaman biometrik wajah.
                    </p>
                  </div>
                </div>

                <div className="alert alert-light border py-2 px-3 small fw-bold d-flex justify-content-between mb-3">
                  <span className="text-muted">Total Siswa Terdaftar:</span>
                  <span className="text-primary">{totalSiswa} Siswa</span>
                </div>
              </div>

              <div className="d-flex gap-2">
                <button
                  onClick={() => onNavigateTab('students')}
                  className="btn btn-primary flex-fill fw-bold btn-sm"
                >
                  Buka Master Data Siswa
                </button>
                <button
                  onClick={onOpenEnrollment}
                  className="btn btn-outline-secondary fw-bold btn-sm"
                >
                  Rekam Wajah
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Box Guru */}
        <div className="col-12 col-md-6">
          <div className="card shadow-sm border rounded-3 h-100 bg-white">
            <div className="card-body d-flex flex-column justify-content-between p-4">
              <div>
                <div className="d-flex align-items-center gap-3 mb-3">
                  <div className="bg-success-subtle text-success p-3 rounded-3">
                    <Briefcase className="w-6 h-6" />
                  </div>
                  <div>
                    <h5 className="fw-bold mb-1 text-dark">
                      Master Data Dewan Guru
                    </h5>
                    <p className="text-muted small mb-0">
                      17 Dewan Guru SMP Ma'arif 2 Pamekasan, bidang studi mata pelajaran, dan perekaman biometrik wajah guru.
                    </p>
                  </div>
                </div>

                <div className="alert alert-light border py-2 px-3 small fw-bold d-flex justify-content-between mb-3">
                  <span className="text-muted">Dewan Guru Resmi:</span>
                  <span className="text-success">{totalGuru} Guru</span>
                </div>
              </div>

              <div className="d-flex gap-2">
                <button
                  onClick={() => onNavigateTab('teachers')}
                  className="btn btn-success flex-fill fw-bold btn-sm"
                >
                  Buka Master Dewan Guru
                </button>
                <button
                  onClick={() => onNavigateTab('schedule')}
                  className="btn btn-outline-secondary fw-bold btn-sm"
                >
                  Lihat Jadwal
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
