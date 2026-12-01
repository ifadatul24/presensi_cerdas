import React, { useState } from 'react';
import { 
  Users, CheckCircle2, Clock, AlertCircle, FileText, 
  Calendar, ShieldCheck, ChevronRight, UserCheck, Heart, 
  Send, School, AlertTriangle, Sparkles, Check, X, Phone
} from 'lucide-react';

interface ParentDashboardProps {
  currentUser: any;
}

export default function ParentDashboard({ currentUser }: ParentDashboardProps) {
  const [activeTab, setActiveTab] = useState<'status' | 'leave' | 'calendar'>('status');

  // Form pengajuan izin anak oleh orang tua
  const [leaveCategory, setLeaveCategory] = useState<'SAKIT' | 'IZIN' | 'DISPENSASI'>('SAKIT');
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);
  const [reason, setReason] = useState('');
  const [doctorNote, setDoctorNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);

  // Data anak yang terhubung dengan akun orang tua ini
  const student = {
    nama: 'Ahmad Rizky Pratama',
    nisn: '0061234561',
    kelas: 'Kelas IX A',
    waliKelas: 'Tarwiyatul Lailah, S.Pd',
    noHpWali: '081234567004',
    fotoUrl: null,
    statusWajah: 'Terdaftar Resmi',
  };

  // Status kehadiran anak hari ini
  const todayStatus = {
    tanggal: 'Senin, 17 November 2026',
    status: 'HADIR_DI_KELAS',
    jamMasuk: '06.48.12 WIB',
    statusMasuk: 'TEPAT_WAKTU',
    jamPulang: 'Belum Pulang (Sesi Belajar Berlangsung)',
    guruPencatat: 'Tarwiyatul Lailah, S.Pd (Mapel: Bahasa Indonesia)',
    livenessScore: 98.7,
  };

  // Riwayat Pengajuan Izin
  const [leaveHistory, setLeaveHistory] = useState([
    {
      id: 'l-01',
      kategori: 'SAKIT',
      tglMulai: '17 Nov 2026',
      tglSelesai: '18 Nov 2026',
      alasan: 'Demam panas dan batuk, surat istirahat dokter terlampir.',
      status: 'PENDING',
      tglPengajuan: '17 Nov 2026, 06.15 WIB',
      catatanGuru: null,
    },
    {
      id: 'l-02',
      kategori: 'IZIN',
      tglMulai: '11 Nov 2026',
      tglSelesai: '11 Nov 2026',
      alasan: 'Menghadiri walimatul ursy keluarga di Surabaya.',
      status: 'APPROVED',
      tglPengajuan: '10 Nov 2026, 19.30 WIB',
      catatanGuru: 'Disetujui oleh Ibu Tarwiyatul Lailah, S.Pd',
    },
  ]);

  const handleSubmitLeave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason.trim()) return;

    setIsSubmitting(true);
    setTimeout(() => {
      const newLeave = {
        id: `l-${Date.now()}`,
        kategori: leaveCategory,
        tglMulai: startDate,
        tglSelesai: endDate,
        alasan: reason + (doctorNote ? ` (Ket: ${doctorNote})` : ''),
        status: 'PENDING',
        tglPengajuan: `${new Date().toLocaleDateString('id-ID')}, ${new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB`,
        catatanGuru: null,
      };

      setLeaveHistory([newLeave, ...leaveHistory]);
      setIsSubmitting(false);
      setSubmitSuccess(true);
      setReason('');
      setDoctorNote('');
      setTimeout(() => setSubmitSuccess(false), 4000);
    }, 600);
  };

  return (
    <div className="space-y-6">
      {/* Hero Card Orang Tua */}
      <div className="bg-gradient-to-r from-teal-800 via-emerald-800 to-slate-900 rounded-3xl p-6 md:p-8 text-white shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="text-[11px] bg-emerald-400 text-slate-950 font-extrabold px-3 py-1 rounded-full uppercase tracking-wider">
              Portal Orang Tua Siswa
            </span>
            <span className="text-[11px] bg-white/20 text-white font-medium px-3 py-1 rounded-full">
              SMP Ma'arif 2 Pamekasan
            </span>
          </div>

          <h2 className="text-2xl md:text-3xl font-extrabold text-white">
            Selamat Datang, {currentUser?.nama || 'Bapak/Ibu Wali Murid'}! 👨‍👩‍👧
          </h2>
          <p className="text-xs md:text-sm text-emerald-100 font-medium mt-1">
            Wali Murid dari: <strong className="text-white underline">{student.nama}</strong> ({student.kelas})
          </p>
        </div>

        {/* Info Cepat Anak */}
        <div className="bg-white/10 p-4 rounded-2xl backdrop-blur-md border border-white/20 text-xs space-y-1">
          <p className="text-emerald-200 font-bold uppercase text-[10px] tracking-wider">Informasi Siswa:</p>
          <p className="font-extrabold text-sm text-white">{student.nama}</p>
          <p className="text-emerald-100">NISN: {student.nisn} &bull; {student.kelas}</p>
          <p className="text-emerald-200 text-[11px] flex items-center gap-1 mt-1">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" />
            <span>Biometrik Wajah: {student.statusWajah}</span>
          </p>
        </div>
      </div>

      {/* Navigasi Tab Orang Tua */}
      <div className="flex items-center gap-2 p-1.5 bg-slate-100 rounded-2xl max-w-md text-xs font-bold text-slate-600">
        <button
          onClick={() => setActiveTab('status')}
          className={`flex-1 py-2.5 rounded-xl transition ${
            activeTab === 'status' ? 'bg-white text-emerald-800 shadow-sm' : 'hover:text-slate-900'
          }`}
        >
          Kehadiran Hari Ini
        </button>
        <button
          onClick={() => setActiveTab('leave')}
          className={`flex-1 py-2.5 rounded-xl transition ${
            activeTab === 'leave' ? 'bg-white text-emerald-800 shadow-sm' : 'hover:text-slate-900'
          }`}
        >
          Form Izin / Sakit
        </button>
        <button
          onClick={() => setActiveTab('calendar')}
          className={`flex-1 py-2.5 rounded-xl transition ${
            activeTab === 'calendar' ? 'bg-white text-emerald-800 shadow-sm' : 'hover:text-slate-900'
          }`}
        >
          Kalender Presensi
        </button>
      </div>

      {/* TAB 1: STATUS KEHADIRAN ANAK HARI INI */}
      {activeTab === 'status' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Status Utama */}
          <div className="md:col-span-2 bg-white rounded-3xl border border-slate-200/90 p-6 md:p-8 shadow-sm space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div>
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Laporan Presensi Harian</span>
                <h3 className="text-lg font-black text-slate-800 mt-0.5">{todayStatus.tanggal}</h3>
              </div>
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-200">
                <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse"></span>
                Siswa Berada di Sekolah
              </span>
            </div>

            {/* Dua Kartu Sesi: Masuk & Pulang */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Masuk */}
              <div className="p-5 rounded-2xl bg-emerald-50/70 border border-emerald-200/80 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-emerald-800 uppercase">Presensi Masuk</span>
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                </div>
                <p className="text-2xl font-black text-emerald-950 font-mono">{todayStatus.jamMasuk}</p>
                <div className="pt-2 border-t border-emerald-200/60 text-xs text-emerald-800">
                  <p className="font-bold">Status: Tepat Waktu (&lt; 07.15 WIB)</p>
                  <p className="text-[11px] text-emerald-700 mt-0.5">Diverifikasi oleh: {todayStatus.guruPencatat}</p>
                </div>
              </div>

              {/* Pulang */}
              <div className="p-5 rounded-2xl bg-blue-50/70 border border-blue-200/80 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-blue-800 uppercase">Presensi Pulang</span>
                  <Clock className="w-4 h-4 text-blue-600" />
                </div>
                <p className="text-lg font-bold text-blue-950 mt-1">Sedang Belajar di Kelas</p>
                <div className="pt-2 border-t border-blue-200/60 text-xs text-blue-800">
                  <p className="font-medium">Jam Kepulangan: Mulai 12.00 / 14.30 WIB</p>
                  <p className="text-[11px] text-blue-700 mt-0.5">Akan diverifikasi guru saat jam pelajaran usai.</p>
                </div>
              </div>
            </div>

            {/* Detail Presensi Kamera */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center justify-between text-xs text-slate-600">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>Metode Presensi: <strong>Pemindai Kamera Wajah di Laptop Guru</strong></span>
              </div>
              <span className="text-emerald-700 font-bold bg-emerald-100 px-2 py-0.5 rounded-lg">
                Tervalidasi Hadir
              </span>
            </div>
          </div>

          {/* Kolom Kanan: Kontak Wali Kelas & Info Sekolah */}
          <div className="space-y-4">
            <div className="bg-white rounded-3xl border border-slate-200/90 p-5 shadow-sm space-y-3">
              <h4 className="font-extrabold text-slate-800 text-sm">Wali Kelas / Guru Pengajar</h4>
              <div className="p-3.5 bg-slate-50 rounded-2xl space-y-1 text-xs">
                <p className="font-bold text-slate-800 text-sm">{student.waliKelas}</p>
                <p className="text-slate-500">Wali Kelas {student.kelas}</p>
                <p className="text-emerald-700 font-mono font-bold pt-1">{student.noHpWali}</p>
              </div>

              <button
                onClick={() => setActiveTab('leave')}
                className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-2"
              >
                <FileText className="w-4 h-4" />
                <span>Ajukan Surat Izin / Sakit</span>
              </button>
            </div>

            <div className="bg-amber-50 rounded-3xl border border-amber-200/80 p-5 shadow-xs text-xs text-amber-900 space-y-2">
              <p className="font-bold text-sm text-amber-950 flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4 text-amber-600" />
                Catatan Penting Sekolah
              </p>
              <p className="text-[11px] leading-relaxed text-amber-800">
                Siswa tidak diperkenankan membawa HP ke sekolah. Presensi harian dicatat oleh guru pengajar saat di kelas. Orang tua dapat memantau secara berkala melalui portal ini.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: FORM PENGAJUAN IZIN / SAKIT OLEH ORANG TUA */}
      {activeTab === 'leave' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Form Input */}
          <div className="lg:col-span-2 bg-white rounded-3xl border border-slate-200/90 p-6 md:p-8 shadow-sm space-y-5">
            <div>
              <h3 className="text-lg font-black text-slate-800">Formulir Pengajuan Izin / Sakit Siswa</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Surat permohonan akan langsung terkirim ke dashboard guru mata pelajaran & wali kelas {student.kelas}.
              </p>
            </div>

            {submitSuccess && (
              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2 animate-slide-up">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                <span>Permohonan izin berhasil dikirimkan ke guru! Menunggu persetujuan.</span>
              </div>
            )}

            <form onSubmit={handleSubmitLeave} className="space-y-4">
              {/* Kategori Izin */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                  Jenis Ketidakhadiran
                </label>
                <div className="grid grid-cols-3 gap-3">
                  {(['SAKIT', 'IZIN', 'DISPENSASI'] as const).map(cat => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setLeaveCategory(cat)}
                      className={`py-2.5 rounded-xl text-xs font-bold border transition ${
                        leaveCategory === cat
                          ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                          : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      {cat === 'SAKIT' ? '🩺 Sakit' : cat === 'IZIN' ? '📝 Izin' : '📋 Dispensasi'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Tanggal Mulai & Selesai */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Mulai Tanggal
                  </label>
                  <input
                    type="date"
                    required
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs bg-slate-50 font-medium"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Sampai Tanggal
                  </label>
                  <input
                    type="date"
                    required
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs bg-slate-50 font-medium"
                  />
                </div>
              </div>

              {/* Alasan */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Alasan Tidak Masuk Sekolah
                </label>
                <textarea
                  required
                  rows={3}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Jelaskan alasan izin / sakit secara rinci..."
                  className="w-full p-3 rounded-xl border border-slate-200 text-xs bg-slate-50 focus:outline-emerald-500 font-medium"
                />
              </div>

              {/* Keterangan Tambahan / Surat Dokter */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Keterangan Surat Dokter / Bukti (Opsional)
                </label>
                <input
                  type="text"
                  value={doctorNote}
                  onChange={(e) => setDoctorNote(e.target.value)}
                  placeholder="Misal: Surat dokter dari Klinik Bhakti Husada No. 12/SKD/2026..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs bg-slate-50 font-medium"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-2xl shadow-md transition flex items-center justify-center gap-2"
              >
                <Send className="w-4 h-4" />
                <span>{isSubmitting ? 'Mengirimkan...' : 'Kirim Permohonan Izin ke Guru'}</span>
              </button>
            </form>
          </div>

          {/* Kolom Kanan: Riwayat Pengajuan Izin */}
          <div className="bg-white rounded-3xl border border-slate-200/90 p-5 shadow-sm space-y-4">
            <h4 className="font-extrabold text-slate-800 text-sm">Riwayat Pengajuan Izin</h4>
            <div className="space-y-3">
              {leaveHistory.map((item) => (
                <div key={item.id} className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      item.kategori === 'SAKIT' ? 'bg-amber-100 text-amber-800' : 'bg-blue-100 text-blue-800'
                    }`}>
                      {item.kategori}
                    </span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                      item.status === 'APPROVED' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                    }`}>
                      {item.status === 'APPROVED' ? 'DISETUJUI' : 'MENUNGGU GURU'}
                    </span>
                  </div>

                  <p className="font-bold text-slate-800">{item.tglMulai} s.d. {item.tglSelesai}</p>
                  <p className="text-slate-600 text-[11px]">{item.alasan}</p>
                  
                  {item.catatanGuru && (
                    <p className="text-[10px] font-bold text-emerald-700 bg-emerald-50 p-1.5 rounded-lg border border-emerald-200">
                      ✅ {item.catatanGuru}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: KALENDER KEHADIRAN BULANAN */}
      {activeTab === 'calendar' && (
        <div className="bg-white rounded-3xl border border-slate-200/90 p-6 md:p-8 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-black text-slate-800 text-base">Kalender Presensi Bulanan - {student.nama}</h3>
              <p className="text-xs text-slate-500">Bulan November 2026</p>
            </div>
            <div className="flex items-center gap-3 text-xs font-bold">
              <span className="flex items-center gap-1 text-emerald-700"><span className="w-3 h-3 rounded-md bg-emerald-500 inline-block"></span> Hadir</span>
              <span className="flex items-center gap-1 text-amber-700"><span className="w-3 h-3 rounded-md bg-amber-500 inline-block"></span> Terlambat</span>
              <span className="flex items-center gap-1 text-blue-700"><span className="w-3 h-3 rounded-md bg-blue-500 inline-block"></span> Izin / Sakit</span>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-2 pt-2 text-center text-xs">
            {['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'].map((d, i) => (
              <div key={i} className="py-1 font-bold text-slate-400 uppercase text-[11px]">{d}</div>
            ))}
            {Array.from({ length: 30 }, (_, i) => {
              const day = i + 1;
              const isWeekend = [1, 7, 8, 14, 15, 21, 22, 28, 29].includes(day);
              const isToday = day === 17;
              const isLate = day === 13;
              const isLeave = day === 11;
              const isFuture = day > 17;

              return (
                <div
                  key={day}
                  className={`p-2.5 rounded-xl font-bold flex flex-col items-center justify-center min-h-[48px] border ${
                    isToday
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-md ring-2 ring-emerald-300'
                      : isWeekend
                      ? 'bg-slate-50 text-slate-400 border-slate-100'
                      : isLeave
                      ? 'bg-blue-100 text-blue-800 border-blue-200'
                      : isLate
                      ? 'bg-amber-100 text-amber-800 border-amber-200'
                      : isFuture
                      ? 'bg-slate-50/50 text-slate-300 border-dashed border-slate-200'
                      : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  }`}
                >
                  <span className="text-xs">{day}</span>
                  <span className="text-[9px] mt-0.5 font-normal">
                    {isToday ? 'Hari Ini' : isLeave ? 'Izin' : isLate ? 'Telat' : isWeekend ? 'Libur' : isFuture ? '-' : 'Hadir'}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

