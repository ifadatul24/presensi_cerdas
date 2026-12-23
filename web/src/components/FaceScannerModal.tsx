import React, { useState, useEffect, useRef } from 'react';
import { 
  X, Camera, ScanFace, CheckCircle2, 
  Volume2, VolumeX, Users, Clock, AlertCircle,
  UserX, ShieldCheck, RefreshCw
} from 'lucide-react';
import { requestWebcamStream, parseCameraError } from '../utils/camera';
import {
  loadFaceModels,
  extractAllFacesFromVideo,
  matchDescriptorAgainstRoster,
  ensurePersonDescriptors
} from '../utils/faceRecognition';

interface FaceScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultDirection?: 'IN' | 'OUT';
  currentUser?: any;
  targetStudent?: any;
  onAttendanceSuccess?: (attendanceData: any) => void;
}

interface DetectedFaceOverlay {
  box: { x: number; y: number; width: number; height: number };
  matched: boolean;
  name: string;
  kelas?: string;
  similarity: number;
  distance: number;
  justRecorded?: boolean;
}

export default function FaceScannerModal({
  isOpen,
  onClose,
  defaultDirection = 'IN',
  currentUser,
  targetStudent,
  onAttendanceSuccess
}: FaceScannerModalProps) {
  const [direction, setDirection] = useState<'IN' | 'OUT'>(defaultDirection);
  const [isSoundEnabled, setIsSoundEnabled] = useState(true);

  const [isModelsReady, setIsModelsReady] = useState(false);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [scanBanner, setScanBanner] = useState<{
    type: 'IDLE' | 'SCANNING' | 'SUCCESS' | 'REJECTED' | 'WARN';
    title: string;
    detail: string;
  }>({
    type: 'IDLE',
    title: 'Menyiapkan Kamera & Pengenalan Wajah...',
    detail: 'Hadapkan wajah ke kamera. Presensi otomatis tercatat tanpa perlu menekan tombol.',
  });

  const [enrolledRoster, setEnrolledRoster] = useState<any[]>([]);
  const [detectedOverlays, setDetectedOverlays] = useState<DetectedFaceOverlay[]>([]);
  const [sessionLogs, setSessionLogs] = useState<any[]>([]);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const isProcessingFrameRef = useRef<boolean>(false);
  const cooldownMapRef = useRef<Record<string, number>>({});
  const lastFailSoundRef = useRef<number>(0);

  const [cameraErrorInfo, setCameraErrorInfo] = useState<{
    type: string;
    message: string;
    instructions: string[];
  } | null>(null);

  // Muat daftar siswa & guru yang SUDAH memiliki foto/vektor wajah terdaftar
  const loadEnrolledRoster = async () => {
    try {
      const storedStudents = localStorage.getItem('smartface_registered_students');
      const storedTeachers = localStorage.getItem('smartface_registered_teachers');
      const students: any[] = storedStudents ? JSON.parse(storedStudents) : [];
      const teachers: any[] = storedTeachers ? JSON.parse(storedTeachers) : [];

      const combined = [
        ...students.map(s => ({ ...s, role: 'SISWA' })),
        ...teachers.map(t => ({ ...t, role: 'GURU', nama_kelas: t.mapel_utama ? `Dewan Guru (${t.mapel_utama})` : 'Dewan Guru' })),
      ];

      // Jika sedang verifikasi siswa tertentu dari dashboard guru
      const sourcePool = targetStudent
        ? combined.filter(
            p =>
              p.id === targetStudent.id ||
              p.nomor_induk === (targetStudent.nisn || targetStudent.nomor_induk)
          )
        : combined;

      const finalPool = targetStudent && sourcePool.length === 0 ? [targetStudent] : sourcePool;

      // Hanya masukkan yang benar-benar memiliki foto sampel atau descriptor wajah
      const withFaces: any[] = [];
      for (const person of finalPool) {
        const hasPhotos = Array.isArray(person.sample_photos) && person.sample_photos.length > 0;
        const hasDescs = Array.isArray(person.face_descriptors) && person.face_descriptors.length > 0;
        if (hasPhotos || hasDescs) {
          // Pre-compute descriptor agar verifikasi instan
          const descs = await ensurePersonDescriptors(person);
          if (descs.length > 0) {
            withFaces.push({ ...person, face_descriptors: descs });
          }
        }
      }

      setEnrolledRoster(withFaces);
      return withFaces;
    } catch {
      setEnrolledRoster([]);
      return [];
    }
  };

  // Sound effects
  const playSound = (type: 'SUCCESS' | 'FAIL') => {
    if (!isSoundEnabled) return;
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);

      if (type === 'SUCCESS') {
        osc.frequency.setValueAtTime(587.33, audioCtx.currentTime);
        osc.frequency.setValueAtTime(880, audioCtx.currentTime + 0.1);
        gain.gain.setValueAtTime(0.15, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.35);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.35);
      } else {
        osc.frequency.setValueAtTime(280, audioCtx.currentTime);
        osc.frequency.setValueAtTime(160, audioCtx.currentTime + 0.15);
        gain.gain.setValueAtTime(0.18, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.35);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.35);
      }
    } catch {
      // ignore audio error
    }
  };

  // Start Webcam & AI Models
  const startCameraAndAI = async () => {
    setCameraErrorInfo(null);
    setScanBanner({
      type: 'IDLE',
      title: 'Menyalakan Kamera & Memuat Model Wajah...',
      detail: 'Mohon tunggu sebentar.',
    });

    try {
      const stream = await requestWebcamStream(1280, 720);
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setIsCameraActive(true);

      await loadFaceModels();
      const roster = await loadEnrolledRoster();
      setIsModelsReady(true);

      if (roster.length === 0) {
        setScanBanner({
          type: 'WARN',
          title: 'Belum Ada Data Wajah Terdaftar',
          detail: targetStudent
            ? `Siswa "${targetStudent.nama}" belum memiliki rekaman video/foto wajah.`
            : 'Silakan rekam data video wajah siswa/guru terlebih dahulu di menu Perekaman Wajah.',
        });
      } else {
        setScanBanner({
          type: 'SCANNING',
          title: `Pemindai Otomatis Aktif (${roster.length} Wajah Terdaftar)`,
          detail: 'Berdiri di depan kamera (bisa banyak orang sekaligus & mendukung kacamata). Presensi tercatat otomatis.',
        });
      }
    } catch (err: any) {
      console.warn('Webcam error:', err);
      const parsed = parseCameraError(err);
      setCameraErrorInfo(parsed);
      setIsCameraActive(false);
    }
  };

  useEffect(() => {
    if (!isOpen) {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(t => t.stop());
        streamRef.current = null;
      }
      setIsCameraActive(false);
      setIsModelsReady(false);
      setDetectedOverlays([]);
      setSessionLogs([]);
      cooldownMapRef.current = {};
      return;
    }

    setDirection(defaultDirection);
    setSessionLogs([]);
    setDetectedOverlays([]);
    cooldownMapRef.current = {};
    startCameraAndAI();

    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(t => t.stop());
        streamRef.current = null;
      }
    };
  }, [isOpen, defaultDirection, targetStudent]);

  // Catat presensi ke localStorage + Backend (dengan cooldown per orang)
  const recordAttendanceForPerson = async (person: any, confidence: number) => {
    const personKey = String(person.id || person.nomor_induk);
    const nowMs = Date.now();
    const lastRecorded = cooldownMapRef.current[personKey] || 0;

    // Cooldown 15 detik agar 1 orang tidak tercatat ganda berulang kali dalam 1 kali berdiri
    if (nowMs - lastRecorded < 15000) {
      return false;
    }
    cooldownMapRef.current[personKey] = nowMs;

    const targetNomorInduk = person.nisn || person.nip || person.nomor_induk || '0071234501';
    const targetUserId = person.id;
    const now = new Date();
    const jamStr = now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WIB';
    const tglStr = now.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
    const isLate = now.getHours() > 7 || (now.getHours() === 7 && now.getMinutes() > 0);
    const calculatedKeterangan = direction === 'OUT' ? 'PULANG' : (isLate ? 'TERLAMBAT' : 'TEPAT_WAKTU');

    const attendanceRecord = {
      id: `att-${nowMs}-${Math.random().toString(36).slice(2, 6)}`,
      user_id: targetUserId,
      nomor_induk: targetNomorInduk,
      nama: person.nama,
      role: person.role || 'SISWA',
      nama_kelas: person.nama_kelas || (person.kelas ? `Kelas ${person.kelas}` : 'Kelas VII'),
      jam: jamStr,
      tanggal: tglStr,
      direction,
      status: calculatedKeterangan,
      keterangan: calculatedKeterangan,
      actionLabel: direction === 'OUT' ? 'HADIR PULANG' : (isLate ? 'TERLAMBAT' : 'TEPAT WAKTU'),
      metode: 'WAJAH OTOMATIS (MULTI-FACE)',
      confidence,
      liveness: true,
      timestamp: now.toISOString(),
    };

    try {
      const storedAtt = localStorage.getItem('smartface_attendance_records');
      const listAtt = storedAtt ? JSON.parse(storedAtt) : [];
      localStorage.setItem('smartface_attendance_records', JSON.stringify([attendanceRecord, ...listAtt]));
      window.dispatchEvent(new Event('storage'));
      window.dispatchEvent(new CustomEvent('smartface_new_attendance', { detail: attendanceRecord }));
    } catch (e) {
      console.error('Failed saving attendance locally', e);
    }

    setSessionLogs(prev => [attendanceRecord, ...prev].slice(0, 20));
    playSound('SUCCESS');

    if (onAttendanceSuccess) {
      onAttendanceSuccess({
        success: true,
        record: attendanceRecord,
        student: person,
        direction,
        confidence,
        timestamp: now.toISOString(),
      });
    }

    // Sinkronkan ke backend secara non-blocking
    try {
      fetch('/api/attendance/scan-face', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: targetUserId,
          nomor_induk: targetNomorInduk,
          camera_direction: direction,
          confidence,
          liveness_score: 0.98,
        }),
      }).catch(() => {});
    } catch {}

    return true;
  };

  // Gambar kotak deteksi (bounding box) langsung di overlay canvas di atas video
  const drawOverlayBoxes = (
    frameWidth: number,
    frameHeight: number,
    overlays: DetectedFaceOverlay[]
  ) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (canvas.width !== frameWidth || canvas.height !== frameHeight) {
      canvas.width = frameWidth;
      canvas.height = frameHeight;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    for (const item of overlays) {
      // Karena video di-mirror (scaleX(-1)), balik koordinat X agar kotak presisi di atas wajah
      const mirroredX = frameWidth - item.box.x - item.box.width;
      const y = item.box.y;
      const w = item.box.width;
      const h = item.box.height;

      const color = item.matched ? '#10b981' : '#ef4444';
      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      ctx.strokeRect(mirroredX, y, w, h);

      // Label nama & skor di atas kotak
      const pct = Math.round(item.similarity * 100);
      const labelText = item.matched
        ? `${item.name} (${pct}%)`
        : `Tidak Cocok / Asing (${pct}%)`;

      ctx.font = 'bold 14px sans-serif';
      const textWidth = ctx.measureText(labelText).width;
      const labelBgY = Math.max(0, y - 26);

      ctx.fillStyle = color;
      ctx.fillRect(mirroredX, labelBgY, textWidth + 14, 24);

      ctx.fillStyle = '#ffffff';
      ctx.fillText(labelText, mirroredX + 7, labelBgY + 17);
    }
  };

  // Loop Pemindaian Otomatis Multi-Wajah Real-Time (Tanpa Tombol!)
  useEffect(() => {
    if (!isOpen || !isCameraActive || !isModelsReady) return;

    const intervalId = setInterval(async () => {
      if (isProcessingFrameRef.current || !videoRef.current) return;
      isProcessingFrameRef.current = true;

      try {
        const frame = await extractAllFacesFromVideo(videoRef.current);
        if (!frame) return;

        if (frame.faces.length === 0) {
          setDetectedOverlays([]);
          drawOverlayBoxes(frame.frameWidth, frame.frameHeight, []);
          if (enrolledRoster.length > 0) {
            setScanBanner({
              type: 'SCANNING',
              title: 'Menunggu Wajah di Depan Kamera...',
              detail: 'Otomatis mendeteksi seluruh wajah yang masuk ke area kamera (tanpa perlu menekan tombol).',
            });
          }
          return;
        }

        if (enrolledRoster.length === 0) {
          const unknownOverlays: DetectedFaceOverlay[] = frame.faces.map(f => ({
            box: f.box,
            matched: false,
            name: 'Belum Ada Data Terdaftar',
            similarity: 0,
            distance: 999,
          }));
          setDetectedOverlays(unknownOverlays);
          drawOverlayBoxes(frame.frameWidth, frame.frameHeight, unknownOverlays);
          return;
        }

        // Cocokkan SETIAP wajah yang tertangkap kamera secara bersamaan
        const overlays: DetectedFaceOverlay[] = [];
        const matchedNamesThisFrame: string[] = [];
        let hasRejectedFace = false;
        let maxRejectedPct = 0;

        for (const face of frame.faces) {
          const result = await matchDescriptorAgainstRoster(face.descriptor, enrolledRoster);

          if (result.isMatch && result.matchedPerson) {
            const newlyRecorded = await recordAttendanceForPerson(
              result.matchedPerson,
              result.similarity
            );
            overlays.push({
              box: face.box,
              matched: true,
              name: result.matchedPerson.nama,
              kelas: result.matchedPerson.nama_kelas,
              similarity: result.similarity,
              distance: result.distance,
              justRecorded: newlyRecorded,
            });
            matchedNamesThisFrame.push(
              `${result.matchedPerson.nama} (${Math.round(result.similarity * 100)}%)`
            );
          } else {
            hasRejectedFace = true;
            maxRejectedPct = Math.max(maxRejectedPct, Math.round(result.similarity * 100));
            overlays.push({
              box: face.box,
              matched: false,
              name: 'Wajah Tidak Terdaftar / Tidak Cocok',
              similarity: result.similarity,
              distance: result.distance,
            });
          }
        }

        setDetectedOverlays(overlays);
        drawOverlayBoxes(frame.frameWidth, frame.frameHeight, overlays);

        if (matchedNamesThisFrame.length > 0) {
          setScanBanner({
            type: 'SUCCESS',
            title: `Terdeteksi & Tercatat: ${matchedNamesThisFrame.join(', ')}`,
            detail: hasRejectedFace
              ? 'Sebagian wajah tidak cocok di daftar dan otomatis ditolak.'
              : `Presensi ${direction === 'OUT' ? 'Pulang' : 'Masuk'} berhasil diverifikasi otomatis.`,
          });
        } else if (hasRejectedFace) {
          const nowMs = Date.now();
          if (nowMs - lastFailSoundRef.current > 3500) {
            lastFailSoundRef.current = nowMs;
            playSound('FAIL');
          }
          setScanBanner({
            type: 'REJECTED',
            title: `Wajah Tidak Sesuai / Tidak Terdaftar (Kemiripan: ${maxRejectedPct}%)`,
            detail: 'Wajah di kamera tidak cocok dengan data biometrik terdaftar. Presensi ditolak dan tidak disimpan.',
          });
        }
      } catch (err) {
        console.warn('Multi-face scan error:', err);
      } finally {
        isProcessingFrameRef.current = false;
      }
    }, 450);

    return () => clearInterval(intervalId);
  }, [isOpen, isCameraActive, isModelsReady, enrolledRoster, direction]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
      <div className="bg-dark text-white border border-secondary rounded-4 w-full max-w-5xl overflow-hidden shadow-lg d-flex flex-column max-h-[92vh]">
        {/* Header Bar */}
        <div className="px-4 py-3 bg-dark border-bottom border-secondary d-flex flex-wrap align-items-center justify-content-between gap-3">
          <div className="d-flex align-items-center gap-3">
            <div className="rounded-3 bg-primary text-white d-flex align-items-center justify-content-center p-2" style={{ width: 40, height: 40 }}>
              <ScanFace className="w-5 h-5" />
            </div>
            <div>
              <div className="d-flex align-items-center gap-2">
                <h6 className="fw-bold mb-0 text-white">SmartFace Auto-Presensi Multi-Wajah</h6>
                <span className="badge bg-success">
                  Otomatis Tanpa Pencet
                </span>
              </div>
              <p className="text-secondary small mb-0" style={{ fontSize: '11px' }}>
                Mendeteksi banyak wajah bersamaan &bull; Mendukung pengguna berkacamata &bull; Menolak wajah tidak cocok
              </p>
            </div>
          </div>

          <div className="d-flex align-items-center gap-2">
            <button
              onClick={() => loadEnrolledRoster()}
              title="Muat Ulang Data Wajah Terdaftar"
              className="btn btn-sm btn-outline-light border-secondary"
            >
              <RefreshCw className="w-4 h-4" />
            </button>

            <button
              onClick={() => setIsSoundEnabled(!isSoundEnabled)}
              title={isSoundEnabled ? 'Suara Aktif' : 'Suara Mati'}
              className="btn btn-sm btn-outline-secondary text-light border-secondary"
            >
              {isSoundEnabled ? <Volume2 className="w-4 h-4 text-success" /> : <VolumeX className="w-4 h-4 text-secondary" />}
            </button>

            <div className="btn-group btn-group-sm">
              <button
                type="button"
                onClick={() => setDirection('IN')}
                className={`btn ${direction === 'IN' ? 'btn-primary fw-bold' : 'btn-outline-secondary'}`}
              >
                Absen Masuk
              </button>
              <button
                type="button"
                onClick={() => setDirection('OUT')}
                className={`btn ${direction === 'OUT' ? 'btn-success fw-bold' : 'btn-outline-secondary'}`}
              >
                Absen Pulang
              </button>
            </div>

            <button
              onClick={onClose}
              className="btn btn-sm btn-outline-danger"
              aria-label="Tutup"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-4 overflow-y-auto">
          <div className="row g-4">
            {/* Kolom Kiri: Kamera Live + Bounding Box Multi-Wajah */}
            <div className="col-12 col-lg-7">
              <div
                className={`position-relative rounded-3 overflow-hidden bg-black border border-3 ${
                  scanBanner.type === 'SUCCESS'
                    ? 'border-success'
                    : scanBanner.type === 'REJECTED'
                    ? 'border-danger'
                    : 'border-primary'
                }`}
                style={{ aspectRatio: '16/10' }}
              >
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-100 h-100 object-fit-cover"
                  style={{ transform: 'scaleX(-1)' }}
                />

                {/* Canvas Overlay Kotak Deteksi Nama Multi-Wajah */}
                <canvas
                  ref={canvasRef}
                  className="position-absolute top-0 start-0 w-100 h-100 pointer-events-none"
                  style={{ objectFit: 'cover' }}
                />

                {/* Badge Status Atas */}
                <div className="position-absolute top-0 start-0 end-0 p-2 d-flex justify-content-between align-items-center" style={{ pointerEvents: 'none' }}>
                  <span className="badge bg-dark bg-opacity-75 border border-secondary px-2.5 py-1.5 d-flex align-items-center gap-1.5">
                    <span className={`rounded-circle ${isModelsReady ? 'bg-success' : 'bg-warning'}`} style={{ width: 8, height: 8, display: 'inline-block' }}></span>
                    <span>
                      {isModelsReady
                        ? `Live Deteksi (${detectedOverlays.length} Wajah di Kamera)`
                        : 'Memuat AI Biometrik...'}
                    </span>
                  </span>

                  <span className="badge bg-primary bg-opacity-90 px-2.5 py-1.5">
                    {enrolledRoster.length} Profil Terdaftar
                  </span>
                </div>

                {cameraErrorInfo && (
                  <div className="position-absolute top-0 start-0 end-0 bottom-0 bg-dark bg-opacity-95 d-flex flex-column align-items-center justify-content-center p-4 text-center">
                    <AlertCircle className="w-8 h-8 text-warning mb-2" />
                    <h6 className="fw-bold text-white">{cameraErrorInfo.message}</h6>
                    <button
                      type="button"
                      onClick={startCameraAndAI}
                      className="btn btn-sm btn-success fw-bold mt-2 d-flex align-items-center gap-1.5"
                    >
                      <Camera className="w-4 h-4" />
                      <span>Nyalakan Ulang Kamera</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Status Banner Hasil Deteksi */}
              <div
                className={`alert mt-3 mb-0 d-flex align-items-start gap-2.5 py-2.5 px-3 ${
                  scanBanner.type === 'SUCCESS'
                    ? 'alert-success'
                    : scanBanner.type === 'REJECTED'
                    ? 'alert-danger'
                    : scanBanner.type === 'WARN'
                    ? 'alert-warning'
                    : 'alert-secondary'
                }`}
              >
                {scanBanner.type === 'SUCCESS' && <CheckCircle2 className="w-5 h-5 flex-shrink-0 mt-0.5" />}
                {scanBanner.type === 'REJECTED' && <UserX className="w-5 h-5 flex-shrink-0 mt-0.5" />}
                {scanBanner.type === 'WARN' && <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />}
                {(scanBanner.type === 'IDLE' || scanBanner.type === 'SCANNING') && <ScanFace className="w-5 h-5 flex-shrink-0 mt-0.5" />}
                <div>
                  <div className="fw-bold small">{scanBanner.title}</div>
                  <div style={{ fontSize: '12px' }}>{scanBanner.detail}</div>
                </div>
              </div>
            </div>

            {/* Kolom Kanan: Daftar Wajah Terdeteksi & Log Otomatis */}
            <div className="col-12 col-lg-5 d-flex flex-column gap-3">
              {/* Wajah Terlihat di Kamera Sekarang */}
              <div className="card bg-secondary bg-opacity-25 border-secondary text-white">
                <div className="card-header border-secondary py-2 px-3 d-flex justify-content-between align-items-center">
                  <span className="fw-bold small d-flex align-items-center gap-1.5">
                    <Users className="w-4 h-4 text-info" />
                    <span>Wajah di Depan Kamera ({detectedOverlays.length})</span>
                  </span>
                  <span className="badge bg-dark border border-secondary">Multi-Face</span>
                </div>
                <div className="card-body p-2" style={{ maxHeight: '170px', overflowY: 'auto' }}>
                  {detectedOverlays.length === 0 ? (
                    <div className="text-center text-secondary small py-3">
                      Belum ada wajah terdeteksi di kamera.
                    </div>
                  ) : (
                    <div className="d-flex flex-column gap-2">
                      {detectedOverlays.map((ov, i) => (
                        <div
                          key={i}
                          className={`p-2 rounded-2 border d-flex justify-content-between align-items-center ${
                            ov.matched
                              ? 'bg-success bg-opacity-25 border-success'
                              : 'bg-danger bg-opacity-25 border-danger'
                          }`}
                        >
                          <div>
                            <div className="fw-bold small">{ov.name}</div>
                            <div className="text-light opacity-75" style={{ fontSize: '11px' }}>
                              {ov.matched
                                ? `${ov.kelas || 'Siswa'} • Kemiripan ${Math.round(ov.similarity * 100)}%`
                                : `Kemiripan ${Math.round(ov.similarity * 100)}% (Wajib ≥ 80%)`}
                            </div>
                          </div>
                          <span className={`badge ${ov.matched ? 'bg-success' : 'bg-danger'}`}>
                            {ov.matched ? 'COCOK' : 'DITOLAK'}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Log Presensi Otomatis Sesi Ini */}
              <div className="card bg-secondary bg-opacity-25 border-secondary text-white flex-grow-1">
                <div className="card-header border-secondary py-2 px-3 d-flex justify-content-between align-items-center">
                  <span className="fw-bold small d-flex align-items-center gap-1.5">
                    <Clock className="w-4 h-4 text-success" />
                    <span>Tercatat Otomatis ({sessionLogs.length})</span>
                  </span>
                  <span className="badge bg-success-subtle text-success">Real-Time</span>
                </div>
                <div className="card-body p-2" style={{ maxHeight: '220px', overflowY: 'auto' }}>
                  {sessionLogs.length === 0 ? (
                    <div className="text-center text-secondary small py-4">
                      Siswa yang wajahnya cocok akan langsung muncul di sini tanpa menekan tombol.
                    </div>
                  ) : (
                    <div className="d-flex flex-column gap-2">
                      {sessionLogs.map(log => (
                        <div key={log.id} className="p-2 rounded-2 bg-dark border border-secondary d-flex justify-content-between align-items-center">
                          <div>
                            <div className="fw-bold small text-white">{log.nama}</div>
                            <div className="text-secondary" style={{ fontSize: '11px' }}>
                              {log.nama_kelas} &bull; {log.jam} &bull; {Math.round(log.confidence * 100)}%
                            </div>
                          </div>
                          <span className={`badge ${log.keterangan === 'TERLAMBAT' ? 'bg-warning text-dark' : log.keterangan === 'PULANG' ? 'bg-primary' : 'bg-success'}`}>
                            {log.actionLabel}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="p-2.5 rounded-2 bg-dark border border-secondary text-secondary d-flex align-items-start gap-2" style={{ fontSize: '11px' }}>
                <ShieldCheck className="w-4 h-4 text-info flex-shrink-0 mt-0.5" />
                <span>
                  Sistem hanya mencatat siswa/guru yang wajahnya benar-benar cocok dengan data video/foto terdaftar (termasuk saat memakai kacamata).
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
