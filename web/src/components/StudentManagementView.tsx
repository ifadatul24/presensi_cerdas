import React, { useState, useEffect, useRef } from 'react';
import { 
  Users, Search, Trash2, Camera, CheckCircle2, 
  AlertCircle, Download, Upload, RefreshCw, X
} from 'lucide-react';
import { requestWebcamStream, parseCameraError } from '../utils/camera';
import { extractFaceDescriptorFromVideo, extractFaceDescriptorFromDataUrl } from '../utils/faceRecognition';

export interface StudentItem {
  id: string;
  nomor_induk: string; // NISN
  nama: string;
  nama_kelas: string;
  gender?: 'L' | 'P';
  telepon_ortu?: string;
  enrolled_faces_count: number;
  sample_photos?: string[];
  face_descriptors?: number[][];
  created_at: string;
}

const STORAGE_KEY = 'smartface_registered_students';

export default function StudentManagementView() {
  const [students, setStudents] = useState<StudentItem[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        return JSON.parse(stored);
      }
      return [];
    } catch {
      return [];
    }
  });

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedClassFilter, setSelectedClassFilter] = useState('ALL');
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [capturedSamples, setCapturedSamples] = useState<string[]>([]);
  const [capturedDescriptors, setCapturedDescriptors] = useState<number[][]>([]);
  const [cameraError, setCameraError] = useState<string | null>(null);

  // Form State
  const [formNama, setFormNama] = useState('');
  const [formNisn, setFormNisn] = useState('');
  const [formKelas, setFormKelas] = useState('VII');
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);

  // Modal Rekam Wajah untuk Siswa Tertentu
  const [selectedStudentForEnroll, setSelectedStudentForEnroll] = useState<StudentItem | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const modalVideoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Sync to localStorage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(students));
  }, [students]);

  // Fetch dari backend jika ada
  useEffect(() => {
    const fetchStudentsFromBackend = async () => {
      try {
        const token = localStorage.getItem('auth_token');
        if (!token) return;
        const res = await fetch('/api/users?role=SISWA', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data) && data.length > 0) {
            setStudents(prev => {
              if (prev.length === 0) {
                return data.map((d: any) => ({
                  id: d.id,
                  nomor_induk: d.nomor_induk,
                  nama: d.nama,
                  nama_kelas: d.nama_kelas || 'VII',
                  gender: 'L',
                  enrolled_faces_count: d.enrolled_faces_count || 0,
                  created_at: d.created_at || new Date().toISOString()
                }));
              }
              return prev;
            });
          }
        }
      } catch {
        // Mode offline/lokal
      }
    };

    fetchStudentsFromBackend();
  }, []);

  // Nyalakan Kamera
  const startCamera = async (isModal: boolean = false) => {
    setCameraError(null);
    try {
      if (streamRef.current) {
        stopCamera();
      }
      const stream = await requestWebcamStream(640, 480);
      streamRef.current = stream;
      const targetVideo = isModal ? modalVideoRef.current : videoRef.current;
      if (targetVideo) {
        targetVideo.srcObject = stream;
        targetVideo.play();
      }
      setIsCameraActive(true);
    } catch (err: any) {
      const parsed = parseCameraError(err);
      setCameraError(parsed.message);
      setIsCameraActive(false);
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    setIsCameraActive(false);
  };

  // Bersihkan kamera saat unmount
  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  // Ambil Jepretan Wajah dari Kamera
  const handleCaptureSnapshot = async (isModal: boolean = false) => {
    setCameraError(null);
    const targetVideo = isModal ? modalVideoRef.current : videoRef.current;
    let snapshotUrl = '';
    if (targetVideo) {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = targetVideo.videoWidth || 640;
        canvas.height = targetVideo.videoHeight || 480;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(targetVideo, 0, 0, canvas.width, canvas.height);
          snapshotUrl = canvas.toDataURL('image/jpeg', 0.85);
        }
      } catch {
        snapshotUrl = '';
      }
    }

    if (!snapshotUrl) {
      setCameraError('Kamera belum siap. Pastikan kamera menyala sebelum merekam wajah.');
      return;
    }

    // Ekstrak vektor wajah biometrik nyata
    try {
      const liveFace = await extractFaceDescriptorFromVideo(targetVideo);
      if (!liveFace) {
        setCameraError('Wajah tidak terdeteksi di depan kamera! Posisikan wajah jelas menghadap kamera.');
        return;
      }
      setCapturedSamples(prev => [...prev, liveFace.snapshotDataUrl || snapshotUrl]);
      setCapturedDescriptors(prev => [...prev, liveFace.descriptor]);
    } catch {
      // Fallback bila model masih memuat: simpan foto dan ekstrak saat simpan
      setCapturedSamples(prev => [...prev, snapshotUrl]);
    }
  };

  // Simpan Siswa Baru
  const handleSaveStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFormSuccess(null);

    const finalNama = formNama.trim();
    const finalNisn = formNisn.trim() || `SISWA-${Date.now().toString().slice(-6)}`;
    const finalKelas = formKelas;

    if (!finalNama) {
      setFormError('Nama lengkap siswa wajib diisi.');
      return;
    }

    // Periksa apakah NISN sudah ada jika dimasukkan
    if (formNisn.trim() && students.some(s => s.nomor_induk === finalNisn)) {
      setFormError('NISN ini sudah terdaftar sebelumnya.');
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

    const newStudentId = 's_' + Date.now();
    const newStudent: StudentItem = {
      id: newStudentId,
      nomor_induk: finalNisn,
      nama: finalNama,
      nama_kelas: finalKelas,
      gender: 'L',
      enrolled_faces_count: capturedSamples.length,
      sample_photos: capturedSamples,
      face_descriptors: finalDescriptors,
      created_at: new Date().toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
      })
    };

    // Sinkronkan ke Backend jika online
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
            nomor_induk: finalNisn,
            nama: finalNama,
            nama_kelas: finalKelas,
            role: 'SISWA'
          })
        });
      }
    } catch {
      // offline fallback
    }

    setStudents(prev => [newStudent, ...prev]);
    setFormSuccess(`Siswa "${finalNama}" berhasil disimpan.`);
    setFormNama('');
    setFormNisn('');
    setCapturedSamples([]);
    setCapturedDescriptors([]);
  };

  // Simpan Rekam Ulang Wajah untuk Siswa Terpilih
  const handleSaveEnrollmentOnly = async () => {
    if (!selectedStudentForEnroll) return;
    if (capturedSamples.length === 0) {
      alert('Mohon rekam minimal 1 foto sampel wajah terlebih dahulu.');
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

    const updated = students.map(s => {
      if (s.id === selectedStudentForEnroll.id) {
        return {
          ...s,
          enrolled_faces_count: (s.enrolled_faces_count || 0) + capturedSamples.length,
          sample_photos: [...(s.sample_photos || []), ...capturedSamples],
          face_descriptors: [...(s.face_descriptors || []), ...finalDescriptors]
        };
      }
      return s;
    });

    setStudents(updated);
    stopCamera();
    setCapturedSamples([]);
    setCapturedDescriptors([]);
    setSelectedStudentForEnroll(null);
  };

  // Hapus Siswa
  const handleDeleteStudent = async (id: string, nama: string) => {
    if (!window.confirm(`Yakin ingin menghapus data siswa "${nama}"?`)) {
      return;
    }

    setStudents(prev => prev.filter(s => s.id !== id));

    try {
      const token = localStorage.getItem('auth_token');
      if (token) {
        await fetch(`/api/users/${id}`, {
          method: 'DELETE',
          headers: { 'Authorization': `Bearer ${token}` }
        });
      }
    } catch {
      // offline
    }
  };

  // Backup Data ke JSON
  const handleBackupJSON = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(students, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `smartface_siswa_backup_${new Date().toISOString().slice(0, 10)}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  // Restore Data dari File JSON
  const handleRestoreJSON = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        if (Array.isArray(parsed)) {
          setStudents(parsed);
          alert(`Berhasil memulihkan ${parsed.length} data siswa dari file JSON.`);
        } else {
          alert('Format file JSON tidak sesuai.');
        }
      } catch {
        alert('Gagal membaca file JSON.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  // Filter Siswa
  const filteredStudents = students.filter(s => {
    const matchSearch = s.nama.toLowerCase().includes(searchTerm.toLowerCase()) || 
                       s.nomor_induk.includes(searchTerm);
    const matchClass = selectedClassFilter === 'ALL' || s.nama_kelas === selectedClassFilter;
    return matchSearch && matchClass;
  });

  return (
    <div className="container-fluid px-0">
      <div className="row g-4">
        {/* =========================================================
            KOLOM KIRI: PREVIEW KAMERA & FORM INPUT SISWA
            ========================================================= */}
        <div className="col-12 col-lg-5">
          <div className="card shadow-sm border bg-white mb-4">
            <div className="card-header bg-white py-3 border-bottom">
              <h5 className="fw-bold mb-0 text-dark">Perekaman Wajah & Input Siswa</h5>
              <small className="text-muted">Nyalakan kamera, ambil foto sampel wajah, dan simpan data siswa.</small>
            </div>

            <div className="card-body p-3">
              {/* Preview Kamera 16:9 */}
              <div 
                className="bg-dark rounded position-relative overflow-hidden mb-3 d-flex align-items-center justify-content-center" 
                style={{ aspectRatio: '16/9' }}
              >
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className={`w-100 h-100 object-fit-cover position-absolute top-0 start-0 ${
                    isCameraActive ? 'd-block' : 'd-none'
                  }`}
                  style={{ transform: 'scaleX(-1)' }}
                />

                {!isCameraActive && (
                  <div className="text-center text-white-50 p-3 z-1">
                    <Camera className="w-10 h-10 mx-auto mb-2 text-white-50" />
                    <p className="small mb-0">
                      Kamera sedang tidak aktif.<br />Klik <strong>"Nyalakan Kamera"</strong> di bawah untuk memulai.
                    </p>
                  </div>
                )}

                {cameraError && (
                  <div className="position-absolute bottom-0 start-0 end-0 bg-danger text-white p-2 small text-center z-2">
                    {cameraError}
                  </div>
                )}
              </div>

              {/* Tombol Kamera & Rekam Wajah (Ukuran Normal, Tidak Glowing, Warna Standar Bootstrap) */}
              <div className="d-flex gap-2 mb-3">
                <button
                  type="button"
                  onClick={() => (isCameraActive ? stopCamera() : startCamera(false))}
                  className={`btn ${isCameraActive ? 'btn-secondary' : 'btn-primary'} flex-fill`}
                >
                  <Camera className="w-4 h-4 d-inline me-1" />
                  {isCameraActive ? 'Matikan Kamera' : 'Nyalakan Kamera'}
                </button>

                <button
                  type="button"
                  onClick={() => handleCaptureSnapshot(false)}
                  disabled={!isCameraActive}
                  className="btn btn-warning flex-fill fw-bold"
                >
                  Rekam Wajah {capturedSamples.length > 0 && `(${capturedSamples.length})`}
                </button>
              </div>

              {/* Tampilan Sampel Foto Wajah Terjepret */}
              {capturedSamples.length > 0 && (
                <div className="mb-3 p-2 bg-light rounded border">
                  <div className="d-flex align-items-center justify-content-between mb-2">
                    <small className="fw-bold text-dark">{capturedSamples.length} Foto Wajah Tersimpan</small>
                    <button 
                      type="button" 
                      onClick={() => setCapturedSamples([])}
                      className="btn btn-link btn-sm text-danger text-decoration-none p-0"
                    >
                      Hapus Foto
                    </button>
                  </div>
                  <div className="d-flex gap-2 overflow-auto pb-1">
                    {capturedSamples.map((photo, i) => (
                      <img 
                        key={i} 
                        src={photo} 
                        alt={`Sample ${i + 1}`} 
                        className="rounded border" 
                        style={{ width: '60px', height: '60px', objectFit: 'cover' }} 
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Pesan Error / Sukses */}
              {formError && (
                <div className="alert alert-danger py-2 px-3 small mb-3">
                  {formError}
                </div>
              )}
              {formSuccess && (
                <div className="alert alert-success py-2 px-3 small mb-3">
                  {formSuccess}
                </div>
              )}

              {/* Form Input Siswa */}
              <form onSubmit={handleSaveStudent}>
                <div className="mb-3">
                  <label className="form-label fw-bold small text-dark">
                    Nama Lengkap Siswa <span className="text-danger">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Masukkan nama lengkap siswa..."
                    value={formNama}
                    onChange={(e) => setFormNama(e.target.value)}
                    className="form-control"
                  />
                </div>

                <div className="mb-3">
                  <label className="form-label fw-bold small text-dark">
                    NISN / Nomor Induk (Opsional)
                  </label>
                  <input
                    type="text"
                    placeholder="Contoh: 0061234561 (otomatis jika kosong)"
                    value={formNisn}
                    onChange={(e) => setFormNisn(e.target.value)}
                    className="form-control"
                  />
                </div>

                <div className="mb-3">
                  <label className="form-label fw-bold small text-dark">
                    Input Kelas <span className="text-danger">*</span>
                  </label>
                  <select
                    value={formKelas}
                    onChange={(e) => setFormKelas(e.target.value)}
                    className="form-select"
                  >
                    <option value="VII">Kelas VII</option>
                    <option value="VIII">Kelas VIII</option>
                    <option value="IX A">Kelas IX A</option>
                    <option value="IX B">Kelas IX B</option>
                  </select>
                </div>

                <button
                  type="submit"
                  className="btn btn-primary w-100 fw-bold py-2 mb-3 shadow-sm"
                >
                  Simpan Data Siswa
                </button>
              </form>

              {/* Fitur Backup & Restore JSON */}
              <div className="pt-3 border-top">
                <span className="text-muted small fw-bold d-block mb-2">Penyimpanan & Cadangan Data</span>
                <div className="d-flex gap-2">
                  <button
                    type="button"
                    onClick={handleBackupJSON}
                    className="btn btn-secondary btn-sm flex-fill d-flex align-items-center justify-content-center gap-1"
                  >
                    <Download className="w-4 h-4" />
                    <span>Backup JSON</span>
                  </button>

                  <label className="btn btn-outline-secondary btn-sm flex-fill mb-0 cursor-pointer d-flex align-items-center justify-content-center gap-1">
                    <Upload className="w-4 h-4" />
                    <span>Restore JSON</span>
                    <input
                      type="file"
                      ref={fileInputRef}
                      accept=".json"
                      onChange={handleRestoreJSON}
                      className="d-none"
                    />
                  </label>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* =========================================================
            KOLOM KANAN: FILTER & TABEL DAFTAR SISWA (NO, NAMA SISWA, KELAS, AKSI)
            ========================================================= */}
        <div className="col-12 col-lg-7">
          <div className="card shadow-sm border bg-white mb-4">
            <div className="card-header bg-white py-3 border-bottom d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-2">
              <div>
                <h5 className="fw-bold mb-0 text-dark">
                  Daftar Siswa ({filteredStudents.length})
                </h5>
                <small className="text-muted">Master data siswa terdaftar SMP Ma'arif 2 Pamekasan.</small>
              </div>

              {/* Filter Semua Kelas */}
              <div className="d-flex align-items-center gap-2">
                <select
                  value={selectedClassFilter}
                  onChange={(e) => setSelectedClassFilter(e.target.value)}
                  className="form-select form-select-sm"
                  style={{ minWidth: '160px' }}
                >
                  <option value="ALL">Filter Semua Kelas</option>
                  <option value="VII">Kelas VII</option>
                  <option value="VIII">Kelas VIII</option>
                  <option value="IX A">Kelas IX A</option>
                  <option value="IX B">Kelas IX B</option>
                </select>
              </div>
            </div>

            <div className="card-body p-0">
              {/* Kolom Pencarian */}
              <div className="p-3 bg-light border-bottom">
                <div className="input-group">
                  <span className="input-group-text bg-white border-end-0">
                    <Search className="w-4 h-4 text-muted" />
                  </span>
                  <input
                    type="text"
                    placeholder="Cari nama siswa atau NISN..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="form-control border-start-0"
                  />
                </div>
              </div>

              {/* Tabel Daftar Siswa: NO, NAMA SISWA, KELAS, AKSI */}
              <div className="table-responsive">
                <table className="table table-striped table-hover align-middle mb-0 text-sm">
                  <thead className="table-light">
                    <tr>
                      <th className="text-center py-3 px-3" style={{ width: '60px' }}>NO</th>
                      <th className="py-3 px-3">NAMA SISWA</th>
                      <th className="py-3 px-3" style={{ width: '130px' }}>KELAS</th>
                      <th className="text-end py-3 px-3" style={{ width: '170px' }}>AKSI</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredStudents.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="text-center py-5">
                          <Users className="w-8 h-8 text-muted mx-auto mb-2 d-block" />
                          <p className="text-muted mb-0 fw-semibold">Belum ada siswa.</p>
                          <small className="text-muted">
                            Silakan masukkan nama lengkap siswa dan rekam wajah di panel sebelah kiri.
                          </small>
                        </td>
                      </tr>
                    ) : (
                      filteredStudents.map((siswa, idx) => (
                        <tr key={siswa.id}>
                          <td className="text-center fw-bold text-muted py-3 px-3">
                            {idx + 1}
                          </td>
                          <td className="py-3 px-3">
                            <div className="fw-bold text-dark">{siswa.nama}</div>
                            <small className="text-muted font-monospace">{siswa.nomor_induk}</small>
                          </td>
                          <td className="py-3 px-3">
                            <span className="badge bg-light text-dark border">
                              Kelas {siswa.nama_kelas}
                            </span>
                          </td>
                          <td className="text-end py-3 px-3">
                            <div className="d-flex justify-content-end gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedStudentForEnroll(siswa);
                                  setCapturedSamples([]);
                                  startCamera(true);
                                }}
                                className="btn btn-warning btn-sm fw-semibold"
                                title="Rekam Ulang Wajah Siswa"
                              >
                                Rekam Wajah
                              </button>

                              <button
                                type="button"
                                onClick={() => handleDeleteStudent(siswa.id, siswa.nama)}
                                className="btn btn-danger btn-sm"
                                title="Hapus Siswa"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* =========================================================
          MODAL REKAM ULANG WAJAH UNTUK SISWA TERTENTU (Bootstrap Modal)
          ========================================================= */}
      {selectedStudentForEnroll && (
        <div className="modal show d-block" tabIndex={-1} style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content border-0 shadow">
              <div className="modal-header">
                <h5 className="modal-title fw-bold text-dark">
                  Rekam Wajah: {selectedStudentForEnroll.nama}
                </h5>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => {
                    stopCamera();
                    setSelectedStudentForEnroll(null);
                  }}
                ></button>
              </div>

              <div className="modal-body p-3">
                <div 
                  className="bg-dark rounded position-relative overflow-hidden mb-3 d-flex align-items-center justify-content-center" 
                  style={{ aspectRatio: '16/9' }}
                >
                  <video
                    ref={modalVideoRef}
                    autoPlay
                    playsInline
                    muted
                    className="w-100 h-100 object-fit-cover"
                    style={{ transform: 'scaleX(-1)' }}
                  />
                  {!isCameraActive && (
                    <div className="text-center text-white-50 p-3">
                      <Camera className="w-8 h-8 mx-auto mb-2" />
                      <p className="small mb-0">Menyalakan kamera...</p>
                    </div>
                  )}
                </div>

                <div className="d-flex gap-2 mb-3">
                  <button
                    type="button"
                    onClick={() => handleCaptureSnapshot(true)}
                    className="btn btn-warning flex-fill fw-bold"
                  >
                    Ambil Foto Wajah {capturedSamples.length > 0 && `(${capturedSamples.length})`}
                  </button>
                </div>

                {capturedSamples.length > 0 && (
                  <div className="d-flex gap-2 overflow-auto pb-2">
                    {capturedSamples.map((photo, i) => (
                      <img 
                        key={i} 
                        src={photo} 
                        alt={`Sample ${i + 1}`} 
                        className="rounded border" 
                        style={{ width: '50px', height: '50px', objectFit: 'cover' }} 
                      />
                    ))}
                  </div>
                )}
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    stopCamera();
                    setSelectedStudentForEnroll(null);
                  }}
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleSaveEnrollmentOnly}
                  className="btn btn-primary fw-bold"
                >
                  Simpan Foto Wajah
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
