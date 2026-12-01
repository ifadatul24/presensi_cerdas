import React, { useState } from 'react';
import { 
  X, Play, CheckCircle2, AlertTriangle, 
  Sparkles, Camera, ShieldCheck, Lightbulb, Smile, Eye
} from 'lucide-react';

interface HelpTutorialModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function HelpTutorialModal({ isOpen, onClose }: HelpTutorialModalProps) {
  const [activeVideoTab, setActiveVideoTab] = useState<'CARA_ABSEN' | 'TIPS' | 'FAQ'>('CARA_ABSEN');

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fade-in">
      <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-3xl overflow-hidden shadow-2xl flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-blue-700 via-blue-600 to-indigo-700 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center">
              <Camera className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-bold text-base flex items-center gap-2">
                Pusat Bantuan & Video Tutorial
                <span className="text-[10px] bg-white/20 px-2 py-0.5 rounded-full font-semibold">
                  Edukasi SmartFace
                </span>
              </h3>
              <p className="text-xs text-blue-100">
                Panduan praktis cara absensi wajah yang tepat, cepat, dan anti-gagal
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-white/20 transition text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="p-6 overflow-y-auto space-y-6">
          <div className="flex bg-slate-100 p-1.5 rounded-2xl gap-1">
            <button
              onClick={() => setActiveVideoTab('CARA_ABSEN')}
              className={`flex-1 py-2.5 rounded-xl font-bold text-xs transition ${
                activeVideoTab === 'CARA_ABSEN' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              🎬 Video Panduan Absensi
            </button>
            <button
              onClick={() => setActiveVideoTab('TIPS')}
              className={`flex-1 py-2.5 rounded-xl font-bold text-xs transition ${
                activeVideoTab === 'TIPS' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              💡 Tips & Trik Cepat Dikenali
            </button>
            <button
              onClick={() => setActiveVideoTab('FAQ')}
              className={`flex-1 py-2.5 rounded-xl font-bold text-xs transition ${
                activeVideoTab === 'FAQ' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              ❓ Pertanyaan Umum (FAQ)
            </button>
          </div>

          {activeVideoTab === 'CARA_ABSEN' && (
            <div className="space-y-4">
              {/* Simulated Video Player */}
              <div className="relative aspect-video rounded-3xl overflow-hidden bg-slate-900 border-2 border-slate-800 flex flex-col items-center justify-center p-6 text-white group cursor-pointer shadow-lg">
                <div className="w-16 h-16 rounded-full bg-blue-600/90 group-hover:scale-110 group-hover:bg-blue-500 transition-all flex items-center justify-center text-white shadow-xl shadow-blue-600/50 mb-3">
                  <Play className="w-8 h-8 ml-1" />
                </div>
                <h4 className="font-extrabold text-base text-center">
                  Video Tutorial: Cara Melakukan Absen Wajah 1 Detik
                </h4>
                <p className="text-xs text-slate-400 mt-1 text-center max-w-md">
                  Pelajari cara berdiri di depan scanner kamera gerbang sekolah dan antrean tertib saat jam masuk pagi.
                </p>
                <div className="absolute bottom-3 left-3 text-[11px] bg-black/60 px-2 py-1 rounded-md font-mono">
                  Durasi: 01:45 Menit &bull; Kualitas HD
                </div>
              </div>

              {/* 3 Langkah Mudah */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2">
                <div className="p-4 rounded-2xl bg-blue-50/70 border border-blue-200/60">
                  <span className="w-6 h-6 rounded-full bg-blue-600 text-white text-xs font-bold flex items-center justify-center mb-2">1</span>
                  <h5 className="font-bold text-xs text-blue-900">Berdiri Berjarak 1 Meter</h5>
                  <p className="text-[11px] text-blue-700 mt-0.5">Posisikan diri tepat di hadapan kamera agar seluruh wajah masuk bingkai.</p>
                </div>

                <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200/60">
                  <span className="w-6 h-6 rounded-full bg-emerald-600 text-white text-xs font-bold flex items-center justify-center mb-2">2</span>
                  <h5 className="font-bold text-xs text-emerald-900">Tatap Lensa Kamera</h5>
                  <p className="text-[11px] text-emerald-700 mt-0.5">Wajah menghadap lurus ke depan, jangan menunduk atau menoleh ke samping.</p>
                </div>

                <div className="p-4 rounded-2xl bg-indigo-50/70 border border-indigo-200/60">
                  <span className="w-6 h-6 rounded-full bg-indigo-600 text-white text-xs font-bold flex items-center justify-center mb-2">3</span>
                  <h5 className="font-bold text-xs text-indigo-900">Tunggu Notifikasi Hijau</h5>
                  <p className="text-[11px] text-indigo-700 mt-0.5">Bunyi 'BIP' dan kartu hijau akan muncul. Presensi Anda telah tersimpan!</p>
                </div>
              </div>
            </div>
          )}

          {activeVideoTab === 'TIPS' && (
            <div className="space-y-3">
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                  <Lightbulb className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-bold text-sm text-slate-800">Lepas Kacamata Hitam & Topi</h4>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Kacamata hitam pekat atau tepi topi dapat menghalangi mata dan dahi yang merupakan fitur biometrik penting ArcFace.
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-bold text-sm text-slate-800">Liveness Anti-Spoofing</h4>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Sistem dilengkapi sensor anti-spoofing otomatis. Menggunakan foto cetak atau foto dari layar HP akan ditolak secara otomatis oleh sistem.
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center shrink-0">
                  <Smile className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-bold text-sm text-slate-800">Ekspresi Wajah Alami</h4>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Cukup rileks dengan senyum tipis alami. Tidak perlu memicingkan mata atau bergerak terlalu cepat saat melintas.
                  </p>
                </div>
              </div>
            </div>
          )}

          {activeVideoTab === 'FAQ' && (
            <div className="space-y-3 text-xs">
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                <h5 className="font-bold text-slate-800">Bagaimana jika wajah saya gagal terdeteksi?</h5>
                <p className="text-slate-600 mt-1">
                  Minta bantuan kepada bapak/ibu guru piket di gerbang untuk melakukan <em>Verifikasi Manual</em> melalui portal dashboard guru, atau daftarkan ulang foto sampel wajah di Face Enrollment Studio.
                </p>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                <h5 className="font-bold text-slate-800">Apakah saya perlu absen lagi jika sudah melintas di gerbang?</h5>
                <p className="text-slate-600 mt-1">
                  Tidak perlu. Kamera in-motion di gerbang otomatis mencatat kehadiran Anda. Sistem memiliki cooldown 10 menit agar tidak terjadi pencatatan ganda.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

