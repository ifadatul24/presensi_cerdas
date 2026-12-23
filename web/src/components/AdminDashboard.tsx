import React, { useState, useEffect } from 'react';
import { 
  Users, CheckCircle2, Clock, FileText, 
  ChevronRight, Activity, UserCheck, Plus, 
  BarChart3, Camera, UserPlus, ShieldCheck, Briefcase, GraduationCap,
  Trash2, XCircle, UserX, CheckCheck, Search, Filter, RefreshCw,
  ArrowUpRight, Video, Pause, Play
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

  // Live clock untuk kartu Time Tracker (Donezo style)
  const [liveTimeStr, setLiveTimeStr] = useState<string>(() =>
    new Date().toLocaleTimeString('id-ID', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' })
  );
  useEffect(() => {
    const t = setInterval(() => {
      setLiveTimeStr(
        new Date().toLocaleTimeString('id-ID', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' })
      );
    }, 1000);
    return () => clearInterval(t);
  }, []);

  // Persentase progres kehadiran untuk Semi-Circle Gauge
  const totalPop = Math.max(1, countTepatWaktu + countTerlambat + countTidakHadir);
  const pctHadir = Math.round(((countTepatWaktu + countTerlambat) / totalPop) * 100);
  const pctTepat = Math.round((countTepatWaktu / totalPop) * 100);
  const pctTerlambat = Math.round((countTerlambat / totalPop) * 100);
  const arcTotal = 251.2; // pi * r (r=80)
  const arcTepat = (pctTepat / 100) * arcTotal;
  const arcTerlambat = (pctTerlambat / 100) * arcTotal;

  // Data grafik mingguan (pill-shaped bars ala Donezo)
  const weeklyBars = [
    { day: 'S', pct: 58, type: 'striped' },
    { day: 'S', pct: 76, type: 'solid' },
    { day: 'R', pct: 68, type: 'mint', label: `${pctHadir}%` },
    { day: 'K', pct: 92, type: 'dark' },
    { day: 'J', pct: 72, type: 'striped' },
    { day: 'S', pct: 54, type: 'striped' },
    { day: 'M', pct: 46, type: 'striped' },
  ];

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

      {/* Top Title Row (Donezo Style) */}
      <div className="d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3 mb-4 pt-1">
        <div>
          <h2 className="fw-bold text-dark mb-1" style={{ fontSize: '28px', letterSpacing: '-0.02em' }}>
            Dashboard
          </h2>
          <p className="text-muted small mb-0">
            Pantau presensi wajah otomatis, rekap kehadiran, dan perizinan SMP Ma'arif 2 Pamekasan.
          </p>
        </div>

        <div className="d-flex flex-wrap gap-2">
          <button
            onClick={onOpenEnrollment}
            className="donezo-btn-emerald px-4 py-2 small d-flex align-items-center gap-1.5"
          >
            <Video className="w-4 h-4" />
            <span>Perekaman Wajah</span>
          </button>

          <button
            onClick={() => onOpenScanner('IN')}
            className="donezo-btn-pill-outline px-4 py-2 small d-flex align-items-center gap-1.5"
          >
            <Camera className="w-4 h-4" />
            <span>Absensi (Scan Wajah)</span>
          </button>
        </div>
      </div>

      {/* Row 1: 4 Bento KPI Cards (1 Dark Emerald Gradient + 3 Crisp White) */}
      <div className="row g-3 mb-4">
        <div className="col-6 col-lg-3">
          <div
            onClick={() => setStatusFilter('ALL')}
            className="donezo-hero-kpi p-3 p-sm-4 h-100 cursor-pointer"
          >
            <div className="d-flex justify-content-between align-items-center mb-3">
              <span className="fw-semibold" style={{ fontSize: '14px', opacity: 0.92 }}>Total Presensi</span>
              <span className="donezo-circle-arrow bg-white text-dark">
                <ArrowUpRight className="w-4 h-4" />
              </span>
            </div>
            <div className="fw-bold mb-2" style={{ fontSize: '36px', lineHeight: '1' }}>
              {attendanceRecords.length}
            </div>
            <div className="d-inline-flex align-items-center gap-1 px-2 py-0.5 rounded-pill" style={{ backgroundColor: 'rgba(255,255,255,0.16)', fontSize: '11px' }}>
              <span>↑ {siswaWajah + guruWajah} Wajah Terdaftar</span>
            </div>
          </div>
        </div>

        <div className="col-6 col-lg-3">
          <div
            onClick={() => setStatusFilter('TEPAT_WAKTU')}
            className={`donezo-card p-3 p-sm-4 h-100 cursor-pointer ${statusFilter === 'TEPAT_WAKTU' ? 'border-success' : ''}`}
          >
            <div className="d-flex justify-content-between align-items-center mb-3">
              <span className="fw-semibold text-dark" style={{ fontSize: '14px' }}>Tepat Waktu</span>
              <span className="donezo-circle-arrow border text-dark bg-white">
                <ArrowUpRight className="w-4 h-4" />
              </span>
            </div>
            <div className="fw-bold text-dark mb-2" style={{ fontSize: '36px', lineHeight: '1' }}>
              {countTepatWaktu}
            </div>
            <div className="text-muted" style={{ fontSize: '11px' }}>
              Datang &le; 07.00 WIB
            </div>
          </div>
        </div>

        <div className="col-6 col-lg-3">
          <div
            onClick={() => setStatusFilter('TERLAMBAT')}
            className={`donezo-card p-3 p-sm-4 h-100 cursor-pointer ${statusFilter === 'TERLAMBAT' ? 'border-warning' : ''}`}
          >
            <div className="d-flex justify-content-between align-items-center mb-3">
              <span className="fw-semibold text-dark" style={{ fontSize: '14px' }}>Terlambat</span>
              <span className="donezo-circle-arrow border text-dark bg-white">
                <ArrowUpRight className="w-4 h-4" />
              </span>
            </div>
            <div className="fw-bold text-dark mb-2" style={{ fontSize: '36px', lineHeight: '1' }}>
              {countTerlambat}
            </div>
            <div className="text-muted" style={{ fontSize: '11px' }}>
              Datang &gt; 07.00 WIB
            </div>
          </div>
        </div>

        <div className="col-6 col-lg-3">
          <div
            onClick={() => setStatusFilter('TIDAK_HADIR')}
            className={`donezo-card p-3 p-sm-4 h-100 cursor-pointer ${statusFilter === 'TIDAK_HADIR' ? 'border-danger' : ''}`}
          >
            <div className="d-flex justify-content-between align-items-center mb-3">
              <span className="fw-semibold text-dark" style={{ fontSize: '14px' }}>Tidak Hadir</span>
              <span className="donezo-circle-arrow border text-dark bg-white">
                <ArrowUpRight className="w-4 h-4" />
              </span>
            </div>
            <div className="fw-bold text-dark mb-2" style={{ fontSize: '36px', lineHeight: '1' }}>
              {countTidakHadir}
            </div>
            <div className="text-muted" style={{ fontSize: '11px' }}>
              Belum presensi hari ini
            </div>
          </div>
        </div>
      </div>

      {/* Row 2: Analitik Bar Chart + Reminders + Quick Unit List */}
      <div className="row g-3 mb-4">
        <div className="col-12 col-lg-5">
          <div className="donezo-card p-4 h-100 d-flex flex-column justify-content-between">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h6 className="fw-bold text-dark mb-0">Analitik Kehadiran</h6>
              <span className="badge bg-light text-muted border rounded-pill px-2.5 py-1" style={{ fontSize: '11px' }}>Minggu Ini</span>
            </div>
            <div className="d-flex align-items-end justify-content-between gap-2 px-1" style={{ height: '165px' }}>
              {weeklyBars.map((bar, i) => (
                <div key={i} className="d-flex flex-column align-items-center flex-fill h-100 justify-content-end gap-2">
                  {bar.label && (
                    <span className="badge rounded-pill bg-success-subtle text-success border border-success-subtle" style={{ fontSize: '10px' }}>
                      {bar.label}
                    </span>
                  )}
                  <div
                    className={`w-100 rounded-pill ${bar.type === 'striped' ? 'donezo-striped-bar' : ''}`}
                    style={{
                      maxWidth: '38px',
                      height: `${bar.pct}%`,
                      backgroundColor:
                        bar.type === 'dark' ? '#14532d' : bar.type === 'solid' ? '#1f7a4c' : bar.type === 'mint' ? '#5cb88a' : undefined,
                    }}
                  />
                  <span className="text-muted fw-semibold" style={{ fontSize: '11px' }}>{bar.day}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="col-12 col-md-6 col-lg-3">
          <div className="donezo-card p-4 h-100 d-flex flex-column justify-content-between">
            <div>
              <h6 className="fw-bold text-dark mb-3">Pengingat</h6>
              <div className="fw-bold text-dark mb-1" style={{ fontSize: '17px', lineHeight: '1.3' }}>
                Presensi Masuk Pagi
              </div>
              <div className="text-muted small mb-3">
                Waktu: 06.30 - 07.00 WIB
              </div>
            </div>
            <button
              type="button"
              onClick={() => onOpenScanner('IN')}
              className="donezo-btn-emerald w-100 py-2.5 small d-flex align-items-center justify-content-center gap-2"
            >
              <Video className="w-4 h-4" />
              <span>Mulai Scan Wajah</span>
            </button>
          </div>
        </div>

        <div className="col-12 col-md-6 col-lg-4">
          <div className="donezo-card p-4 h-100">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h6 className="fw-bold text-dark mb-0">Menu Cepat</h6>
            </div>
            <div className="d-flex flex-column gap-2.5">
              {[
                { label: 'Master Data Siswa', sub: `${totalSiswa} siswa terdaftar`, icon: GraduationCap, bg: '#e0f2fe', color: '#0369a1', action: () => onNavigateTab('students') },
                { label: 'Master Dewan Guru', sub: `${totalGuru} guru resmi`, icon: Briefcase, bg: '#dcfce7', color: '#15803d', action: () => onNavigateTab('teachers') },
                { label: 'Rekam Video Wajah', sub: '5 pose otomatis', icon: Video, bg: '#fef3c7', color: '#b45309', action: onOpenEnrollment },
                { label: 'Hak Akses & RBAC', sub: '4 peran terverifikasi', icon: ShieldCheck, bg: '#ede9fe', color: '#6d28d9', action: () => onNavigateTab('rbac_matrix') },
              ].map((item, i) => (
                <div
                  key={i}
                  onClick={item.action}
                  className="d-flex align-items-center gap-2.5 cursor-pointer rounded-3 p-1 hover:bg-light transition"
                >
                  <div className="rounded-3 d-flex align-items-center justify-content-center flex-shrink-0" style={{ width: '34px', height: '34px', backgroundColor: item.bg, color: item.color }}>
                    <item.icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="fw-bold text-dark text-truncate" style={{ fontSize: '13px', lineHeight: '1.2' }}>{item.label}</div>
                    <div className="text-muted" style={{ fontSize: '11px' }}>{item.sub}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Row 3: Presensi Terkini + Semi-Circle Gauge + Live Time Tracker */}
      <div className="row g-3 mb-4">
        <div className="col-12 col-lg-5">
          <div className="donezo-card p-4 h-100">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h6 className="fw-bold text-dark mb-0">Presensi Terkini</h6>
            </div>
            <div className="d-flex flex-column gap-2.5">
              {attendanceRecords.slice(0, 4).map((rec) => {
                const ket = getRecordKeterangan(rec);
                const badgeCls =
                  ket === 'TEPAT_WAKTU' ? 'bg-success-subtle text-success' :
                  ket === 'TERLAMBAT' ? 'bg-warning-subtle text-warning-emphasis' :
                  ket === 'PULANG' ? 'bg-primary-subtle text-primary' : 'bg-danger-subtle text-danger';
                return (
                  <div key={rec.id} className="d-flex align-items-center justify-content-between gap-2">
                    <div className="d-flex align-items-center gap-2.5 min-w-0">
                      <div
                        className="rounded-circle d-flex align-items-center justify-content-center text-white fw-bold flex-shrink-0"
                        style={{ width: '36px', height: '36px', fontSize: '13px', backgroundColor: rec.role === 'GURU' ? '#15803d' : '#14532d' }}
                      >
                        {rec.nama.charAt(0)}
                      </div>
                      <div className="min-w-0">
                        <div className="fw-bold text-dark text-truncate" style={{ fontSize: '13px', lineHeight: '1.2' }}>{rec.nama}</div>
                        <div className="text-muted text-truncate" style={{ fontSize: '11px' }}>{rec.nama_kelas || 'Kelas VII'} &bull; {rec.jam}</div>
                      </div>
                    </div>
                    <span className={`badge rounded-pill px-2.5 py-1 flex-shrink-0 ${badgeCls}`} style={{ fontSize: '10px' }}>
                      {ket === 'TEPAT_WAKTU' ? 'Tepat Waktu' : ket === 'TERLAMBAT' ? 'Terlambat' : ket === 'PULANG' ? 'Pulang' : 'Alpa'}
                    </span>
                  </div>
                );
              })}
              {attendanceRecords.length === 0 && (
                <div className="text-center text-muted small py-3">Belum ada presensi masuk.</div>
              )}
            </div>
          </div>
        </div>

        <div className="col-12 col-md-6 col-lg-4">
          <div className="donezo-card p-4 h-100 d-flex flex-column justify-content-between">
            <h6 className="fw-bold text-dark mb-1">Progres Kehadiran</h6>
            <div className="position-relative d-flex flex-column align-items-center justify-content-center my-2">
              <svg viewBox="0 0 200 115" width="100%" style={{ maxWidth: '210px' }}>
                <defs>
                  <pattern id="donezoHatch" width="6" height="6" patternTransform="rotate(45 0 0)" patternUnits="userSpaceOnUse">
                    <line x1="0" y1="0" x2="0" y2="6" stroke="#cbd5e1" strokeWidth="2.5" />
                  </pattern>
                </defs>
                <path d="M 20 100 A 80 80 0 0 1 180 100" fill="none" stroke="url(#donezoHatch)" strokeWidth="22" strokeLinecap="round" />
                <path d="M 20 100 A 80 80 0 0 1 180 100" fill="none" stroke="#14532d" strokeWidth="22" strokeLinecap="round" strokeDasharray={`${arcTepat} ${arcTotal}`} />
                <path d="M 20 100 A 80 80 0 0 1 180 100" fill="none" stroke="#2f9e66" strokeWidth="22" strokeLinecap="round" strokeDasharray={`${arcTerlambat} ${arcTotal}`} strokeDashoffset={-arcTepat} />
              </svg>
              <div className="position-absolute text-center" style={{ bottom: '6px' }}>
                <div className="fw-bold text-dark" style={{ fontSize: '32px', lineHeight: '1' }}>{pctHadir}%</div>
                <div className="text-muted" style={{ fontSize: '11px' }}>Tingkat Kehadiran</div>
              </div>
            </div>
            <div className="d-flex justify-content-center gap-3 flex-wrap mt-1" style={{ fontSize: '11px' }}>
              <span className="d-flex align-items-center gap-1 text-muted"><span className="rounded-circle" style={{ width: '8px', height: '8px', backgroundColor: '#14532d' }}></span>Tepat Waktu</span>
              <span className="d-flex align-items-center gap-1 text-muted"><span className="rounded-circle" style={{ width: '8px', height: '8px', backgroundColor: '#2f9e66' }}></span>Terlambat</span>
              <span className="d-flex align-items-center gap-1 text-muted"><span className="rounded-circle donezo-striped-bar border" style={{ width: '8px', height: '8px' }}></span>Tidak Hadir</span>
            </div>
          </div>
        </div>

        <div className="col-12 col-md-6 col-lg-3">
          <div className="donezo-tracker-card p-4 h-100 d-flex flex-column justify-content-between">
            <svg className="position-absolute top-0 end-0 opacity-25 pointer-events-none" width="160" height="160" viewBox="0 0 140 140" fill="none">
              <circle cx="110" cy="30" r="70" stroke="#86EFAC" strokeWidth="1.2" />
              <circle cx="110" cy="30" r="50" stroke="#86EFAC" strokeWidth="1.2" />
              <circle cx="110" cy="30" r="30" stroke="#86EFAC" strokeWidth="1.2" />
            </svg>
            <div className="position-relative">
              <div className="text-white-50 fw-semibold small mb-2">Waktu Presensi</div>
              <div className="fw-bold font-monospace text-white" style={{ fontSize: '28px', letterSpacing: '0.02em' }}>
                {liveTimeStr}
              </div>
              <div className="text-white-50 mt-1" style={{ fontSize: '11px' }}>
                Sudah pulang: {countPulang} orang
              </div>
            </div>
            <div className="position-relative d-flex align-items-center gap-2 mt-3">
              <button
                type="button"
                onClick={() => onOpenScanner('IN')}
                title="Scan Masuk"
                className="btn btn-light rounded-circle d-inline-flex align-items-center justify-content-center"
                style={{ width: '38px', height: '38px' }}
              >
                <Play className="w-4 h-4 text-dark" />
              </button>
              <button
                type="button"
                onClick={() => onOpenScanner('OUT')}
                title="Scan Pulang"
                className="btn btn-danger rounded-circle d-inline-flex align-items-center justify-content-center"
                style={{ width: '38px', height: '38px' }}
              >
                <Pause className="w-4 h-4 text-white" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* =============================================================
          TABEL DATA PRESENSI DI ADMIN (LENGKAP DENGAN HAPUS & KETERANGAN)
          ============================================================= */}
      <div className="donezo-card overflow-hidden mb-4">
        <div className="card-header bg-white border-bottom p-4">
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
