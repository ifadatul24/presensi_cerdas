import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { z } from 'zod';
import { query } from '../database/db.js';
import { config } from '../config/index.js';
import { 
  authenticateJWT, 
  requireRole, 
  requirePermission, 
  getPermissionsForRole, 
  ROLE_PERMISSIONS, 
  UserRole 
} from '../middlewares/auth.middleware.js';

const router = Router();

const loginSchema = z.object({
  username: z.string().min(2).optional(),
  nomor_induk: z.string().min(2).optional(),
  password: z.string().min(4),
  role: z.enum(['ADMIN', 'GURU', 'SISWA', 'ORANG_TUA']).optional(),
});

const registerSchema = z.object({
  username: z.string().trim().min(3, 'Username minimal 3 karakter.').optional(),
  nomor_induk: z.string().trim().min(3, 'Username minimal 3 karakter.').optional(),
  nama: z.string().trim().min(3, 'Nama lengkap minimal 3 karakter.'),
  email: z.string().trim().email('Format email tidak valid.').optional().or(z.literal('')),
  nomor_telepon: z.string().trim().optional(),
  role: z.enum(['ADMIN', 'GURU', 'ORANG_TUA']).default('GURU'),
  password: z.string().min(6, 'Kata sandi minimal 6 karakter.'),
});

// REGISTER NEW ACCOUNT
router.post('/register', async (req: Request, res: Response) => {
  try {
    const validated = registerSchema.parse(req.body);
    const identifier = (validated.username || validated.nomor_induk || '').trim();
    if (identifier.length < 3) {
      return res.status(400).json({ error: 'Username minimal 3 karakter.' });
    }
    const cleanEmail = validated.email && validated.email.trim() !== '' ? validated.email.trim() : null;

    // Periksa apakah username atau email sudah terdaftar
    const existingRes = await query(
      `SELECT id, nomor_induk, email FROM users WHERE LOWER(nomor_induk) = LOWER($1) ${cleanEmail ? 'OR LOWER(email) = LOWER($2)' : ''}`,
      cleanEmail ? [identifier, cleanEmail] : [identifier]
    );

    if (existingRes.rows.length > 0) {
      return res.status(409).json({
        error: 'Username atau email tersebut sudah terdaftar. Silakan langsung masuk.',
      });
    }

    const passwordHash = await bcrypt.hash(validated.password, 10);
    const id = crypto.randomUUID();

    const insertRes = await query(
      `INSERT INTO users (id, nomor_induk, nama, email, nomor_telepon, role, password_hash, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'AKTIF')
       RETURNING id, nomor_induk, nama, email, nomor_telepon, role, status, created_at`,
      [
        id,
        identifier,
        validated.nama,
        cleanEmail,
        validated.nomor_telepon || null,
        validated.role,
        passwordHash,
      ]
    );

    const newUser = insertRes.rows[0];
    const permissions = getPermissionsForRole(newUser.role as UserRole);

    res.status(201).json({
      message: 'Pendaftaran akun berhasil! Silakan masuk dengan akun Anda.',
      user: {
        ...newUser,
        permissions,
      },
    });
  } catch (err: any) {
    if (err instanceof z.ZodError) {
      const firstMsg = err.errors[0]?.message || 'Validasi data pendaftaran gagal.';
      return res.status(400).json({ error: firstMsg, details: err.errors });
    }
    console.error('[Register Error]', err);
    res.status(500).json({ error: 'Terjadi kesalahan saat mendaftarkan akun.' });
  }
});

// LOGIN WITH RBAC
router.post('/login', async (req: Request, res: Response) => {
  try {
    const validated = loginSchema.parse(req.body);

    const identifier = (validated.username || validated.nomor_induk || '').trim();
    if (!identifier) {
      return res.status(400).json({ error: 'Username atau nama pengguna wajib diisi.' });
    }

    // Cari berdasarkan nomor_induk, nama persis, atau email
    const userRes = await query(
      `SELECT u.id, u.nomor_induk, u.nama, u.email, u.role, u.password_hash, u.status, u.kelas_id, c.nama_kelas, u.parent_of
       FROM users u
       LEFT JOIN classes c ON c.id = u.kelas_id
       WHERE (LOWER(u.nomor_induk) = LOWER($1) OR LOWER(u.nama) = LOWER($1) OR LOWER(u.email) = LOWER($1))`,
      [identifier]
    );

    if (userRes.rows.length === 0) {
      return res.status(401).json({
        error: `Akun "${identifier}" belum terdaftar. Silakan daftar akun terlebih dahulu.`,
      });
    }

    const user = userRes.rows[0];

    if (user.status !== 'AKTIF') {
      return res.status(403).json({ error: `Akun tidak aktif. Status: ${user.status}` });
    }

    // Role check jika role dikirim
    if (validated.role && user.role !== validated.role) {
      const roleLabels: Record<string, string> = {
        ADMIN: 'Admin Sekolah',
        GURU: 'Guru Pengajar',
        ORANG_TUA: 'Orang Tua Siswa',
        SISWA: 'Siswa',
      };
      return res.status(403).json({
        error: `Akun ini terdaftar sebagai ${roleLabels[user.role] || user.role}.`,
      });
    }

    // Password verification: bcrypt hash, atau default password khusus akun seed awal
    const isSeedHash =
      user.password_hash === '$2a$10$33mQnSGkjTNl4vLKHjE40eYwK7Q3MHnTh5jP8emZslWSmU4/IPlpq' ||
      user.password_hash === '$2a$10$w09dKx0F/nK0Fv3XzF/67OfiQ.aE6F90E1x8HqQ.H5sN.KqTzZlKG';

    let isValidPassword = await bcrypt.compare(validated.password, user.password_hash);
    if (!isValidPassword && isSeedHash) {
      const defaultPasses = ['Admin123!', 'Guru123!', 'Ortu123!', 'Maarif123!'];
      if (defaultPasses.includes(validated.password)) {
        isValidPassword = true;
      }
    }

    if (!isValidPassword) {
      return res.status(401).json({ error: 'Kata sandi tidak valid. Periksa kembali huruf besar/kecil.' });
    }

    // Hitung hak akses / permissions berdasarkan Role (RBAC)
    const permissions = getPermissionsForRole(user.role as UserRole);

    const payload = {
      id: user.id,
      nomor_induk: user.nomor_induk,
      nama: user.nama,
      role: user.role,
      permissions,
      kelas_id: user.kelas_id,
      nama_kelas: user.nama_kelas,
      parent_of: user.parent_of,
      email: user.email,
    };

    const token = jwt.sign(payload, config.jwtSecret, { expiresIn: '7d' });

    res.json({
      message: 'Login berhasil.',
      token,
      user: payload,
    });
  } catch (err: any) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ error: 'Validasi input gagal', details: err.errors });
    }
    console.error('[Auth Error]', err);
    res.status(500).json({ error: 'Terjadi kesalahan pada server.' });
  }
});

// GET CURRENT USER PROFILE & PERMISSIONS
router.get('/me', authenticateJWT, async (req: Request, res: Response) => {
  try {
    const userRes = await query(
      `SELECT u.id, u.nomor_induk, u.nama, u.email, u.nomor_telepon, u.role, u.status, u.kelas_id, c.nama_kelas, u.parent_of
       FROM users u
       LEFT JOIN classes c ON c.id = u.kelas_id
       WHERE u.id = $1`,
      [req.user!.id]
    );

    if (userRes.rows.length === 0) {
      return res.status(404).json({ error: 'Data pengguna tidak ditemukan.' });
    }

    const userData = userRes.rows[0];
    const permissions = getPermissionsForRole(userData.role as UserRole);

    res.json({
      ...userData,
      permissions,
    });
  } catch (err) {
    res.status(500).json({ error: 'Gagal mengambil profil pengguna.' });
  }
});

// GET RBAC MATRIX (Semua Role & Hak Akses)
router.get('/rbac/matrix', authenticateJWT, async (_req: Request, res: Response) => {
  res.json({
    roles: ['ADMIN', 'GURU', 'SISWA', 'ORANG_TUA'],
    matrix: ROLE_PERMISSIONS,
    descriptions: {
      ADMIN: 'Akses penuh ke seluruh modul sistem (Master Data, Face Enrollment, Presensi, Konfigurasi, RBAC).',
      GURU: 'Akses presensi kelas, persetujuan surat izin/sakit siswa, jadwal mengajar, dan data siswa.',
      SISWA: 'Akses presensi mandiri via scan wajah, melihat jadwal pelajaran dan riwayat kehadiran pribadi.',
      ORANG_TUA: 'Akses monitoring presensi real-time putra/putri dan pengajuan izin ketidakhadiran sakit.'
    }
  });
});

// ASSIGN / UPDATE USER ROLE (Hanya untuk ADMIN)
router.post('/rbac/assign', authenticateJWT, requirePermission('rbac:assign'), async (req: Request, res: Response) => {
  try {
    const assignSchema = z.object({
      user_id: z.string(),
      new_role: z.enum(['ADMIN', 'GURU', 'SISWA', 'ORANG_TUA']),
    });

    const { user_id, new_role } = assignSchema.parse(req.body);

    const updateRes = await query(
      `UPDATE users 
       SET role = $1, updated_at = CURRENT_TIMESTAMP
       WHERE id = $2
       RETURNING id, nomor_induk, nama, role, status`,
      [new_role, user_id]
    );

    if (updateRes.rows.length === 0) {
      return res.status(404).json({ error: 'Pengguna tidak ditemukan.' });
    }

    const updatedUser = updateRes.rows[0];
    const permissions = getPermissionsForRole(updatedUser.role as UserRole);

    res.json({
      message: `Peran pengguna ${updatedUser.nama} berhasil diubah menjadi ${new_role}.`,
      user: {
        ...updatedUser,
        permissions,
      }
    });
  } catch (err: any) {
    res.status(400).json({ error: 'Gagal mengubah peran pengguna: ' + err.message });
  }
});

export default router;
