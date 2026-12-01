import React, { useState, useEffect } from 'react';
import { 
  Users, CheckCircle2, Clock, AlertCircle, FileText, 
  Printer, Download, ScanFace, Search, Filter, 
  Edit3, ShieldCheck, Check, X, Eye, Camera, BookOpen,
  Calendar, AlertTriangle, ArrowRight, UserCheck, Sparkles,
  LogOut, CheckCheck, School, ChevronRight, Plus, Phone, Inbox,
  Award, User, Zap
} from 'lucide-react';
import { 
  DAFTAR_MAPEL, DAFTAR_GURU, DAFTAR_KELAS, JADWAL_PELAJARAN, 
  SISWA_SMP_MAARIF, ScheduleSlot, TeacherItem, StudentItem 
} from '../data/maarifScheduleData';

// Record presensi siswa
interface StudentAttendanceRecord {
  id: string;
  nisn: string;
  nama: string;
  gender: 'L' | 'P';
  kelas: string;
  statusMasuk: 'TEPAT_WAKTU' | 'TERLAMBAT' | 'BELUM_MASUK';
  jamMasuk: string;
  confidenceMasuk: number;
  statusPulang: 'SUDAH_PULANG' | 'BELUM_PULANG';
  jamPulang: string;
  confidencePulang: number;
  statusAkhir: 'LENGKAP' | 'HADIR_DI_KELAS' | 'TERLAMBAT' | 'IZIN' | 'SAKIT' | 'ALPA';
  isManual: boolean;
  notes?: string;
}

// Record permohonan izin siswa
export interface TeacherLeaveItem {
  id: string;
  studentId: string;
  studentName: string;
  nisn: string;
  kelas: 'VII' | 'VIII' | 'IX A' | 'IX B';
  parentName: string;
  parentPhone: string;
  kategori: 'SAKIT' | 'IZIN' | 'DISPENSASI';
  tglMulai: string;
  tglSelesai: string;
  alasan: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  tanggalPengajuan: string;
  catatanGuru?: string;
}

// Record presensi guru pengajar
export interface TeacherAttendanceRecord {
  id: number;
  nip: string;
  nama: string;
  jabatan?: string;
  mapelUtama: string[];
  statusMasuk: 'HADIR_TEPAT' | 'TERLAMBAT' | 'BELUM_MASUK';
  jamMasuk: string;
  statusPulang: 'SUDAH_PULANG' | 'BELUM_PULANG';
  jamPulang: string;
  statusKehadiran: 'HADIR_LENGKAP' | 'DI_SEKOLAH' | 'TERLAMBAT' | 'IZIN_DINAS' | 'SAKIT' | 'BELUM_HADIR';
  confidenceScore: number;
  metode: 'FACE_RECOGNITION' | 'MANDIRI' | 'MANUAL';
  catatan?: string;
}

interface TeacherDashboardProps {
  currentUser: any;
  onOpenScanner: (direction: 'IN' | 'OUT', targetStudent?: any) => void;
  lastAttendanceEvent?: any;
  onNavigateToSchedule?: () => void;
}

export default function TeacherDashboard({
  currentUser,
  onOpenScanner,
  lastAttendanceEvent,
  onNavigateToSchedule,
}: TeacherDashboardProps) {
  // Tab Navigasi Utama:
  // 'guru'     = Presensi Dewan Guru (Absen Guru Masuk/Pulang & Rekap 17 Guru)
  // 'presensi' = Presensi Siswa di Kelas (Absen Wajah Masuk/Pulang Siswa & Jadwal)
  // 'izin'     = Persetujuan & Manajemen Izin Siswa dari Orang Tua
  const [activeMainTab, setActiveMainTab] = useState<'guru' | 'presensi' | 'izin'>('guru');

  // Pilih Guru Aktif (default ke Guru yang login atau Guru 4: Tarwiyatul Lailah)
  const [selectedTeacherId, setSelectedTeacherId] = useState<number>(() => {
    if (currentUser?.nama) {
      const match = DAFTAR_GURU.find(g => 
        g.nama.toLowerCase().includes(currentUser.nama.toLowerCase()) ||
        currentUser.nama.toLowerCase().includes(g.nama.toLowerCase())
      );
      if (match) return match.id;
    }
    return 4;
  });

  const [selectedDay, setSelectedDay] = useState<'SENIN' | 'SELASA' | 'RABU' | 'KAMIS' | 'JUMAT' | 'SABTU'>('SENIN');
  const [selectedClass, setSelectedClass] = useState<'VII' | 'VIII' | 'IX A' | 'IX B'>('VII');
  const [selectedMapelCode, setSelectedMapelCode] = useState<string>('C'); // Bahasa Indonesia
  const [activeSlotTime, setActiveSlotTime] = useState<string>('08.10 - 09.20 WIB (Jam III-IV)');

  // Toast Notifikasi
  const [liveToast, setLiveToast] = useState<{ message: string; type: 'success' | 'info' } | null>(null);

  // -------------------------------------------------------------
  // 1. DATA PRESENSI DEWAN GURU (17 GURU RESMI SMP MA'ARIF 2)
  // -------------------------------------------------------------
  const [teachersAttendance, setTeachersAttendance] = useState<TeacherAttendanceRecord[]>(() => {
    return DAFTAR_GURU.map((g, idx) => {
      const isAlreadyIn = idx < 13;
      const isLate = idx === 11;
      const isOut = idx < 3;
      const isIzin = idx === 14;

      let statusMasuk: 'HADIR_TEPAT' | 'TERLAMBAT' | 'BELUM_MASUK' = 'BELUM_MASUK';
      let jamMasuk = '-';
      let statusPulang: 'SUDAH_PULANG' | 'BELUM_PULANG' = 'BELUM_PULANG';
      let jamPulang = '-';
      let statusKehadiran: 'HADIR_LENGKAP' | 'DI_SEKOLAH' | 'TERLAMBAT' | 'IZIN_DINAS' | 'SAKIT' | 'BELUM_HADIR' = 'BELUM_HADIR';

      if (isIzin) {
        statusKehadiran = 'IZIN_DINAS';
      } else if (isAlreadyIn) {
        statusMasuk = isLate ? 'TERLAMBAT' : 'HADIR_TEPAT';
        jamMasuk = isLate ? '07.12 WIB' : `06.${35 + (idx % 20)} WIB`;
        if (isOut) {
          statusPulang = 'SUDAH_PULANG';
          jamPulang = `14.${10 + (idx % 15)} WIB`;
          statusKehadiran = 'HADIR_LENGKAP';
        } else {
          statusKehadiran = isLate ? 'TERLAMBAT' : 'DI_SEKOLAH';
        }
      }

      return {
        id: g.id,
        nip: g.nip,
        nama: g.nama,
        jabatan: g.jabatan,
        mapelUtama: g.mapelUtama,
        statusMasuk,
        jamMasuk,
        statusPulang,
        jamPulang,
        statusKehadiran,
        confidenceScore: isAlreadyIn ? 0.98 : 0,
        metode: isAlreadyIn ? 'FACE_RECOGNITION' : 'MANDIRI',
        catatan: isIzin ? 'Izin Mengikuti Pelatihan MGMP' : undefined,
      };
    });
  });

  const [teacherSearch, setTeacherSearch] = useState('');
  const [teacherFilterStatus, setTeacherFilterStatus] = useState<string>('SEMUA');

  // Guru Pengajar yang Sedang Aktif
  const currentTeacher = DAFTAR_GURU.find(g => g.id === selectedTeacherId) || DAFTAR_GURU[3];
  const currentTeacherAttendance = teachersAttendance.find(t => t.id === selectedTeacherId) || teachersAttendance[3];

  // Handler Absen Masuk Guru (Mandiri / Face Scan)
  const handleTeacherCheckIn = (teacherId: number = selectedTeacherId) => {
    const nowTime = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WIB';
    setTeachersAttendance(prev => prev.map(t => {
      if (t.id === teacherId) {
        return {
          ...t,
          statusMasuk: 'HADIR_TEPAT',
          jamMasuk: nowTime,
          statusKehadiran: t.statusPulang === 'SUDAH_PULANG' ? 'HADIR_LENGKAP' : 'DI_SEKOLAH',
          confidenceScore: 0.988,
          metode: 'FACE_RECOGNITION',
        };
      }
      return t;
    }));

    try {
      const stored = localStorage.getItem('smartface_attendance_records');
      const records = stored ? JSON.parse(stored) : [];
      const newRec = {
        id: `att-guru-in-${teacherId}-${Date.now()}`,
        user_id: `guru-${teacherId}`,
        nomor_induk: `GURU-${String(teacherId).padStart(2, '0')}`,
        nama: currentTeacher.nama,
        role: 'GURU',
        nama_kelas: 'Dewan Guru SMP Ma\'arif 2',
        jam: nowTime,
        tanggal: new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }),
        direction: 'IN',
        status: 'HADIR',
        actionLabel: 'HADIR MASUK',
        metode: 'WAJAH',
        confidence: 0.988,
        liveness: true,
        timestamp: new Date().toISOString(),
      };
      localStorage.setItem('smartface_attendance_records', JSON.stringify([newRec, ...records]));
      window.dispatchEvent(new Event('storage'));
      window.dispatchEvent(new CustomEvent('smartface_new_attendance', { detail: newRec }));
    } catch {}

    setLiveToast({
      message: `Presensi Masuk Guru: ${currentTeacher.nama} berhasil dicatat (${nowTime})!`,
      type: 'success',
    });
    setTimeout(() => setLiveToast(null), 3500);
  };

  // Handler Absen Pulang Guru
  const handleTeacherCheckOut = (teacherId: number = selectedTeacherId) => {
    const nowTime = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WIB';
    setTeachersAttendance(prev => prev.map(t => {
      if (t.id === teacherId) {
        return {
          ...t,
          statusPulang: 'SUDAH_PULANG',
          jamPulang: nowTime,
          statusKehadiran: 'HADIR_LENGKAP',
          confidenceScore: 0.992,
        };
      }
      return t;
    }));

    try {
      const stored = localStorage.getItem('smartface_attendance_records');
      const records = stored ? JSON.parse(stored) : [];
      const newRec = {
        id: `att-guru-out-${teacherId}-${Date.now()}`,
        user_id: `guru-${teacherId}`,
        nomor_induk: `GURU-${String(teacherId).padStart(2, '0')}`,
        nama: currentTeacher.nama,
        role: 'GURU',
        nama_kelas: 'Dewan Guru SMP Ma\'arif 2',
        jam: nowTime,
        tanggal: new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }),
        direction: 'OUT',
        status: 'HADIR',
        actionLabel: 'HADIR PULANG',
        metode: 'WAJAH',
        confidence: 0.992,
        liveness: true,
        timestamp: new Date().toISOString(),
      };
      localStorage.setItem('smartface_attendance_records', JSON.stringify([newRec, ...records]));
      window.dispatchEvent(new Event('storage'));
      window.dispatchEvent(new CustomEvent('smartface_new_attendance', { detail: newRec }));
    } catch {}

    setLiveToast({
      message: `Presensi Pulang Guru: ${currentTeacher.nama} berhasil dicatat (${nowTime})!`,
      type: 'info',
    });
    setTimeout(() => setLiveToast(null), 3500);
  };

  const totalGuru = teachersAttendance.length;
  const guruMasukCount = teachersAttendance.filter(t => t.statusMasuk !== 'BELUM_MASUK').length;
  const guruPulangCount = teachersAttendance.filter(t => t.statusPulang === 'SUDAH_PULANG').length;
  const guruIzinCount = teachersAttendance.filter(t => t.statusKehadiran === 'IZIN_DINAS' || t.statusKehadiran === 'SAKIT').length;
  const guruBelumCount = teachersAttendance.filter(t => t.statusMasuk === 'BELUM_MASUK' && t.statusKehadiran !== 'IZIN_DINAS').length;

  const filteredTeachers = teachersAttendance.filter(t => {
    const matchSearch = t.nama.toLowerCase().includes(teacherSearch.toLowerCase());
    if (!matchSearch) return false;
    if (teacherFilterStatus === 'MASUK') return t.statusMasuk !== 'BELUM_MASUK';
    if (teacherFilterStatus === 'PULANG') return t.statusPulang === 'SUDAH_PULANG';
    if (teacherFilterStatus === 'IZIN') return t.statusKehadiran === 'IZIN_DINAS' || t.statusKehadiran === 'SAKIT';
    if (teacherFilterStatus === 'BELUM') return t.statusMasuk === 'BELUM_MASUK';
    return true;
  });

  // -------------------------------------------------------------
  // 2. DATA PRESENSI SISWA PER KELAS & AKSI OTOMATIS
  // -------------------------------------------------------------
  const [students, setStudents] = useState<StudentAttendanceRecord[]>([]);

  // Log Aksi Presensi Otomatis Terkini
  const [recentStudentScans, setRecentStudentScans] = useState<{
    id: string;
    nama: string;
    kelas: string;
    direction: 'IN' | 'OUT';
    time: string;
    confidence: number;
  }[]>([
    {
      id: 'rec-1',
      nama: 'Ahmad Dani Pratama',
      kelas: 'VII',
      direction: 'IN',
      time: '06.58 WIB',
      confidence: 0.96,
    },
    {
      id: 'rec-2',
      nama: 'Bunga Citra Lestari',
      kelas: 'VII',
      direction: 'IN',
      time: '07.01 WIB',
      confidence: 0.98,
    },
    {
      id: 'rec-3',
      nama: 'Dimas Aditya Saputra',
      kelas: 'VII',
      direction: 'IN',
      time: '07.03 WIB',
      confidence: 0.94,
    },
  ]);

  // Saat kelas berganti, muat daftar siswa kelas tersebut
  useEffect(() => {
    const rawList = SISWA_SMP_MAARIF[selectedClass] || SISWA_SMP_MAARIF['VII'];
    const initialRecords: StudentAttendanceRecord[] = rawList.map((s, idx) => {
      const isAlreadyIn = idx < Math.ceil(rawList.length * 0.7);
      const isLate = idx === 2;
      const isOut = idx < 2;

      return {
        id: s.id,
        nisn: s.nisn,
        nama: s.nama,
        gender: s.gender,
        kelas: s.kelas,
        statusMasuk: isAlreadyIn ? (isLate ? 'TERLAMBAT' : 'TEPAT_WAKTU') : 'BELUM_MASUK',
        jamMasuk: isAlreadyIn ? (isLate ? '07.22 WIB' : '06.48 WIB') : '-',
        confidenceMasuk: isAlreadyIn ? 0.94 : 0,
        statusPulang: isOut ? 'SUDAH_PULANG' : 'BELUM_PULANG',
        jamPulang: isOut ? '11.50 WIB' : '-',
        confidencePulang: isOut ? 0.96 : 0,
        statusAkhir: isOut ? 'LENGKAP' : (isAlreadyIn ? (isLate ? 'TERLAMBAT' : 'HADIR_DI_KELAS') : 'ALPA'),
        isManual: false,
      };
    });

    setStudents(initialRecords);
  }, [selectedClass]);

  // Pantau event scanner biometrik dari modal
  useEffect(() => {
    if (!lastAttendanceEvent || !lastAttendanceEvent.student) return;

    const studentInfo = lastAttendanceEvent.student;
    const direction = lastAttendanceEvent.direction || 'IN';
    const conf = lastAttendanceEvent.confidence || 0.95;
    const nowTime = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WIB';

    // Cek apakah event ini untuk guru yang sedang login
    if (studentInfo.nomor_induk === currentTeacher.nip || studentInfo.nama === currentTeacher.nama) {
      if (direction === 'IN') {
        handleTeacherCheckIn(currentTeacher.id);
      } else {
        handleTeacherCheckOut(currentTeacher.id);
      }
      return;
    }

    // Jika untuk siswa
    setStudents(prev => prev.map(s => {
      if (s.nisn === studentInfo.nomor_induk || s.id === studentInfo.id) {
        if (direction === 'IN') {
          return {
            ...s,
            statusMasuk: 'TEPAT_WAKTU',
            jamMasuk: nowTime,
            confidenceMasuk: conf,
            statusAkhir: s.statusPulang === 'SUDAH_PULANG' ? 'LENGKAP' : 'HADIR_DI_KELAS',
          };
        } else {
          return {
            ...s,
            statusPulang: 'SUDAH_PULANG',
            jamPulang: nowTime,
            confidencePulang: conf,
            statusAkhir: s.statusMasuk !== 'BELUM_MASUK' ? 'LENGKAP' : 'HADIR_DI_KELAS',
          };
        }
      }
      return s;
    }));

    setRecentStudentScans(prev => [
      {
        id: `scan-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        nama: studentInfo.nama,
        kelas: studentInfo.nama_kelas || selectedClass,
        direction: direction,
        time: nowTime,
        confidence: conf,
      },
      ...prev.slice(0, 8),
    ]);

    setLiveToast({
      message: `${studentInfo.nama} berhasil absen ${direction === 'IN' ? 'MASUK' : 'PULANG'} via Pemindai Wajah!`,
      type: 'success',
    });

    const timer = setTimeout(() => setLiveToast(null), 4000);
    return () => clearTimeout(timer);
  }, [lastAttendanceEvent]);

  // Handler jadwal
  const teacherTodaySlots = JADWAL_PELAJARAN.filter(
    s => s.teacherId === selectedTeacherId && s.hari === selectedDay
  );

  const handleSelectSlot = (slot: ScheduleSlot) => {
    setSelectedClass(slot.kelas);
    setSelectedMapelCode(slot.mapelCode);
    setActiveSlotTime(`${slot.waktu} WIB (Jam ${slot.jamKe})`);
  };

  // -------------------------------------------------------------
  // 3. DATA FITUR PERSETUJUAN & MANAJEMEN IZIN SISWA
  // -------------------------------------------------------------
  const [leaveRequests, setLeaveRequests] = useState<TeacherLeaveItem[]>([
    {
      id: 'req-01',
      studentId: 's-01',
      studentName: 'Ahmad Rizky Pratama',
      nisn: '0061234561',
      kelas: 'IX A',
      parentName: 'Bapak Pratama (Ayah)',
      parentPhone: '0812-3456-7891',
      kategori: 'SAKIT',
      tglMulai: '17 Nov 2026',
      tglSelesai: '18 Nov 2026',
      alasan: 'Demam tinggi dan pilek berat, surat istirahat dokter terlampir.',
      status: 'PENDING',
      tanggalPengajuan: '17 Nov 2026, 06:15 WIB',
    },
    {
      id: 'req-02',
      studentId: 's-03',
      studentName: 'Budi Santoso',
      nisn: '0061234563',
      kelas: 'VII',
      parentName: 'Ibu Ratna (Ibu)',
      parentPhone: '0812-9876-5432',
      kategori: 'IZIN',
      tglMulai: '17 Nov 2026',
      tglSelesai: '17 Nov 2026',
      alasan: 'Menghadiri walimatul ursy keluarga kandung di Bangkalan Madura.',
      status: 'PENDING',
      tanggalPengajuan: '17 Nov 2026, 06:40 WIB',
    },
    {
      id: 'req-03',
      studentId: 's-02',
      studentName: 'Siti Nurhaliza',
      nisn: '0061234562',
      kelas: 'VIII',
      parentName: 'Bapak Mansyur (Ayah)',
      parentPhone: '0813-1122-3344',
      kategori: 'DISPENSASI',
      tglMulai: '16 Nov 2026',
      tglSelesai: '17 Nov 2026',
      alasan: 'Mengikuti pembinaan Olimpiade Sains Nasional (OSN) tingkat Kabupaten Pamekasan.',
      status: 'APPROVED',
      tanggalPengajuan: '15 Nov 2026, 14:00 WIB',
      catatanGuru: 'Disetujui untuk perwakilan sekolah.'
    },
    {
      id: 'req-04',
      studentId: 's-08',
      studentName: 'Nurul Hidayah',
      nisn: '0061234568',
      kelas: 'IX B',
      parentName: 'Ibu Fatimah (Ibu)',
      parentPhone: '0852-3344-5566',
      kategori: 'SAKIT',
      tglMulai: '17 Nov 2026',
      tglSelesai: '17 Nov 2026',
      alasan: 'Sakit gigi dan periksa ke Puskesmas.',
      status: 'PENDING',
      tanggalPengajuan: '17 Nov 2026, 07:05 WIB',
    }
  ]);

  const [leaveFilterStatus, setLeaveFilterStatus] = useState<'SEMUA' | 'PENDING' | 'APPROVED' | 'REJECTED'>('SEMUA');
  const [leaveFilterClass, setLeaveFilterClass] = useState<string>('SEMUA');
  const [leaveSearch, setLeaveSearch] = useState('');

  // Modal Catat Izin Manual Guru
  const [isCreateLeaveModalOpen, setIsCreateLeaveModalOpen] = useState(false);
  const [newLeaveClass, setNewLeaveClass] = useState<'VII' | 'VIII' | 'IX A' | 'IX B'>('VII');
  const [newLeaveStudentId, setNewLeaveStudentId] = useState('');
  const [newLeaveCategory, setNewLeaveCategory] = useState<'SAKIT' | 'IZIN' | 'DISPENSASI'>('SAKIT');
  const [newLeaveStartDate, setNewLeaveStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [newLeaveEndDate, setNewLeaveEndDate] = useState(new Date().toISOString().split('T')[0]);
  const [newLeaveReason, setNewLeaveReason] = useState('');
  const [newLeaveSource, setNewLeaveSource] = useState('Ditelepon oleh Orang Tua');

  const handleApproveLeave = (leaveId: string) => {
    setLeaveRequests(prev => prev.map(req => {
      if (req.id === leaveId) {
        setStudents(stdPrev => stdPrev.map(s => {
          if (s.nisn === req.nisn || s.nama.toLowerCase() === req.studentName.toLowerCase()) {
            return {
              ...s,
              statusAkhir: req.kategori === 'SAKIT' ? 'SAKIT' : 'IZIN',
              isManual: true,
              notes: `Izin disetujui: ${req.alasan}`,
            };
          }
          return s;
        }));

        return {
          ...req,
          status: 'APPROVED',
          catatanGuru: `Disetujui oleh ${currentTeacher.nama} (${new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB)`,
        };
      }
      return req;
    }));

    setLiveToast({
      message: `Permohonan izin siswa telah disetujui! Kehadiran kelas otomatis diperbarui.`,
      type: 'success',
    });
    setTimeout(() => setLiveToast(null), 3500);
  };

  const handleRejectLeave = (leaveId: string) => {
    setLeaveRequests(prev => prev.map(req => {
      if (req.id === leaveId) {
        return {
          ...req,
          status: 'REJECTED',
          catatanGuru: `Ditolak oleh ${currentTeacher.nama}`,
        };
      }
      return req;
    }));

    setLiveToast({
      message: `Permohonan izin ditolak.`,
      type: 'info',
    });
    setTimeout(() => setLiveToast(null), 3000);
  };

  const handleCreateLeaveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const studentList = SISWA_SMP_MAARIF[newLeaveClass] || [];
    const selectedStd = studentList.find(s => s.id === newLeaveStudentId) || studentList[0];
    if (!selectedStd) {
      alert('Pilih siswa terlebih dahulu.');
      return;
    }

    const newReq: TeacherLeaveItem = {
      id: `req-${Date.now()}`,
      studentId: selectedStd.id,
      studentName: selectedStd.nama,
      nisn: selectedStd.nisn,
      kelas: newLeaveClass,
      parentName: `Orang Tua (${newLeaveSource})`,
      parentPhone: '-',
      kategori: newLeaveCategory,
      tglMulai: newLeaveStartDate,
      tglSelesai: newLeaveEndDate,
      alasan: `${newLeaveReason} [Dicatat langsung oleh Guru: ${currentTeacher.nama}]`,
      status: 'APPROVED',
      tanggalPengajuan: `${new Date().toLocaleDateString('id-ID')}, ${new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB`,
      catatanGuru: `Dicatat manual & disetujui oleh ${currentTeacher.nama}`,
    };

    setLeaveRequests(prev => [newReq, ...prev]);

    if (selectedClass === newLeaveClass) {
      setStudents(prev => prev.map(s => {
        if (s.id === selectedStd.id || s.nisn === selectedStd.nisn) {
          return {
            ...s,
            statusAkhir: newLeaveCategory === 'SAKIT' ? 'SAKIT' : 'IZIN',
            isManual: true,
            notes: `Izin dicatat: ${newLeaveReason}`,
          };
        }
        return s;
      }));
    }

    setLiveToast({
      message: `Izin siswa ${selectedStd.nama} (${newLeaveClass}) berhasil dicatat & disetujui!`,
      type: 'success',
    });
    setTimeout(() => setLiveToast(null), 3500);

    setIsCreateLeaveModalOpen(false);
    setNewLeaveReason('');
  };

  // Statistik Izin Siswa
  const pendingLeaveCount = leaveRequests.filter(r => r.status === 'PENDING').length;
  const approvedLeaveCount = leaveRequests.filter(r => r.status === 'APPROVED').length;
  const rejectedLeaveCount = leaveRequests.filter(r => r.status === 'REJECTED').length;

  const filteredLeaveRequests = leaveRequests.filter(req => {
    if (leaveFilterStatus !== 'SEMUA' && req.status !== leaveFilterStatus) return false;
    if (leaveFilterClass !== 'SEMUA' && req.kelas !== leaveFilterClass) return false;
    if (leaveSearch) {
      const q = leaveSearch.toLowerCase();
      const matchName = req.studentName.toLowerCase().includes(q);
      const matchNisn = req.nisn.includes(q);
      const matchParent = req.parentName.toLowerCase().includes(q);
      const matchReason = req.alasan.toLowerCase().includes(q);
      if (!matchName && !matchNisn && !matchParent && !matchReason) return false;
    }
    return true;
  });

  // Metrik Siswa Kelas Aktif
  const totalSiswa = students.length;
  const sudahMasukCount = students.filter(s => s.statusMasuk !== 'BELUM_MASUK').length;
  const sudahPulangCount = students.filter(s => s.statusPulang === 'SUDAH_PULANG').length;

  const currentMapel = DAFTAR_MAPEL[selectedMapelCode] || DAFTAR_MAPEL['C'];

  return (
    <div className="container-fluid px-0">
      {/* Toast Notifikasi Bootstrap */}
      {liveToast && (
        <div className="position-fixed top-0 end-0 p-3" style={{ zIndex: 1080 }}>
          <div className={`alert ${liveToast.type === 'success' ? 'alert-success' : 'alert-primary'} alert-dismissible shadow-sm d-flex align-items-center gap-2 mb-0`} role="alert">
            <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
            <div className="small fw-semibold">{liveToast.message}</div>
            <button type="button" className="btn-close" onClick={() => setLiveToast(null)} aria-label="Close"></button>
          </div>
        </div>
      )}

      {/* Header Guru Pengajar (Card Bootstrap) */}
      <div className="card shadow-sm border bg-white mb-4">
        <div className="card-body p-4">
          <div className="row align-items-center g-3">
            <div className="col-12 col-lg-8">
              <div className="d-flex flex-wrap align-items-center gap-2 mb-2">
                <span className="badge bg-primary">SMP MA'ARIF 2 PAMEKASAN</span>
                <span className="badge bg-secondary">TP 2026-2027 • Kurikulum Merdeka</span>
              </div>
              <h4 className="fw-bold text-dark mb-1">
                Selamat Bertugas, {currentTeacher.nama}
              </h4>
              <p className="text-muted small mb-0">
                {currentTeacher.jabatan ? `${currentTeacher.jabatan} • ` : ''}Guru Mata Pelajaran SMP Ma'arif 2 Pamekasan
              </p>
            </div>

            <div className="col-12 col-lg-4">
              <div className="card bg-light border-0 p-3">
                <label className="form-label small fw-bold text-muted text-uppercase mb-1">
                  Ganti Profil Guru (1-17):
                </label>
                <select
                  value={selectedTeacherId}
                  onChange={(e) => {
                    const newId = Number(e.target.value);
                    setSelectedTeacherId(newId);
                    const g = DAFTAR_GURU.find(item => item.id === newId);
                    if (g && g.mapelUtama.length > 0) {
                      setSelectedMapelCode(g.mapelUtama[0]);
                    }
                  }}
                  className="form-select form-select-sm"
                >
                  {DAFTAR_GURU.map(g => (
                    <option key={g.id} value={g.id}>
                      {g.id}. {g.nama} {g.jabatan ? `(${g.jabatan})` : ''}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 3 SUB-TABS UTAMA GURU */}
      <div className="card shadow-sm border bg-white mb-4">
        <div className="card-body p-2 d-flex flex-wrap align-items-center justify-content-between gap-2">
          <div className="d-flex flex-wrap gap-2">
            {/* Tab 1: Presensi Guru */}
            <button
              type="button"
              onClick={() => setActiveMainTab('guru')}
              className={`btn btn-sm d-flex align-items-center gap-2 ${
                activeMainTab === 'guru' ? 'btn-primary fw-bold' : 'btn-outline-secondary'
              }`}
            >
              <UserCheck className="w-4 h-4" />
              <span>Presensi Guru Pengajar</span>
              <span className={`badge ${activeMainTab === 'guru' ? 'bg-white text-primary' : 'bg-secondary'}`}>
                {guruMasukCount}/{totalGuru}
              </span>
            </button>

            {/* Tab 2: Presensi Siswa */}
            <button
              type="button"
              onClick={() => setActiveMainTab('presensi')}
              className={`btn btn-sm d-flex align-items-center gap-2 ${
                activeMainTab === 'presensi' ? 'btn-primary fw-bold' : 'btn-outline-secondary'
              }`}
            >
              <ScanFace className="w-4 h-4" />
              <span>Presensi Siswa di Kelas</span>
            </button>

            {/* Tab 3: Izin Siswa */}
            <button
              type="button"
              onClick={() => setActiveMainTab('izin')}
              className={`btn btn-sm d-flex align-items-center gap-2 ${
                activeMainTab === 'izin' ? 'btn-primary fw-bold' : 'btn-outline-secondary'
              }`}
            >
              <FileText className="w-4 h-4" />
              <span>Persetujuan Izin Siswa</span>
              {pendingLeaveCount > 0 && (
                <span className="badge bg-warning text-dark">
                  {pendingLeaveCount} Menunggu
                </span>
              )}
            </button>
          </div>

          {activeMainTab === 'izin' && (
            <button
              type="button"
              onClick={() => {
                setNewLeaveClass(selectedClass);
                const list = SISWA_SMP_MAARIF[selectedClass] || [];
                if (list.length > 0) setNewLeaveStudentId(list[0].id);
                setIsCreateLeaveModalOpen(true);
              }}
              className="btn btn-sm btn-primary d-flex align-items-center gap-1"
            >
              <Plus className="w-4 h-4" />
              <span>+ Catat Izin Siswa Manual</span>
            </button>
          )}
        </div>
      </div>

      {/* =============================================================
          TAB 1: PRESENSI DEWAN GURU (ABSEN GURU MASUK & PULANG)
          ============================================================= */}
      {activeMainTab === 'guru' && (
        <div className="space-y-4">
          {/* Card Presensi Guru Sendiri */}
          <div className="card shadow-sm border bg-white mb-4">
            <div className="card-header bg-white border-bottom py-3 d-flex flex-wrap align-items-center justify-content-between gap-3">
              <div className="d-flex align-items-center gap-3">
                <div className="rounded-circle bg-primary text-white d-flex align-items-center justify-content-center fw-bold fs-5" style={{ width: 48, height: 48 }}>
                  {currentTeacher.nama.charAt(0)}
                </div>
                <div>
                  <div className="d-flex align-items-center gap-2">
                    <span className="badge bg-primary">Presensi Mandiri Guru</span>
                    <span className="text-muted small">Senin, 17 November 2026</span>
                  </div>
                  <h5 className="fw-bold text-dark mb-0 mt-1">{currentTeacher.nama}</h5>
                  <p className="text-muted small mb-0">{currentTeacher.jabatan ? `${currentTeacher.jabatan} • ` : ''}Dewan Guru Pengajar</p>
                </div>
              </div>

              <div className="text-lg-end">
                <span className={`badge ${
                  currentTeacherAttendance.statusKehadiran === 'HADIR_LENGKAP' ? 'bg-success' :
                  currentTeacherAttendance.statusKehadiran === 'DI_SEKOLAH' ? 'bg-primary' :
                  currentTeacherAttendance.statusKehadiran === 'TERLAMBAT' ? 'bg-warning text-dark' : 'bg-secondary'
                } p-2`}>
                  {currentTeacherAttendance.statusKehadiran === 'HADIR_LENGKAP' && 'STATUS: HADIR LENGKAP (SUDAH PULANG)'}
                  {currentTeacherAttendance.statusKehadiran === 'DI_SEKOLAH' && 'STATUS: HADIR DI SEKOLAH'}
                  {currentTeacherAttendance.statusKehadiran === 'TERLAMBAT' && 'STATUS: HADIR TERLAMBAT'}
                  {currentTeacherAttendance.statusKehadiran === 'BELUM_HADIR' && 'STATUS: BELUM ABSEN MASUK'}
                </span>
                <div className="text-muted small mt-1">Verifikasi Kehadiran: <strong>Tervalidasi</strong></div>
              </div>
            </div>

            <div className="card-body p-4">
              <div className="row g-4">
                {/* Kartu Absen Masuk Guru */}
                <div className="col-12 col-md-6">
                  <div className="card h-100 border shadow-sm">
                    <div className="card-body d-flex flex-column justify-content-between p-3">
                      <div>
                        <div className="d-flex justify-content-between align-items-center mb-2">
                          <span className="badge bg-success">Absen Masuk Guru</span>
                          <span className="text-muted small font-monospace">Batas Pagi: 07.00 WIB</span>
                        </div>
                        <h6 className="fw-bold text-dark mb-1">Presensi Jam Datang / Masuk</h6>
                        <p className="text-muted small mb-3">Catat kehadiran sebelum memulai jam pelajaran pertama di kelas.</p>
                      </div>

                      <div className="p-3 bg-light rounded-3 mb-3 d-flex justify-content-between align-items-center">
                        <span className="text-muted small fw-semibold">Jam Masuk Anda:</span>
                        <span className="text-success fw-bold font-monospace">
                          {currentTeacherAttendance.jamMasuk !== '-' ? `✅ ${currentTeacherAttendance.jamMasuk} (Tepat Waktu)` : '⏳ Belum Absen'}
                        </span>
                      </div>

                      <div className="row g-2">
                        <div className="col-6">
                          <button
                            onClick={() => onOpenScanner('IN', currentTeacher)}
                            className="btn btn-success w-100 d-flex align-items-center justify-content-center gap-1"
                          >
                            <Camera className="w-4 h-4" />
                            <span>Scan Wajah Masuk</span>
                          </button>
                        </div>
                        <div className="col-6">
                          <button
                            onClick={() => handleTeacherCheckIn(currentTeacher.id)}
                            className="btn btn-outline-success w-100 d-flex align-items-center justify-content-center gap-1"
                          >
                            <Check className="w-4 h-4" />
                            <span>Absen Masuk</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Kartu Absen Pulang Guru */}
                <div className="col-12 col-md-6">
                  <div className="card h-100 border shadow-sm">
                    <div className="card-body d-flex flex-column justify-content-between p-3">
                      <div>
                        <div className="d-flex justify-content-between align-items-center mb-2">
                          <span className="badge bg-primary">Absen Pulang Guru</span>
                          <span className="text-muted small font-monospace">Mulai: 12.00 / 14.30 WIB</span>
                        </div>
                        <h6 className="fw-bold text-dark mb-1">Presensi Jam Kepulangan</h6>
                        <p className="text-muted small mb-3">Catat kepulangan setelah seluruh sesi mengajar dan tugas piket usai.</p>
                      </div>

                      <div className="p-3 bg-light rounded-3 mb-3 d-flex justify-content-between align-items-center">
                        <span className="text-muted small fw-semibold">Jam Pulang Anda:</span>
                        <span className="text-primary fw-bold font-monospace">
                          {currentTeacherAttendance.jamPulang !== '-' ? `✅ ${currentTeacherAttendance.jamPulang} (Lengkap)` : '⏳ Belum Pulang'}
                        </span>
                      </div>

                      <div className="row g-2">
                        <div className="col-6">
                          <button
                            onClick={() => onOpenScanner('OUT', currentTeacher)}
                            className="btn btn-primary w-100 d-flex align-items-center justify-content-center gap-1"
                          >
                            <Camera className="w-4 h-4" />
                            <span>Scan Wajah Pulang</span>
                          </button>
                        </div>
                        <div className="col-6">
                          <button
                            onClick={() => handleTeacherCheckOut(currentTeacher.id)}
                            className="btn btn-outline-primary w-100 d-flex align-items-center justify-content-center gap-1"
                          >
                            <CheckCheck className="w-4 h-4" />
                            <span>Absen Pulang</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Panel Status Aksi Otomatis Presensi Guru */}
          <div className="card shadow-sm border bg-white mb-4">
            <div className="card-header bg-white border-bottom py-3 d-flex flex-wrap justify-content-between align-items-center gap-2">
              <div>
                <h6 className="fw-bold text-dark mb-0 d-flex align-items-center gap-2">
                  <Zap className="w-4 h-4 text-warning" />
                  Status Aksi Otomatis Presensi Guru
                </h6>
                <p className="text-muted small mb-0">Setiap kali tombol absen atau pemindai wajah ditekan, sistem langsung mengeksekusi kehadiran secara otomatis</p>
              </div>
              <span className="badge bg-success">
                ● Aksi Langsung Aktif
              </span>
            </div>
            <div className="card-body p-4">
              <div className="row g-3">
                <div className="col-12 col-md-6">
                  <div className="p-3 rounded-3 bg-light border d-flex align-items-center gap-3">
                    <div className="rounded-circle bg-success text-white d-flex align-items-center justify-content-center flex-shrink-0" style={{ width: 44, height: 44 }}>
                      <Check className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-muted small fw-bold text-uppercase">Aksi Masuk Guru</div>
                      <div className="fw-bold text-dark">{currentTeacherAttendance.jamMasuk !== '-' ? `Tercatat pukul ${currentTeacherAttendance.jamMasuk}` : 'Belum melakukan presensi masuk'}</div>
                      <div className="text-success small">Otomatis terverifikasi • Tepat Waktu</div>
                    </div>
                  </div>
                </div>

                <div className="col-12 col-md-6">
                  <div className="p-3 rounded-3 bg-light border d-flex align-items-center gap-3">
                    <div className="rounded-circle bg-primary text-white d-flex align-items-center justify-content-center flex-shrink-0" style={{ width: 44, height: 44 }}>
                      <CheckCheck className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-muted small fw-bold text-uppercase">Aksi Pulang Guru</div>
                      <div className="fw-bold text-dark">{currentTeacherAttendance.jamPulang !== '-' ? `Tercatat pukul ${currentTeacherAttendance.jamPulang}` : 'Belum melakukan presensi pulang'}</div>
                      <div className="text-primary small">Otomatis terverifikasi • Selesai Tugas</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =============================================================
          TAB 2: PRESENSI SISWA DI KELAS (SCAN WAJAH MASUK & PULANG SISWA)
          ============================================================= */}
      {activeMainTab === 'presensi' && (
        <div className="space-y-4">
          {/* Jadwal Mengajar Guru Hari Ini */}
          <div className="card shadow-sm border bg-white mb-4">
            <div className="card-header bg-white border-bottom py-3 d-flex flex-wrap justify-content-between align-items-center gap-3">
              <div>
                <h6 className="fw-bold text-dark mb-0 d-flex align-items-center gap-2">
                  <Calendar className="w-4 h-4 text-primary" />
                  Jadwal Mengajar {currentTeacher.nama}
                </h6>
                <p className="text-muted small mb-0">Pilih hari dan sesi pelajaran untuk membuka presensi kelas yang sedang Anda ajar</p>
              </div>

              {/* Pemilih Hari */}
              <div className="btn-group btn-group-sm" role="group">
                {(['SENIN', 'SELASA', 'RABU', 'KAMIS', 'JUMAT', 'SABTU'] as const).map(d => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setSelectedDay(d)}
                    className={`btn ${selectedDay === d ? 'btn-primary' : 'btn-outline-secondary'}`}
                  >
                    {d === 'JUMAT' ? 'JUM\'AT' : d}
                  </button>
                ))}
              </div>
            </div>

            <div className="card-body p-4">
              {teacherTodaySlots.length > 0 ? (
                <div className="row g-3">
                  {teacherTodaySlots.map((slot, idx) => {
                    const isSlotActive = selectedClass === slot.kelas && selectedMapelCode === slot.mapelCode;
                    const mapel = DAFTAR_MAPEL[slot.mapelCode];

                    return (
                      <div key={idx} className="col-12 col-md-6 col-lg-4">
                        <div
                          onClick={() => handleSelectSlot(slot)}
                          className={`card h-100 cursor-pointer ${
                            isSlotActive ? 'border-primary shadow-sm bg-primary-subtle' : 'border'
                          }`}
                          style={{ cursor: 'pointer' }}
                        >
                          <div className="card-body p-3 d-flex flex-column justify-content-between">
                            <div>
                              <div className="d-flex justify-content-between align-items-center mb-2">
                                <span className={`badge ${isSlotActive ? 'bg-primary' : 'bg-secondary'}`}>
                                  Kelas {slot.kelas}
                                </span>
                                <span className="small text-muted font-monospace fw-bold">
                                  Jam {slot.jamKe}
                                </span>
                              </div>
                              <h6 className="fw-bold text-dark mb-1">{mapel?.fullName || mapel?.name}</h6>
                              <p className="text-muted small font-monospace mb-2 d-flex align-items-center gap-1">
                                <Clock className="w-3.5 h-3.5 text-muted" />
                                {slot.waktu} WIB
                              </p>
                            </div>
                            <div className="pt-2 border-top d-flex justify-content-between align-items-center small fw-semibold text-primary">
                              <span>{isSlotActive ? '● Sesi Aktif' : 'Pilih Sesi'}</span>
                              <ChevronRight className="w-4 h-4" />
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="alert alert-light border text-center py-4 mb-0">
                  <div className="fw-bold text-dark">Tidak ada jadwal mengajar pada hari {selectedDay}</div>
                  <div className="text-muted small mt-1">Pilih hari lain atau gunakan pemilih kelas manual di bawah.</div>
                </div>
              )}
            </div>
          </div>

          {/* Terminal Presensi Wajah Siswa */}
          <div className="card shadow-sm border bg-white mb-4">
            <div className="card-header bg-white border-bottom py-3 d-flex flex-wrap justify-content-between align-items-center gap-3">
              <div>
                <div className="d-flex align-items-center gap-2 mb-1">
                  <span className="badge bg-primary">Kelas Aktif: {selectedClass}</span>
                  <span className="badge bg-secondary">Mapel: {currentMapel.name} ({currentMapel.code})</span>
                </div>
                <h5 className="fw-bold text-dark mb-0">
                  Terminal Presensi Wajah Siswa - Kelas {selectedClass}
                </h5>
                <p className="text-muted small mb-0 mt-1">
                  Waktu Sesi: {activeSlotTime} • Guru Pengajar: {currentTeacher.nama}
                </p>
              </div>

              <div className="d-flex align-items-center gap-2">
                <span className="small fw-semibold text-muted">Ganti Kelas:</span>
                <div className="btn-group btn-group-sm">
                  {DAFTAR_KELAS.map(k => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setSelectedClass(k)}
                      className={`btn ${selectedClass === k ? 'btn-primary' : 'btn-outline-secondary'}`}
                    >
                      {k}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="card-body p-4">
              <div className="row g-4">
                {/* Tombol Absen Masuk */}
                <div className="col-12 col-md-6">
                  <div className="card h-100 border shadow-sm">
                    <div className="card-body d-flex flex-column justify-content-between p-3">
                      <div>
                        <div className="d-flex justify-content-between align-items-center mb-2">
                          <span className="badge bg-success">Aksi Otomatis Masuk</span>
                          <span className="badge bg-light text-dark border">Mode Antrean Siswa</span>
                        </div>
                        <h6 className="fw-bold text-dark mb-1">Scan Wajah Absen Masuk Siswa</h6>
                        <p className="text-muted small mb-3">
                          Siswa kelas {selectedClass} berbaris di hadapan kamera laptop guru saat jam masuk. Kamera otomatis mengenali wajah & mencatat absensi tanpa tekan tombol.
                        </p>
                      </div>

                      <div className="p-3 bg-light rounded-3 mb-3 d-flex justify-content-between align-items-center">
                        <span className="text-muted small fw-semibold">Status Kehadiran Masuk:</span>
                        <span className="text-success fw-bold">
                          {sudahMasukCount} dari {totalSiswa} Siswa
                        </span>
                      </div>

                      <button
                        onClick={() => onOpenScanner('IN')}
                        className="btn btn-success btn-lg w-100 fw-bold d-flex align-items-center justify-content-center gap-2"
                      >
                        <ScanFace className="w-5 h-5" />
                        <span>Mulai Absen Masuk Siswa</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Tombol Absen Pulang */}
                <div className="col-12 col-md-6">
                  <div className="card h-100 border shadow-sm">
                    <div className="card-body d-flex flex-column justify-content-between p-3">
                      <div>
                        <div className="d-flex justify-content-between align-items-center mb-2">
                          <span className="badge bg-primary">Presensi Pulang Siswa</span>
                          <span className="badge bg-light text-dark border">Mode Antrean Siswa</span>
                        </div>
                        <h6 className="fw-bold text-dark mb-1">Scan Wajah Absen Pulang Siswa</h6>
                        <p className="text-muted small mb-3">
                          Siswa kelas {selectedClass} memindai wajah sebelum meninggalkan kelas saat sesi usai. Sistem langsung mencatat kepulangan seketika.
                        </p>
                      </div>

                      <div className="p-3 bg-light rounded-3 mb-3 d-flex justify-content-between align-items-center">
                        <span className="text-muted small fw-semibold">Status Kehadiran Pulang:</span>
                        <span className="text-primary fw-bold">
                          {sudahPulangCount} dari {totalSiswa} Siswa
                        </span>
                      </div>

                      <button
                        onClick={() => onOpenScanner('OUT')}
                        className="btn btn-primary btn-lg w-100 fw-bold d-flex align-items-center justify-content-center gap-2"
                      >
                        <Camera className="w-5 h-5" />
                        <span>Mulai Absen Pulang Siswa</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Panel Alur Kerja Otomatis */}
          <div className="card shadow-sm border bg-white mb-4">
            <div className="card-header bg-white border-bottom py-3">
              <h6 className="fw-bold text-dark mb-0 d-flex align-items-center gap-2">
                <Zap className="w-4 h-4 text-warning" />
                Presensi Wajah Langsung Otomatis (Tanpa Perlu Tekan Tombol)
              </h6>
              <p className="text-muted small mb-0 mt-1">
                Siswa cukup berbaris menghadap kamera laptop guru. Sistem SmartFace langsung mengenali wajah, memverifikasi kehadiran seketika, dan otomatis berpindah ke antrean siswa berikutnya.
              </p>
            </div>
            <div className="card-body p-4">
              <div className="row g-3">
                <div className="col-12 col-md-4">
                  <div className="p-3 bg-light rounded-3 border h-100 d-flex gap-3">
                    <div className="rounded-circle bg-success text-white d-flex align-items-center justify-content-center fw-bold flex-shrink-0" style={{ width: 36, height: 36 }}>
                      1
                    </div>
                    <div>
                      <h6 className="fw-bold text-dark mb-1 small">Siswa Menghadap Kamera</h6>
                      <p className="text-muted small mb-0">Siswa berdiri 50-80 cm di depan layar. Kotak otomatis melacak wajah dan orientasi.</p>
                    </div>
                  </div>
                </div>

                <div className="col-12 col-md-4">
                  <div className="p-3 bg-light rounded-3 border h-100 d-flex gap-3">
                    <div className="rounded-circle bg-primary text-white d-flex align-items-center justify-content-center fw-bold flex-shrink-0" style={{ width: 36, height: 36 }}>
                      2
                    </div>
                    <div>
                      <h6 className="fw-bold text-dark mb-1 small">Aksi Presensi Instan</h6>
                      <p className="text-muted small mb-0">Identitas dicocokkan otomatis &lt;1 detik. Suara bel konfirmasi berbunyi dan kehadiran tercatat.</p>
                    </div>
                  </div>
                </div>

                <div className="col-12 col-md-4">
                  <div className="p-3 bg-light rounded-3 border h-100 d-flex gap-3">
                    <div className="rounded-circle bg-warning text-dark d-flex align-items-center justify-content-center fw-bold flex-shrink-0" style={{ width: 36, height: 36 }}>
                      3
                    </div>
                    <div>
                      <h6 className="fw-bold text-dark mb-1 small">Otomatis Lanjut Antrean</h6>
                      <p className="text-muted small mb-0">Jeda 1.2 detik otomatis berpindah ke siswa berikutnya tanpa perlu menyentuh keyboard atau mouse.</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Log Aksi Presensi Terkini */}
              <div className="mt-4 pt-3 border-top">
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <span className="small fw-bold text-muted text-uppercase d-flex align-items-center gap-1">
                    <Clock className="w-4 h-4 text-primary" />
                    Log Aksi Presensi Terkini
                  </span>
                  <span className="badge bg-secondary">{recentStudentScans.length} Siswa Terdeteksi</span>
                </div>

                <div className="row g-2">
                  {recentStudentScans.map(log => (
                    <div key={log.id} className="col-12 col-md-6 col-lg-4">
                      <div className="p-2 border rounded-3 bg-white d-flex justify-content-between align-items-center">
                        <div className="d-flex align-items-center gap-2">
                          <div className={`rounded-circle text-white d-flex align-items-center justify-content-center fw-bold flex-shrink-0 small ${
                            log.direction === 'IN' ? 'bg-success' : 'bg-primary'
                          }`} style={{ width: 32, height: 32 }}>
                            {log.nama.charAt(0)}
                          </div>
                          <div>
                            <div className="fw-bold text-dark small">{log.nama}</div>
                            <div className="text-muted font-monospace" style={{ fontSize: '11px' }}>
                              Kelas {log.kelas} • {log.time}
                            </div>
                          </div>
                        </div>
                        <div className="text-end">
                          <span className={`badge ${log.direction === 'IN' ? 'bg-success' : 'bg-primary'} small`}>
                            {log.direction === 'IN' ? 'Masuk' : 'Pulang'}
                          </span>
                          <div className="text-muted font-monospace" style={{ fontSize: '10px' }}>
                            {(log.confidence * 100).toFixed(0)}%
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Tabel Presensi Siswa Kelas Terpilih */}
          <div className="card shadow-sm border bg-white mb-4">
            <div className="card-header bg-white border-bottom py-3 d-flex flex-wrap justify-content-between align-items-center gap-2">
              <div>
                <h6 className="fw-bold text-dark mb-0 d-flex align-items-center gap-2">
                  <Users className="w-4 h-4 text-primary" />
                  Daftar Presensi Siswa - Kelas {selectedClass}
                </h6>
                <p className="text-muted small mb-0">Total {totalSiswa} Siswa terdaftar pada kelas {selectedClass}</p>
              </div>
              <span className="badge bg-primary">Kelas {selectedClass}</span>
            </div>

            <div className="table-responsive">
              <table className="table table-striped table-hover align-middle mb-0">
                <thead className="table-light">
                  <tr className="small text-muted text-uppercase">
                    <th style={{ width: '50px' }}>NO</th>
                    <th>NISN</th>
                    <th>NAMA SISWA</th>
                    <th>L/P</th>
                    <th>JAM MASUK</th>
                    <th>JAM PULANG</th>
                    <th>STATUS AKHIR</th>
                    <th className="text-end pe-3">AKSI VERIFIKASI</th>
                  </tr>
                </thead>
                <tbody className="small">
                  {students.map((std, idx) => (
                    <tr key={std.id}>
                      <td className="text-muted fw-bold">{idx + 1}</td>
                      <td className="font-monospace text-muted">{std.nisn}</td>
                      <td>
                        <span className="fw-semibold text-dark">{std.nama}</span>
                        {std.notes && <div className="text-muted fst-italic" style={{ fontSize: '11px' }}>{std.notes}</div>}
                      </td>
                      <td>
                        <span className={`badge ${std.gender === 'L' ? 'bg-info text-dark' : 'bg-danger-subtle text-danger'}`}>
                          {std.gender}
                        </span>
                      </td>
                      <td>
                        {std.statusMasuk !== 'BELUM_MASUK' ? (
                          <span className="badge bg-success font-monospace">
                            {std.jamMasuk}
                          </span>
                        ) : (
                          <span className="badge bg-secondary font-monospace">-</span>
                        )}
                      </td>
                      <td>
                        {std.statusPulang === 'SUDAH_PULANG' ? (
                          <span className="badge bg-primary font-monospace">
                            {std.jamPulang}
                          </span>
                        ) : (
                          <span className="badge bg-secondary font-monospace">-</span>
                        )}
                      </td>
                      <td>
                        <span className={`badge ${
                          std.statusAkhir === 'LENGKAP' ? 'bg-success' :
                          std.statusAkhir === 'HADIR_DI_KELAS' ? 'bg-primary' :
                          std.statusAkhir === 'TERLAMBAT' ? 'bg-warning text-dark' :
                          std.statusAkhir === 'IZIN' ? 'bg-info text-dark' :
                          std.statusAkhir === 'SAKIT' ? 'bg-danger' : 'bg-secondary'
                        }`}>
                          {std.statusAkhir}
                        </span>
                      </td>
                      <td className="text-end pe-3">
                        <button
                          onClick={() => onOpenScanner('IN', std)}
                          className="btn btn-sm btn-outline-primary d-inline-flex align-items-center gap-1"
                          title={`Scan dan verifikasi wajah ${std.nama}`}
                        >
                          <Camera className="w-3.5 h-3.5" />
                          <span>Scan Wajah</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* =============================================================
          TAB 3: FITUR PERSETUJUAN & MANAJEMEN IZIN SISWA
          ============================================================= */}
      {activeMainTab === 'izin' && (
        <div className="space-y-4">
          {/* Header Izin Siswa */}
          <div className="card shadow-sm border bg-white mb-4">
            <div className="card-body p-4">
              <div className="row align-items-center g-3">
                <div className="col-12 col-md-8">
                  <div className="d-flex align-items-center gap-2 mb-2">
                    <span className="badge bg-primary">SMP MA'ARIF 2 PAMEKASAN</span>
                    <span className="badge bg-secondary">Portal Guru • Perizinan Siswa</span>
                  </div>
                  <h5 className="fw-bold text-dark mb-1 d-flex align-items-center gap-2">
                    <FileText className="w-5 h-5 text-primary" />
                    Persetujuan & Manajemen Izin Siswa
                  </h5>
                  <p className="text-muted small mb-0">
                    Verifikasi permohonan izin yang diajukan orang tua siswa secara online, atau catat langsung dispensasi jika orang tua mengonfirmasi ketidakhadiran melalui sambungan telepon/pesan WhatsApp.
                  </p>
                </div>
                <div className="col-12 col-md-4 text-md-end">
                  <button
                    onClick={() => {
                      setNewLeaveClass(selectedClass);
                      const list = SISWA_SMP_MAARIF[selectedClass] || [];
                      if (list.length > 0) setNewLeaveStudentId(list[0].id);
                      setIsCreateLeaveModalOpen(true);
                    }}
                    className="btn btn-primary d-inline-flex align-items-center gap-2"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Catat Izin Siswa Manual</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* 4 Stat Cards */}
          <div className="row g-3 mb-4">
            <div className="col-6 col-lg-3">
              <div className="card shadow-sm border bg-white h-100">
                <div className="card-body p-3">
                  <div className="text-muted small fw-bold text-uppercase">Total Permohonan</div>
                  <h3 className="fw-bold text-dark mb-0 mt-1">{leaveRequests.length}</h3>
                  <div className="text-muted small mt-1">Semua kelas (VII - IX)</div>
                </div>
              </div>
            </div>

            <div className="col-6 col-lg-3">
              <div className="card shadow-sm border bg-white border-start border-warning border-4 h-100">
                <div className="card-body p-3">
                  <div className="text-warning small fw-bold text-uppercase">Menunggu</div>
                  <h3 className="fw-bold text-dark mb-0 mt-1">{pendingLeaveCount}</h3>
                  <div className="text-warning small fw-semibold mt-1">Perlu Verifikasi Guru</div>
                </div>
              </div>
            </div>

            <div className="col-6 col-lg-3">
              <div className="card shadow-sm border bg-white border-start border-success border-4 h-100">
                <div className="card-body p-3">
                  <div className="text-success small fw-bold text-uppercase">Disetujui Guru</div>
                  <h3 className="fw-bold text-dark mb-0 mt-1">{approvedLeaveCount}</h3>
                  <div className="text-success small mt-1">Status Kehadiran: Izin/Sakit</div>
                </div>
              </div>
            </div>

            <div className="col-6 col-lg-3">
              <div className="card shadow-sm border bg-white border-start border-danger border-4 h-100">
                <div className="card-body p-3">
                  <div className="text-danger small fw-bold text-uppercase">Ditolak</div>
                  <h3 className="fw-bold text-dark mb-0 mt-1">{rejectedLeaveCount}</h3>
                  <div className="text-danger small mt-1">Tetap Dihitung Alpa</div>
                </div>
              </div>
            </div>
          </div>

          {/* Filter Bar & Tabel Permohonan Izin */}
          <div className="card shadow-sm border bg-white mb-4">
            <div className="card-header bg-white border-bottom py-3">
              <div className="row g-3 align-items-center justify-content-between">
                <div className="col-12 col-md-auto">
                  <div className="btn-group btn-group-sm">
                    <button
                      onClick={() => setLeaveFilterStatus('SEMUA')}
                      className={`btn ${leaveFilterStatus === 'SEMUA' ? 'btn-primary' : 'btn-outline-secondary'}`}
                    >
                      Semua ({leaveRequests.length})
                    </button>
                    <button
                      onClick={() => setLeaveFilterStatus('PENDING')}
                      className={`btn ${leaveFilterStatus === 'PENDING' ? 'btn-warning text-dark' : 'btn-outline-secondary'}`}
                    >
                      Menunggu ({pendingLeaveCount})
                    </button>
                    <button
                      onClick={() => setLeaveFilterStatus('APPROVED')}
                      className={`btn ${leaveFilterStatus === 'APPROVED' ? 'btn-success' : 'btn-outline-secondary'}`}
                    >
                      Disetujui ({approvedLeaveCount})
                    </button>
                    <button
                      onClick={() => setLeaveFilterStatus('REJECTED')}
                      className={`btn ${leaveFilterStatus === 'REJECTED' ? 'btn-danger' : 'btn-outline-secondary'}`}
                    >
                      Ditolak ({rejectedLeaveCount})
                    </button>
                  </div>
                </div>

                <div className="col-12 col-md-auto d-flex flex-wrap align-items-center gap-2">
                  <select
                    value={leaveFilterClass}
                    onChange={(e) => setLeaveFilterClass(e.target.value)}
                    className="form-select form-select-sm w-auto"
                  >
                    <option value="SEMUA">Semua Kelas</option>
                    <option value="VII">Kelas VII</option>
                    <option value="VIII">Kelas VIII</option>
                    <option value="IX A">Kelas IX A</option>
                    <option value="IX B">Kelas IX B</option>
                  </select>

                  <div className="input-group input-group-sm" style={{ width: '220px' }}>
                    <span className="input-group-text bg-light"><Search className="w-4 h-4 text-muted" /></span>
                    <input
                      type="text"
                      placeholder="Cari siswa, wali..."
                      value={leaveSearch}
                      onChange={(e) => setLeaveSearch(e.target.value)}
                      className="form-control"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="table-responsive">
              <table className="table table-striped table-hover align-middle mb-0">
                <thead className="table-light">
                  <tr className="small text-muted text-uppercase">
                    <th>Siswa & Kelas</th>
                    <th>Orang Tua / Pelapor</th>
                    <th>Kategori</th>
                    <th>Periode Tanggal</th>
                    <th>Alasan</th>
                    <th>Status</th>
                    <th className="text-end">Tindakan Guru</th>
                  </tr>
                </thead>
                <tbody className="small">
                  {filteredLeaveRequests.length > 0 ? (
                    filteredLeaveRequests.map((req) => (
                      <tr key={req.id}>
                        <td>
                          <div className="d-flex align-items-center gap-2">
                            <div className="rounded-circle bg-light border text-dark d-flex align-items-center justify-content-center fw-bold flex-shrink-0" style={{ width: 32, height: 32 }}>
                              {req.studentName.charAt(0)}
                            </div>
                            <div>
                              <div className="fw-bold text-dark">{req.studentName}</div>
                              <div className="text-muted font-monospace" style={{ fontSize: '11px' }}>
                                NISN: {req.nisn} • Kelas {req.kelas}
                              </div>
                            </div>
                          </div>
                        </td>

                        <td>
                          <div className="fw-semibold text-dark">{req.parentName}</div>
                          <div className="text-muted small d-flex align-items-center gap-1 font-monospace">
                            <Phone className="w-3 h-3 text-muted" />
                            {req.parentPhone}
                          </div>
                        </td>

                        <td>
                          <span className={`badge ${
                            req.kategori === 'SAKIT' ? 'bg-danger' :
                            req.kategori === 'IZIN' ? 'bg-primary' : 'bg-secondary'
                          }`}>
                            {req.kategori === 'SAKIT' && '🩺 Sakit'}
                            {req.kategori === 'IZIN' && '📝 Izin'}
                            {req.kategori === 'DISPENSASI' && '🏅 Dispensasi'}
                          </span>
                        </td>

                        <td>
                          <div className="fw-semibold text-dark">{req.tglMulai}</div>
                          <div className="text-muted small">s.d. {req.tglSelesai}</div>
                        </td>

                        <td style={{ maxWidth: '240px' }}>
                          <div className="text-dark small text-truncate" title={req.alasan}>{req.alasan}</div>
                          <div className="text-muted font-monospace" style={{ fontSize: '10px' }}>Diajukan: {req.tanggalPengajuan}</div>
                        </td>

                        <td>
                          <span className={`badge ${
                            req.status === 'APPROVED' ? 'bg-success' :
                            req.status === 'REJECTED' ? 'bg-danger' : 'bg-warning text-dark'
                          }`}>
                            {req.status === 'APPROVED' && '✅ Disetujui'}
                            {req.status === 'REJECTED' && '❌ Ditolak'}
                            {req.status === 'PENDING' && '⏳ Menunggu'}
                          </span>
                          {req.catatanGuru && (
                            <div className="text-muted fst-italic small mt-1" style={{ fontSize: '11px' }}>
                              {req.catatanGuru}
                            </div>
                          )}
                        </td>

                        <td className="text-end">
                          {req.status === 'PENDING' ? (
                            <div className="btn-group btn-group-sm">
                              <button
                                onClick={() => handleApproveLeave(req.id)}
                                className="btn btn-success d-inline-flex align-items-center gap-1"
                              >
                                <Check className="w-3.5 h-3.5" />
                                <span>Setujui</span>
                              </button>
                              <button
                                onClick={() => handleRejectLeave(req.id)}
                                className="btn btn-outline-danger d-inline-flex align-items-center gap-1"
                              >
                                <X className="w-3.5 h-3.5" />
                                <span>Tolak</span>
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() => {
                                if (req.status === 'APPROVED') {
                                  handleRejectLeave(req.id);
                                } else {
                                  handleApproveLeave(req.id);
                                }
                              }}
                              className="btn btn-sm btn-link text-decoration-none p-0"
                            >
                              {req.status === 'APPROVED' ? 'Ubah ke Tolak' : 'Setujui Ulang'}
                            </button>
                          )}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={7} className="text-center py-4 text-muted">
                        Tidak ada data permohonan izin yang sesuai filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* MODAL CATAT IZIN SISWA MANUAL OLEH GURU (Bootstrap Modal Dialog) */}
      {isCreateLeaveModalOpen && (
        <div className="modal fade show d-block" tabIndex={-1} style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content shadow border-0">
              <div className="modal-header border-bottom">
                <div className="d-flex align-items-center gap-2">
                  <FileText className="w-5 h-5 text-primary" />
                  <div>
                    <h6 className="modal-title fw-bold mb-0">Catat Izin Siswa Manual</h6>
                    <small className="text-muted">Oleh Guru: {currentTeacher.nama}</small>
                  </div>
                </div>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setIsCreateLeaveModalOpen(false)}
                  aria-label="Close"
                ></button>
              </div>

              <form onSubmit={handleCreateLeaveSubmit}>
                <div className="modal-body p-4 space-y-3">
                  {/* Pilih Kelas & Siswa */}
                  <div className="row g-2 mb-3">
                    <div className="col-6">
                      <label className="form-label small fw-bold">PILIH KELAS</label>
                      <select
                        value={newLeaveClass}
                        onChange={(e) => {
                          const k = e.target.value as any;
                          setNewLeaveClass(k);
                          const list = SISWA_SMP_MAARIF[k] || [];
                          if (list.length > 0) setNewLeaveStudentId(list[0].id);
                        }}
                        className="form-select form-select-sm"
                      >
                        <option value="VII">Kelas VII</option>
                        <option value="VIII">Kelas VIII</option>
                        <option value="IX A">Kelas IX A</option>
                        <option value="IX B">Kelas IX B</option>
                      </select>
                    </div>

                    <div className="col-6">
                      <label className="form-label small fw-bold">PILIH SISWA</label>
                      <select
                        value={newLeaveStudentId}
                        onChange={(e) => setNewLeaveStudentId(e.target.value)}
                        className="form-select form-select-sm"
                      >
                        {(SISWA_SMP_MAARIF[newLeaveClass] || []).map(s => (
                          <option key={s.id} value={s.id}>
                            {s.nama} ({s.gender === 'L' ? 'L' : 'P'})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Jenis Izin */}
                  <div className="mb-3">
                    <label className="form-label small fw-bold">JENIS IZIN</label>
                    <div className="btn-group w-100" role="group">
                      {(['SAKIT', 'IZIN', 'DISPENSASI'] as const).map(cat => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setNewLeaveCategory(cat)}
                          className={`btn btn-sm ${
                            newLeaveCategory === cat ? 'btn-primary fw-bold' : 'btn-outline-secondary'
                          }`}
                        >
                          {cat === 'SAKIT' ? '🩺 Sakit' : cat === 'IZIN' ? '📝 Izin' : '🏅 Dispensasi'}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Tanggal Mulai & Selesai */}
                  <div className="row g-2 mb-3">
                    <div className="col-6">
                      <label className="form-label small fw-bold">MULAI TANGGAL</label>
                      <input
                        type="date"
                        value={newLeaveStartDate}
                        onChange={(e) => setNewLeaveStartDate(e.target.value)}
                        className="form-control form-control-sm"
                      />
                    </div>
                    <div className="col-6">
                      <label className="form-label small fw-bold">SAMPAI TANGGAL</label>
                      <input
                        type="date"
                        value={newLeaveEndDate}
                        onChange={(e) => setNewLeaveEndDate(e.target.value)}
                        className="form-control form-control-sm"
                      />
                    </div>
                  </div>

                  {/* Sumber Laporan */}
                  <div className="mb-3">
                    <label className="form-label small fw-bold">SUMBER KONFIRMASI</label>
                    <select
                      value={newLeaveSource}
                      onChange={(e) => setNewLeaveSource(e.target.value)}
                      className="form-select form-select-sm"
                    >
                      <option value="Ditelepon oleh Orang Tua">Telepon Langsung Orang Tua</option>
                      <option value="Pesan WhatsApp Orang Tua">Pesan WhatsApp Orang Tua</option>
                      <option value="Surat Tertulis dari Rumah">Surat Tertulis Orang Tua Dititipkan</option>
                      <option value="Dispensasi Kegiatan Sekolah">Dispensasi Kegiatan Ekstrakurikuler / Lomba</option>
                    </select>
                  </div>

                  {/* Alasan */}
                  <div className="mb-2">
                    <label className="form-label small fw-bold">KETERANGAN / ALASAN</label>
                    <textarea
                      rows={2}
                      value={newLeaveReason}
                      onChange={(e) => setNewLeaveReason(e.target.value)}
                      placeholder="Misal: Sakit panas demam sejak semalam, istirahat di rumah..."
                      required
                      className="form-control form-control-sm"
                    />
                  </div>
                </div>

                <div className="modal-footer border-top">
                  <button
                    type="button"
                    onClick={() => setIsCreateLeaveModalOpen(false)}
                    className="btn btn-sm btn-secondary"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="btn btn-sm btn-primary fw-bold"
                  >
                    Simpan & Setujui Izin
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
