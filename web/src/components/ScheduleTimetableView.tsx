import React, { useState } from 'react';
import { 
  Calendar, Clock, User, BookOpen, Filter, Printer, 
  Search, CheckCircle2, ChevronRight, School, Sparkles,
  Download, ArrowRight, Eye, ShieldCheck
} from 'lucide-react';
import { 
  DAFTAR_MAPEL, DAFTAR_GURU, DAFTAR_KELAS, JADWAL_PELAJARAN, 
  ScheduleSlot, TeacherItem 
} from '../data/maarifScheduleData';

interface ScheduleTimetableViewProps {
  onSelectScheduleForAttendance?: (slot: ScheduleSlot) => void;
}

export default function ScheduleTimetableView({
  onSelectScheduleForAttendance
}: ScheduleTimetableViewProps) {
  const [selectedDay, setSelectedDay] = useState<string>('SEMUA');
  const [selectedClassFilter, setSelectedClassFilter] = useState<string>('SEMUA');
  const [selectedTeacherFilter, setSelectedTeacherFilter] = useState<number | 'SEMUA'>('SEMUA');
  const [searchTerm, setSearchTerm] = useState('');

  const days: ('SENIN' | 'SELASA' | 'RABU' | 'KAMIS' | 'JUMAT' | 'SABTU')[] = [
    'SENIN', 'SELASA', 'RABU', 'KAMIS', 'JUMAT', 'SABTU'
  ];

  // Map slot lookup
  const getSlot = (hari: string, jamKe: string, kelas: string): ScheduleSlot | undefined => {
    return JADWAL_PELAJARAN.find(
      s => s.hari === hari && s.jamKe === jamKe && s.kelas === kelas
    );
  };

  const isTeacherHighlighted = (teacherId: number) => {
    if (selectedTeacherFilter === 'SEMUA') return false;
    return selectedTeacherFilter === teacherId;
  };

  return (
    <div className="space-y-6">
      {/* Official Document Header */}
      <div className="bg-white rounded-3xl border border-slate-200/90 p-6 md:p-8 shadow-sm">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6 pb-6 border-b border-slate-100">
          <div className="flex items-center gap-4 text-center md:text-left">
            <div className="w-16 h-16 rounded-2xl bg-emerald-700 text-white flex items-center justify-center font-black text-xl shadow-md shadow-emerald-700/20 shrink-0">
              <School className="w-8 h-8" />
            </div>
            <div>
              <span className="text-[11px] bg-emerald-100 text-emerald-800 font-extrabold px-3 py-0.5 rounded-full uppercase tracking-wider">
                Kurikulum Merdeka &bull; Semester Ganjil
              </span>
              <h2 className="text-xl md:text-2xl font-black text-slate-800 mt-1 uppercase tracking-tight">
                Jadwal Mata Pelajaran SMP Ma'arif 2 Pamekasan
              </h2>
              <p className="text-xs text-slate-500 font-medium">
                Tahun Pelajaran 2026-2027 &bull; Mulai Berlaku: 13 Juli 2026
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => window.print()}
              className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-2xl text-xs font-bold flex items-center gap-2 shadow-xs transition"
            >
              <Printer className="w-4 h-4" />
              <span>Cetak Jadwal Resmi</span>
            </button>
          </div>
        </div>

        {/* Filter Toolbar */}
        <div className="pt-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            {/* Filter Hari */}
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider mr-1">Hari:</span>
            {['SEMUA', ...days].map(d => (
              <button
                key={d}
                onClick={() => setSelectedDay(d)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                  selectedDay === d
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {d === 'JUMAT' ? 'JUM\'AT' : d}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Filter Kelas */}
            <select
              value={selectedClassFilter}
              onChange={(e) => setSelectedClassFilter(e.target.value)}
              className="px-3.5 py-2 border border-slate-200 rounded-xl text-xs font-bold bg-slate-50 text-slate-700"
            >
              <option value="SEMUA">Semua Kelas (VII, VIII, IX A, IX B)</option>
              <option value="VII">Kelas VII</option>
              <option value="VIII">Kelas VIII</option>
              <option value="IX A">Kelas IX A</option>
              <option value="IX B">Kelas IX B</option>
            </select>

            {/* Filter Guru */}
            <select
              value={selectedTeacherFilter}
              onChange={(e) => setSelectedTeacherFilter(e.target.value === 'SEMUA' ? 'SEMUA' : Number(e.target.value))}
              className="px-3.5 py-2 border border-slate-200 rounded-xl text-xs font-bold bg-slate-50 text-slate-700 max-w-[220px] truncate"
            >
              <option value="SEMUA">Semua Guru Pengajar (1-17)</option>
              {DAFTAR_GURU.map(g => (
                <option key={g.id} value={g.id}>
                  {g.id}. {g.nama}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Main Schedule Grid & Reference Panels */}
      <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">
        {/* Kolom Kiri: Tabel Jadwal Utama (3 Cols di XL) */}
        <div className="xl:col-span-3 space-y-6">
          {days.filter(d => selectedDay === 'SEMUA' || selectedDay === d).map(day => (
            <div key={day} className="bg-white rounded-3xl border border-slate-200/90 overflow-hidden shadow-xs">
              <div className="bg-gradient-to-r from-emerald-800 to-teal-800 px-6 py-3.5 flex items-center justify-between text-white">
                <div className="flex items-center gap-3">
                  <span className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center font-black text-sm">
                    {day.substring(0, 3)}
                  </span>
                  <h3 className="font-black text-base tracking-tight">
                    HARI {day === 'JUMAT' ? 'JUM\'AT' : day}
                  </h3>
                </div>
                <span className="text-xs font-mono bg-white/20 px-3 py-1 rounded-full font-bold">
                  {day === 'JUMAT' ? '06.30 - 09.50 WIB' : '06.30 - 12.00 WIB'}
                </span>
              </div>

              {/* Tabel Jam Pelajaran */}
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs font-medium">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider">
                      <th className="py-2.5 px-4 w-16">Jam</th>
                      <th className="py-2.5 px-4 w-32">Waktu</th>
                      {DAFTAR_KELAS.filter(k => selectedClassFilter === 'SEMUA' || selectedClassFilter === k).map(kelas => (
                        <th key={kelas} className="py-2.5 px-4 text-center border-l border-slate-200">
                          Kelas {kelas}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {/* Jam 0: Pembiasaan / Upacara */}
                    <tr className="bg-amber-50/40 font-bold text-amber-900">
                      <td className="py-2.5 px-4 text-center font-mono">0</td>
                      <td className="py-2.5 px-4 font-mono">06.30 - 07.00</td>
                      <td 
                        colSpan={selectedClassFilter === 'SEMUA' ? 4 : 1} 
                        className="py-2.5 px-4 text-center border-l border-slate-200 font-extrabold text-xs"
                      >
                        {day === 'SENIN' ? '🇮🇩 UPACARA BENDERA' : '📖 PEMBACAAN AYAT SUCI AL-QUR\'AN'}
                      </td>
                    </tr>

                    {day === 'JUMAT' ? (
                      /* Khusus Jumat */
                      <>
                        <tr className="hover:bg-slate-50">
                          <td className="py-2.5 px-4 text-center font-mono font-bold">I - II</td>
                          <td className="py-2.5 px-4 font-mono text-slate-500">07.00 - 08.10</td>
                          <td colSpan={selectedClassFilter === 'SEMUA' ? 4 : 1} className="py-2.5 px-4 text-center border-l border-slate-200 font-bold bg-emerald-50 text-emerald-800">
                            🏃 Senam Bersama (Seluruh Siswa & Guru)
                          </td>
                        </tr>
                        <tr className="bg-slate-100/70 text-slate-500 font-bold text-center">
                          <td className="py-1 px-4 font-mono">-</td>
                          <td className="py-1 px-4 font-mono">08.10 - 08.40</td>
                          <td colSpan={selectedClassFilter === 'SEMUA' ? 4 : 1} className="py-1 px-4 border-l border-slate-200 uppercase tracking-widest text-[10px]">
                            Istirahat
                          </td>
                        </tr>
                        <tr className="hover:bg-slate-50">
                          <td className="py-2.5 px-4 text-center font-mono font-bold">III - IV</td>
                          <td className="py-2.5 px-4 font-mono text-slate-500">08.40 - 09.50</td>
                          <td colSpan={selectedClassFilter === 'SEMUA' ? 4 : 1} className="py-2.5 px-4 text-center border-l border-slate-200 font-bold bg-blue-50 text-blue-800">
                            ✨ Jumat English & Tahfidz Al-Qur'an
                          </td>
                        </tr>
                      </>
                    ) : (
                      /* Senin, Selasa, Rabu, Kamis, Sabtu */
                      <>
                        {/* Sesi 1: Jam I-II */}
                        <tr className="hover:bg-slate-50">
                          <td className="py-3 px-4 text-center font-mono font-bold">I - II</td>
                          <td className="py-3 px-4 font-mono text-slate-500">07.00 - 08.10</td>
                          {DAFTAR_KELAS.filter(k => selectedClassFilter === 'SEMUA' || selectedClassFilter === k).map(kelas => {
                            const slot = getSlot(day, 'I-II', kelas);
                            if (!slot) return <td key={kelas} className="border-l border-slate-200 text-center">-</td>;
                            const mapel = DAFTAR_MAPEL[slot.mapelCode];
                            const guru = DAFTAR_GURU.find(g => g.id === slot.teacherId);
                            const isSelectedGuru = isTeacherHighlighted(slot.teacherId);

                            return (
                              <td 
                                key={kelas} 
                                onClick={() => onSelectScheduleForAttendance && onSelectScheduleForAttendance(slot)}
                                className={`py-2 px-3 border-l border-slate-200 text-center cursor-pointer transition ${
                                  isSelectedGuru ? 'ring-2 ring-emerald-500 bg-emerald-100' : 'hover:bg-slate-100'
                                }`}
                              >
                                <div 
                                  style={{ backgroundColor: mapel?.bgLight, color: mapel?.color }}
                                  className="p-2 rounded-xl font-bold flex flex-col items-center justify-center border border-black/5"
                                >
                                  <span className="text-sm font-black tracking-tight">{slot.mapelCode}-{slot.teacherId}</span>
                                  <span className="text-[10px] mt-0.5 truncate max-w-[120px]">{mapel?.name}</span>
                                  <span className="text-[9px] opacity-75 truncate max-w-[120px] font-medium">{guru?.nama}</span>
                                </div>
                              </td>
                            );
                          })}
                        </tr>

                        {/* Sesi 2: Jam III-IV */}
                        <tr className="hover:bg-slate-50">
                          <td className="py-3 px-4 text-center font-mono font-bold">III - IV</td>
                          <td className="py-3 px-4 font-mono text-slate-500">08.10 - 09.20</td>
                          {DAFTAR_KELAS.filter(k => selectedClassFilter === 'SEMUA' || selectedClassFilter === k).map(kelas => {
                            const slot = getSlot(day, 'III-IV', kelas);
                            if (!slot) return <td key={kelas} className="border-l border-slate-200 text-center">-</td>;
                            const mapel = DAFTAR_MAPEL[slot.mapelCode];
                            const guru = DAFTAR_GURU.find(g => g.id === slot.teacherId);
                            const isSelectedGuru = isTeacherHighlighted(slot.teacherId);

                            return (
                              <td 
                                key={kelas} 
                                onClick={() => onSelectScheduleForAttendance && onSelectScheduleForAttendance(slot)}
                                className={`py-2 px-3 border-l border-slate-200 text-center cursor-pointer transition ${
                                  isSelectedGuru ? 'ring-2 ring-emerald-500 bg-emerald-100' : 'hover:bg-slate-100'
                                }`}
                              >
                                <div 
                                  style={{ backgroundColor: mapel?.bgLight, color: mapel?.color }}
                                  className="p-2 rounded-xl font-bold flex flex-col items-center justify-center border border-black/5"
                                >
                                  <span className="text-sm font-black tracking-tight">{slot.mapelCode}-{slot.teacherId}</span>
                                  <span className="text-[10px] mt-0.5 truncate max-w-[120px]">{mapel?.name}</span>
                                  <span className="text-[9px] opacity-75 truncate max-w-[120px] font-medium">{guru?.nama}</span>
                                </div>
                              </td>
                            );
                          })}
                        </tr>

                        {/* Istirahat */}
                        <tr className="bg-slate-100/70 text-slate-500 font-bold text-center">
                          <td className="py-1 px-4 font-mono">-</td>
                          <td className="py-1 px-4 font-mono">09.20 - 09.40</td>
                          <td colSpan={selectedClassFilter === 'SEMUA' ? 4 : 1} className="py-1 px-4 border-l border-slate-200 uppercase tracking-widest text-[10px]">
                            Istirahat (20 Menit)
                          </td>
                        </tr>

                        {/* Sesi 3: Jam V-VI */}
                        <tr className="hover:bg-slate-50">
                          <td className="py-3 px-4 text-center font-mono font-bold">V - VI</td>
                          <td className="py-3 px-4 font-mono text-slate-500">09.40 - 10.50</td>
                          {DAFTAR_KELAS.filter(k => selectedClassFilter === 'SEMUA' || selectedClassFilter === k).map(kelas => {
                            const slot = getSlot(day, 'V-VI', kelas) || getSlot(day, 'V', kelas);
                            if (!slot) return <td key={kelas} className="border-l border-slate-200 text-center">-</td>;
                            const mapel = DAFTAR_MAPEL[slot.mapelCode];
                            const guru = DAFTAR_GURU.find(g => g.id === slot.teacherId);
                            const isSelectedGuru = isTeacherHighlighted(slot.teacherId);

                            return (
                              <td 
                                key={kelas} 
                                onClick={() => onSelectScheduleForAttendance && onSelectScheduleForAttendance(slot)}
                                className={`py-2 px-3 border-l border-slate-200 text-center cursor-pointer transition ${
                                  isSelectedGuru ? 'ring-2 ring-emerald-500 bg-emerald-100' : 'hover:bg-slate-100'
                                }`}
                              >
                                <div 
                                  style={{ backgroundColor: mapel?.bgLight, color: mapel?.color }}
                                  className="p-2 rounded-xl font-bold flex flex-col items-center justify-center border border-black/5"
                                >
                                  <span className="text-sm font-black tracking-tight">{slot.mapelCode}-{slot.teacherId}</span>
                                  <span className="text-[10px] mt-0.5 truncate max-w-[120px]">{mapel?.name}</span>
                                  <span className="text-[9px] opacity-75 truncate max-w-[120px] font-medium">{guru?.nama}</span>
                                </div>
                              </td>
                            );
                          })}
                        </tr>

                        {/* Sesi 4: Jam VII-VIII */}
                        <tr className="hover:bg-slate-50">
                          <td className="py-3 px-4 text-center font-mono font-bold">VII - VIII</td>
                          <td className="py-3 px-4 font-mono text-slate-500">10.50 - 12.00</td>
                          {DAFTAR_KELAS.filter(k => selectedClassFilter === 'SEMUA' || selectedClassFilter === k).map(kelas => {
                            const slot = getSlot(day, 'VII-VIII', kelas);
                            if (!slot) return <td key={kelas} className="border-l border-slate-200 text-center">-</td>;
                            const mapel = DAFTAR_MAPEL[slot.mapelCode];
                            const guru = DAFTAR_GURU.find(g => g.id === slot.teacherId);
                            const isSelectedGuru = isTeacherHighlighted(slot.teacherId);

                            return (
                              <td 
                                key={kelas} 
                                onClick={() => onSelectScheduleForAttendance && onSelectScheduleForAttendance(slot)}
                                className={`py-2 px-3 border-l border-slate-200 text-center cursor-pointer transition ${
                                  isSelectedGuru ? 'ring-2 ring-emerald-500 bg-emerald-100' : 'hover:bg-slate-100'
                                }`}
                              >
                                <div 
                                  style={{ backgroundColor: mapel?.bgLight, color: mapel?.color }}
                                  className="p-2 rounded-xl font-bold flex flex-col items-center justify-center border border-black/5"
                                >
                                  <span className="text-sm font-black tracking-tight">{slot.mapelCode}-{slot.teacherId}</span>
                                  <span className="text-[10px] mt-0.5 truncate max-w-[120px]">{mapel?.name}</span>
                                  <span className="text-[9px] opacity-75 truncate max-w-[120px] font-medium">{guru?.nama}</span>
                                </div>
                              </td>
                            );
                          })}
                        </tr>
                      </>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>

        {/* Kolom Kanan: Legend Mapel & 17 Guru Pengajar (1 Col di XL) */}
        <div className="space-y-6">
          {/* Daftar Mata Pelajaran (A - M) */}
          <div className="bg-white rounded-3xl border border-slate-200/90 p-5 shadow-xs">
            <h4 className="font-extrabold text-slate-800 text-sm mb-3 flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-emerald-600" />
              Daftar Mata Pelajaran (A - M)
            </h4>
            <div className="space-y-1.5 max-h-[300px] overflow-y-auto pr-1">
              {Object.values(DAFTAR_MAPEL).map(m => (
                <div key={m.code} className="flex items-center gap-2.5 p-2 rounded-xl text-xs hover:bg-slate-50 transition border border-transparent hover:border-slate-100">
                  <span 
                    style={{ backgroundColor: m.bgLight, color: m.color }} 
                    className="w-6 h-6 rounded-lg font-black text-xs flex items-center justify-center shrink-0 border border-black/5"
                  >
                    {m.code}
                  </span>
                  <div className="truncate">
                    <p className="font-bold text-slate-800 text-xs truncate">{m.name}</p>
                    <p className="text-[10px] text-slate-400 truncate">{m.fullName}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Daftar 17 Guru Pengajar */}
          <div className="bg-white rounded-3xl border border-slate-200/90 p-5 shadow-xs">
            <div className="flex items-center justify-between mb-3">
              <h4 className="font-extrabold text-slate-800 text-sm flex items-center gap-2">
                <User className="w-4 h-4 text-emerald-600" />
                Daftar 17 Guru Pengajar
              </h4>
              <span className="text-[10px] text-slate-400 font-bold">Klik untuk Filter</span>
            </div>

            <div className="space-y-1.5 max-h-[420px] overflow-y-auto pr-1">
              {DAFTAR_GURU.map(g => {
                const isSelected = selectedTeacherFilter === g.id;
                return (
                  <button
                    key={g.id}
                    onClick={() => setSelectedTeacherFilter(isSelected ? 'SEMUA' : g.id)}
                    className={`w-full text-left flex items-center gap-2.5 p-2 rounded-xl text-xs transition border ${
                      isSelected
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-900 font-bold shadow-xs'
                        : 'border-transparent hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <span className={`w-6 h-6 rounded-lg font-black text-xs flex items-center justify-center shrink-0 ${
                      isSelected ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-600'
                    }`}>
                      {g.id}
                    </span>
                    <div className="truncate flex-1">
                      <p className="font-bold text-xs truncate leading-tight">{g.nama}</p>
                      <p className="text-[10px] text-slate-400 truncate">
                        {g.jabatan ? `${g.jabatan} • ` : ''}Mapel: {g.mapelUtama.map(c => DAFTAR_MAPEL[c]?.name).join(', ')}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Lembar Tanda Tangan Resmi Dokumen */}
          <div className="bg-white rounded-3xl border border-slate-200/90 p-5 shadow-xs text-center text-xs space-y-4">
            <div className="border-b border-slate-100 pb-3">
              <p className="font-bold text-slate-400 text-[10px] uppercase">Wk. Kurikulum</p>
              <div className="my-2 h-12 flex items-center justify-center">
                <span className="font-serif italic font-bold text-slate-700 text-sm">Siti Hotimah</span>
              </div>
              <p className="font-black text-slate-800 text-xs underline">SITI HOTIMAH, S.Pd</p>
              <p className="text-[10px] text-slate-400">SMP Ma'arif 2 Pamekasan</p>
            </div>

            <div>
              <p className="font-bold text-slate-400 text-[10px] uppercase">Mengetahui, Kepala Sekolah</p>
              <div className="my-2 h-12 flex items-center justify-center">
                <span className="font-serif italic font-bold text-slate-700 text-sm">Dasuki</span>
              </div>
              <p className="font-black text-slate-800 text-xs underline">DASUKI, S.PdI</p>
              <p className="text-[10px] text-slate-400">SMP Ma'arif 2 Pamekasan</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

