import React, { useState } from 'react';
import { 
  FileText, Download, Printer, Filter, Calendar, 
  BarChart3, TrendingUp, CheckCircle2, Clock, AlertTriangle
} from 'lucide-react';

export default function ReportsView() {
  const [selectedClass, setSelectedClass] = useState('Semua Kelas');
  const [selectedRange, setSelectedRange] = useState('Bulan Ini (November 2026)');

  const reportData = [
    { tanggal: '17 Nov 2026', kelas: 'X RPL 1', hadir: 34, terlambat: 2, izin: 1, alpa: 0, persen: '97.2%' },
    { tanggal: '16 Nov 2026', kelas: 'X RPL 1', hadir: 33, terlambat: 3, izin: 1, alpa: 0, persen: '97.2%' },
    { tanggal: '15 Nov 2026', kelas: 'X RPL 1', hadir: 35, terlambat: 1, izin: 1, alpa: 0, persen: '97.2%' },
    { tanggal: '14 Nov 2026', kelas: 'XI RPL 1', hadir: 32, terlambat: 4, izin: 0, alpa: 1, persen: '97.2%' },
    { tanggal: '13 Nov 2026', kelas: 'XII RPL 1', hadir: 36, terlambat: 0, izin: 0, alpa: 0, persen: '100%' },
  ];

  const handleExportPDF = () => {
    window.print();
  };

  const handleExportExcel = () => {
    alert('Rekapitulasi data presensi berhasil diekspor ke format XLSX (Excel). Unduhan otomatis dimulai.');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-800">Laporan & Statistik Kehadiran</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Analisis rekapitulasi data absensi siswa, tren ketepatan waktu, dan ekspor laporan resmi.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleExportExcel}
            className="px-4 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm transition flex items-center gap-2"
          >
            <Download className="w-4 h-4" />
            <span>Ekspor Excel (.XLSX)</span>
          </button>

          <button
            onClick={handleExportPDF}
            className="px-4 py-2.5 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-sm transition flex items-center gap-2"
          >
            <Printer className="w-4 h-4" />
            <span>Cetak / Ekspor PDF</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white p-4 rounded-3xl border border-slate-200/80 shadow-sm flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
          <Filter className="w-4 h-4" />
          <span>Filter Laporan:</span>
        </div>

        <select
          value={selectedClass}
          onChange={(e) => setSelectedClass(e.target.value)}
          className="border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-semibold bg-slate-50 text-slate-700 focus:outline-blue-600"
        >
          <option>Semua Kelas</option>
          <option>X RPL 1</option>
          <option>XI RPL 1</option>
          <option>XII RPL 1</option>
        </select>

        <select
          value={selectedRange}
          onChange={(e) => setSelectedRange(e.target.value)}
          className="border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-semibold bg-slate-50 text-slate-700 focus:outline-blue-600"
        >
          <option>Bulan Ini (November 2026)</option>
          <option>Minggu Ini</option>
          <option>Semester Ganjil 2026/2027</option>
        </select>
      </div>

      {/* Visual Chart Card */}
      <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-extrabold text-slate-800 text-base flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-blue-600" />
              Grafik Distribusi Kehadiran Per Tingkat
            </h3>
            <p className="text-xs text-slate-500">Perbandingan persentase tepat waktu vs terlambat</p>
          </div>
          <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200/60">
            Rata-rata: 94.6%
          </span>
        </div>

        {/* CSS/SVG Bar Chart */}
        <div className="space-y-4 pt-2">
          {[
            { label: 'Kelas X (Semua Jurusan)', persen: 96, tepat: 92, telat: 4, alpa: 4 },
            { label: 'Kelas XI (Semua Jurusan)', persen: 93, tepat: 88, telat: 5, alpa: 7 },
            { label: 'Kelas XII (Semua Jurusan)', persen: 98, tepat: 95, telat: 3, alpa: 2 },
          ].map((item, i) => (
            <div key={i} className="space-y-1.5">
              <div className="flex justify-between text-xs font-bold text-slate-700">
                <span>{item.label}</span>
                <span className="text-blue-600">{item.persen}% Kehadiran</span>
              </div>
              <div className="w-full h-4 bg-slate-100 rounded-full overflow-hidden flex">
                <div style={{ width: `${item.tepat}%` }} className="bg-emerald-500 h-full" title={`Tepat Waktu: ${item.tepat}%`} />
                <div style={{ width: `${item.telat}%` }} className="bg-amber-400 h-full" title={`Terlambat: ${item.telat}%`} />
                <div style={{ width: `${item.alpa}%` }} className="bg-rose-400 h-full" title={`Izin/Alpa: ${item.alpa}%`} />
              </div>
            </div>
          ))}
        </div>

        <div className="pt-3 border-t border-slate-100 flex items-center gap-4 text-xs font-medium text-slate-600">
          <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-emerald-500"></span> Tepat Waktu</span>
          <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-amber-400"></span> Terlambat</span>
          <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-rose-400"></span> Tidak Hadir / Izin</span>
        </div>
      </div>

      {/* Tabel Rincian Data */}
      <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-sm space-y-4">
        <h3 className="font-extrabold text-slate-800 text-base flex items-center gap-2">
          <FileText className="w-5 h-5 text-blue-600" />
          Rincian Rekapitulasi Harian
        </h3>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm font-medium">
            <thead>
              <tr className="border-b border-slate-100 text-slate-400 font-bold text-xs uppercase tracking-wider">
                <th className="pb-3.5">Tanggal</th>
                <th className="pb-3.5">Kelas</th>
                <th className="pb-3.5">Hadir Tepat Waktu</th>
                <th className="pb-3.5">Terlambat</th>
                <th className="pb-3.5">Izin/Sakit</th>
                <th className="pb-3.5">Alpa</th>
                <th className="pb-3.5 text-right">% Kehadiran</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {reportData.map((row, idx) => (
                <tr key={idx} className="hover:bg-slate-50 transition">
                  <td className="py-3 font-semibold text-slate-800">{row.tanggal}</td>
                  <td className="py-3 text-slate-600">{row.kelas}</td>
                  <td className="py-3 text-emerald-600 font-bold">{row.hadir}</td>
                  <td className="py-3 text-amber-600 font-bold">{row.terlambat}</td>
                  <td className="py-3 text-blue-600 font-bold">{row.izin}</td>
                  <td className="py-3 text-rose-600 font-bold">{row.alpa}</td>
                  <td className="py-3 text-right font-extrabold text-blue-700">{row.persen}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

