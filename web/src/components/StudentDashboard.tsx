import React, { useState } from 'react';
import { 
  ScanFace, Calendar, Clock, CheckCircle2, AlertCircle, 
  FileText, ShieldCheck, ChevronLeft, ChevronRight, 
  ArrowUpRight, Sparkles, MapPin, Camera
} from 'lucide-react';

interface StudentDashboardProps {
  currentUser: any;
  onOpenScanner: (direction: 'IN' | 'OUT') => void;
  onOpenLeaveModal: () => void;
}

export default function StudentDashboard({
  currentUser,
  onOpenScanner,
  onOpenLeaveModal,
}: StudentDashboardProps) {
  const [selectedMonth, setSelectedMonth] = useState('November 2026');

  // Simulasi data riwayat presensi siswa
  const [attendanceHistory] = useState([
    {
      id: 'log-1',
      tanggal: 'Senin, 17 Nov 2026',
      jamMasuk: '06:48 WIB',
      jamPulang: '14:32 WIB',
      gerbang: 'SmartFace Scanner Guru Mapel (Kelas X RPL 1)',
      status: 'TEPAT_WAKTU',
      confidence: 0.945,
    },
    {
      id: 'log-2',
      tanggal: 'Jumat, 14 Nov 2026',
      jamMasuk: '06:52 WIB',
      jamPulang: '11:45 WIB',
      gerbang: 'SmartFace Scanner Guru Mapel (Kelas X RPL 1)',
      status: 'TEPAT_WAKTU',
      confidence: 0.923,
    },
    {
      id: 'log-3',
      tanggal: 'Kamis, 13 Nov 2026',
      jamMasuk: '07:21 WIB',
      jamPulang: '14:30 WIB',
      gerbang: 'SmartFace Scanner Guru Mapel (Kelas X RPL 1)',
      status: 'TERLAMBAT',
      confidence: 0.912,
    },
    {
      id: 'log-4',
      tanggal: 'Rabu, 12 Nov 2026',
      jamMasuk: '06:40 WIB',
      jamPulang: '14:35 WIB',
      gerbang: 'SmartFace Scanner Guru Mapel (Kelas X RPL 1)',
      status: 'TEPAT_WAKTU',
      confidence: 0.961,
    },
    {
      id: 'log-5',
      tanggal: 'Selasa, 11 Nov 2026',
      jamMasuk: '-',
      jamPulang: '-',
      gerbang: 'Surat Izin Disetujui Wali Kelas',
      status: 'IZIN',
      confidence: 1.0,
    },
  ]);

  // Calendar dates representation for current month (1-30)
  const calendarDays = Array.from({ length: 30 }, (_, i) => {
    const day = i + 1;
    let status = 'HADIR';
    if ([1, 2, 8, 9, 15, 16, 22, 23, 29, 30].includes(day)) status = 'LIBUR';
    else if (day === 13) status = 'TERLAMBAT';
    else if (day === 11) status = 'IZIN';
    else if (day > 17) status = 'BELUM';
    return { day, status };
  });

  return (
    <div className="space-y-6">
      {/* Welcome & Student Hero Card */}
      <div className="bg-gradient-to-r from-blue-700 via-blue-600 to-indigo-700 rounded-3xl p-6 md:p-8 text-white shadow-xl shadow-blue-900/10 relative overflow-hidden">
        <div className="absolute right-0 top-0 bottom-0 w-80 bg-white/5 rounded-l-full blur-2xl pointer-events-none"></div>

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 md:w-20 md:h-20 rounded-2xl bg-white/20 backdrop-blur-md border border-white/30 flex items-center justify-center text-2xl font-black text-white shadow-inner">
              {currentUser?.nama ? currentUser.nama.substring(0, 2).toUpperCase() : 'AR'}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs bg-emerald-400 text-slate-950 font-extrabold px-2.5 py-0.5 rounded-full">
                  Siswa Aktif
                </span>
                <span className="text-xs text-blue-100 font-medium">
                  Biometrik Wajah: Terdaftar ✅
                </span>
              </div>
              <h2 className="text-2xl md:text-3xl font-extrabold text-white mt-1">
                Halo, {currentUser?.nama || 'Ahmad Rizky Pratama'}! 👋
              </h2>
              <p className="text-xs md:text-sm text-blue-100 font-medium mt-0.5">
                NISN: {currentUser?.nomor_induk || '0061234561'} &bull; Kelas: {currentUser?.nama_kelas || 'X RPL 1'}
              </p>
            </div>
          </div>

          {/* Today's Status Pill */}
          <div className="bg-white/10 backdrop-blur-md border border-white/20 p-4 rounded-2xl md:text-right">
            <p className="text-xs text-blue-200 font-semibold uppercase tracking-wider">
              Status Presensi Hari Ini
            </p>
            <div className="flex items-center md:justify-end gap-2 mt-1">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping"></span>
              <span className="text-lg font-black text-emerald-300">
                Hadir Tepat Waktu
              </span>
            </div>
            <p className="text-[11px] text-blue-100 mt-0.5">
              Tercatat pukul 06:48:12 WIB di kelas
            </p>
          </div>
        </div>
      </div>

      {/* Action Buttons Absen Masuk & Pulang - Bootstrap Style */}
      <div className="row g-3">
        {/* Tombol Absen Masuk */}
        <div className="col-12 col-md-6">
          <div
            onClick={() => onOpenScanner('IN')}
            className="card shadow-sm border-0 bg-primary text-white p-4 rounded-3 cursor-pointer hover:shadow transition"
          >
            <div className="d-flex align-items-center justify-content-between mb-3">
              <div className="p-3 bg-white bg-opacity-25 rounded-3">
                <ScanFace className="w-6 h-6 text-white" />
              </div>
              <span className="badge bg-light text-primary fw-bold">
                Presensi Masuk
              </span>
            </div>
            <h4 className="fw-bolder mb-1">Absen Masuk Siswa</h4>
            <p className="small text-white-50 mb-0">
              Lakukan presensi kehadiran saat jam pelajaran sekolah dimulai.
            </p>
          </div>
        </div>

        {/* Tombol Absen Pulang */}
        <div className="col-12 col-md-6">
          <div
            onClick={() => onOpenScanner('OUT')}
            className="card shadow-sm border-0 bg-success text-white p-4 rounded-3 cursor-pointer hover:shadow transition"
          >
            <div className="d-flex align-items-center justify-content-between mb-3">
              <div className="p-3 bg-white bg-opacity-25 rounded-3">
                <Camera className="w-6 h-6 text-white" />
              </div>
              <span className="badge bg-light text-success fw-bold">
                Presensi Pulang
              </span>
            </div>
            <h4 className="fw-bolder mb-1">Absen Pulang Siswa</h4>
            <p className="small text-white-50 mb-0">
              Lakukan presensi kepulangan siswa saat seluruh sesi belajar usai.
            </p>
          </div>
        </div>
      </div>

      {/* Grid: Kalender Kehadiran & Riwayat */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Kolom Kiri: Kalender Kehadiran Bulanan */}
        <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-extrabold text-slate-800 text-base flex items-center gap-2">
                <Calendar className="w-5 h-5 text-blue-600" />
                Kalender Kehadiran
              </h3>
              <p className="text-xs text-slate-500">{selectedMonth}</p>
            </div>
            <div className="flex items-center gap-1">
              <button className="p-1 rounded-lg hover:bg-slate-100 text-slate-500">
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button className="p-1 rounded-lg hover:bg-slate-100 text-slate-500">
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Grid Tanggal Kalender */}
          <div className="grid grid-cols-7 gap-1.5 text-center text-xs">
            {['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'].map((d, i) => (
              <span key={i} className="font-bold text-slate-400 py-1 text-[11px]">{d}</span>
            ))}
            {calendarDays.map(item => (
              <div
                key={item.day}
                className={`py-2 rounded-xl font-bold transition-all relative ${
                  item.status === 'HADIR'
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/60'
                    : item.status === 'TERLAMBAT'
                    ? 'bg-amber-50 text-amber-700 border border-amber-200/60'
                    : item.status === 'IZIN'
                    ? 'bg-blue-50 text-blue-700 border border-blue-200/60'
                    : item.status === 'LIBUR'
                    ? 'bg-slate-50 text-slate-300'
                    : 'bg-white text-slate-600 border border-slate-100'
                }`}
              >
                <span>{item.day}</span>
              </div>
            ))}
          </div>

          {/* Legend Warna */}
          <div className="pt-3 border-t border-slate-100 grid grid-cols-2 gap-2 text-[11px] font-medium text-slate-600">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
              <span>Tepat Waktu</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
              <span>Terlambat</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-500"></span>
              <span>Izin / Sakit</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-slate-300"></span>
              <span>Hari Libur</span>
            </div>
          </div>

          {/* Tombol Ajukan Izin Cepat */}
          <button
            onClick={onOpenLeaveModal}
            className="w-full py-3 px-4 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center justify-center gap-2 transition"
          >
            <FileText className="w-4 h-4 text-blue-600" />
            <span>Ajukan Surat Izin / Sakit</span>
          </button>
        </div>

        {/* Kolom Kanan: Riwayat Presensi Terkini */}
        <div className="lg:col-span-2 bg-white rounded-3xl border border-slate-200/80 p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-extrabold text-slate-800 text-base flex items-center gap-2">
                <Clock className="w-5 h-5 text-blue-600" />
                Riwayat Absensi Terkini
              </h3>
              <p className="text-xs text-slate-500">Catatan waktu masuk dan kepulangan otomatis kamera</p>
            </div>
          </div>

          <div className="space-y-3">
            {attendanceHistory.map(item => (
              <div
                key={item.id}
                className="p-4 rounded-2xl bg-slate-50/70 border border-slate-200/70 hover:border-blue-300 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-start gap-3.5">
                  <div className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
                    item.status === 'TEPAT_WAKTU'
                      ? 'bg-emerald-100 text-emerald-700'
                      : item.status === 'TERLAMBAT'
                      ? 'bg-amber-100 text-amber-700'
                      : 'bg-blue-100 text-blue-700'
                  }`}>
                    {item.status === 'TEPAT_WAKTU' ? <CheckCircle2 className="w-6 h-6" /> : <Clock className="w-6 h-6" />}
                  </div>
                  <div>
                    <h4 className="font-bold text-sm text-slate-800">{item.tanggal}</h4>
                    <p className="text-xs text-slate-500 flex items-center gap-1.5 mt-0.5">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" />
                      <span>{item.gerbang}</span>
                    </p>
                    <div className="flex items-center gap-3 mt-1.5 text-xs font-semibold text-slate-600">
                      <span>Masuk: <strong className="text-slate-800">{item.jamMasuk}</strong></span>
                      <span>&bull;</span>
                      <span>Pulang: <strong className="text-slate-800">{item.jamPulang}</strong></span>
                    </div>
                  </div>
                </div>

                <div className="sm:text-right shrink-0">
                  <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold ${
                    item.status === 'TEPAT_WAKTU'
                      ? 'bg-emerald-100 text-emerald-800'
                      : item.status === 'TERLAMBAT'
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-blue-100 text-blue-800'
                  }`}>
                    {item.status.replace('_', ' ')}
                  </span>
                  <p className="text-[11px] font-mono text-slate-400 mt-1">
                    Match: {(item.confidence * 100).toFixed(1)}%
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

