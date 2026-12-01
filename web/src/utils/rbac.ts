export type UserRole = 'ADMIN' | 'GURU' | 'SISWA' | 'ORANG_TUA';

export interface RoleInfo {
  role: UserRole;
  label: string;
  badgeLabel: string;
  description: string;
  colorClass: string;
  badgeBg: string;
  badgeText: string;
  borderClass: string;
  iconName: string;
}

export const ROLE_DEFINITIONS: Record<UserRole, RoleInfo> = {
  ADMIN: {
    role: 'ADMIN',
    label: 'Administrator Sekolah',
    badgeLabel: 'ADMIN SEKOLAH',
    description: 'Akses penuh ke seluruh modul sistem, master data, perekaman wajah, konfigurasi kamera & manajemen hak akses RBAC.',
    colorClass: 'bg-primary text-white',
    badgeBg: 'bg-primary-subtle',
    badgeText: 'text-primary',
    borderClass: 'border-primary',
    iconName: 'ShieldCheck',
  },
  GURU: {
    role: 'GURU',
    label: 'Guru Pengajar / Wali Kelas',
    badgeLabel: 'DEWAN GURU',
    description: 'Akses presensi harian kelas, persetujuan surat izin/sakit siswa, jadwal mengajar, dan data siswa.',
    colorClass: 'bg-success text-white',
    badgeBg: 'bg-success-subtle',
    badgeText: 'text-success',
    borderClass: 'border-success',
    iconName: 'Briefcase',
  },
  SISWA: {
    role: 'SISWA',
    label: 'Siswa / Peserta Didik',
    badgeLabel: 'SISWA',
    description: 'Akses presensi mandiri via scan wajah biometrik, jadwal kelas, dan riwayat presensi pribadi.',
    colorClass: 'bg-info text-dark',
    badgeBg: 'bg-info-subtle',
    badgeText: 'text-info-emphasis',
    borderClass: 'border-info',
    iconName: 'GraduationCap',
  },
  ORANG_TUA: {
    role: 'ORANG_TUA',
    label: 'Wali Murid / Orang Tua',
    badgeLabel: 'WALI MURID',
    description: 'Akses monitoring presensi real-time putra/putri, rekap kehadiran, dan pengajuan surat izin sakit anak.',
    colorClass: 'bg-warning text-dark',
    badgeBg: 'bg-warning-subtle',
    badgeText: 'text-warning-emphasis',
    borderClass: 'border-warning',
    iconName: 'Heart',
  },
};

export const ROLE_PERMISSIONS: Record<UserRole, string[]> = {
  ADMIN: [
    // Presensi
    'attendance:view_all',
    'attendance:scan',
    'attendance:edit',
    'attendance:delete',
    'attendance:export',
    // Master Data Pengguna
    'users:manage_all',
    'users:view_students',
    'users:view_teachers',
    'users:create',
    'users:edit',
    'users:delete',
    // Biometrik & Wajah
    'faces:enroll',
    'faces:manage',
    'faces:verify',
    // Perizinan
    'leaves:apply',
    'leaves:approve',
    'leaves:view_all',
    // Jadwal & Kamera
    'schedules:manage',
    'schedules:view',
    'cameras:manage',
    'cameras:view',
    // Manajemen RBAC
    'rbac:manage',
    'rbac:assign',
    'rbac:view'
  ],
  GURU: [
    // Presensi
    'attendance:view_class',
    'attendance:scan',
    'attendance:edit',
    'attendance:export',
    // Master Siswa & Guru
    'users:view_students',
    'users:view_teachers',
    // Biometrik
    'faces:verify',
    // Perizinan
    'leaves:approve',
    'leaves:view_class',
    // Jadwal
    'schedules:view'
  ],
  SISWA: [
    // Presensi Mandiri
    'attendance:view_own',
    'attendance:scan',
    'faces:verify',
    // Perizinan Mandiri
    'leaves:apply',
    'leaves:view_own',
    // Jadwal Pelajaran
    'schedules:view'
  ],
  ORANG_TUA: [
    // Monitoring Anak
    'attendance:view_own',
    // Perizinan Anak
    'leaves:apply',
    'leaves:view_own',
    // Jadwal
    'schedules:view'
  ]
};

export interface PermissionDetail {
  code: string;
  name: string;
  category: 'Presensi' | 'Master Data' | 'Biometrik' | 'Perizinan' | 'Jadwal & Kamera' | 'Keamanan RBAC';
  description: string;
}

export const ALL_PERMISSIONS: PermissionDetail[] = [
  // Presensi
  { code: 'attendance:view_all', name: 'Lihat Semua Log Presensi', category: 'Presensi', description: 'Melihat seluruh riwayat kehadiran seluruh siswa dan guru.' },
  { code: 'attendance:view_class', name: 'Lihat Presensi Kelas Binaan', category: 'Presensi', description: 'Melihat riwayat kehadiran siswa dalam kelas yang diajar.' },
  { code: 'attendance:view_own', name: 'Lihat Presensi Pribadi / Anak', category: 'Presensi', description: 'Melihat riwayat kehadiran mandiri atau putra/putri terdaftar.' },
  { code: 'attendance:scan', name: 'Akses Pemindai Kamera Wajah', category: 'Presensi', description: 'Mengoperasikan scanner kamera live untuk check-in/check-out.' },
  { code: 'attendance:edit', name: 'Edit & Koreksi Status Presensi', category: 'Presensi', description: 'Mengubah status presensi menjadi Tepat Waktu, Terlambat, dll.' },
  { code: 'attendance:delete', name: 'Hapus Log Presensi', category: 'Presensi', description: 'Menghapus catatan presensi tertentu atau seluruh log.' },
  { code: 'attendance:export', name: 'Ekspor Rekap Laporan', category: 'Presensi', description: 'Mengunduh laporan rekapitulasi kehadiran (Excel/CSV/PDF).' },

  // Master Data
  { code: 'users:manage_all', name: 'Kelola Seluruh Pengguna', category: 'Master Data', description: 'Akses penuh manajemen akun staf, guru, dan siswa.' },
  { code: 'users:view_students', name: 'Lihat Data Siswa', category: 'Master Data', description: 'Melihat daftar siswa, NISN, dan kelas.' },
  { code: 'users:view_teachers', name: 'Lihat Data Dewan Guru', category: 'Master Data', description: 'Melihat daftar 17 dewan guru dan jadwal tugas.' },
  { code: 'users:create', name: 'Tambah Pengguna Baru', category: 'Master Data', description: 'Mendaftarkan akun siswa atau guru baru ke sistem.' },
  { code: 'users:edit', name: 'Ubah Data Pengguna', category: 'Master Data', description: 'Memperbarui biodata, kelas, kontak, atau password akun.' },
  { code: 'users:delete', name: 'Hapus Akun Pengguna', category: 'Master Data', description: 'Menghapus siswa/guru dari sistem database.' },

  // Biometrik
  { code: 'faces:enroll', name: 'Perekaman Wajah Baru', category: 'Biometrik', description: 'Merekam dan meng-extract vektor wajah (ArcFace 512-dim).' },
  { code: 'faces:manage', name: 'Kelola Database Wajah', category: 'Biometrik', description: 'Melihat dan mengedit galeri sampel foto biometrik terdaftar.' },
  { code: 'faces:verify', name: 'Verifikasi Wajah Biometrik', category: 'Biometrik', description: 'Melakukan pencocokan biometrik wajah saat absensi.' },

  // Perizinan
  { code: 'leaves:apply', name: 'Ajukan Surat Izin / Sakit', category: 'Perizinan', description: 'Mengisi form izin atau mengunggah surat keterangan sakit.' },
  { code: 'leaves:approve', name: 'Persetujuan / Review Izin', category: 'Perizinan', description: 'Menyetujui atau menolak permohonan izin dari siswa.' },
  { code: 'leaves:view_all', name: 'Lihat Seluruh Permohonan Izin', category: 'Perizinan', description: 'Memantau seluruh pengajuan izin di tingkat sekolah.' },
  { code: 'leaves:view_class', name: 'Lihat Izin Siswa Kelas Binaan', category: 'Perizinan', description: 'Memantau pengajuan izin siswa di kelas binaan.' },
  { code: 'leaves:view_own', name: 'Lihat Riwayat Izin Pribadi/Anak', category: 'Perizinan', description: 'Melihat status pengajuan izin yang pernah dikirimkan.' },

  // Jadwal & Kamera
  { code: 'schedules:manage', name: 'Kelola Jam & Jadwal Sekolah', category: 'Jadwal & Kamera', description: 'Mengatur toleransi jam masuk, jam pulang, dan jadwal sesi.' },
  { code: 'schedules:view', name: 'Lihat Jadwal Pelajaran', category: 'Jadwal & Kamera', description: 'Melihat jadwal mata pelajaran resmi SMP Ma\'arif 2.' },
  { code: 'cameras:manage', name: 'Kelola Node CCTV RTSP', category: 'Jadwal & Kamera', description: 'Menambah dan mengonfigurasi IP Camera gerbang sekolah.' },
  { code: 'cameras:view', name: 'Lihat Status Kamera', category: 'Jadwal & Kamera', description: 'Mengecek ketersediaan dan status live node CCTV.' },

  // RBAC
  { code: 'rbac:manage', name: 'Kelola Hak Akses & Role', category: 'Keamanan RBAC', description: 'Mengatur konfigurasi matriks peran dan izin sistem.' },
  { code: 'rbac:assign', name: 'Tetapkan Peran Pengguna', category: 'Keamanan RBAC', description: 'Mengubah peran (Admin, Guru, Siswa, Ortu) pada akun pengguna.' },
  { code: 'rbac:view', name: 'Lihat Matriks RBAC', category: 'Keamanan RBAC', description: 'Melihat peta hak akses antar peran pengguna.' },
];

export function hasPermission(user: { role?: string; permissions?: string[] } | null, permission: string): boolean {
  if (!user || !user.role) return false;
  // Admin selalu memiliki akses penuh (Superuser)
  if (user.role === 'ADMIN') return true;

  if (Array.isArray(user.permissions) && user.permissions.includes(permission)) {
    return true;
  }

  // Fallback ke matriks default jika permissions belum di-cache
  const defaultPermissions = ROLE_PERMISSIONS[user.role as UserRole] || [];
  return defaultPermissions.includes(permission);
}

export function hasAnyPermission(user: { role?: string; permissions?: string[] } | null, permissions: string[]): boolean {
  if (!user || !user.role) return false;
  if (user.role === 'ADMIN') return true;
  return permissions.some(p => hasPermission(user, p));
}

export function hasRole(user: { role?: string } | null, allowedRoles: UserRole | UserRole[]): boolean {
  if (!user || !user.role) return false;
  const roles = Array.isArray(allowedRoles) ? allowedRoles : [allowedRoles];
  return roles.includes(user.role as UserRole);
}

export function canAccessTab(user: { role?: string; permissions?: string[] } | null, tab: string): boolean {
  if (!user || !user.role) return false;
  if (user.role === 'ADMIN') return true;

  switch (tab) {
    case 'dashboard':
      return true; // Semua role punya dashboard spesifik
    case 'schedule':
      return hasPermission(user, 'schedules:view');
    case 'reports':
      return hasAnyPermission(user, ['attendance:export', 'attendance:view_all']);
    case 'leave':
      return hasAnyPermission(user, ['leaves:view_all', 'leaves:view_class', 'leaves:view_own', 'leaves:approve', 'leaves:apply']);
    case 'students':
      return hasPermission(user, 'users:view_students');
    case 'teachers':
      return hasPermission(user, 'users:view_teachers');
    case 'manage_faces':
      return hasPermission(user, 'faces:manage');
    case 'rbac_matrix':
      return hasPermission(user, 'rbac:view');
    default:
      return true;
  }
}
