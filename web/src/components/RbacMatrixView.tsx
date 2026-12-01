import React, { useState, useEffect } from 'react';
import { 
  ShieldCheck, Shield, Users, Check, X, KeyRound, 
  Info, Search, RefreshCw, Lock, Sparkles, UserCheck, 
  Eye, Filter, CheckCircle2, AlertCircle, ArrowRight
} from 'lucide-react';
import { 
  UserRole, 
  ROLE_DEFINITIONS, 
  ROLE_PERMISSIONS, 
  ALL_PERMISSIONS, 
  PermissionDetail 
} from '../utils/rbac';

interface RbacMatrixViewProps {
  currentUser: any;
  onSimulateRole?: (targetRole: UserRole) => void;
}

export default function RbacMatrixView({ currentUser, onSimulateRole }: RbacMatrixViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('Semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'matrix' | 'assign' | 'overview'>('matrix');

  // State untuk Assign Role ke Pengguna
  const [userList, setUserList] = useState<any[]>([]);
  const [isLoadingUsers, setIsLoadingUsers] = useState(false);
  const [selectedUserToEdit, setSelectedUserToEdit] = useState<any | null>(null);
  const [targetNewRole, setTargetNewRole] = useState<UserRole>('GURU');
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const categories = ['Semua', 'Presensi', 'Master Data', 'Biometrik', 'Perizinan', 'Jadwal & Kamera', 'Keamanan RBAC'];
  const roles: UserRole[] = ['ADMIN', 'GURU', 'SISWA', 'ORANG_TUA'];

  // Fetch users from backend or fallback to seeded data
  const fetchUsers = async () => {
    setIsLoadingUsers(true);
    try {
      const token = localStorage.getItem('auth_token') || sessionStorage.getItem('auth_token');
      const res = await fetch('/api/users', {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (res.ok) {
        const data = await res.json();
        setUserList(data);
      } else {
        throw new Error('API request failed');
      }
    } catch {
      // Fallback mock users
      setUserList([
        { id: 'b0000000-0000-0000-0000-000000000001', nomor_induk: 'ADMIN-001', nama: 'Administrator Sekolah', role: 'ADMIN', status: 'AKTIF' },
        { id: 'g0000000-0000-0000-0000-000000000004', nomor_induk: '198406152010012003', nama: 'TARWIYATUL LAILAH, S.Pd', role: 'GURU', status: 'AKTIF' },
        { id: 'g0000000-0000-0000-0000-000000000001', nomor_induk: '197501012000031001', nama: 'DASUKI, S.PdI', role: 'GURU', status: 'AKTIF' },
        { id: 'c0000000-0000-0000-0000-000000000001', nomor_induk: '0061234561', nama: 'Ahmad Rizky Pratama', role: 'SISWA', status: 'AKTIF' },
        { id: 'p0000000-0000-0000-0000-000000000001', nomor_induk: 'ORTU-001', nama: 'Bapak Pratama', role: 'ORANG_TUA', status: 'AKTIF' },
      ]);
    } finally {
      setIsLoadingUsers(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleUpdateRole = async (userId: string, newRole: UserRole) => {
    setFeedbackMsg(null);
    try {
      const token = localStorage.getItem('auth_token') || sessionStorage.getItem('auth_token');
      const res = await fetch('/api/auth/rbac/assign', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ user_id: userId, new_role: newRole }),
      });

      if (res.ok) {
        const data = await res.json();
        setFeedbackMsg({ type: 'success', text: data.message || `Berhasil memperbarui peran menjadi ${newRole}` });
        setUserList(prev => prev.map(u => u.id === userId ? { ...u, role: newRole } : u));
        setSelectedUserToEdit(null);
      } else {
        const err = await res.json();
        setFeedbackMsg({ type: 'error', text: err.error || 'Gagal mengubah peran di server' });
      }
    } catch {
      // Local fallback simulation
      setUserList(prev => prev.map(u => u.id === userId ? { ...u, role: newRole } : u));
      setFeedbackMsg({ type: 'success', text: `Peran berhasil diubah menjadi ${newRole} (Simulasi Lokal).` });
      setSelectedUserToEdit(null);
    }
  };

  const filteredPermissions = ALL_PERMISSIONS.filter(p => {
    const matchCategory = selectedCategory === 'Semua' || p.category === selectedCategory;
    const matchSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                        p.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
                        p.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchCategory && matchSearch;
  });

  return (
    <div className="container-fluid px-3 py-4">
      {/* Page Title & Breadcrumb */}
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center gap-3 mb-4">
        <div>
          <div className="d-flex align-items-center gap-2 mb-1">
            <span className="badge bg-primary-subtle text-primary border border-primary-subtle px-2 py-1 small fw-semibold">
              <ShieldCheck className="w-3.5 h-3.5 d-inline me-1" />
              Role-Based Access Control
            </span>
            <span className="text-muted small">&bull; Keamanan Sistem</span>
          </div>
          <h4 className="fw-bold text-dark mb-0">Manajemen Hak Akses & Peran (RBAC)</h4>
          <p className="text-muted small mb-0">
            Kendali otorisasi berjenjang untuk Administrator, Dewan Guru, Siswa, dan Wali Murid SMP Ma'arif 2 Pamekasan.
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="btn-group shadow-sm bg-white border p-1 rounded-3">
          <button
            type="button"
            className={`btn btn-sm ${activeTab === 'matrix' ? 'btn-primary' : 'btn-light text-muted'}`}
            onClick={() => setActiveTab('matrix')}
          >
            Matriks Hak Akses
          </button>
          <button
            type="button"
            className={`btn btn-sm ${activeTab === 'assign' ? 'btn-primary' : 'btn-light text-muted'}`}
            onClick={() => setActiveTab('assign')}
          >
            Penetapan Peran Pengguna
          </button>
          <button
            type="button"
            className={`btn btn-sm ${activeTab === 'overview' ? 'btn-primary' : 'btn-light text-muted'}`}
            onClick={() => setActiveTab('overview')}
          >
            Ikhtisar 4 Peran
          </button>
        </div>
      </div>

      {feedbackMsg && (
        <div className={`alert ${feedbackMsg.type === 'success' ? 'alert-success' : 'alert-danger'} py-2.5 px-3 small d-flex align-items-center gap-2 mb-3 shadow-sm`}>
          {feedbackMsg.type === 'success' ? <CheckCircle2 className="w-4 h-4 flex-shrink-0" /> : <AlertCircle className="w-4 h-4 flex-shrink-0" />}
          <span>{feedbackMsg.text}</span>
        </div>
      )}

      {/* TAB 1: MATRIKS HAK AKSES */}
      {activeTab === 'matrix' && (
        <div className="card shadow-sm border rounded-3 bg-white mb-4">
          <div className="card-header bg-white border-bottom py-3">
            <div className="row g-2 align-items-center">
              <div className="col-12 col-md-4">
                <div className="input-group input-group-sm">
                  <span className="input-group-text bg-light border-end-0">
                    <Search className="w-4 h-4 text-muted" />
                  </span>
                  <input
                    type="text"
                    className="form-control border-start-0"
                    placeholder="Cari izin / modul (misal: delete, presensi)..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
              </div>

              <div className="col-12 col-md-8 d-flex flex-wrap gap-1 justify-content-md-end">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`btn btn-sm px-2.5 py-1 ${
                      selectedCategory === cat
                        ? 'btn-dark'
                        : 'btn-outline-secondary'
                    }`}
                    style={{ fontSize: '12px' }}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="table-responsive">
            <table className="table table-hover table-striped align-middle mb-0" style={{ fontSize: '13px' }}>
              <thead className="table-light border-bottom">
                <tr>
                  <th style={{ width: '38%' }} className="ps-3 py-2.5">
                    Modul & Deskripsi Hak Akses
                  </th>
                  <th className="text-center py-2.5" style={{ width: '15%' }}>
                    <span className="badge bg-primary-subtle text-primary border border-primary-subtle px-2 py-1">
                      ADMIN
                    </span>
                  </th>
                  <th className="text-center py-2.5" style={{ width: '15%' }}>
                    <span className="badge bg-success-subtle text-success border border-success-subtle px-2 py-1">
                      GURU
                    </span>
                  </th>
                  <th className="text-center py-2.5" style={{ width: '15%' }}>
                    <span className="badge bg-info-subtle text-info border border-info-subtle px-2 py-1">
                      SISWA
                    </span>
                  </th>
                  <th className="text-center py-2.5" style={{ width: '15%' }}>
                    <span className="badge bg-warning-subtle text-warning-emphasis border border-warning-subtle px-2 py-1">
                      ORANG TUA
                    </span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredPermissions.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="text-center py-4 text-muted">
                      Tidak ditemukan izin yang cocok dengan kata kunci pencarian.
                    </td>
                  </tr>
                ) : (
                  filteredPermissions.map((perm) => (
                    <tr key={perm.code}>
                      <td className="ps-3 py-2">
                        <div className="d-flex align-items-center gap-2">
                          <span className="badge bg-light text-secondary border px-1.5 py-0.5" style={{ fontSize: '10px' }}>
                            {perm.category}
                          </span>
                          <span className="fw-semibold text-dark">{perm.name}</span>
                        </div>
                        <div className="text-muted small mt-0.5 d-flex align-items-center gap-2" style={{ fontSize: '11px' }}>
                          <code className="text-primary bg-light px-1 py-0.2 rounded border">{perm.code}</code>
                          <span>&bull; {perm.description}</span>
                        </div>
                      </td>

                      {/* Kolom Status Peran */}
                      {roles.map((r) => {
                        const hasPerm = r === 'ADMIN' ? true : ROLE_PERMISSIONS[r]?.includes(perm.code);
                        return (
                          <td key={r} className="text-center py-2">
                            {hasPerm ? (
                              <span className="d-inline-flex align-items-center justify-content-center bg-success-subtle text-success rounded-circle shadow-xs" style={{ width: '24px', height: '24px' }}>
                                <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                              </span>
                            ) : (
                              <span className="d-inline-flex align-items-center justify-content-center bg-light text-muted rounded-circle" style={{ width: '24px', height: '24px' }}>
                                <X className="w-3 h-3 text-secondary opacity-40" />
                              </span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="card-footer bg-light border-top py-2.5 px-3 d-flex flex-wrap justify-content-between align-items-center text-muted small" style={{ fontSize: '12px' }}>
            <div>
              Menampilkan <strong>{filteredPermissions.length}</strong> dari total <strong>{ALL_PERMISSIONS.length}</strong> hak akses terdaftar.
            </div>
            <div className="d-flex align-items-center gap-3">
              <span className="d-flex align-items-center gap-1">
                <span className="badge bg-success-subtle text-success p-1 rounded-circle"><Check className="w-3 h-3" /></span>
                <span>Diizinkan</span>
              </span>
              <span className="d-flex align-items-center gap-1">
                <span className="badge bg-light text-muted p-1 rounded-circle border"><X className="w-3 h-3 text-secondary" /></span>
                <span>Dibatasi</span>
              </span>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PENETAPAN PERAN PENGGUNA (ASSIGN ROLE) */}
      {activeTab === 'assign' && (
        <div className="card shadow-sm border rounded-3 bg-white mb-4">
          <div className="card-header bg-white border-bottom py-3 d-flex justify-content-between align-items-center">
            <div>
              <h6 className="fw-bold mb-0 text-dark">Daftar Akun Pengguna & Peran Aktif</h6>
              <p className="text-muted small mb-0">Klik tombol "Ubah Peran" untuk memodifikasi hak akses pengguna secara dinamis.</p>
            </div>
            <button 
              type="button" 
              onClick={fetchUsers} 
              disabled={isLoadingUsers}
              className="btn btn-sm btn-outline-secondary d-flex align-items-center gap-1"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoadingUsers ? 'spin' : ''}`} />
              <span>Segarkan</span>
            </button>
          </div>

          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0" style={{ fontSize: '13px' }}>
              <thead className="table-light">
                <tr>
                  <th className="ps-3 py-2.5">Nama & Identitas</th>
                  <th className="py-2.5">No. Induk / NIP / NISN</th>
                  <th className="py-2.5">Peran Saat Ini</th>
                  <th className="py-2.5">Jumlah Izin</th>
                  <th className="py-2.5">Status Akun</th>
                  <th className="text-end pe-3 py-2.5">Aksi RBAC</th>
                </tr>
              </thead>
              <tbody>
                {userList.map((u) => {
                  const roleDef = ROLE_DEFINITIONS[u.role as UserRole] || ROLE_DEFINITIONS.SISWA;
                  const permCount = u.role === 'ADMIN' ? ALL_PERMISSIONS.length : (ROLE_PERMISSIONS[u.role as UserRole]?.length || 0);

                  return (
                    <tr key={u.id}>
                      <td className="ps-3 py-2.5">
                        <div className="fw-bold text-dark">{u.nama}</div>
                        <div className="text-muted small" style={{ fontSize: '11px' }}>{u.email || 'Email belum diisi'}</div>
                      </td>
                      <td className="font-monospace text-secondary">{u.nomor_induk}</td>
                      <td>
                        <span className={`badge ${roleDef.badgeBg} ${roleDef.badgeText} border px-2 py-1`}>
                          {roleDef.badgeLabel}
                        </span>
                      </td>
                      <td>
                        <span className="badge bg-light text-dark border">
                          {permCount} Hak Akses
                        </span>
                      </td>
                      <td>
                        <span className="badge bg-success-subtle text-success">
                          {u.status || 'AKTIF'}
                        </span>
                      </td>
                      <td className="text-end pe-3">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedUserToEdit(u);
                            setTargetNewRole(u.role);
                          }}
                          className="btn btn-sm btn-outline-primary py-1 px-2.5"
                          style={{ fontSize: '12px' }}
                        >
                          Ubah Peran
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: IKHTISAR 4 PERAN & SIMULATOR */}
      {activeTab === 'overview' && (
        <div className="row g-3">
          {roles.map((r) => {
            const def = ROLE_DEFINITIONS[r];
            const permList = ROLE_PERMISSIONS[r] || [];
            const isCurrent = currentUser?.role === r;

            return (
              <div key={r} className="col-12 col-md-6 col-lg-3">
                <div className={`card h-100 shadow-sm border rounded-3 p-3 bg-white ${isCurrent ? 'border-primary border-2' : ''}`}>
                  <div className="d-flex justify-content-between align-items-start mb-2">
                    <span className={`badge ${def.badgeBg} ${def.badgeText} border px-2.5 py-1 fw-bold`}>
                      {def.badgeLabel}
                    </span>
                    {isCurrent && (
                      <span className="badge bg-primary text-white small">
                        Peran Anda
                      </span>
                    )}
                  </div>

                  <h6 className="fw-bold text-dark mb-1">{def.label}</h6>
                  <p className="text-muted small mb-3" style={{ fontSize: '12px', minHeight: '48px' }}>
                    {def.description}
                  </p>

                  <div className="bg-light p-2.5 rounded-2 border mb-3">
                    <div className="d-flex justify-content-between align-items-center mb-1">
                      <span className="text-muted small fw-semibold" style={{ fontSize: '11px' }}>Total Izin Akses:</span>
                      <span className="fw-bold text-dark small">{r === 'ADMIN' ? 'Akses Penuh (Superuser)' : `${permList.length} Izin`}</span>
                    </div>
                    <div className="progress" style={{ height: '5px' }}>
                      <div 
                        className={`progress-bar ${r === 'ADMIN' ? 'bg-primary' : r === 'GURU' ? 'bg-success' : r === 'SISWA' ? 'bg-info' : 'bg-warning'}`} 
                        style={{ width: `${r === 'ADMIN' ? 100 : (permList.length / ALL_PERMISSIONS.length) * 100}%` }}
                      ></div>
                    </div>
                  </div>

                  {onSimulateRole && (
                    <button
                      type="button"
                      onClick={() => onSimulateRole(r)}
                      disabled={isCurrent}
                      className={`btn btn-sm w-100 py-1.5 fw-semibold mt-auto ${
                        isCurrent 
                          ? 'btn-outline-secondary disabled' 
                          : 'btn-outline-primary'
                      }`}
                      style={{ fontSize: '12px' }}
                    >
                      {isCurrent ? 'Sedang Digunakan' : `Simulasikan Login ${def.badgeLabel}`}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Dialog Ubah Peran */}
      {selectedUserToEdit && (
        <div className="modal show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }} tabIndex={-1}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content shadow rounded-3 border-0">
              <div className="modal-header border-bottom py-3">
                <h6 className="modal-title fw-bold text-dark d-flex align-items-center gap-2">
                  <KeyRound className="w-4 h-4 text-primary" />
                  <span>Ubah Peran Pengguna (RBAC)</span>
                </h6>
                <button 
                  type="button" 
                  className="btn-close" 
                  onClick={() => setSelectedUserToEdit(null)}
                ></button>
              </div>

              <div className="modal-body py-3">
                <div className="alert alert-light border small mb-3">
                  <div className="text-muted" style={{ fontSize: '11px' }}>Pengguna yang Dipilih:</div>
                  <div className="fw-bold text-dark">{selectedUserToEdit.nama}</div>
                  <div className="text-secondary small font-monospace">{selectedUserToEdit.nomor_induk}</div>
                </div>

                <div className="mb-3">
                  <label className="form-label text-muted small fw-semibold mb-1" style={{ fontSize: '12px' }}>
                    Pilih Peran Baru:
                  </label>
                  <select
                    className="form-select form-select-sm"
                    value={targetNewRole}
                    onChange={(e) => setTargetNewRole(e.target.value as UserRole)}
                  >
                    <option value="ADMIN">ADMIN - Administrator Sekolah (Akses Penuh)</option>
                    <option value="GURU">GURU - Dewan Guru / Wali Kelas (Presensi & Izin)</option>
                    <option value="SISWA">SISWA - Peserta Didik (Presensi Wajah & Jadwal)</option>
                    <option value="ORANG_TUA">ORANG_TUA - Wali Murid (Monitoring Presensi Anak)</option>
                  </select>
                </div>

                <div className="bg-light p-2.5 rounded-2 border">
                  <div className="fw-semibold small text-dark mb-1">
                    Cakupan Hak Akses Peran:
                  </div>
                  <p className="text-muted small mb-0" style={{ fontSize: '12px' }}>
                    {ROLE_DEFINITIONS[targetNewRole]?.description}
                  </p>
                </div>
              </div>

              <div className="modal-footer border-top py-2.5">
                <button
                  type="button"
                  className="btn btn-sm btn-secondary"
                  onClick={() => setSelectedUserToEdit(null)}
                >
                  Batal
                </button>
                <button
                  type="button"
                  className="btn btn-sm btn-primary px-3"
                  onClick={() => handleUpdateRole(selectedUserToEdit.id, targetNewRole)}
                >
                  Simpan Perubahan
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
