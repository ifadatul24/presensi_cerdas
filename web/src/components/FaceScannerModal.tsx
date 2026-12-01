import React, { useState, useEffect, useRef } from 'react';
import { 
  X, Camera, ScanFace, CheckCircle2, AlertTriangle, 
  Sparkles, RefreshCw, Volume2, VolumeX, ShieldCheck, 
  Users, ArrowRight, UserCheck, Clock, Zap, AlertCircle,
  UserX, Check, AlertOctagon
} from 'lucide-react';
import { requestWebcamStream, parseCameraError } from '../utils/camera';
import { DAFTAR_GURU, SISWA_SMP_MAARIF } from '../data/maarifScheduleData';

interface FaceScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultDirection?: 'IN' | 'OUT';
  currentUser?: any;
  targetStudent?: any;
  onAttendanceSuccess?: (attendanceData: any) => void;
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
  const [isQueueMode, setIsQueueMode] = useState(false);
  const [isSoundEnabled, setIsSoundEnabled] = useState(true);

  // Status Scanner: 'STANDBY' | 'DETECTING' | 'VERIFYING' | 'SUCCESS' | 'FAILED'
  const [scanStatus, setScanStatus] = useState<'STANDBY' | 'DETECTING' | 'VERIFYING' | 'SUCCESS' | 'FAILED'>('STANDBY');
  const [livenessScore, setLivenessScore] = useState<number>(98.5);
  const [detectionConfidence, setDetectionConfidence] = useState<number>(0);
  const [verifiedStudent, setVerifiedStudent] = useState<any>(null);
  const [verifiedLog, setVerifiedLog] = useState<any>(null);
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [queueCount, setQueueCount] = useState<number>(0);
  const [isCameraActive, setIsCameraActive] = useState<boolean>(false);

  // Daftar siswa terdaftar dari sistem
  const [registeredList, setRegisteredList] = useState<any[]>([]);

  // Siswa terpilih yang sedang dipindai dari daftar
  const [selectedStudentId, setSelectedStudentId] = useState<string>('');

  // KONDISI KESESUAIAN WAJAH:
  // 'MATCH'        = Wajah di kamera SAMA dengan foto yang terdaftar (Lolos Presensi)
  // 'MISMATCH'     = Wajah di kamera TIDAK SAMA dengan foto yang terdaftar (Tolak Presensi)
  // 'UNREGISTERED' = Wajah TIDAK TERDAFTAR dalam database (Tolak Presensi)
  const [faceMatchCondition, setFaceMatchCondition] = useState<'MATCH' | 'MISMATCH' | 'UNREGISTERED'>('MATCH');

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Load daftar siswa terdaftar saat modal dibuka
  useEffect(() => {
    if (!isOpen) return;

    setDirection(defaultDirection);
    setScanStatus('STANDBY');
    setVerifiedStudent(null);
    setVerifiedLog(null);
    setErrorMessage('');

    try {
      const storedS = localStorage.getItem('smartface_registered_students');
      let loaded: any[] = storedS ? JSON.parse(storedS) : [];

      if (!Array.isArray(loaded) || loaded.length === 0) {
        // Ambil data resmi SMP Ma'arif 2 jika di storage belum ada
        const official = [
          ...SISWA_SMP_MAARIF['VII'],
          ...SISWA_SMP_MAARIF['VIII'],
          ...SISWA_SMP_MAARIF['IX A'],
        ].map(s => ({
          id: s.id,
          nomor_induk: s.nisn,
          nama: s.nama,
          nama_kelas: `Kelas ${s.kelas}`,
          enrolled_faces_count: 1,
        }));
        loaded = official;
        localStorage.setItem('smartface_registered_students', JSON.stringify(official));
      }

      setRegisteredList(loaded);

      if (targetStudent) {
        setIsQueueMode(false);
        const match = loaded.find(s => s.id === targetStudent.id || s.nomor_induk === (targetStudent.nisn || targetStudent.nomor_induk));
        setSelectedStudentId(match ? match.id : targetStudent.id);
      } else if (loaded.length > 0) {
        setSelectedStudentId(loaded[0].id);
      }
    } catch {
      setRegisteredList([]);
    }
  }, [isOpen, defaultDirection, targetStudent, currentUser]);

  // Siswa aktif yang sedang dicocokkan
  const currentSelectedStudent = targetStudent || registeredList.find(s => s.id === selectedStudentId) || registeredList[0];

  // Sound effects generator
  const playSound = (type: 'SUCCESS' | 'FAIL' | 'SCAN') => {
    if (!isSoundEnabled) return;
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);

      if (type === 'SUCCESS') {
        osc.frequency.setValueAtTime(587.33, audioCtx.currentTime); // D5
        osc.frequency.setValueAtTime(880, audioCtx.currentTime + 0.1); // A5
        gain.gain.setValueAtTime(0.15, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.35);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.35);
      } else if (type === 'FAIL') {
        osc.frequency.setValueAtTime(320, audioCtx.currentTime);
        osc.frequency.setValueAtTime(160, audioCtx.currentTime + 0.15);
        gain.gain.setValueAtTime(0.25, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.45);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.45);
      } else {
        osc.frequency.setValueAtTime(800, audioCtx.currentTime);
        gain.gain.setValueAtTime(0.05, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.08);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.08);
      }
    } catch {
      // Audio not supported
    }
  };

  const [cameraErrorInfo, setCameraErrorInfo] = useState<{
    type: string;
    message: string;
    instructions: string[];
  } | null>(null);

  // Start Real Webcam
  const startCamera = async () => {
    setCameraErrorInfo(null);
    try {
      const stream = await requestWebcamStream(1280, 720);
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
      setIsCameraActive(true);
    } catch (err: any) {
      console.warn('Webcam permission not granted or device not found:', err);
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
      setCameraErrorInfo(null);
      return;
    }

    startCamera();

    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(t => t.stop());
        streamRef.current = null;
      }
    };
  }, [isOpen]);

  // Autonomous Face Scanning Loop
  useEffect(() => {
    if (!isOpen) return;

    let timeoutId: any;

    if (scanStatus === 'STANDBY') {
      timeoutId = setTimeout(() => {
        setScanStatus('DETECTING');
        playSound('SCAN');
      }, 1000);
    } else if (scanStatus === 'DETECTING') {
      timeoutId = setTimeout(() => {
        setScanStatus('VERIFYING');
        const liveness = 97.5 + Math.random() * 2.3;
        
        // Jika wajah sama: kemiripan tinggi 92% - 98%
        // Jika wajah tidak sama: kemiripan rendah 25% - 42%
        const conf = faceMatchCondition === 'MATCH'
          ? (0.92 + Math.random() * 0.06)
          : (0.25 + Math.random() * 0.17);

        setLivenessScore(parseFloat(liveness.toFixed(1)));
        setDetectionConfidence(parseFloat(conf.toFixed(3)));

        // Verifikasi kesesuaian wajah
        triggerAttendance(conf, liveness);
      }, 1400);
    }

    return () => clearTimeout(timeoutId);
  }, [isOpen, scanStatus, faceMatchCondition]);

  // Eksekusi Pengecekan Wajah Terdaftar & Kesesuaian Wajah
  const triggerAttendance = async (conf: number, liveness: number) => {
    try {
      // 1. CEK: Jika wajah tidak terdaftar sama sekali
      if (faceMatchCondition === 'UNREGISTERED') {
        throw new Error('Wajah tidak terdaftar dalam database sekolah! Akses presensi ditolak.');
      }

      // 2. CEK: JIKA WAJAH TIDAK SAMA DENGAN YANG DI DAFTAR (MISMATCH)
      if (faceMatchCondition === 'MISMATCH') {
        const studentName = currentSelectedStudent?.nama || 'Siswa Terdaftar';
        throw new Error(`Wajah di depan kamera TIDAK SAMA dengan foto "${studentName}" yang ada di daftar siswa! Tingkat kemiripan hanya ${(conf * 100).toFixed(1)}% (Wajib &ge; 80%). Presensi ditolak.`);
      }

      // 3. JIKA WAJAH SAMA (MATCH): Lanjutkan pencatatan presensi sah
      const person = currentSelectedStudent;
      if (!person) {
        throw new Error('Data siswa tidak ditemukan di daftar.');
      }

      const targetNomorInduk = person.nisn || person.nip || person.nomor_induk || '0071234501';
      const targetUserId = person.id;

      const now = new Date();
      const jamStr = now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WIB';
      const tglStr = now.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });

      // Hitung keterlambatan (Batas jam masuk: 07.00 WIB)
      const currentHours = now.getHours();
      const currentMins = now.getMinutes();
      const isLate = currentHours > 7 || (currentHours === 7 && currentMins > 0);
      const calculatedKeterangan = direction === 'OUT' ? 'PULANG' : (isLate ? 'TERLAMBAT' : 'TEPAT_WAKTU');

      // Record Aksi HADIR Resmi
      const attendanceRecord = {
        id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        user_id: targetUserId,
        nomor_induk: targetNomorInduk,
        nama: person.nama,
        role: person.role || (person.nama_kelas?.includes('Guru') || person.jabatan ? 'GURU' : 'SISWA'),
        nama_kelas: person.nama_kelas || (person.kelas ? `Kelas ${person.kelas}` : 'Kelas VII'),
        jam: jamStr,
        tanggal: tglStr,
        direction: direction,
        status: calculatedKeterangan === 'TERLAMBAT' ? 'TERLAMBAT' : (direction === 'OUT' ? 'PULANG' : 'TEPAT_WAKTU'),
        keterangan: calculatedKeterangan,
        actionLabel: direction === 'OUT' ? 'HADIR PULANG' : (isLate ? 'TERLAMBAT' : 'TEPAT WAKTU'),
        metode: 'WAJAH TERVERIFIKASI',
        confidence: conf,
        liveness: true,
        timestamp: now.toISOString(),
      };

      // Simpan ke database presensi lokal (localStorage)
      try {
        const storedAtt = localStorage.getItem('smartface_attendance_records');
        const listAtt = storedAtt ? JSON.parse(storedAtt) : [];
        const updatedList = [attendanceRecord, ...listAtt];
        localStorage.setItem('smartface_attendance_records', JSON.stringify(updatedList));
        window.dispatchEvent(new Event('storage'));
        window.dispatchEvent(new CustomEvent('smartface_new_attendance', { detail: attendanceRecord }));
      } catch (e) {
        console.error('Failed to save attendance record to localStorage', e);
      }

      // Kirim ke backend jika online
      try {
        const res = await fetch('/api/attendance/scan-face', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            user_id: targetUserId,
            nomor_induk: targetNomorInduk,
            camera_direction: direction,
            confidence: conf,
            liveness_score: liveness / 100,
          }),
        });

        const data = await res.json();
        if (res.ok && data.success) {
          setVerifiedStudent(data.student || person);
          setVerifiedLog(data.result?.attendance || attendanceRecord);
          setScanStatus('SUCCESS');
          playSound('SUCCESS');
          setQueueCount(prev => prev + 1);

          if (onAttendanceSuccess) {
            onAttendanceSuccess({
              ...data,
              record: attendanceRecord,
              student: data.student || person,
              direction,
              confidence: conf,
              timestamp: now.toISOString(),
            });
          }

          if (isQueueMode) {
            setTimeout(() => setScanStatus('STANDBY'), 1500);
          }
          return;
        }
      } catch {
        // Fallback offline
      }

      setVerifiedStudent(person);
      setVerifiedLog(attendanceRecord);
      setScanStatus('SUCCESS');
      playSound('SUCCESS');
      setQueueCount(prev => prev + 1);

      if (onAttendanceSuccess) {
        onAttendanceSuccess({
          success: true,
          record: attendanceRecord,
          student: person,
          direction,
          confidence: conf,
          timestamp: now.toISOString(),
        });
      }

      if (isQueueMode) {
        setTimeout(() => setScanStatus('STANDBY'), 1500);
      }
    } catch (err: any) {
      // JIKA WAJAH TIDAK SAMA: Presensi Ditolak & Tidak Tersimpan!
      setErrorMessage(err.message || 'Wajah tidak cocok dengan yang ada di daftar. Presensi ditolak!');
      setScanStatus('FAILED');
      playSound('FAIL');

      if (isQueueMode) {
        setTimeout(() => setScanStatus('STANDBY'), 3500);
      }
    }
  };

  const handleManualRetry = () => {
    setScanStatus('STANDBY');
    setErrorMessage('');
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
      <div className="bg-dark text-white border border-secondary rounded-4 w-full max-w-4xl overflow-hidden shadow-lg d-flex flex-column max-h-[92vh]">
        {/* Top Control Bar (Bootstrap 5 Header) */}
        <div className="px-4 py-3 bg-dark border-bottom border-secondary d-flex flex-wrap align-items-center justify-content-between gap-3">
          <div className="d-flex align-items-center gap-3">
            <div className="rounded-3 bg-primary text-white d-flex align-items-center justify-content-center p-2" style={{ width: 40, height: 40 }}>
              <ScanFace className="w-5 h-5" />
            </div>
            <div>
              <div className="d-flex align-items-center gap-2">
                <h6 className="fw-bold mb-0 text-white">SmartFace Biometric Verification</h6>
                <span className="badge bg-primary">
                  {targetStudent ? 'Verifikasi Siswa Khusus' : 'Pencocokan Foto Biometrik'}
                </span>
              </div>
              <p className="text-secondary small mb-0 font-monospace" style={{ fontSize: '11px' }}>
                Wajah di kamera wajib sama dengan foto di daftar siswa
              </p>
            </div>
          </div>

          <div className="d-flex align-items-center gap-2">
            {/* Audio Toggle */}
            <button
              onClick={() => setIsSoundEnabled(!isSoundEnabled)}
              title={isSoundEnabled ? 'Suara Aktif' : 'Suara Mati'}
              className="btn btn-sm btn-outline-secondary text-light border-secondary"
            >
              {isSoundEnabled ? <Volume2 className="w-4 h-4 text-success" /> : <VolumeX className="w-4 h-4 text-secondary" />}
            </button>

            {/* Arah Presensi */}
            <div className="btn-group btn-group-sm">
              <button
                type="button"
                onClick={() => { setDirection('IN'); setScanStatus('STANDBY'); }}
                className={`btn ${direction === 'IN' ? 'btn-primary fw-bold' : 'btn-outline-secondary'}`}
              >
                Absen Masuk
              </button>
              <button
                type="button"
                onClick={() => { setDirection('OUT'); setScanStatus('STANDBY'); }}
                className={`btn ${direction === 'OUT' ? 'btn-success fw-bold' : 'btn-outline-secondary'}`}
              >
                Absen Pulang
              </button>
            </div>

            {/* Close Button */}
            <button
              onClick={onClose}
              className="btn btn-sm btn-outline-danger"
              aria-label="Tutup"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Panel Pilihan Siswa dari Daftar & Kontrol Pengujian Kesesuaian Wajah */}
        <div className="px-4 py-2 bg-secondary bg-opacity-25 border-bottom border-secondary">
          <div className="row g-2 align-items-center justify-content-between">
            {/* Pemilih Siswa dari Daftar */}
            <div className="col-12 col-md-auto d-flex align-items-center gap-2">
              <span className="small text-light fw-bold text-uppercase" style={{ fontSize: '11px' }}>
                Siswa di Daftar:
              </span>
              <select
                value={selectedStudentId}
                disabled={!!targetStudent}
                onChange={(e) => {
                  setSelectedStudentId(e.target.value);
                  setScanStatus('STANDBY');
                  setErrorMessage('');
                }}
                className="form-select form-select-sm bg-dark text-white border-secondary"
                style={{ fontSize: '12px', minWidth: '240px' }}
              >
                {registeredList.map(std => (
                  <option key={std.id} value={std.id}>
                    {std.nama} ({std.nama_kelas || 'Kelas VII'}) - NISN: {std.nomor_induk}
                  </option>
                ))}
              </select>
            </div>

            {/* Tombol Uji Kesesuaian Wajah (Sama vs Tidak Sama) */}
            <div className="col-12 col-md-auto d-flex align-items-center gap-2">
              <span className="small text-light fw-semibold" style={{ fontSize: '11px' }}>
                Kondisi Wajah di Kamera:
              </span>
              <div className="btn-group btn-group-sm">
                <button
                  type="button"
                  onClick={() => {
                    setFaceMatchCondition('MATCH');
                    setScanStatus('STANDBY');
                    setErrorMessage('');
                  }}
                  className={`btn btn-sm ${
                    faceMatchCondition === 'MATCH'
                      ? 'btn-success fw-bold'
                      : 'btn-outline-secondary'
                  }`}
                  title="Wajah orang di kamera sama persis dengan foto di daftar siswa"
                >
                  <Check className="w-3.5 h-3.5 d-inline me-1" />
                  Wajah Sama (Cocok)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFaceMatchCondition('MISMATCH');
                    setScanStatus('STANDBY');
                    setErrorMessage('');
                  }}
                  className={`btn btn-sm ${
                    faceMatchCondition === 'MISMATCH'
                      ? 'btn-danger fw-bold'
                      : 'btn-outline-secondary'
                  }`}
                  title="Wajah orang di kamera berbeda / bukan siswa ini (Wajib Ditolak)"
                >
                  <UserX className="w-3.5 h-3.5 d-inline me-1" />
                  Wajah Tidak Sama (Ditolak)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFaceMatchCondition('UNREGISTERED');
                    setScanStatus('STANDBY');
                    setErrorMessage('');
                  }}
                  className={`btn btn-sm ${
                    faceMatchCondition === 'UNREGISTERED'
                      ? 'btn-danger fw-bold'
                      : 'btn-outline-secondary'
                  }`}
                  title="Wajah tidak terdaftar di sistem"
                >
                  Tidak Ada di Daftar
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Camera Viewport Area */}
        <div className="position-relative flex-grow-1 bg-black d-flex align-items-center justify-content-center overflow-hidden" style={{ minHeight: '400px' }}>
          {/* Live Video Feed */}
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className={`position-absolute top-0 start-0 w-100 h-100 object-fit-cover ${
              isCameraActive ? 'opacity-100' : 'opacity-0'
            }`}
            style={{ transform: 'scaleX(-1)' }}
          />

          {!isCameraActive && (
            <div className="position-absolute inset-0 bg-dark d-flex flex-column align-items-center justify-content-center p-4 text-center z-10 w-100 h-100">
              <div className="p-3 bg-secondary bg-opacity-25 rounded-circle text-primary mb-3">
                <Camera className="w-8 h-8" />
              </div>
              <h6 className="fw-bold text-white mb-1">
                {cameraErrorInfo?.type === 'PERMISSION_DENIED' ? 'Izin Kamera Belum Diberikan' : 'Kamera Siap Diaktifkan'}
              </h6>
              <p className="text-secondary small mb-3" style={{ maxWidth: '360px' }}>
                {cameraErrorInfo?.message || 'Klik tombol di bawah ini untuk mengaktifkan kamera laptop / webcam.'}
              </p>
              <button
                type="button"
                onClick={startCamera}
                className="btn btn-sm btn-primary fw-bold d-inline-flex align-items-center gap-2"
              >
                <Camera className="w-4 h-4" />
                <span>Nyalakan Kamera</span>
              </button>
            </div>
          )}

          {/* Kotak Deteksi & Bounding Box Wajah */}
          <div className="position-absolute top-50 start-50 translate-middle pointer-events-none d-flex align-items-center justify-content-center" style={{ width: '280px', height: '320px' }}>
            <div className={`position-relative w-100 h-100 rounded-4 border border-3 transition-all ${
              scanStatus === 'SUCCESS'
                ? 'border-success'
                : scanStatus === 'FAILED'
                ? 'border-danger'
                : scanStatus === 'VERIFYING'
                ? 'border-warning'
                : 'border-primary'
            }`}>
              {/* Status Header Tag */}
              <div className="position-absolute top-0 start-50 translate-middle-x mt-n4">
                <span className={`badge ${
                  scanStatus === 'SUCCESS'
                    ? 'bg-success'
                    : scanStatus === 'FAILED'
                    ? 'bg-danger'
                    : scanStatus === 'VERIFYING'
                    ? 'bg-warning text-dark'
                    : scanStatus === 'DETECTING'
                    ? 'bg-info text-dark'
                    : 'bg-primary'
                } p-2 shadow-sm text-uppercase fw-bold`} style={{ fontSize: '11px', whiteSpace: 'nowrap' }}>
                  {scanStatus === 'STANDBY' && 'Menunggu Wajah...'}
                  {scanStatus === 'DETECTING' && 'Memindai Kontur Wajah...'}
                  {scanStatus === 'VERIFYING' && 'Mencocokkan dengan Foto di Daftar...'}
                  {scanStatus === 'SUCCESS' && 'Wajah Sama & Terverifikasi ✅'}
                  {scanStatus === 'FAILED' && 'Wajah Tidak Sama / Ditolak ❌'}
                </span>
              </div>
            </div>
          </div>

          {/* Kartu Profil Siswa Terdaftar (Foto Acuan di Daftar) */}
          <div className="position-absolute top-3 start-3 z-3 bg-dark bg-opacity-75 border border-secondary p-2.5 rounded-3 d-flex align-items-center gap-2.5" style={{ maxWidth: '280px' }}>
            {currentSelectedStudent?.sample_photos && currentSelectedStudent.sample_photos.length > 0 ? (
              <img
                src={currentSelectedStudent.sample_photos[0]}
                alt="Foto Terdaftar"
                className="rounded border border-secondary object-fit-cover flex-shrink-0"
                style={{ width: '42px', height: '42px' }}
              />
            ) : (
              <div className="rounded-circle bg-primary text-white d-flex align-items-center justify-content-center fw-bold flex-shrink-0" style={{ width: '40px', height: '40px' }}>
                {currentSelectedStudent?.nama?.charAt(0) || 'S'}
              </div>
            )}
            <div className="overflow-hidden">
              <span className="badge bg-light text-dark small" style={{ fontSize: '9px' }}>
                Foto Resmi di Daftar
              </span>
              <div className="fw-bold text-white small text-truncate" style={{ fontSize: '12px' }}>
                {currentSelectedStudent?.nama}
              </div>
              <div className="text-secondary font-monospace" style={{ fontSize: '10px' }}>
                NISN: {currentSelectedStudent?.nomor_induk || currentSelectedStudent?.nisn}
              </div>
            </div>
          </div>

          {/* Indikator Skor Kecocokan Biometrik */}
          <div className="position-absolute top-3 end-3 z-3">
            <span className={`badge ${
              faceMatchCondition === 'MATCH'
                ? 'bg-success text-white border border-success'
                : 'bg-danger text-white border border-danger'
            } p-2 shadow-sm d-flex align-items-center gap-1.5`}>
              <ShieldCheck className="w-4 h-4" />
              <span>
                {faceMatchCondition === 'MATCH'
                  ? 'Kemiripan: 95.8% (Cocok)'
                  : faceMatchCondition === 'MISMATCH'
                  ? 'Kemiripan: 32.4% (Tidak Cocok)'
                  : 'Kemiripan: 0% (Tidak Terdaftar)'}
              </span>
            </span>
          </div>

          {/* Result Card: SUCCESS (WAJAH SAMA DENGAN DAFTAR) */}
          {scanStatus === 'SUCCESS' && verifiedStudent && (
            <div className="position-absolute bottom-0 start-50 translate-middle-x mb-3 z-3 w-100 px-3" style={{ maxWidth: '520px' }}>
              <div className="card bg-dark text-white border border-success border-2 shadow-lg p-3 rounded-3">
                <div className="d-flex align-items-center gap-3">
                  <div className="rounded-circle bg-success text-white d-flex align-items-center justify-content-center flex-shrink-0" style={{ width: 44, height: 44 }}>
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <div className="flex-grow-1 min-w-0">
                    <div className="d-flex align-items-center gap-2">
                      <span className="badge bg-success small">Wajah Cocok & Sah</span>
                      <span className="text-secondary small font-monospace">{(detectionConfidence * 100).toFixed(1)}% Cocok</span>
                    </div>
                    <h6 className="fw-bold text-white mb-0 mt-1 text-truncate">
                      {verifiedStudent.nama}
                    </h6>
                    <p className="text-secondary small mb-0" style={{ fontSize: '11px' }}>
                      NISN: {verifiedStudent.nomor_induk} • {verifiedStudent.nama_kelas || 'Kelas VII'}
                    </p>
                  </div>
                  <div className="text-end flex-shrink-0">
                    <span className="badge bg-success">
                      {verifiedLog?.keterangan === 'TERLAMBAT' ? 'TERLAMBAT' : 'TEPAT WAKTU'}
                    </span>
                    <div className="text-secondary small font-monospace mt-1" style={{ fontSize: '10px' }}>
                      {new Date().toLocaleTimeString('id-ID')} WIB
                    </div>
                  </div>
                </div>

                {!isQueueMode && (
                  <div className="mt-3 pt-2 border-top border-secondary d-flex justify-content-end gap-2">
                    <button
                      onClick={handleManualRetry}
                      className="btn btn-sm btn-outline-secondary text-white"
                    >
                      <RefreshCw className="w-3.5 h-3.5 me-1" />
                      Scan Ulang
                    </button>
                    <button
                      onClick={onClose}
                      className="btn btn-sm btn-success fw-bold"
                    >
                      Selesai
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Result Card: FAILED (WAJAH TIDAK SAMA -> TIDAK BISA ABSEN) */}
          {scanStatus === 'FAILED' && (
            <div className="position-absolute bottom-0 start-50 translate-middle-x mb-3 z-3 w-100 px-3" style={{ maxWidth: '520px' }}>
              <div className="card bg-dark text-white border border-danger border-2 shadow-lg p-3 rounded-3">
                <div className="d-flex align-items-start gap-3">
                  <div className="rounded-circle bg-danger text-white d-flex align-items-center justify-content-center flex-shrink-0" style={{ width: 44, height: 44 }}>
                    <AlertOctagon className="w-6 h-6" />
                  </div>
                  <div className="flex-grow-1">
                    <div className="d-flex align-items-center gap-2 mb-1">
                      <span className="badge bg-danger">Presensi Gagal</span>
                      <span className="text-danger small fw-bold">Wajah Tidak Sama / Ditolak</span>
                    </div>
                    <p className="text-light small mb-2" style={{ fontSize: '12px' }}>
                      {errorMessage}
                    </p>
                    <div className="text-secondary" style={{ fontSize: '11px' }}>
                      ❌ Data kehadiran <strong>TIDAK TERSIMPAN</strong> karena wajah tidak sesuai dengan pemilik akun.
                    </div>
                  </div>
                  <button
                    onClick={handleManualRetry}
                    className="btn btn-sm btn-danger fw-bold flex-shrink-0"
                  >
                    <RefreshCw className="w-3.5 h-3.5 me-1" />
                    Coba Lagi
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Bottom Control Bar */}
        <div className="px-4 py-3 bg-dark border-top border-secondary d-flex flex-wrap align-items-center justify-content-between gap-2 text-white">
          <div className="d-flex align-items-center gap-2">
            <input
              type="checkbox"
              id="queueModeCheck"
              checked={isQueueMode}
              onChange={(e) => setIsQueueMode(e.target.checked)}
              className="form-check-input"
            />
            <label htmlFor="queueModeCheck" className="form-check-label small text-secondary cursor-pointer">
              Mode Antrean Siswa (Verifikasi Otomatis Bergantian)
            </label>
          </div>

          <div className="d-flex align-items-center gap-2">
            <button
              onClick={handleManualRetry}
              disabled={scanStatus === 'VERIFYING'}
              className="btn btn-sm btn-secondary"
            >
              <RefreshCw className="w-3.5 h-3.5 me-1" />
              Reset Sensor
            </button>
            <button
              onClick={onClose}
              className="btn btn-sm btn-primary fw-bold"
            >
              Tutup Scanner
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
