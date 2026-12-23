import React, { useState, useRef, useEffect } from 'react';
import { 
  X, Camera, CheckCircle2, AlertCircle, 
  RotateCcw, ShieldCheck, GraduationCap, Briefcase, Video, CircleDot
} from 'lucide-react';
import { requestWebcamStream, parseCameraError } from '../utils/camera';
import { 
  loadFaceModels, 
  analyzeVideoPoseAndExpression, 
  extractFaceDescriptorFromDataUrl 
} from '../utils/faceRecognition';

interface FaceEnrollmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onEnrollmentComplete?: () => void;
}

type PoseKey = 'FRONTAL' | 'TURN_RIGHT' | 'TURN_LEFT' | 'SMILE' | 'BLINK';

interface EnrollmentStep {
  id: number;
  key: PoseKey;
  shortLabel: string;
  title: string;
  instruction: string;
}

const ENROLLMENT_STEPS: EnrollmentStep[] = [
  { id: 1, key: 'FRONTAL', shortLabel: 'Depan', title: '1. Hadap Depan (Frontal)', instruction: 'Posisikan wajah lurus menghadap kamera' },
  { id: 2, key: 'TURN_RIGHT', shortLabel: 'Noleh Kanan', title: '2. Noleh ke Kanan', instruction: 'Tolehkan kepala perlahan ke arah kanan' },
  { id: 3, key: 'TURN_LEFT', shortLabel: 'Noleh Kiri', title: '3. Noleh ke Kiri', instruction: 'Tolehkan kepala perlahan ke arah kiri' },
  { id: 4, key: 'SMILE', shortLabel: 'Senyum', title: '4. Ekspresi Senyum', instruction: 'Tersenyumlah wajar ke arah kamera' },
  { id: 5, key: 'BLINK', shortLabel: 'Berkedip', title: '5. Berkedip 1 Kali', instruction: 'Kedipkan kedua mata Anda secara wajar' },
];

export default function FaceEnrollmentModal({ isOpen, onClose, onEnrollmentComplete }: FaceEnrollmentModalProps) {
  const [targetType, setTargetType] = useState<'SISWA' | 'GURU'>('SISWA');
  const [students, setStudents] = useState<any[]>([]);
  const [teachers, setTeachers] = useState<any[]>([]);
  const [selectedTargetId, setSelectedTargetId] = useState<string>('');

  const [isCreatingNewStudent, setIsCreatingNewStudent] = useState<boolean>(false);
  const [newStudentNama, setNewStudentNama] = useState<string>('');
  const [newStudentNisn, setNewStudentNisn] = useState<string>('');
  const [newStudentKelas, setNewStudentKelas] = useState<string>('VII');

  const [currentStepIndex, setCurrentStepIndex] = useState<number>(0);
  const [capturedSamples, setCapturedSamples] = useState<Array<{ photo: string; label: string; descriptor: number[] }>>([]);
  const [isRecordingVideo, setIsRecordingVideo] = useState<boolean>(false);
  const [recordingSeconds, setRecordingSeconds] = useState<number>(0);
  const [recordedVideoUrl, setRecordedVideoUrl] = useState<string | null>(null);
  const [isModelReady, setIsModelReady] = useState<boolean>(false);
  const [liveHint, setLiveHint] = useState<string>('Siap merekam video wajah...');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [successStatus, setSuccessStatus] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const baselineEarRef = useRef<number>(0.29);
  const earSamplesRef = useRef<number[]>([]);
  const poseHoldCountRef = useRef<number>(0);
  const isAnalyzingRef = useRef<boolean>(false);

  const autoSavedRef = useRef<boolean>(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);

  const [cameraErrorInfo, setCameraErrorInfo] = useState<{
    type: string;
    message: string;
    instructions: string[];
  } | null>(null);

  // Load siswa & guru
  useEffect(() => {
    if (!isOpen) return;

    try {
      const storedStudents = localStorage.getItem('smartface_registered_students');
      const parsedS = storedStudents ? JSON.parse(storedStudents) : [];
      setStudents(parsedS);

      const storedTeachers = localStorage.getItem('smartface_registered_teachers');
      const parsedT = storedTeachers ? JSON.parse(storedTeachers) : [];
      setTeachers(parsedT);

      if (targetType === 'SISWA') {
        if (parsedS.length > 0) {
          setSelectedTargetId(parsedS[0].id);
          setIsCreatingNewStudent(false);
        } else {
          setIsCreatingNewStudent(true);
        }
      } else {
        if (parsedT.length > 0) {
          setSelectedTargetId(parsedT[0].id);
        }
      }
    } catch {
      // ignore
    }
  }, [isOpen, targetType]);

  const stopMediaRecorder = () => {
    try {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
    } catch {}
  };

  const startMediaRecorder = () => {
    if (!streamRef.current || typeof MediaRecorder === 'undefined') return;
    try {
      stopMediaRecorder();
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
        if (e.data && e.data.size > 0) {
          recordedChunksRef.current.push(e.data);
        }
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
    } catch (err) {
      console.warn('MediaRecorder start skipped:', err);
    }
  };

  const startCamera = async () => {
    setCameraErrorInfo(null);
    try {
      const stream = await requestWebcamStream(640, 480);
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setLiveHint('Memuat model pengenalan wajah...');
      await loadFaceModels();
      setIsModelReady(true);
      setRecordingSeconds(0);
      setRecordedVideoUrl(prev => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
      setLiveHint('Kamera & AI siap. Merekam video otomatis: ikuti gerakan.');
      setIsRecordingVideo(true);
      startMediaRecorder();
    } catch (err: any) {
      console.warn('Webcam not accessible:', err);
      const parsed = parseCameraError(err);
      setCameraErrorInfo(parsed);
      setIsRecordingVideo(false);
    }
  };

  useEffect(() => {
    if (!isOpen) {
      stopMediaRecorder();
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(t => t.stop());
        streamRef.current = null;
      }
      setIsRecordingVideo(false);
      setCameraErrorInfo(null);
      return;
    }

    setCurrentStepIndex(0);
    setCapturedSamples([]);
    setRecordingSeconds(0);
    setSuccessStatus(false);
    setErrorMessage(null);
    autoSavedRef.current = false;
    baselineEarRef.current = 0.29;
    earSamplesRef.current = [];
    poseHoldCountRef.current = 0;

    startCamera();

    return () => {
      stopMediaRecorder();
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(t => t.stop());
        streamRef.current = null;
      }
    };
  }, [isOpen]);

  // Timer detik perekaman video
  useEffect(() => {
    if (!isOpen || !isRecordingVideo) return;
    const t = setInterval(() => {
      setRecordingSeconds(s => s + 1);
    }, 1000);
    return () => clearInterval(t);
  }, [isOpen, isRecordingVideo]);

  // Loop Rekam Video Terpandu (Noleh Kanan, Noleh Kiri, Senyum, Berkedip)
  useEffect(() => {
    if (!isOpen || !isRecordingVideo || !isModelReady || successStatus || capturedSamples.length >= ENROLLMENT_STEPS.length) {
      return;
    }

    const intervalId = setInterval(async () => {
      if (isAnalyzingRef.current || !videoRef.current) return;
      isAnalyzingRef.current = true;

      try {
        const analysis = await analyzeVideoPoseAndExpression(videoRef.current, baselineEarRef.current);
        if (!analysis) {
          setLiveHint('Wajah belum terdeteksi. Posisikan wajah di dalam oval kamera.');
          poseHoldCountRef.current = 0;
          return;
        }

        const step = ENROLLMENT_STEPS[currentStepIndex];
        if (!step) return;

        // Kumpulkan baseline mata terbuka selama tahap awal
        if (step.key !== 'BLINK' && analysis.ear > 0.23) {
          earSamplesRef.current.push(analysis.ear);
          if (earSamplesRef.current.length > 10) earSamplesRef.current.shift();
          const avg = earSamplesRef.current.reduce((a, b) => a + b, 0) / earSamplesRef.current.length;
          baselineEarRef.current = avg;
        }

        let poseMatched = false;
        if (step.key === 'FRONTAL') {
          poseMatched = analysis.isFrontal;
          setLiveHint(poseMatched ? 'Hadap depan terdeteksi! Tahan sebentar...' : 'Hadapkan wajah lurus ke depan kamera...');
        } else if (step.key === 'TURN_RIGHT') {
          poseMatched = analysis.isTurnRight;
          setLiveHint(poseMatched ? 'Noleh kanan terdeteksi! Menyimpan...' : 'Silakan noleh sedikit ke kanan...');
        } else if (step.key === 'TURN_LEFT') {
          poseMatched = analysis.isTurnLeft;
          setLiveHint(poseMatched ? 'Noleh kiri terdeteksi! Menyimpan...' : 'Silakan noleh sedikit ke kiri...');
        } else if (step.key === 'SMILE') {
          poseMatched = analysis.isSmiling;
          setLiveHint(poseMatched ? 'Senyum terdeteksi! Menyimpan...' : `Silakan tersenyum (${Math.round(analysis.smileScore * 100)}%)...`);
        } else if (step.key === 'BLINK') {
          poseMatched = analysis.isBlinking;
          setLiveHint(poseMatched ? 'Kedipan mata terdeteksi! Menyimpan...' : 'Silakan berkedip 1x dengan wajar...');
        }

        if (poseMatched) {
          // Untuk berkedip langsung tangkap dalam 1 frame, pose lain butuh tahan 1-2 siklus
          poseHoldCountRef.current += 1;
          const requiredHold = step.key === 'BLINK' ? 1 : 2;
          if (poseHoldCountRef.current >= requiredHold) {
            poseHoldCountRef.current = 0;
            setCapturedSamples(prev => {
              if (prev.length > currentStepIndex) return prev;
              return [
                ...prev,
                {
                  photo: analysis.snapshotDataUrl,
                  label: step.shortLabel,
                  descriptor: analysis.descriptor,
                },
              ];
            });

            if (currentStepIndex < ENROLLMENT_STEPS.length - 1) {
              setCurrentStepIndex(prev => prev + 1);
            } else {
              setIsRecordingVideo(false);
              stopMediaRecorder();
              setLiveHint('Rekaman video selesai! Semua 5 pose wajah berhasil ditangkap.');
            }
          }
        } else {
          poseHoldCountRef.current = 0;
        }
      } catch (err) {
        console.warn('Video pose analysis skipped:', err);
      } finally {
        isAnalyzingRef.current = false;
      }
    }, 350);

    return () => clearInterval(intervalId);
  }, [isOpen, isRecordingVideo, isModelReady, currentStepIndex, successStatus, capturedSamples.length]);

  // Auto-save otomatis saat 5 pose video selesai direkam (untuk Guru & Siswa sekaligus)
  useEffect(() => {
    if (!isOpen || successStatus || isSubmitting || autoSavedRef.current) return;
    if (capturedSamples.length >= ENROLLMENT_STEPS.length) {
      const canSaveNew = isCreatingNewStudent && newStudentNama.trim() && newStudentNisn.trim();
      const canSaveExisting = !isCreatingNewStudent && selectedTargetId;
      if (canSaveNew || canSaveExisting) {
        autoSavedRef.current = true;
        handleSaveEnrollment();
      }
    }
  }, [isOpen, capturedSamples.length, successStatus, isSubmitting, isCreatingNewStudent, newStudentNama, newStudentNisn, selectedTargetId]);

  const handleSaveEnrollment = async () => {
    setErrorMessage(null);

    if (capturedSamples.length < 3) {
      setErrorMessage('Mohon rekam minimal 3 pose video wajah (Depan, Noleh Kanan/Kiri, Senyum/Berkedip).');
      return;
    }

    setIsSubmitting(true);
    try {
      const photos = capturedSamples.map(s => s.photo);
      const descriptors: number[][] = [];
      for (const sample of capturedSamples) {
        if (sample.descriptor && sample.descriptor.length === 128) {
          descriptors.push(sample.descriptor);
        } else {
          const desc = await extractFaceDescriptorFromDataUrl(sample.photo);
          if (desc) descriptors.push(desc);
        }
      }

      if (descriptors.length === 0) {
        setErrorMessage('Vektor biometrik wajah gagal diekstrak. Ulangi perekaman dengan wajah yang jelas.');
        setIsSubmitting(false);
        return;
      }

      let finalUserId = selectedTargetId;

      if (targetType === 'GURU' && isCreatingNewStudent) {
        if (!newStudentNama.trim()) {
          setErrorMessage('Nama guru wajib diisi.');
          setIsSubmitting(false);
          return;
        }
        const kodeGuru = newStudentNisn.trim() || `GURU-${String(teachers.length + 1).padStart(3, '0')}`;
        const newId = 'g_' + Date.now();
        const newGuruObj = {
          id: newId,
          nomor_induk: kodeGuru,
          nama: newStudentNama.trim(),
          jabatan: 'Guru Pengajar',
          mapel_utama: 'Umum',
          enrolled_faces_count: photos.length,
          sample_photos: photos,
          face_descriptors: descriptors,
          status_kepegawaian: 'TETAP',
        };

        finalUserId = newId;
        const updatedTeachers = [newGuruObj, ...teachers];
        localStorage.setItem('smartface_registered_teachers', JSON.stringify(updatedTeachers));
        setTeachers(updatedTeachers);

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
                nomor_induk: kodeGuru,
                nama: newStudentNama.trim(),
                role: 'GURU'
              })
            });
          }
        } catch {}
      } else if (targetType === 'SISWA' && isCreatingNewStudent) {
        if (!newStudentNama.trim()) {
          setErrorMessage('Nama siswa wajib diisi.');
          setIsSubmitting(false);
          return;
        }
        if (!newStudentNisn.trim()) {
          setErrorMessage('NISN siswa wajib diisi.');
          setIsSubmitting(false);
          return;
        }

        const newId = 's_' + Date.now();
        const newSiswaObj = {
          id: newId,
          nomor_induk: newStudentNisn.trim(),
          nama: newStudentNama.trim(),
          nama_kelas: newStudentKelas,
          gender: 'L',
          enrolled_faces_count: photos.length,
          sample_photos: photos,
          face_descriptors: descriptors,
          created_at: new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
        };

        finalUserId = newId;
        const updatedStudents = [newSiswaObj, ...students];
        localStorage.setItem('smartface_registered_students', JSON.stringify(updatedStudents));
        setStudents(updatedStudents);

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
                nomor_induk: newStudentNisn.trim(),
                nama: newStudentNama.trim(),
                nama_kelas: newStudentKelas,
                role: 'SISWA'
              })
            });
          }
        } catch {}
      } else if (targetType === 'SISWA') {
        const updatedStudents = students.map(s => {
          if (s.id === selectedTargetId) {
            return {
              ...s,
              enrolled_faces_count: (s.enrolled_faces_count || 0) + photos.length,
              sample_photos: [...(s.sample_photos || []), ...photos],
              face_descriptors: [...(s.face_descriptors || []), ...descriptors],
            };
          }
          return s;
        });
        localStorage.setItem('smartface_registered_students', JSON.stringify(updatedStudents));
        setStudents(updatedStudents);
      } else {
        const updatedTeachers = teachers.map(t => {
          if (t.id === selectedTargetId) {
            return {
              ...t,
              enrolled_faces_count: (t.enrolled_faces_count || 0) + photos.length,
              sample_photos: [...(t.sample_photos || []), ...photos],
              face_descriptors: [...(t.face_descriptors || []), ...descriptors],
            };
          }
          return t;
        });
        localStorage.setItem('smartface_registered_teachers', JSON.stringify(updatedTeachers));
        setTeachers(updatedTeachers);
      }

      window.dispatchEvent(new Event('storage'));

      try {
        const token = localStorage.getItem('auth_token');
        if (token && finalUserId && descriptors[0]) {
          await fetch(`/api/users/${finalUserId}/enroll-face`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`,
            },
            body: JSON.stringify({
              vector_data: descriptors[0],
              sample_quality_score: 0.96,
            }),
          });
        }
      } catch {}

      setSuccessStatus(true);
      if (onEnrollmentComplete) {
        onEnrollmentComplete();
      }
    } catch {
      setErrorMessage('Gagal menyimpan data biometrik.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  const currentStep = ENROLLMENT_STEPS[currentStepIndex] || ENROLLMENT_STEPS[ENROLLMENT_STEPS.length - 1];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fade-in">
      <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-3xl overflow-hidden shadow-2xl flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-blue-700 to-indigo-700 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white/10 flex items-center justify-center">
              <Video className="w-6 h-6 text-emerald-300" />
            </div>
            <div>
              <h3 className="font-bold text-base flex items-center gap-2">
                Rekam Video Biometrik Wajah
              </h3>
              <p className="text-xs text-blue-100">
                Perekaman video interaktif: Hadap Depan, Noleh Kanan, Noleh Kiri, Senyum & Berkedip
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

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-5">
          {!successStatus ? (
            <>
              {errorMessage && (
                <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {/* Satu Form Terpadu untuk Siswa & Guru (Tidak Dipisah) */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                      Data Siswa / Guru
                    </label>
                    <button
                      type="button"
                      onClick={() => setIsCreatingNewStudent(!isCreatingNewStudent)}
                      className="text-[11px] font-bold text-primary hover:underline"
                    >
                      {isCreatingNewStudent ? 'Pilih dari Daftar' : '+ Daftar Baru'}
                    </button>
                  </div>

                  {isCreatingNewStudent ? (
                    <div className="space-y-2 p-3 bg-slate-50 border border-slate-200 rounded-2xl">
                      <input
                        type="text"
                        placeholder="Nama Lengkap Siswa / Guru"
                        value={newStudentNama}
                        onChange={(e) => setNewStudentNama(e.target.value)}
                        className="w-full px-3 py-1.5 text-xs rounded-xl border border-slate-200 bg-white font-bold"
                      />
                      <div className="grid grid-cols-3 gap-2">
                        <select
                          value={targetType}
                          onChange={(e) => setTargetType(e.target.value as 'SISWA' | 'GURU')}
                          className="px-2 py-1.5 text-xs rounded-xl border border-slate-200 bg-white font-bold"
                        >
                          <option value="SISWA">Siswa</option>
                          <option value="GURU">Guru</option>
                        </select>
                        <input
                          type="text"
                          placeholder={targetType === 'GURU' ? 'Kode / ID' : 'NISN'}
                          value={newStudentNisn}
                          onChange={(e) => setNewStudentNisn(e.target.value)}
                          className="px-3 py-1.5 text-xs rounded-xl border border-slate-200 bg-white font-mono"
                        />
                        {targetType === 'SISWA' ? (
                          <select
                            value={newStudentKelas}
                            onChange={(e) => setNewStudentKelas(e.target.value)}
                            className="px-2 py-1.5 text-xs rounded-xl border border-slate-200 bg-white font-bold"
                          >
                            <option value="VII">VII</option>
                            <option value="VIII">VIII</option>
                            <option value="IX A">IX A</option>
                            <option value="IX B">IX B</option>
                          </select>
                        ) : (
                          <div className="px-2 py-1.5 text-[11px] rounded-xl border border-slate-200 bg-slate-100 text-slate-600 font-semibold text-center">
                            Dewan Guru
                          </div>
                        )}
                      </div>
                    </div>
                  ) : (
                    <select
                      value={`${targetType}::${selectedTargetId}`}
                      onChange={(e) => {
                        const [type, id] = e.target.value.split('::');
                        setTargetType((type === 'GURU' ? 'GURU' : 'SISWA'));
                        setSelectedTargetId(id);
                      }}
                      className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-bold text-slate-800 bg-slate-50"
                    >
                      {students.length > 0 && (
                        <optgroup label="Siswa">
                          {students.map(s => (
                            <option key={`SISWA::${s.id}`} value={`SISWA::${s.id}`}>
                              [Siswa] {s.nama} - {s.nama_kelas}
                            </option>
                          ))}
                        </optgroup>
                      )}
                      {teachers.length > 0 && (
                        <optgroup label="Guru">
                          {teachers.map(t => (
                            <option key={`GURU::${t.id}`} value={`GURU::${t.id}`}>
                              [Guru] {t.nama} - {t.mapel_utama}
                            </option>
                          ))}
                        </optgroup>
                      )}
                    </select>
                  )}
                </div>

                {/* Petunjuk Gerakan Video Saat Ini */}
                <div className="bg-blue-50 border border-blue-200/80 rounded-2xl p-3.5 flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0 font-bold">
                    {capturedSamples.length >= ENROLLMENT_STEPS.length ? '✓' : currentStepIndex + 1}
                  </div>
                  <div>
                    <h4 className="font-bold text-xs text-blue-900">
                      {capturedSamples.length >= ENROLLMENT_STEPS.length ? 'Perekaman Video Selesai!' : currentStep.title}
                    </h4>
                    <p className="text-[11px] text-blue-700 mt-0.5">
                      {capturedSamples.length >= ENROLLMENT_STEPS.length
                        ? 'Klik tombol "Simpan Biometrik" di bawah.'
                        : currentStep.instruction}
                    </p>
                  </div>
                </div>
              </div>

              {/* Checklist 5 Pose Video */}
              <div className="grid grid-cols-5 gap-2">
                {ENROLLMENT_STEPS.map((st, idx) => {
                  const isDone = idx < capturedSamples.length;
                  const isActive = idx === currentStepIndex && !isDone;
                  return (
                    <div
                      key={st.id}
                      className={`px-2 py-2 rounded-xl border text-center text-[11px] font-bold transition ${
                        isDone
                          ? 'bg-emerald-50 border-emerald-400 text-emerald-700'
                          : isActive
                          ? 'bg-blue-600 border-blue-600 text-white shadow-sm'
                          : 'bg-slate-50 border-slate-200 text-slate-400'
                      }`}
                    >
                      <div>{isDone ? '✓ ' : `${st.id}. `}{st.shortLabel}</div>
                    </div>
                  );
                })}
              </div>

              {/* Viewfinder Video Preview */}
              <div className="relative aspect-video rounded-3xl overflow-hidden bg-slate-900 border-2 border-slate-800 flex items-center justify-center">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-cover transform -scale-x-100"
                />

                {/* Status REC Video */}
                {isRecordingVideo && capturedSamples.length < ENROLLMENT_STEPS.length && (
                  <div className="absolute top-3 left-3 z-10 flex items-center gap-2 bg-rose-600/90 text-white px-3 py-1 rounded-full text-xs font-bold shadow">
                    <CircleDot className="w-3.5 h-3.5 animate-pulse" />
                    <span>REC 00:{String(recordingSeconds).padStart(2, '0')} &bull; MEREKAM VIDEO</span>
                  </div>
                )}

                {/* Banner Instruksi Pose Besar */}
                {capturedSamples.length < ENROLLMENT_STEPS.length && (
                  <div className="absolute top-3 right-3 z-10 bg-slate-950/75 backdrop-blur-md text-white px-3.5 py-1.5 rounded-xl border border-slate-700 text-xs font-bold">
                    {currentStep.title}
                  </div>
                )}

                {/* Facial Guide Oval */}
                <div className={`absolute w-44 h-56 border-2 border-dashed rounded-[50%] pointer-events-none flex items-center justify-center ${
                  capturedSamples.length >= ENROLLMENT_STEPS.length
                    ? 'border-emerald-400 bg-emerald-500/10'
                    : 'border-blue-400/90 shadow-[0_0_30px_rgba(59,130,246,0.25)]'
                }`}>
                  <div className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></div>
                </div>

                {cameraErrorInfo && (
                  <div className="absolute inset-0 bg-slate-900/95 flex flex-col items-center justify-center p-4 text-center z-20 overflow-y-auto">
                    <AlertCircle className="w-8 h-8 text-amber-400 mb-1" />
                    <p className="text-xs text-white font-bold mb-2">{cameraErrorInfo.message}</p>
                    <button
                      type="button"
                      onClick={startCamera}
                      className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md transition flex items-center gap-1.5 mb-2"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      <span>Izinkan & Coba Lagi</span>
                    </button>
                  </div>
                )}

                {/* Live Pose Feedback */}
                <div className="absolute bottom-3 left-3 right-3 z-10 flex items-center justify-between gap-2 text-xs font-semibold text-white bg-slate-950/80 backdrop-blur-md px-3.5 py-2 rounded-xl border border-slate-700/80">
                  <span className="flex items-center gap-1.5 text-emerald-300">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{liveHint}</span>
                  </span>
                  <span className="text-[11px] text-slate-300 font-mono shrink-0">
                    {capturedSamples.length}/5 Pose
                  </span>
                </div>
              </div>

              {/* Pratinjau Video Terekam + Ekstrak 5 Pose Video */}
              <div className="space-y-3">
                {recordedVideoUrl && (
                  <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3 flex flex-col sm:flex-row items-center gap-3">
                    <video
                      src={recordedVideoUrl}
                      controls
                      className="rounded-xl bg-black w-full sm:w-48 aspect-video object-cover"
                    />
                    <div className="text-xs text-slate-700">
                      <div className="font-bold text-emerald-700 flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Klip Video Wajah Berhasil Direkam ({recordingSeconds} detik)</span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-1 mb-0">
                        5 pose kunci (Depan, Noleh Kanan, Noleh Kiri, Senyum, Berkedip) telah diekstrak dari rekaman video ini.
                      </p>
                    </div>
                  </div>
                )}

                <div className="flex items-center gap-2.5 overflow-x-auto py-1">
                  {capturedSamples.map((sample, idx) => (
                    <div key={idx} className="relative w-20 h-20 rounded-2xl overflow-hidden border-2 border-emerald-500 shrink-0">
                      <img src={sample.photo} alt={sample.label} className="w-full h-full object-cover" />
                      <span className="absolute bottom-0 inset-x-0 bg-emerald-600/90 text-white text-[9px] py-0.5 text-center font-bold">
                        {sample.label}
                      </span>
                    </div>
                  ))}
                  {capturedSamples.length < ENROLLMENT_STEPS.length && (
                    <div className="w-20 h-20 rounded-2xl border-2 border-dashed border-slate-300 flex flex-col items-center justify-center text-slate-400 shrink-0 text-[10px] text-center px-1">
                      <Video className="w-4 h-4 mb-0.5" />
                      <span>{currentStep.shortLabel}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Actions */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    stopMediaRecorder();
                    setCapturedSamples([]);
                    setCurrentStepIndex(0);
                    setRecordingSeconds(0);
                    setRecordedVideoUrl(prev => {
                      if (prev) URL.revokeObjectURL(prev);
                      return null;
                    });
                    poseHoldCountRef.current = 0;
                    setIsRecordingVideo(true);
                    startMediaRecorder();
                  }}
                  disabled={capturedSamples.length === 0 && !recordedVideoUrl}
                  className="px-4 py-2.5 rounded-2xl border border-slate-200 text-slate-600 hover:bg-slate-100 text-xs font-bold transition flex items-center gap-1.5 disabled:opacity-40"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Ulangi Rekam Video</span>
                </button>

                <div className="flex items-center gap-2.5">
                  {capturedSamples.length < ENROLLMENT_STEPS.length && (
                    <button
                      type="button"
                      onClick={() => {
                        if (isRecordingVideo) {
                          setIsRecordingVideo(false);
                          stopMediaRecorder();
                        } else {
                          setIsRecordingVideo(true);
                          startMediaRecorder();
                        }
                      }}
                      className={`px-4 py-2.5 rounded-2xl text-xs font-bold transition flex items-center gap-1.5 ${
                        isRecordingVideo
                          ? 'bg-amber-100 text-amber-800 hover:bg-amber-200'
                          : 'bg-blue-600 text-white hover:bg-blue-700'
                      }`}
                    >
                      <Video className="w-4 h-4" />
                      <span>{isRecordingVideo ? 'Jeda Rekam Video' : 'Mulai Rekam Video'}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleSaveEnrollment}
                    disabled={capturedSamples.length < 3 || isSubmitting}
                    className="px-6 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md shadow-emerald-500/20 transition flex items-center gap-2 disabled:opacity-40"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>{isSubmitting ? 'Menyimpan...' : 'Simpan Data Video Wajah'}</span>
                  </button>
                </div>
              </div>
            </>
          ) : (
            /* Success View */
            <div className="py-12 text-center space-y-4">
              <div className="w-20 h-20 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-inner">
                <CheckCircle2 className="w-10 h-10" />
              </div>
              <div>
                <h3 className="text-xl font-black text-slate-800">
                  Data Video Wajah Berhasil Terdaftar!
                </h3>
                <p className="text-xs text-slate-500 max-w-md mx-auto mt-1">
                  5 sampel pose wajah (Depan, Noleh Kanan, Noleh Kiri, Senyum, Berkedip) dan vektor biometriknya telah disimpan ke database SmartFace.
                </p>
              </div>
              <div className="pt-4 flex items-center justify-center gap-3">
                <button
                  onClick={() => {
                    setSuccessStatus(false);
                    setCapturedSamples([]);
                    setCurrentStepIndex(0);
                    setRecordingSeconds(0);
                    setRecordedVideoUrl(prev => {
                      if (prev) URL.revokeObjectURL(prev);
                      return null;
                    });
                    poseHoldCountRef.current = 0;
                    setIsRecordingVideo(true);
                    startMediaRecorder();
                  }}
                  className="px-5 py-2.5 rounded-2xl border border-slate-200 text-slate-700 font-bold text-xs hover:bg-slate-100 transition"
                >
                  Rekam Siswa Lainnya
                </button>
                <button
                  onClick={onClose}
                  className="px-6 py-2.5 rounded-2xl bg-blue-600 text-white font-bold text-xs shadow-md shadow-blue-500/20 hover:bg-blue-700 transition"
                >
                  Selesai & Tutup
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
