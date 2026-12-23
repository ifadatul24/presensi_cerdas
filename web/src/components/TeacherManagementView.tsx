import React, { useState, useEffect, useRef } from 'react';
import {
  Users, Plus, Search, Trash2, Camera, CheckCircle2,
  AlertCircle, ShieldCheck, Sparkles, Filter, RefreshCw,
  GraduationCap, UserPlus, X, Check, Video,
  BookOpen, Award, Briefcase, Phone
} from 'lucide-react';
import { requestWebcamStream, parseCameraError } from '../utils/camera';
import {
  analyzeVideoPoseAndExpression,
  extractFaceDescriptorFromDataUrl
} from '../utils/faceRecognition';

const TEACHER_VIDEO_POSES = [
  { key: 'FRONTAL', label: '1. Hadap Depan' },
  { key: 'TURN_RIGHT', label: '2. Noleh Kanan' },
  { key: 'TURN_LEFT', label: '3. Noleh Kiri' },
  { key: 'SMILE', label: '4. Senyum' },
  { key: 'BLINK', label: '5. Berkedip' },
] as const;

export interface TeacherItem {
  id: string;
  nomor_induk: string; // NIP
  nama: string;
  jabatan: string;
  mapel_utama: string;
  kode_mapel?: string;
  telepon?: string;
  email?: string;
  enrolled_faces_count: number;
  sample_photos?: string[];
  face_descriptors?: number[][];
  status_kepegawaian: 'TETAP' | 'KONTRAK' | 'HONORER';
}

const STORAGE_KEY = 'smartface_registered_teachers';

const INITIAL_DEWAN_GURU: TeacherItem[] = [
  { id: 'g0000000-0000-0000-0000-000000000001', nomor_induk: '197501012000031001', nama: 'DASUKI, S.PdI', jabatan: 'Kepala Sekolah', mapel_utama: 'PAI (Pendidikan Agama Islam)', kode_mapel: 'A', telepon: '081234567001', email: 'dasuki@maarif2pamekasan.sch.id', enrolled_faces_count: 5, status_kepegawaian: 'TETAP' },
  { id: 'g0000000-0000-0000-0000-000000000002', nomor_induk: '197802052005011002', nama: 'AGUS SUDIBYO, S.Sos', jabatan: 'Guru Pengajar', mapel_utama: 'PPKn (Pendidikan Pancasila & Kewarganegaraan)', kode_mapel: 'B', telepon: '081234567002', email: 'agus@maarif2pamekasan.sch.id', enrolled_faces_count: 4, status_kepegawaian: 'TETAP' },
  { id: 'g0000000-0000-0000-0000-000000000003', nomor_induk: '197204121998022001', nama: 'Dra. SITI FARIDAH', jabatan: 'Guru Pengajar', mapel_utama: 'Bahasa Indonesia', kode_mapel: 'C', telepon: '081234567003', email: 'faridah@maarif2pamekasan.sch.id', enrolled_faces_count: 3, status_kepegawaian: 'TETAP' },
  { id: 'g0000000-0000-0000-0000-000000000004', nomor_induk: '198406152010012003', nama: 'TARWIYATUL LAILAH, S.Pd', jabatan: 'Guru Pengajar', mapel_utama: 'IPA (Ilmu Pengetahuan Alam)', kode_mapel: 'D', telepon: '081234567004', email: 'tarwiyatul@maarif2pamekasan.sch.id', enrolled_faces_count: 5, status_kepegawaian: 'TETAP' },
  { id: 'g0000000-0000-0000-0000-000000000005', nomor_induk: '198608202011012004', nama: 'MUNIATUS ZAIROH, S.Pd', jabatan: 'Guru Pengajar', mapel_utama: 'Matematika', kode_mapel: 'E', telepon: '081234567005', email: 'muniatus@maarif2pamekasan.sch.id', enrolled_faces_count: 4, status_kepegawaian: 'TETAP' },
  { id: 'g0000000-0000-0000-0000-000000000006', nomor_induk: '198003102008011005', nama: 'SUPRIADI, SE', jabatan: 'Guru Pengajar', mapel_utama: 'IPS (Ilmu Pengetahuan Sosial)', kode_mapel: 'F', telepon: '081234567006', email: 'supriadi@maarif2pamekasan.sch.id', enrolled_faces_count: 3, status_kepegawaian: 'TETAP' },
  { id: 'g0000000-0000-0000-0000-000000000007', nomor_induk: '198711252012012006', nama: 'ASISAH, S.PdI', jabatan: 'Guru Pengajar', mapel_utama: 'Bahasa Inggris', kode_mapel: 'G', telepon: '081234567007', email: 'asisah@maarif2pamekasan.sch.id', enrolled_faces_count: 4, status_kepegawaian: 'TETAP' },
  { id: 'g0000000-0000-0000-0000-000000000008', nomor_induk: '198309142009012007', nama: 'SITI FATIMAH, SHI', jabatan: 'Guru Pengajar', mapel_utama: 'Penjas Orkes', kode_mapel: 'H', telepon: '081234567008', email: 'fatimah@maarif2pamekasan.sch.id', enrolled_faces_count: 3, status_kepegawaian: 'TETAP' },
  { id: 'g0000000-0000-0000-0000-000000000009', nomor_induk: '197905182006041008', nama: 'SAMSUL ARIFIN, M.MPd', jabatan: 'Guru Pengajar', mapel_utama: 'Prakarya', kode_mapel: 'I', telepon: '081234567009', email: 'samsul@maarif2pamekasan.sch.id', enrolled_faces_count: 5, status_kepegawaian: 'TETAP' },
  { id: 'g0000000-0000-0000-0000-000000000010', nomor_induk: '198801222014022009', nama: 'KHOZINATUL ASRORIYAH, S.Pd', jabatan: 'Guru Pengajar', mapel_utama: 'Bahasa Daerah', kode_mapel: 'J', telepon: '081234567010', email: 'khozinatul@maarif2pamekasan.sch.id', enrolled_faces_count: 4, status_kepegawaian: 'TETAP' },
  { id: 'g0000000-0000-0000-0000-000000000011', nomor_induk: '198507302010012010', nama: "SAMIATUS SA'DIYAH, S.Pd", jabatan: 'Guru Pengajar', mapel_utama: 'AZWAJA (Aswaja An-Nahdliyah)', kode_mapel: 'K', telepon: '081234567011', email: 'samiatus@maarif2pamekasan.sch.id', enrolled_faces_count: 3, status_kepegawaian: 'TETAP' },
  { id: 'g0000000-0000-0000-0000-000000000012', nomor_induk: '198904082015032011', nama: 'FAIZZATUL MUSYARROFAH, S.Pd', jabatan: 'Guru Pengajar', mapel_utama: 'SKI (Sejarah Kebudayaan Islam)', kode_mapel: 'L', telepon: '081234567012', email: 'faizzatul@maarif2pamekasan.sch.id', enrolled_faces_count: 4, status_kepegawaian: 'TETAP' },
  { id: 'g0000000-0000-0000-0000-000000000013', nomor_induk: '199012032016011012', nama: 'ACH. RIFQI WARDANA, S.Pd', jabatan: 'Guru Pengajar', mapel_utama: 'Informatika', kode_mapel: 'M', telepon: '081234567013', email: 'rifqi@maarif2pamekasan.sch.id', enrolled_faces_count: 5, status_kepegawaian: 'TETAP' },
  { id: 'g0000000-0000-0000-0000-000000000014', nomor_induk: '198205162007012013', nama: 'SITI HOTIMAH, S.Pd', jabatan: 'Wk. Kurikulum & Guru Pengajar', mapel_utama: 'Mata Pelajaran Umum', kode_mapel: '-', telepon: '081234567014', email: 'sitihotimah@maarif2pamekasan.sch.id', enrolled_faces_count: 4, status_kepegawaian: 'TETAP' },
  { id: 'g0000000-0000-0000-0000-000000000015', nomor_induk: '198109282008012014', nama: 'ANI HERAWATI', jabatan: 'Guru Pengajar', mapel_utama: 'Mata Pelajaran Umum', kode_mapel: '-', telepon: '081234567015', email: 'ani@maarif2pamekasan.sch.id', enrolled_faces_count: 3, status_kepegawaian: 'TETAP' },
  { id: 'g0000000-0000-0000-0000-000000000016', nomor_induk: '198310052009011015', nama: 'ABD. SALAM, S.Pd., M.Pd', jabatan: 'Guru Pengajar', mapel_utama: 'Mata Pelajaran Umum', kode_mapel: '-', telepon: '081234567016', email: 'salam@maarif2pamekasan.sch.id', enrolled_faces_count: 5, status_kepegawaian: 'TETAP' },
  { id: 'g0000000-0000-0000-0000-000000000017', nomor_induk: '199203172018022016', nama: 'IFADATUL MUKARROMAH', jabatan: 'Guru Pengajar', mapel_utama: 'Mata Pelajaran Umum', kode_mapel: '-', telepon: '081234567017', email: 'ifadatul@maarif2pamekasan.sch.id', enrolled_faces_count: 4, status_kepegawaian: 'TETAP' },
];

export default function TeacherManagementView() {
  const [teachers, setTeachers] = useState<TeacherItem[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        return JSON.parse(stored);
      }
      return INITIAL_DEWAN_GURU;
    } catch {
      return INITIAL_DEWAN_GURU;
    }
  });

  const [searchTerm, setSearchTerm] = useState('');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [isRecordingVideo, setIsRecordingVideo] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [recordedVideoUrl, setRecordedVideoUrl] = useState<string | null>(null);
  const [capturedSamples, setCapturedSamples] = useState<string[]>([]);
  const [capturedDescriptors, setCapturedDescriptors] = useState<number[][]>([]);
  const [videoPoseIndex, setVideoPoseIndex] = useState(0);
  const [videoPoseHint, setVideoPoseHint] = useState('Klik "Mulai Rekam Video" (Depan, Noleh Kanan/Kiri, Senyum, Berkedip)');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [cameraInstructions, setCameraInstructions] = useState<string[]>([]);

  const baselineEarRef = useRef<number>(0.29);
  const earSamplesRef = useRef<number[]>([]);
  const poseHoldRef = useRef<number>(0);
  const isPoseBusyRef = useRef<boolean>(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);

  // Form State Tambah Guru
  const [formNama, setFormNama] = useState('');
  const [formJabatan, setFormJabatan] = useState('Guru Pengajar');
  const [formMapel, setFormMapel] = useState('');
  const [formTelepon, setFormTelepon] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  // Modal Rekam Wajah untuk Guru Tertentu
  const [selectedTeacherForEnroll, setSelectedTeacherForEnroll] = useState<TeacherItem | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Sync to localStorage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(teachers));
  }, [teachers]);

  // Kamera Control
  const startCamera = async () => {
    setCameraError(null);
    setCameraInstructions([]);
    try {
      const stream = await requestWebcamStream(640, 480);
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
      setIsCameraActive(true);
    } catch (err: any) {
      console.warn('Kamera tidak dapat diakses:', err);
      const parsed = parseCameraError(err);
      setCameraError(parsed.message);
      setCameraInstructions(parsed.instructions);
      setIsCameraActive(false);
    }
  };

  const stopMediaRecorder = () => {
    try {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
    } catch {}
    setIsRecordingVideo(false);
  };

  const startMediaRecorder = () => {
    if (!streamRef.current) return;
    setCapturedSamples([]);
    setCapturedDescriptors([]);
    setVideoPoseIndex(0);
    setRecordingSeconds(0);
    poseHoldRef.current = 0;
    setRecordedVideoUrl(prev => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });

    try {
      if (typeof MediaRecorder !== 'undefined') {
        recordedChunksRef.current = [];
        const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp8')
          ? 'video/webm;codecs=vp8'
          : MediaRecorder.isTypeSupported('video/webm')
          ? 'video/webm'
          : '';
        const recorder = mimeType
          ? new MediaRecorder(streamRef.current, { mimeType })
          : new MediaRecorder(streamRef.current);

        recorder.ondataavailable = (e) => {
          if (e.data && e.data.size > 0) recordedChunksRef.current.push(e.data);
        };
        recorder.onstop = () => {
          if (recordedChunksRef.current.length > 0) {
            const blob = new Blob(recordedChunksRef.current, { type: mimeType || 'video/webm' });
            const url = URL.createObjectURL(blob);
            setRecordedVideoUrl(prev => {
              if (prev) URL.revokeObjectURL(prev);
              return url;
            });
          }
        };
        mediaRecorderRef.current = recorder;
        recorder.start(250);
      }
    } catch {}

    setIsRecordingVideo(true);
    setVideoPoseHint('1/5 Hadapkan wajah lurus ke kamera...');
  };

  const stopCamera = () => {
    stopMediaRecorder();
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    setIsCameraActive(false);
  };

  useEffect(() => {
    if (isAddModalOpen || selectedTeacherForEnroll) {
      startCamera();
    } else {
      stopCamera();
    }
    return () => {
      stopCamera();
    };
  }, [isAddModalOpen, selectedTeacherForEnroll]);

  // Timer detik rekam video guru
  useEffect(() => {
    if (!isRecordingVideo) return;
    const t = setInterval(() => setRecordingSeconds(s => s + 1), 1000);
    return () => clearInterval(t);
  }, [isRecordingVideo]);

  // Loop Rekam Video Terpandu Guru (Depan -> Noleh Kanan -> Noleh Kiri -> Senyum -> Berkedip)
  useEffect(() => {
    if (!isCameraActive || !isRecordingVideo) return;

    if (capturedSamples.length >= TEACHER_VIDEO_POSES.length) {
      setVideoPoseHint('Rekam Video Selesai (5 Pose Wajah Terekam)');
      stopMediaRecorder();
      return;
    }

    const intervalId = setInterval(async () => {
      if (isPoseBusyRef.current || !videoRef.current || videoRef.current.readyState < 2) return;
      isPoseBusyRef.current = true;
      try {
        const analysis = await analyzeVideoPoseAndExpression(videoRef.current, baselineEarRef.current);
        if (!analysis) {
          setVideoPoseHint('Arahkan wajah guru ke kamera...');
          poseHoldRef.current = 0;
          return;
        }
        const activePose = TEACHER_VIDEO_POSES[videoPoseIndex];
        if (!activePose) return;

        if (activePose.key !== 'BLINK' && analysis.ear > 0.23) {
          earSamplesRef.current.push(analysis.ear);
          if (earSamplesRef.current.length > 10) earSamplesRef.current.shift();
          baselineEarRef.current =
            earSamplesRef.current.reduce((a, b) => a + b, 0) / earSamplesRef.current.length;
        }

        let matched = false;
        if (activePose.key === 'FRONTAL') {
          matched = analysis.isFrontal;
          setVideoPoseHint(matched ? '1/5 Hadap Depan terekam ✓' : '1/5 Hadapkan wajah lurus ke kamera...');
        } else if (activePose.key === 'TURN_RIGHT') {
          matched = analysis.isTurnRight;
          setVideoPoseHint(matched ? '2/5 Noleh Kanan terekam ✓' : '2/5 Silakan noleh ke kanan...');
        } else if (activePose.key === 'TURN_LEFT') {
          matched = analysis.isTurnLeft;
          setVideoPoseHint(matched ? '3/5 Noleh Kiri terekam ✓' : '3/5 Silakan noleh ke kiri...');
        } else if (activePose.key === 'SMILE') {
          matched = analysis.isSmiling;
          setVideoPoseHint(matched ? '4/5 Senyum terekam ✓' : '4/5 Silakan tersenyum...');
        } else if (activePose.key === 'BLINK') {
          matched = analysis.isBlinking;
          setVideoPoseHint(matched ? '5/5 Berkedip terekam ✓' : '5/5 Silakan berkedip 1x...');
        }

        if (matched) {
          poseHoldRef.current += 1;
          const needHold = activePose.key === 'BLINK' ? 1 : 2;
          if (poseHoldRef.current >= needHold) {
            poseHoldRef.current = 0;
            setCapturedSamples(prev => (prev.length >= TEACHER_VIDEO_POSES.length ? prev : [...prev, analysis.snapshotDataUrl]));
            setCapturedDescriptors(prev => (prev.length >= TEACHER_VIDEO_POSES.length ? prev : [...prev, analysis.descriptor]));
            setVideoPoseIndex(prev => Math.min(TEACHER_VIDEO_POSES.length - 1, prev + 1));
          }
        } else {
          poseHoldRef.current = 0;
        }
      } catch {
      } finally {
        isPoseBusyRef.current = false;
      }
    }, 350);

    return () => clearInterval(intervalId);
  }, [isCameraActive, isRecordingVideo, videoPoseIndex, capturedSamples.length]);

  const handleToggleVideoRecord = () => {
    if (!isCameraActive) {
      startCamera();
      return;
    }
    if (isRecordingVideo) {
      stopMediaRecorder();
      setVideoPoseHint(`Rekaman video selesai (${capturedSamples.length} pose terekam).`);
    } else {
      startMediaRecorder();
    }
  };

  // Simpan Guru Baru
  const handleSaveTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const finalNama = formNama.trim();
    const finalMapel = formMapel.trim() || 'Mata Pelajaran Umum';

    if (!finalNama) {
      setFormError('Nama guru beserta gelar wajib diisi.');
      return;
    }

    let finalDescriptors = [...capturedDescriptors];
    if (finalDescriptors.length === 0 && capturedSamples.length > 0) {
      for (const sample of capturedSamples) {
        try {
          const desc = await extractFaceDescriptorFromDataUrl(sample);
          if (desc) finalDescriptors.push(desc);
        } catch {}
      }
    }

    const autoKode = 'GURU-' + (teachers.length + 1).toString().padStart(3, '0');
    const newTeacherId = 'g_' + Date.now();
    const newTeacher: TeacherItem = {
      id: newTeacherId,
      nomor_induk: autoKode,
      nama: finalNama,
      jabatan: formJabatan,
      mapel_utama: finalMapel,
      telepon: formTelepon.trim() || undefined,
      email: formEmail.trim() || undefined,
      enrolled_faces_count: capturedSamples.length,
      sample_photos: capturedSamples,
      face_descriptors: finalDescriptors,
      status_kepegawaian: 'TETAP'
    };

    try {
      const token = localStorage.getItem('auth_token');
      if (token) {
        await fetch('/api/users', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({
            nomor_induk: autoKode,
            nama: finalNama,
            email: formEmail.trim() || undefined,
            nomor_telepon: formTelepon.trim() || undefined,
            role: 'GURU',
            password: 'Guru' + Math.floor(1000 + Math.random() * 9000)
          })
        });
      }
    } catch {}

    setTeachers(prev => [...prev, newTeacher]);

    setFormNama('');
    setFormJabatan('Guru Pengajar');
    setFormMapel('');
    setFormTelepon('');
    setFormEmail('');
    setCapturedSamples([]);
    setCapturedDescriptors([]);
    setVideoPoseIndex(0);
    setRecordingSeconds(0);
    setRecordedVideoUrl(prev => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setIsAddModalOpen(false);
  };

  // Simpan Rekam Ulang Video Wajah untuk Guru
  const handleSaveEnrollmentOnly = async () => {
    if (!selectedTeacherForEnroll) return;
    if (capturedSamples.length === 0) {
      alert('Mohon rekam video wajah terlebih dahulu.');
      return;
    }

    let finalDescriptors = [...capturedDescriptors];
    if (finalDescriptors.length === 0 && capturedSamples.length > 0) {
      for (const sample of capturedSamples) {
        try {
          const desc = await extractFaceDescriptorFromDataUrl(sample);
          if (desc) finalDescriptors.push(desc);
        } catch {}
      }
    }

    const updated = teachers.map(t => {
      if (t.id === selectedTeacherForEnroll.id) {
        return {
          ...t,
          enrolled_faces_count: (t.enrolled_faces_count || 0) + capturedSamples.length,
          sample_photos: [...(t.sample_photos || []), ...capturedSamples],
          face_descriptors: [...(t.face_descriptors || []), ...finalDescriptors]
        };
      }
      return t;
    });

    setTeachers(updated);

    try {
      const token = localStorage.getItem('auth_token');
      if (token && finalDescriptors[0]) {
        await fetch(`/api/users/${selectedTeacherForEnroll.id}/enroll-face`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({
            vector_data: finalDescriptors[0],
            sample_quality_score: 0.98
          })
        });
      }
    } catch {}

    setCapturedSamples([]);
    setCapturedDescriptors([]);
    setVideoPoseIndex(0);
    setRecordingSeconds(0);
    setRecordedVideoUrl(prev => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setSelectedTeacherForEnroll(null);
  };

  // Hapus Guru
  const handleDeleteTeacher = async (id: string, nama: string) => {
    if (!window.confirm(`Yakin ingin menghapus guru "${nama}" dari sistem SmartFace?`)) {
      return;
    }

    setTeachers(prev => prev.filter(t => t.id !== id));

    try {
      const token = localStorage.getItem('auth_token');
      if (token) {
        await fetch(`/api/users/${id}`, {
          method: 'DELETE',
          headers: { 'Authorization': `Bearer ${token}` }
        });
      }
    } catch {
      // ignore
    }
  };

  // Filter
  const filteredTeachers = teachers.filter(t =>
    t.nama.toLowerCase().includes(searchTerm.toLowerCase()) ||
    t.nomor_induk.includes(searchTerm) ||
    t.mapel_utama.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-4">
      {/* Header View - Bootstrap Style */}
      <div className="card shadow-sm border rounded-3 p-4 bg-white">
        <div className="d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-3">
          <div>
            <div className="d-flex align-items-center gap-2 mb-1">
              <h4 className="fw-bolder mb-0 text-dark">
                Master Data Dewan Guru
              </h4>
              <span className="badge bg-success-subtle text-success border border-success-subtle">
                SMP Ma'arif 2 Pamekasan
              </span>
            </div>
            <p className="text-muted small mb-0">
              Data resmi 17 Dewan Guru pengajar, bidang studi mata pelajaran, dan perekaman biometrik wajah guru untuk mesin SmartFace.
            </p>
          </div>

          <button
            onClick={() => {
              setCapturedSamples([]);
              setIsAddModalOpen(true);
            }}
            className="btn btn-success fw-bold d-flex align-items-center justify-content-center gap-2 shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>+ Daftarkan Guru Baru & Rekam Wajah</span>
          </button>
        </div>
      </div>

      {/* Stats Summary Cards Khusus Guru - Bootstrap Cards */}
      <div className="row g-3">
        <div className="col-12 col-sm-4">
          <div className="card shadow-sm border-start border-4 border-success h-100">
            <div className="card-body d-flex align-items-center gap-3">
              <div className="bg-success-subtle text-success p-3 rounded-3">
                <Briefcase className="w-6 h-6" />
              </div>
              <div>
                <span className="text-uppercase fw-bold text-muted small d-block">Total Dewan Guru</span>
                <h4 className="fw-bolder mb-0 text-dark">{teachers.length} Orang</h4>
              </div>
            </div>
          </div>
        </div>

        <div className="col-12 col-sm-4">
          <div className="card shadow-sm border-start border-4 border-primary h-100">
            <div className="card-body d-flex align-items-center gap-3">
              <div className="bg-primary-subtle text-primary p-3 rounded-3">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div>
                <span className="text-uppercase fw-bold text-muted small d-block">Wajah Terdaftar</span>
                <h4 className="fw-bolder mb-0 text-primary">
                  {teachers.filter(t => t.enrolled_faces_count > 0).length} Guru
                </h4>
              </div>
            </div>
          </div>
        </div>

        <div className="col-12 col-sm-4">
          <div className="card shadow-sm border-start border-4 border-warning h-100">
            <div className="card-body d-flex align-items-center gap-3">
              <div className="bg-warning-subtle text-warning-emphasis p-3 rounded-3">
                <BookOpen className="w-6 h-6" />
              </div>
              <div>
                <span className="text-uppercase fw-bold text-muted small d-block">Mata Pelajaran Aktif</span>
                <h4 className="fw-bolder mb-0 text-dark">13 Mapel (A-M)</h4>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Search Input Bar - Bootstrap Card */}
      <div className="card shadow-sm border rounded-3 p-3 bg-white">
        <div className="d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-3">
          <div className="flex-fill" style={{ maxWidth: '400px' }}>
            <div className="input-group">
              <span className="input-group-text bg-light border-end-0">
                <Search className="w-4 h-4 text-muted" />
              </span>
              <input
                type="text"
                placeholder="Cari nama guru atau mata pelajaran..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="form-control border-start-0"
              />
            </div>
          </div>

          <span className="text-muted small fw-bold">
            Menampilkan {filteredTeachers.length} dari {teachers.length} Dewan Guru
          </span>
        </div>
      </div>

      {/* Teacher Table - Bootstrap Card */}
      <div className="card shadow-sm border rounded-3 overflow-hidden bg-white">
        <div className="table-responsive">
          <table className="table table-hover table-striped align-middle mb-0 text-sm">
            <thead className="table-light">
              <tr className="text-uppercase small text-muted">
                <th className="py-3 px-3 text-center" style={{ width: '50px' }}>No</th>
                <th className="py-3 px-3">Nama Guru & Gelar</th>
                <th className="py-3 px-3">Mata Pelajaran & Jabatan</th>
                <th className="py-3 px-3">Status Wajah</th>
                <th className="py-3 px-3 text-end">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {filteredTeachers.map((guru, idx) => (
                <tr key={guru.id}>
                  <td className="py-3 px-3 text-center fw-bold text-muted">
                    {idx + 1}
                  </td>
                  <td className="py-3 px-3">
                    <div className="d-flex align-items-center gap-2">
                      <span className="badge bg-success rounded-circle p-2" style={{ width: '32px', height: '32px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                        {guru.nama.substring(0, 2).toUpperCase()}
                      </span>
                      <div>
                        <div className="d-flex align-items-center gap-1.5">
                          <span className="fw-bold text-dark">{guru.nama}</span>
                          {guru.kode_mapel && guru.kode_mapel !== '-' && (
                            <span className="badge bg-success-subtle text-success">
                              Kode {guru.kode_mapel}
                            </span>
                          )}
                        </div>
                        <small className="text-muted">{guru.email || 'Guru SMP Ma\'arif 2 Pamekasan'}</small>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-3">
                    <div className="fw-semibold text-dark">{guru.mapel_utama}</div>
                    <small className="text-success fw-bold">{guru.jabatan}</small>
                  </td>
                  <td className="py-3 px-3">
                    {guru.enrolled_faces_count > 0 ? (
                      <span className="badge bg-success text-white fw-bold">
                        <CheckCircle2 className="w-3 h-3 d-inline me-1" />
                        {guru.enrolled_faces_count} Sampel Terdaftar
                      </span>
                    ) : (
                      <span className="badge bg-warning text-dark fw-bold">
                        <AlertCircle className="w-3 h-3 d-inline me-1" />
                        Belum Rekam Wajah
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-3 text-end">
                    <div className="d-flex align-items-center justify-content-end gap-1">
                      <button
                        onClick={() => {
                          setSelectedTeacherForEnroll(guru);
                          setCapturedSamples([]);
                        }}
                        title="Rekam Biometrik Wajah Guru"
                        className="btn btn-sm btn-outline-success d-flex align-items-center gap-1"
                      >
                        <Camera className="w-3.5 h-3.5" />
                        <span className="d-none d-sm-inline">Rekam Wajah</span>
                      </button>

                      <button
                        onClick={() => handleDeleteTeacher(guru.id, guru.nama)}
                        title="Hapus Guru"
                        className="btn btn-sm btn-outline-danger"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL 1: DAFTARKAN GURU BARU */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl shadow-2xl max-w-2xl w-full p-6 sm:p-8 border border-slate-100 my-8">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shadow-md shadow-emerald-500/20">
                  <UserPlus className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-800">
                    Daftarkan Guru Baru
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Lengkapi data dewan guru, mata pelajaran, dan rekam biometrik wajah langsung.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveTeacher} className="space-y-4 pt-4">
              {formError && (
                <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              {/* Biodata Fields (Tanpa NIP) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Nama Lengkap & Gelar Guru *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: AHMAD HUSAINI, S.Pd"
                    value={formNama}
                    onChange={(e) => setFormNama(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 text-xs focus:outline-emerald-600 bg-slate-50/50"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Mata Pelajaran Utama *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Matematika / Bahasa Inggris"
                    value={formMapel}
                    onChange={(e) => setFormMapel(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 text-xs focus:outline-emerald-600 bg-slate-50/50"
                  />
                </div>
              </div>

              {/* Jabatan & Kontak */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Mata Pelajaran Utama *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Matematika / Bahasa Inggris"
                    value={formMapel}
                    onChange={(e) => setFormMapel(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 text-xs focus:outline-emerald-600 bg-slate-50/50"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Jabatan / Peran
                  </label>
                  <select
                    value={formJabatan}
                    onChange={(e) => setFormJabatan(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 text-xs font-bold text-slate-700 focus:outline-emerald-600 bg-slate-50/50"
                  >
                    <option value="Guru Pengajar">Guru Pengajar</option>
                    <option value="Wali Kelas">Wali Kelas</option>
                    <option value="Wk. Kurikulum">Wk. Kurikulum</option>
                    <option value="Wk. Kesiswaan">Wk. Kesiswaan</option>
                    <option value="Guru BK">Guru BK (Bimbingan Konseling)</option>
                  </select>
                </div>
              </div>

              {/* Kontak */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Nomor WhatsApp / HP
                  </label>
                  <input
                    type="text"
                    placeholder="08123456xxxx"
                    value={formTelepon}
                    onChange={(e) => setFormTelepon(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 text-xs focus:outline-emerald-600 bg-slate-50/50"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Alamat Email (Opsional)
                  </label>
                  <input
                    type="email"
                    placeholder="nama.guru@maarif2pamekasan.sch.id"
                    value={formEmail}
                    onChange={(e) => setFormEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 text-xs focus:outline-emerald-600 bg-slate-50/50"
                  />
                </div>
              </div>

              {/* SEKSI PEREKAMAN VIDEO WAJAH GURU */}
              <div className="pt-2 border-t border-slate-100">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
                    <Video className="w-4 h-4 text-emerald-600" />
                    Perekaman Video Wajah Guru
                  </span>
                  <span className="text-[11px] font-bold text-emerald-600">
                    {capturedSamples.length}/5 Pose Video Terekam
                  </span>
                </div>

                {/* Viewfinder */}
                <div className="relative rounded-2xl overflow-hidden bg-slate-900 aspect-video max-h-56 flex items-center justify-center border-2 border-slate-800">
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="w-full h-full object-cover transform scale-x-[-1]"
                  />

                  {isRecordingVideo && (
                    <div className="absolute top-2.5 left-2.5 z-10 bg-rose-600 text-white text-[11px] font-bold px-2.5 py-1 rounded-full flex items-center gap-1.5">
                      <span>● REC 00:{String(recordingSeconds).padStart(2, '0')}</span>
                    </div>
                  )}

                  <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                    <div className="w-36 h-44 rounded-[50%] border-2 border-dashed border-emerald-400 shadow-[0_0_15px_rgba(52,211,153,0.3)] flex items-center justify-center">
                      <span className="text-[10px] text-emerald-200 font-bold bg-slate-900/60 px-2 py-0.5 rounded-full backdrop-blur-xs">
                        Posisikan Wajah Guru
                      </span>
                    </div>
                  </div>

                  {isCameraActive && !cameraError && (
                    <div className="absolute bottom-2 inset-x-3 bg-slate-950/80 text-white text-[11px] font-semibold px-3 py-1.5 rounded-xl text-center">
                      {videoPoseHint}
                    </div>
                  )}

                  {cameraError && (
                    <div className="absolute inset-0 bg-slate-900/95 flex flex-col items-center justify-center p-4 text-center z-10 overflow-y-auto">
                      <AlertCircle className="w-8 h-8 text-amber-400 mb-1" />
                      <p className="text-xs text-white font-bold mb-2">{cameraError}</p>

                      <button
                        type="button"
                        onClick={startCamera}
                        className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md transition flex items-center gap-1.5 mb-2"
                      >
                        <Camera className="w-3.5 h-3.5" />
                        <span>Izinkan & Coba Lagi</span>
                      </button>

                      {cameraInstructions.length > 0 && (
                        <div className="text-[10px] text-slate-300 text-left bg-slate-800/80 p-2.5 rounded-xl border border-slate-700 max-w-sm">
                          <p className="font-bold text-emerald-400 mb-1">Panduan Izin Browser:</p>
                          <ul className="list-disc list-inside space-y-0.5">
                            {cameraInstructions.map((ins, i) => (
                              <li key={i}>{ins}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Buttons */}
                <div className="flex items-center justify-between gap-3 mt-3">
                  <button
                    type="button"
                    onClick={handleToggleVideoRecord}
                    className={`flex-1 py-2.5 rounded-xl ${isRecordingVideo ? 'bg-rose-600 hover:bg-rose-700' : 'bg-emerald-600 hover:bg-emerald-700'} text-white font-bold text-xs shadow-md flex items-center justify-center gap-2 transition`}
                  >
                    <Video className="w-4 h-4" />
                    <span>{isRecordingVideo ? `Stop Rekam Video (${capturedSamples.length}/5)` : `Rekam Video Wajah Guru (${capturedSamples.length}/5)`}</span>
                  </button>
                </div>

                {recordedVideoUrl && (
                  <video
                    src={recordedVideoUrl}
                    controls
                    className="w-full rounded-xl border border-slate-200 bg-black mt-3 max-h-36"
                  />
                )}

                {/* Previews */}
                {capturedSamples.length > 0 && (
                  <div className="flex items-center gap-2 mt-3 overflow-x-auto py-1">
                    {capturedSamples.map((samp, idx) => (
                      <div key={idx} className="relative w-14 h-14 rounded-xl overflow-hidden border border-emerald-400 shrink-0">
                        <img src={samp} alt={`Sample ${idx}`} className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() => setCapturedSamples(prev => prev.filter((_, i) => i !== idx))}
                          className="absolute top-0 right-0 bg-rose-600 text-white rounded-bl-lg p-0.5"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-5 py-2.5 rounded-2xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md shadow-emerald-500/25 transition flex items-center gap-2"
                >
                  <Check className="w-4 h-4" />
                  <span>Simpan & Daftarkan Guru</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: REKAM BIOMETRIK WAJAH KHUSUS GURU TERTENTU */}
      {selectedTeacherForEnroll && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-3xl shadow-2xl max-w-lg w-full p-6 sm:p-8 border border-slate-100">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shadow-md shadow-emerald-500/20">
                  <Video className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-800">
                    Rekam Video Wajah: {selectedTeacherForEnroll.nama}
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    {selectedTeacherForEnroll.mapel_utama} &bull; Guru Pengajar
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedTeacherForEnroll(null)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 pt-4">
              {/* Viewfinder */}
              <div className="relative rounded-2xl overflow-hidden bg-slate-900 aspect-video flex items-center justify-center border-2 border-slate-800">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-cover transform scale-x-[-1]"
                />
                {isRecordingVideo && (
                  <div className="absolute top-2.5 left-2.5 z-10 bg-rose-600 text-white text-[11px] font-bold px-2.5 py-1 rounded-full flex items-center gap-1.5">
                    <span>● REC 00:{String(recordingSeconds).padStart(2, '0')}</span>
                  </div>
                )}
                <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                  <div className="w-36 h-44 rounded-[50%] border-2 border-dashed border-emerald-400 shadow-[0_0_15px_rgba(52,211,153,0.3)] flex items-center justify-center">
                    <span className="text-[10px] text-emerald-200 font-bold bg-slate-900/60 px-2 py-0.5 rounded-full">
                      Posisikan Wajah Guru
                    </span>
                  </div>
                </div>
                {isCameraActive && !cameraError && (
                  <div className="absolute bottom-2 inset-x-3 bg-slate-950/80 text-white text-[11px] font-semibold px-3 py-1.5 rounded-xl text-center">
                    {videoPoseHint}
                  </div>
                )}

                {cameraError && (
                  <div className="absolute inset-0 bg-slate-900/95 flex flex-col items-center justify-center p-4 text-center z-10 overflow-y-auto">
                    <AlertCircle className="w-8 h-8 text-amber-400 mb-1" />
                    <p className="text-xs text-white font-bold mb-2">{cameraError}</p>
                    <button
                      type="button"
                      onClick={startCamera}
                      className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md transition flex items-center gap-1.5 mb-2"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      <span>Izinkan & Coba Lagi</span>
                    </button>
                    {cameraInstructions.length > 0 && (
                      <div className="text-[10px] text-slate-300 text-left bg-slate-800/80 p-2.5 rounded-xl border border-slate-700 max-w-sm">
                        <p className="font-bold text-emerald-400 mb-1">Panduan Izin Browser:</p>
                        <ul className="list-disc list-inside space-y-0.5">
                          {cameraInstructions.map((ins, i) => (
                            <li key={i}>{ins}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Capture buttons */}
              <div className="flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={handleToggleVideoRecord}
                  className={`flex-1 py-2.5 rounded-xl ${isRecordingVideo ? 'bg-rose-600 hover:bg-rose-700' : 'bg-emerald-600 hover:bg-emerald-700'} text-white font-bold text-xs shadow-md flex items-center justify-center gap-2 transition`}
                >
                  <Video className="w-4 h-4" />
                  <span>{isRecordingVideo ? `Stop Rekam Video (${capturedSamples.length}/5)` : `Rekam Video Wajah Guru (${capturedSamples.length}/5)`}</span>
                </button>
              </div>

              {recordedVideoUrl && (
                <video
                  src={recordedVideoUrl}
                  controls
                  className="w-full rounded-xl border border-slate-200 bg-black max-h-36"
                />
              )}

              {/* Previews */}
              {capturedSamples.length > 0 && (
                <div className="flex items-center gap-2 overflow-x-auto py-1">
                  {capturedSamples.map((samp, idx) => (
                    <div key={idx} className="relative w-14 h-14 rounded-xl overflow-hidden border border-emerald-400 shrink-0">
                      <img src={samp} alt={`Sample ${idx}`} className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => setCapturedSamples(prev => prev.filter((_, i) => i !== idx))}
                        className="absolute top-0 right-0 bg-rose-600 text-white rounded-bl-lg p-0.5"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* Footer */}
              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedTeacherForEnroll(null)}
                  className="px-5 py-2.5 rounded-2xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleSaveEnrollmentOnly}
                  className="px-6 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md shadow-emerald-500/25 transition flex items-center gap-2"
                >
                  <Check className="w-4 h-4" />
                  <span>Simpan Rekaman Wajah Guru</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

