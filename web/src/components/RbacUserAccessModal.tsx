import React from 'react';
import { ShieldCheck, Check, X, Lock, KeyRound, User, School, ArrowRight } from 'lucide-react';
import { UserRole, ROLE_DEFINITIONS, ALL_PERMISSIONS, hasPermission } from '../utils/rbac';

interface RbacUserAccessModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: any;
}

export default function RbacUserAccessModal({ isOpen, onClose, currentUser }: RbacUserAccessModalProps) {
  if (!isOpen || !currentUser) return null;

  const role = (currentUser.role || 'GURU') as UserRole;
  const roleDef = ROLE_DEFINITIONS[role] || ROLE_DEFINITIONS.GURU;

  // Daftar hak akses yang diizinkan dan yang dibatasi
  const allowedPermissions = ALL_PERMISSIONS.filter(p => hasPermission(currentUser, p.code));
  const restrictedPermissions = ALL_PERMISSIONS.filter(p => !hasPermission(currentUser, p.code));

  return (
    <div className="modal show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1090 }} tabIndex={-1}>
      <div className="modal-dialog modal-dialog-centered modal-lg">
        <div className="modal-content shadow border-0 rounded-3">
          {/* Header */}
          <div className="modal-header border-bottom py-3">
            <div className="d-flex align-items-center gap-2">
              <div className="d-inline-flex p-2 bg-primary-subtle text-primary rounded-2">
                <ShieldCheck className="w-5 h-5 text-primary" />
              </div>
              <div>
                <h6 className="modal-title fw-bold text-dark mb-0">Informasi Otorisasi & Hak Akses (RBAC)</h6>
                <p className="text-muted small mb-0" style={{ fontSize: '11px' }}>
                  Peran aktif akun Anda dan daftar modul yang dapat Anda akses di SmartFace.
                </p>
              </div>
            </div>
            <button type="button" className="btn-close" onClick={onClose} aria-label="Close"></button>
          </div>

          <div className="modal-body p-4">
            {/* Status Masuk Sebagai Apa */}
            <div className="card bg-light border p-3 mb-4 rounded-3">
              <div className="d-flex flex-column flex-sm-row justify-content-between align-items-start align-items-sm-center gap-2">
                <div className="d-flex align-items-center gap-3">
                  <div className={`w-11 h-11 rounded-circle d-flex align-items-center justify-content-center text-white fw-bold ${
                    role === 'ADMIN' ? 'bg-primary' : role === 'GURU' ? 'bg-success' : 'bg-warning text-dark'
                  }`} style={{ width: '42px', height: '42px' }}>
                    {currentUser.nama ? currentUser.nama.substring(0, 2).toUpperCase() : 'U'}
                  </div>
                  <div>
                    <div className="text-muted small" style={{ fontSize: '11px' }}>Nama Pengguna Terverifikasi:</div>
                    <h6 className="fw-bold text-dark mb-0">{currentUser.nama}</h6>
                    <div className="text-muted small font-monospace" style={{ fontSize: '11px' }}>{currentUser.nomor_induk}</div>
                  </div>
                </div>

                <div className="text-sm-end">
                  <div className="text-muted small" style={{ fontSize: '11px' }}>Masuk Sebagai:</div>
                  <span className={`badge ${roleDef.badgeBg} ${roleDef.badgeText} border px-3 py-1.5 fw-bold`} style={{ fontSize: '12px' }}>
                    {roleDef.badgeLabel}
                  </span>
                </div>
              </div>

              <div className="mt-3 pt-2 border-top text-muted small" style={{ fontSize: '12px' }}>
                <strong>Deskripsi Tanggung Jawab:</strong> {roleDef.description}
              </div>
            </div>

            {/* Dua Kolom: Yang Bisa Diakses vs Yang Dibatasi */}
            <div className="row g-3">
              {/* Kolom 1: Yang BISA Diakses */}
              <div className="col-12 col-md-6">
                <div className="card h-100 border border-success-subtle rounded-3 bg-white">
                  <div className="card-header bg-success-subtle py-2.5 px-3 border-bottom border-success-subtle d-flex align-items-center justify-content-between">
                    <span className="fw-bold text-success small d-flex align-items-center gap-1.5">
                      <Check className="w-4 h-4 stroke-[2.5]" />
                      <span>Modul yang BISA Diakses ({allowedPermissions.length})</span>
                    </span>
                    <span className="badge bg-success text-white" style={{ fontSize: '10px' }}>Aktif</span>
                  </div>
                  <div className="card-body p-2" style={{ maxHeight: '280px', overflowY: 'auto' }}>
                    <ul className="list-group list-group-flush small">
                      {allowedPermissions.map(p => (
                        <li key={p.code} className="list-group-item px-2 py-2 border-0 d-flex align-items-start gap-2">
                          <Check className="w-3.5 h-3.5 text-success mt-0.5 flex-shrink-0" />
                          <div>
                            <div className="fw-semibold text-dark" style={{ fontSize: '12px' }}>{p.name}</div>
                            <div className="text-muted" style={{ fontSize: '10px' }}>{p.description}</div>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>

              {/* Kolom 2: Yang DIBATASI */}
              <div className="col-12 col-md-6">
                <div className="card h-100 border border-secondary-subtle rounded-3 bg-white">
                  <div className="card-header bg-light py-2.5 px-3 border-bottom d-flex align-items-center justify-content-between">
                    <span className="fw-bold text-secondary small d-flex align-items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5" />
                      <span>Modul yang Dibatasi ({restrictedPermissions.length})</span>
                    </span>
                    <span className="badge bg-secondary text-white" style={{ fontSize: '10px' }}>Terkunci</span>
                  </div>
                  <div className="card-body p-2" style={{ maxHeight: '280px', overflowY: 'auto' }}>
                    {restrictedPermissions.length === 0 ? (
                      <div className="text-center py-4 text-muted small">
                        <Check className="w-6 h-6 text-success mx-auto mb-1" />
                        <div>Akun Administrator memiliki akses ke seluruh modul.</div>
                      </div>
                    ) : (
                      <ul className="list-group list-group-flush small">
                        {restrictedPermissions.map(p => (
                          <li key={p.code} className="list-group-item px-2 py-2 border-0 d-flex align-items-start gap-2 text-muted">
                            <X className="w-3.5 h-3.5 text-danger mt-0.5 flex-shrink-0 opacity-50" />
                            <div>
                              <div className="fw-semibold text-secondary" style={{ fontSize: '12px' }}>{p.name}</div>
                              <div className="text-muted" style={{ fontSize: '10px' }}>Dibatasi untuk peran {role}</div>
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="modal-footer border-top py-2.5 px-4 bg-light">
            <span className="text-muted small me-auto" style={{ fontSize: '11px' }}>
              Keamanan RBAC terverifikasi via JSON Web Token (JWT)
            </span>
            <button type="button" className="btn btn-sm btn-primary px-3 fw-semibold" onClick={onClose}>
              Mengerti
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
