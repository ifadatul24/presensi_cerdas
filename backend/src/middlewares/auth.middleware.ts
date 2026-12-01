import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config/index.js';

export type UserRole = 'ADMIN' | 'GURU' | 'SISWA' | 'ORANG_TUA';

// Matriks Hak Akses RBAC (Role-Based Access Control)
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

export interface AuthenticatedUser {
  id: string;
  nomor_induk: string;
  nama: string;
  role: UserRole;
  permissions: string[];
  kelas_id?: string;
  nama_kelas?: string;
  parent_of?: string;
  email?: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

export const getPermissionsForRole = (role: UserRole): string[] => {
  return ROLE_PERMISSIONS[role] || [];
};

export const authenticateJWT = (req: Request, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Akses ditolak: Token autentikasi tidak ditemukan.' });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, config.jwtSecret) as any;
    
    // Pastikan permissions terisi berdasarkan role jika belum ada di token lama
    const role = (decoded.role || 'SISWA') as UserRole;
    const permissions = Array.isArray(decoded.permissions) && decoded.permissions.length > 0
      ? decoded.permissions
      : getPermissionsForRole(role);

    req.user = {
      ...decoded,
      role,
      permissions,
    };

    next();
  } catch (err) {
    return res.status(403).json({ error: 'Token tidak valid atau telah kedaluwarsa.' });
  }
};

export const requireRole = (allowedRoles: Array<UserRole>) => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Pengguna belum terautentikasi.' });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        error: `Akses dilarang. Diperlukan peran: [${allowedRoles.join(', ')}]. Peran Anda saat ini: ${req.user.role}`,
      });
    }

    next();
  };
};

export const requirePermission = (requiredPermission: string) => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Pengguna belum terautentikasi.' });
    }

    // Role ADMIN selalu memiliki izin penuh (Superuser)
    if (req.user.role === 'ADMIN' || (req.user.permissions && req.user.permissions.includes(requiredPermission))) {
      return next();
    }

    return res.status(403).json({
      error: `Akses ditolak (RBAC): Anda tidak memiliki hak akses '${requiredPermission}'. Silakan hubungi Administrator.`,
    });
  };
};

export const requireAnyPermission = (permissions: string[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Pengguna belum terautentikasi.' });
    }

    if (req.user.role === 'ADMIN') {
      return next();
    }

    const hasAny = permissions.some(p => req.user?.permissions?.includes(p));
    if (hasAny) {
      return next();
    }

    return res.status(403).json({
      error: `Akses ditolak (RBAC): Anda membutuhkan salah satu hak akses berikut: [${permissions.join(', ')}]`,
    });
  };
};


