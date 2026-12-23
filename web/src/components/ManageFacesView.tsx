import React, { useState, useEffect } from 'react';
import { 
  Users, Sparkles, CheckCircle2, AlertCircle, Camera, 
  Trash2, RotateCw, Search, ShieldCheck, GraduationCap, Briefcase, Plus
} from 'lucide-react';

interface ManageFacesViewProps {
  onOpenEnrollment: () => void;
  onNavigateToStudents?: () => void;
  onNavigateToTeachers?: () => void;
}

export default function ManageFacesView({ 
  onOpenEnrollment, 
  onNavigateToStudents, 
  onNavigateToTeachers 
}: ManageFacesViewProps) {
  const [activeTab, setActiveTab] = useState<'SISWA' | 'GURU'>('SISWA');
  const [searchTerm, setSearchTerm] = useState('');

  // Siswa: diambil dari localStorage (default kosong [])
  const [students, setStudents] = useState<any[]>(() => {
    try {
      const stored = localStorage.getItem('smartface_registered_students');
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  // Guru: diambil dari localStorage
  const [teachers, setTeachers] = useState<any[]>(() => {
    try {
      const stored = localStorage.getItem('smartface_registered_teachers');
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    const handleStorage = () => {
      try {
        const storedS = localStorage.getItem('smartface_registered_students');
        if (storedS) setStudents(JSON.parse(storedS));
        const storedT = localStorage.getItem('smartface_registered_teachers');
        if (storedT) setTeachers(JSON.parse(storedT));
      } catch {}
    };

    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  // Filter Siswa
  const filteredStudents = students.filter(s => 
    s.nama.toLowerCase().includes(searchTerm.toLowerCase()) || 
    s.nomor_induk.includes(searchTerm)
  );

  // Filter Guru
  const filteredTeachers = teachers.filter(t => 
    t.nama.toLowerCase().includes(searchTerm.toLowerCase()) || 
    t.nomor_induk.includes(searchTerm) ||
    (t.mapel_utama && t.mapel_utama.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <div className="space-y-6">
      {/* Header - Bootstrap Style */}
      <div className="card shadow-sm border rounded-3 p-4 bg-white">
        <div className="d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-3">
          <div>
            <div className="d-flex align-items-center gap-2 mb-1">
              <h4 className="fw-bolder mb-0 text-dark">
                Kelola Data Wajah Siswa & Guru
              </h4>
              <span className="badge bg-primary-subtle text-primary border border-primary-subtle">
                SMP Ma'arif 2 Pamekasan
              </span>
            </div>
            <p className="text-muted small mb-0">
              Daftar status perekaman video wajah siswa dan dewan guru untuk kebutuhan presensi sekolah.
            </p>
          </div>

          <button
            onClick={onOpenEnrollment}
            className="btn btn-primary fw-bold d-flex align-items-center gap-2 shadow-sm"
          >
            <Camera className="w-4 h-4" />
            <span>Rekam Video Wajah Baru</span>
          </button>
        </div>
      </div>

      {/* Role Tabs: Siswa vs Dewan Guru (DIPISAHKAN DENGAN TEGAS) */}
      <div className="flex items-center gap-3 border-b border-slate-200 pb-2">
        <button
          onClick={() => { setActiveTab('SISWA'); setSearchTerm(''); }}
          className={`flex items-center gap-2.5 px-4 py-2.5 rounded-2xl text-xs font-bold transition ${
            activeTab === 'SISWA'
              ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <GraduationCap className="w-4 h-4" />
          <span>Biometrik Wajah Siswa ({students.length})</span>
        </button>

        <button
          onClick={() => { setActiveTab('GURU'); setSearchTerm(''); }}
          className={`flex items-center gap-2.5 px-4 py-2.5 rounded-2xl text-xs font-bold transition ${
            activeTab === 'GURU'
              ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Briefcase className="w-4 h-4" />
          <span>Biometrik Wajah Dewan Guru ({teachers.length})</span>
        </button>
      </div>

      {/* Search Input Bar */}
      <div className="bg-white rounded-3xl border border-slate-200/80 p-4 shadow-xs flex items-center justify-between gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            placeholder={activeTab === 'SISWA' ? 'Cari nama siswa atau NISN...' : 'Cari nama guru atau NIP...'}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-2xl text-xs bg-slate-50 focus:bg-white focus:outline-blue-600 transition"
          />
        </div>

        <span className="text-xs text-slate-500 font-semibold hidden sm:inline">
          {activeTab === 'SISWA' 
            ? `Total ${students.length} Siswa Terdaftar` 
            : `Total ${teachers.length} Dewan Guru Terdaftar`}
        </span>
      </div>

      {/* TAB 1: BIOMETRIK SISWA */}
      {activeTab === 'SISWA' && (
        <>
          {students.length === 0 ? (
            <div className="bg-white rounded-3xl border border-dashed border-slate-300 p-12 text-center shadow-xs">
              <div className="w-16 h-16 rounded-3xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto mb-4">
                <GraduationCap className="w-8 h-8" />
              </div>
              <h3 className="text-lg font-bold text-slate-800">
                Belum Ada Sampel Wajah Siswa
              </h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto mt-1 mb-6">
                Data siswa saat ini kosong (semua siswa contoh telah dihapus). Silakan tambahkan siswa baru di menu Master Data Siswa atau buka Studio Pendaftaran Wajah.
              </p>
              <button
                onClick={onOpenEnrollment}
                className="px-6 py-2.5 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md shadow-blue-500/25 transition inline-flex items-center gap-2"
              >
                <Camera className="w-4 h-4" />
                <span>+ Buka Perekaman Wajah Siswa</span>
              </button>
            </div>
          ) : (
            <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs font-medium">
                  <thead>
                    <tr className="border-b border-slate-100 bg-slate-50/70 text-slate-500 font-bold uppercase tracking-wider">
                      <th className="py-4 px-4 w-12 text-center">No</th>
                      <th className="py-4 px-4">Nama Siswa</th>
                      <th className="py-4 px-4">NISN</th>
                      <th className="py-4 px-4">Kelas</th>
                      <th className="py-4 px-4">Sampel Foto</th>
                      <th className="py-4 px-4">Status Wajah</th>
                      <th className="py-4 px-4 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredStudents.map((siswa, idx) => (
                      <tr key={siswa.id} className="hover:bg-slate-50 transition">
                        <td className="py-3.5 px-4 text-center font-bold text-slate-400">
                          {idx + 1}
                        </td>
                        <td className="py-3.5 px-4 font-bold text-slate-800">
                          {siswa.nama}
                        </td>
                        <td className="py-3.5 px-4 font-mono font-bold text-slate-600">
                          {siswa.nomor_induk}
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="font-extrabold text-xs px-2.5 py-0.5 rounded-xl bg-indigo-50 text-indigo-700 border border-indigo-200/60">
                            Kelas {siswa.nama_kelas}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="text-xs font-bold text-slate-800">
                            {siswa.enrolled_faces_count || 0} Sampel Foto
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          {siswa.enrolled_faces_count > 0 ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-emerald-100 text-emerald-800">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Foto Terdaftar</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-amber-100 text-amber-800">
                              <AlertCircle className="w-3.5 h-3.5" />
                              <span>Belum Ada Sampel</span>
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <button
                            onClick={onOpenEnrollment}
                            className="px-3 py-1.5 rounded-xl border border-slate-200 hover:border-blue-500 hover:text-blue-600 text-xs font-bold transition inline-flex items-center gap-1"
                          >
                            <RotateCw className="w-3 h-3" />
                            <span>Rekam Ulang</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {/* TAB 2: BIOMETRIK DEWAN GURU */}
      {activeTab === 'GURU' && (
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-medium">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-slate-500 font-bold uppercase tracking-wider">
                  <th className="py-4 px-4 w-12 text-center">No</th>
                  <th className="py-4 px-4">Nama Guru & Gelar</th>
                  <th className="py-4 px-4">Mata Pelajaran</th>
                  <th className="py-4 px-4">Sampel Foto</th>
                  <th className="py-4 px-4">Status Wajah</th>
                  <th className="py-4 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredTeachers.map((guru, idx) => (
                  <tr key={guru.id} className="hover:bg-slate-50 transition">
                    <td className="py-3.5 px-4 text-center font-bold text-slate-400">
                      {idx + 1}
                    </td>
                    <td className="py-3.5 px-4 font-bold text-slate-800">
                      {guru.nama}
                    </td>
                    <td className="py-3.5 px-4 text-slate-700">
                      {guru.mapel_utama}
                    </td>
                    <td className="py-3.5 px-4 text-slate-700">
                      {guru.mapel_utama}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="text-xs font-bold text-slate-800">
                        {guru.enrolled_faces_count || 0} Sampel Foto
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      {guru.enrolled_faces_count > 0 ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-emerald-100 text-emerald-800">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Foto Terdaftar</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-amber-100 text-amber-800">
                          <AlertCircle className="w-3.5 h-3.5" />
                          <span>Belum Rekam Wajah</span>
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={onOpenEnrollment}
                        className="px-3 py-1.5 rounded-xl border border-slate-200 hover:border-emerald-500 hover:text-emerald-600 text-xs font-bold transition inline-flex items-center gap-1"
                      >
                        <RotateCw className="w-3 h-3" />
                        <span>Rekam Ulang</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
