// Data Jadwal & Guru SMP MA'ARIF 2 PAMEKASAN TP 2026-2027
// Berdasarkan dokumen resmi Kurikulum Merdeka

export interface SubjectItem {
  code: string;
  name: string;
  fullName: string;
  color: string;
  bgLight: string;
}

export interface TeacherItem {
  id: number;
  nip: string;
  nama: string;
  gelar: string;
  jabatan?: string;
  mapelUtama: string[];
}

export interface ScheduleSlot {
  hari: 'SENIN' | 'SELASA' | 'RABU' | 'KAMIS' | 'JUMAT' | 'SABTU';
  jamKe: number | string;
  waktu: string;
  kelas: 'VII' | 'VIII' | 'IX A' | 'IX B';
  mapelCode: string;
  teacherId: number;
  activityNote?: string;
}

export interface StudentItem {
  id: string;
  nisn: string;
  nama: string;
  gender: 'L' | 'P';
  kelas: 'VII' | 'VIII' | 'IX A' | 'IX B';
}

// 1. DAFTAR MATA PELAJARAN (A - M)
export const DAFTAR_MAPEL: Record<string, SubjectItem> = {
  'A': { code: 'A', name: 'PAI', fullName: 'Pendidikan Agama Islam', color: '#16a34a', bgLight: '#dcfce7' },
  'B': { code: 'B', name: 'PPKn', fullName: 'Pendidikan Pancasila & Kewarganegaraan', color: '#dc2626', bgLight: '#fee2e2' },
  'C': { code: 'C', name: 'BAHASA INDONESIA', fullName: 'Bahasa Indonesia', color: '#ca8a04', bgLight: '#fef9c3' },
  'D': { code: 'D', name: 'IPA', fullName: 'Ilmu Pengetahuan Alam', color: '#0284c7', bgLight: '#e0f2fe' },
  'E': { code: 'E', name: 'MATEMATIKA', fullName: 'Matematika', color: '#7c3aed', bgLight: '#ede9fe' },
  'F': { code: 'F', name: 'IPS', fullName: 'Ilmu Pengetahuan Sosial', color: '#ea580c', bgLight: '#ffedd5' },
  'G': { code: 'G', name: 'BAHASA INGGRIS', fullName: 'Bahasa Inggris', color: '#0d9488', bgLight: '#ccfbf1' },
  'H': { code: 'H', name: 'PENJAS ORKES', fullName: 'Pendidikan Jasmani, Olahraga & Kesehatan', color: '#059669', bgLight: '#d1fae5' },
  'I': { code: 'I', name: 'PRAKARYA', fullName: 'Prakarya', color: '#d97706', bgLight: '#fef3c7' },
  'J': { code: 'J', name: 'BAHASA DAERAH', fullName: 'Bahasa Daerah (Madura/Jawa)', color: '#4f46e5', bgLight: '#e0e7ff' },
  'K': { code: 'K', name: 'ASWAJA', fullName: 'Ahlussunnah wal Jama\'ah (Ke-NU-an)', color: '#15803d', bgLight: '#dcfce7' },
  'L': { code: 'L', name: 'SKI', fullName: 'Sejarah Kebudayaan Islam', color: '#9333ea', bgLight: '#f3e8ff' },
  'M': { code: 'M', name: 'INFORMATIKA', fullName: 'Informatika', color: '#2563eb', bgLight: '#dbeafe' },
};

// 2. DAFTAR GURU PENGAJAR (1 - 17)
export const DAFTAR_GURU: TeacherItem[] = [
  { id: 1, nip: '197501012000031001', nama: 'DASUKI, S.PdI', gelar: 'S.PdI', jabatan: 'Kepala Sekolah', mapelUtama: ['A'] },
  { id: 2, nip: '197802052005011002', nama: 'AGUS SUDIBYO, S.Sos', gelar: 'S.Sos', mapelUtama: ['B', 'F'] },
  { id: 3, nip: '197204121998022001', nama: 'Dra. SITI FARIDAH', gelar: 'Dra.', mapelUtama: ['B'] },
  { id: 4, nip: '198406152010012003', nama: 'TARWIYATUL LAILAH, S.Pd', gelar: 'S.Pd', mapelUtama: ['C'] },
  { id: 5, nip: '198608202011012004', nama: 'MUNIATUS ZAIROH, S.Pd', gelar: 'S.Pd', mapelUtama: ['D'] },
  { id: 6, nip: '198003102008011005', nama: 'SUPRIADI, SE', gelar: 'SE', mapelUtama: ['F'] },
  { id: 7, nip: '198711252012012006', nama: 'ASISAH, S.PdI', gelar: 'S.PdI', mapelUtama: ['A'] },
  { id: 8, nip: '198309142009012007', nama: 'SITI FATIMAH, SHI', gelar: 'SHI', mapelUtama: ['I'] },
  { id: 9, nip: '197905182006041008', nama: 'SAMSUL ARIFIN, M.MPd', gelar: 'M.MPd', mapelUtama: ['K'] },
  { id: 10, nip: '198801222014022009', nama: 'KHOZINATUL ASRORIYAH, S.Pd', gelar: 'S.Pd', mapelUtama: ['G'] },
  { id: 11, nip: '198507302010012010', nama: 'SAMIATUS SA\'DIYAH, S.Pd', gelar: 'S.Pd', mapelUtama: ['J'] },
  { id: 12, nip: '198904082015032011', nama: 'FAIZZATUL MUSYARROFAH, S.Pd', gelar: 'S.Pd', mapelUtama: ['G'] },
  { id: 13, nip: '199012032016011012', nama: 'ACH. RIFQI WARDANA, S.Pd', gelar: 'S.Pd', mapelUtama: ['L'] },
  { id: 14, nip: '198205162007012013', nama: 'SITI HOTIMAH, S.Pd', gelar: 'S.Pd', jabatan: 'Wk. Kurikulum', mapelUtama: ['F'] },
  { id: 15, nip: '198109282008012014', nama: 'ANI HERAWATI', gelar: 'S.Pd', mapelUtama: ['E'] },
  { id: 16, nip: '198310052009011015', nama: 'ABD. SALAM, S.Pd., M.Pd', gelar: 'S.Pd., M.Pd', mapelUtama: ['H'] },
  { id: 17, nip: '199203172018022016', nama: 'IFADATUL MUKARROMAH', gelar: 'S.Kom', mapelUtama: ['M'] },
];

export const DAFTAR_KELAS = ['VII', 'VIII', 'IX A', 'IX B'] as const;

// 3. JADWAL MATA PELAJARAN LENGKAP SEMESTER GANJIL TP 2026-2027
export const JADWAL_PELAJARAN: ScheduleSlot[] = [
  // ===================== SENIN =====================
  // Jam I-II (07.00 - 08.10)
  { hari: 'SENIN', jamKe: 'I-II', waktu: '07.00 - 08.10', kelas: 'VII', mapelCode: 'M', teacherId: 17 },
  { hari: 'SENIN', jamKe: 'I-II', waktu: '07.00 - 08.10', kelas: 'VIII', mapelCode: 'F', teacherId: 6 },
  { hari: 'SENIN', jamKe: 'I-II', waktu: '07.00 - 08.10', kelas: 'IX A', mapelCode: 'L', teacherId: 13 },
  { hari: 'SENIN', jamKe: 'I-II', waktu: '07.00 - 08.10', kelas: 'IX B', mapelCode: 'A', teacherId: 7 },
  // Jam III-IV (08.10 - 09.20)
  { hari: 'SENIN', jamKe: 'III-IV', waktu: '08.10 - 09.20', kelas: 'VII', mapelCode: 'C', teacherId: 4 },
  { hari: 'SENIN', jamKe: 'III-IV', waktu: '08.10 - 09.20', kelas: 'VIII', mapelCode: 'G', teacherId: 12 },
  { hari: 'SENIN', jamKe: 'III-IV', waktu: '08.10 - 09.20', kelas: 'IX A', mapelCode: 'F', teacherId: 6 },
  { hari: 'SENIN', jamKe: 'III-IV', waktu: '08.10 - 09.20', kelas: 'IX B', mapelCode: 'I', teacherId: 8 },
  // Jam V-VI (09.40 - 10.50)
  { hari: 'SENIN', jamKe: 'V-VI', waktu: '09.40 - 10.50', kelas: 'VII', mapelCode: 'B', teacherId: 3 },
  { hari: 'SENIN', jamKe: 'V-VI', waktu: '09.40 - 10.50', kelas: 'VIII', mapelCode: 'J', teacherId: 11 },
  { hari: 'SENIN', jamKe: 'V-VI', waktu: '09.40 - 10.50', kelas: 'IX A', mapelCode: 'C', teacherId: 4 },
  { hari: 'SENIN', jamKe: 'V-VI', waktu: '09.40 - 10.50', kelas: 'IX B', mapelCode: 'G', teacherId: 10 },
  // Jam VII-VIII (10.50 - 12.00)
  { hari: 'SENIN', jamKe: 'VII-VIII', waktu: '10.50 - 12.00', kelas: 'VII', mapelCode: 'G', teacherId: 12 },
  { hari: 'SENIN', jamKe: 'VII-VIII', waktu: '10.50 - 12.00', kelas: 'VIII', mapelCode: 'C', teacherId: 4 },
  { hari: 'SENIN', jamKe: 'VII-VIII', waktu: '10.50 - 12.00', kelas: 'IX A', mapelCode: 'I', teacherId: 8 },
  { hari: 'SENIN', jamKe: 'VII-VIII', waktu: '10.50 - 12.00', kelas: 'IX B', mapelCode: 'M', teacherId: 17 },

  // ===================== SELASA =====================
  // Jam I-II (07.00 - 08.10)
  { hari: 'SELASA', jamKe: 'I-II', waktu: '07.00 - 08.10', kelas: 'VII', mapelCode: 'H', teacherId: 16 },
  { hari: 'SELASA', jamKe: 'I-II', waktu: '07.00 - 08.10', kelas: 'VIII', mapelCode: 'B', teacherId: 3 },
  { hari: 'SELASA', jamKe: 'I-II', waktu: '07.00 - 08.10', kelas: 'IX A', mapelCode: 'K', teacherId: 9 },
  { hari: 'SELASA', jamKe: 'I-II', waktu: '07.00 - 08.10', kelas: 'IX B', mapelCode: 'C', teacherId: 4 },
  // Jam III-IV (08.10 - 09.20)
  { hari: 'SELASA', jamKe: 'III-IV', waktu: '08.10 - 09.20', kelas: 'VII', mapelCode: 'L', teacherId: 13 },
  { hari: 'SELASA', jamKe: 'III-IV', waktu: '08.10 - 09.20', kelas: 'VIII', mapelCode: 'C', teacherId: 4 },
  { hari: 'SELASA', jamKe: 'III-IV', waktu: '08.10 - 09.20', kelas: 'IX A', mapelCode: 'E', teacherId: 15 },
  { hari: 'SELASA', jamKe: 'III-IV', waktu: '08.10 - 09.20', kelas: 'IX B', mapelCode: 'D', teacherId: 5 },
  // Jam V-VI (09.40 - 10.50)
  { hari: 'SELASA', jamKe: 'V-VI', waktu: '09.40 - 10.50', kelas: 'VII', mapelCode: 'C', teacherId: 4 },
  { hari: 'SELASA', jamKe: 'V-VI', waktu: '09.40 - 10.50', kelas: 'VIII', mapelCode: 'M', teacherId: 17 },
  { hari: 'SELASA', jamKe: 'V', waktu: '09.40 - 10.15', kelas: 'IX A', mapelCode: 'E', teacherId: 15 },
  { hari: 'SELASA', jamKe: 'VI', waktu: '10.15 - 10.50', kelas: 'IX A', mapelCode: 'D', teacherId: 5 },
  { hari: 'SELASA', jamKe: 'V', waktu: '09.40 - 10.15', kelas: 'IX B', mapelCode: 'D', teacherId: 5 },
  { hari: 'SELASA', jamKe: 'VI', waktu: '10.15 - 10.50', kelas: 'IX B', mapelCode: 'E', teacherId: 15 },
  // Jam VII-VIII (10.50 - 12.00)
  { hari: 'SELASA', jamKe: 'VII-VIII', waktu: '10.50 - 12.00', kelas: 'VII', mapelCode: 'K', teacherId: 9 },
  { hari: 'SELASA', jamKe: 'VII-VIII', waktu: '10.50 - 12.00', kelas: 'VIII', mapelCode: 'G', teacherId: 12 },
  { hari: 'SELASA', jamKe: 'VII-VIII', waktu: '10.50 - 12.00', kelas: 'IX A', mapelCode: 'D', teacherId: 5 },
  { hari: 'SELASA', jamKe: 'VII-VIII', waktu: '10.50 - 12.00', kelas: 'IX B', mapelCode: 'E', teacherId: 15 },

  // ===================== RABU =====================
  // Jam I-II (07.00 - 08.10)
  { hari: 'RABU', jamKe: 'I-II', waktu: '07.00 - 08.10', kelas: 'VII', mapelCode: 'C', teacherId: 4 },
  { hari: 'RABU', jamKe: 'I-II', waktu: '07.00 - 08.10', kelas: 'VIII', mapelCode: 'H', teacherId: 16 },
  { hari: 'RABU', jamKe: 'I-II', waktu: '07.00 - 08.10', kelas: 'IX A', mapelCode: 'D', teacherId: 5 },
  { hari: 'RABU', jamKe: 'I-II', waktu: '07.00 - 08.10', kelas: 'IX B', mapelCode: 'F', teacherId: 6 },
  // Jam III-IV (08.10 - 09.20)
  { hari: 'RABU', jamKe: 'III-IV', waktu: '08.10 - 09.20', kelas: 'VII', mapelCode: 'F', teacherId: 14 },
  { hari: 'RABU', jamKe: 'III-IV', waktu: '08.10 - 09.20', kelas: 'VIII', mapelCode: 'C', teacherId: 4 },
  { hari: 'RABU', jamKe: 'III-IV', waktu: '08.10 - 09.20', kelas: 'IX A', mapelCode: 'F', teacherId: 6 },
  { hari: 'RABU', jamKe: 'III-IV', waktu: '08.10 - 09.20', kelas: 'IX B', mapelCode: 'E', teacherId: 15 },
  // Jam V-VI (09.40 - 10.50)
  { hari: 'RABU', jamKe: 'V-VI', waktu: '09.40 - 10.50', kelas: 'VII', mapelCode: 'I', teacherId: 8 },
  { hari: 'RABU', jamKe: 'V-VI', waktu: '09.40 - 10.50', kelas: 'VIII', mapelCode: 'D', teacherId: 5 },
  { hari: 'RABU', jamKe: 'V-VI', waktu: '09.40 - 10.50', kelas: 'IX A', mapelCode: 'C', teacherId: 4 },
  { hari: 'RABU', jamKe: 'V-VI', waktu: '09.40 - 10.50', kelas: 'IX B', mapelCode: 'G', teacherId: 10 },
  // Jam VII-VIII (10.50 - 12.00)
  { hari: 'RABU', jamKe: 'VII-VIII', waktu: '10.50 - 12.00', kelas: 'VII', mapelCode: 'D', teacherId: 5 },
  { hari: 'RABU', jamKe: 'VII-VIII', waktu: '10.50 - 12.00', kelas: 'VIII', mapelCode: 'K', teacherId: 9 },
  { hari: 'RABU', jamKe: 'VII-VIII', waktu: '10.50 - 12.00', kelas: 'IX A', mapelCode: 'G', teacherId: 10 },
  { hari: 'RABU', jamKe: 'VII-VIII', waktu: '10.50 - 12.00', kelas: 'IX B', mapelCode: 'C', teacherId: 4 },

  // ===================== KAMIS =====================
  // Jam I-II (07.00 - 08.10)
  { hari: 'KAMIS', jamKe: 'I-II', waktu: '07.00 - 08.10', kelas: 'VII', mapelCode: 'G', teacherId: 12 },
  { hari: 'KAMIS', jamKe: 'I-II', waktu: '07.00 - 08.10', kelas: 'VIII', mapelCode: 'I', teacherId: 8 },
  { hari: 'KAMIS', jamKe: 'I-II', waktu: '07.00 - 08.10', kelas: 'IX A', mapelCode: 'H', teacherId: 16 },
  { hari: 'KAMIS', jamKe: 'I-II', waktu: '07.00 - 08.10', kelas: 'IX B', mapelCode: 'H', teacherId: 16 },
  // Jam III-IV (08.10 - 09.20)
  { hari: 'KAMIS', jamKe: 'III-IV', waktu: '08.10 - 09.20', kelas: 'VII', mapelCode: 'D', teacherId: 5 },
  { hari: 'KAMIS', jamKe: 'III-IV', waktu: '08.10 - 09.20', kelas: 'VIII', mapelCode: 'E', teacherId: 15 },
  { hari: 'KAMIS', jamKe: 'III-IV', waktu: '08.10 - 09.20', kelas: 'IX A', mapelCode: 'M', teacherId: 17 },
  { hari: 'KAMIS', jamKe: 'III-IV', waktu: '08.10 - 09.20', kelas: 'IX B', mapelCode: 'J', teacherId: 11 },
  // Jam V-VI (09.40 - 10.50)
  { hari: 'KAMIS', jamKe: 'V', waktu: '09.40 - 10.15', kelas: 'VII', mapelCode: 'D', teacherId: 5 },
  { hari: 'KAMIS', jamKe: 'VI', waktu: '10.15 - 10.50', kelas: 'VII', mapelCode: 'E', teacherId: 15 },
  { hari: 'KAMIS', jamKe: 'V', waktu: '09.40 - 10.15', kelas: 'VIII', mapelCode: 'E', teacherId: 15 },
  { hari: 'KAMIS', jamKe: 'VI', waktu: '10.15 - 10.50', kelas: 'VIII', mapelCode: 'D', teacherId: 5 },
  { hari: 'KAMIS', jamKe: 'V-VI', waktu: '09.40 - 10.50', kelas: 'IX A', mapelCode: 'C', teacherId: 4 },
  { hari: 'KAMIS', jamKe: 'V-VI', waktu: '09.40 - 10.50', kelas: 'IX B', mapelCode: 'K', teacherId: 9 },
  // Jam VII-VIII (10.50 - 12.00)
  { hari: 'KAMIS', jamKe: 'VII-VIII', waktu: '10.50 - 12.00', kelas: 'VII', mapelCode: 'E', teacherId: 15 },
  { hari: 'KAMIS', jamKe: 'VII-VIII', waktu: '10.50 - 12.00', kelas: 'VIII', mapelCode: 'D', teacherId: 5 },
  { hari: 'KAMIS', jamKe: 'VII-VIII', waktu: '10.50 - 12.00', kelas: 'IX A', mapelCode: 'G', teacherId: 10 },
  { hari: 'KAMIS', jamKe: 'VII-VIII', waktu: '10.50 - 12.00', kelas: 'IX B', mapelCode: 'C', teacherId: 4 },

  // ===================== JUM'AT =====================
  { hari: 'JUMAT', jamKe: 'I-II', waktu: '07.00 - 08.10', kelas: 'VII', mapelCode: 'H', teacherId: 16, activityNote: 'Senam bersama' },
  { hari: 'JUMAT', jamKe: 'I-II', waktu: '07.00 - 08.10', kelas: 'VIII', mapelCode: 'H', teacherId: 16, activityNote: 'Senam bersama' },
  { hari: 'JUMAT', jamKe: 'I-II', waktu: '07.00 - 08.10', kelas: 'IX A', mapelCode: 'H', teacherId: 16, activityNote: 'Senam bersama' },
  { hari: 'JUMAT', jamKe: 'I-II', waktu: '07.00 - 08.10', kelas: 'IX B', mapelCode: 'H', teacherId: 16, activityNote: 'Senam bersama' },
  { hari: 'JUMAT', jamKe: 'III-IV', waktu: '08.40 - 09.50', kelas: 'VII', mapelCode: 'G', teacherId: 12, activityNote: 'Jumat English & Tahfidz' },
  { hari: 'JUMAT', jamKe: 'III-IV', waktu: '08.40 - 09.50', kelas: 'VIII', mapelCode: 'G', teacherId: 10, activityNote: 'Jumat English & Tahfidz' },
  { hari: 'JUMAT', jamKe: 'III-IV', waktu: '08.40 - 09.50', kelas: 'IX A', mapelCode: 'A', teacherId: 7, activityNote: 'Jumat English & Tahfidz' },
  { hari: 'JUMAT', jamKe: 'III-IV', waktu: '08.40 - 09.50', kelas: 'IX B', mapelCode: 'A', teacherId: 1, activityNote: 'Jumat English & Tahfidz' },

  // ===================== SABTU =====================
  // Jam I-II (07.00 - 08.10)
  { hari: 'SABTU', jamKe: 'I-II', waktu: '07.00 - 08.10', kelas: 'VII', mapelCode: 'J', teacherId: 11 },
  { hari: 'SABTU', jamKe: 'I-II', waktu: '07.00 - 08.10', kelas: 'VIII', mapelCode: 'F', teacherId: 6 },
  { hari: 'SABTU', jamKe: 'I-II', waktu: '07.00 - 08.10', kelas: 'IX A', mapelCode: 'B', teacherId: 3 },
  { hari: 'SABTU', jamKe: 'I-II', waktu: '07.00 - 08.10', kelas: 'IX B', mapelCode: 'D', teacherId: 5 },
  // Jam III-IV (08.10 - 09.20)
  { hari: 'SABTU', jamKe: 'III-IV', waktu: '08.10 - 09.20', kelas: 'VII', mapelCode: 'F', teacherId: 14 },
  { hari: 'SABTU', jamKe: 'III-IV', waktu: '08.10 - 09.20', kelas: 'VIII', mapelCode: 'A', teacherId: 7 },
  { hari: 'SABTU', jamKe: 'III-IV', waktu: '08.10 - 09.20', kelas: 'IX A', mapelCode: 'E', teacherId: 15 },
  { hari: 'SABTU', jamKe: 'III-IV', waktu: '08.10 - 09.20', kelas: 'IX B', mapelCode: 'B', teacherId: 3 },
  // Jam V-VI (09.40 - 10.50)
  { hari: 'SABTU', jamKe: 'V-VI', waktu: '09.40 - 10.50', kelas: 'VII', mapelCode: 'A', teacherId: 7 },
  { hari: 'SABTU', jamKe: 'V-VI', waktu: '09.40 - 10.50', kelas: 'VIII', mapelCode: 'E', teacherId: 15 },
  { hari: 'SABTU', jamKe: 'V-VI', waktu: '09.40 - 10.50', kelas: 'IX A', mapelCode: 'J', teacherId: 11 },
  { hari: 'SABTU', jamKe: 'V-VI', waktu: '09.40 - 10.50', kelas: 'IX B', mapelCode: 'L', teacherId: 13 },
  // Jam VII-VIII (10.50 - 12.00)
  { hari: 'SABTU', jamKe: 'VII-VIII', waktu: '10.50 - 12.00', kelas: 'VII', mapelCode: 'E', teacherId: 15 },
  { hari: 'SABTU', jamKe: 'VII-VIII', waktu: '10.50 - 12.00', kelas: 'VIII', mapelCode: 'L', teacherId: 13 },
  { hari: 'SABTU', jamKe: 'VII-VIII', waktu: '10.50 - 12.00', kelas: 'IX A', mapelCode: 'A', teacherId: 7 },
  { hari: 'SABTU', jamKe: 'VII-VIII', waktu: '10.50 - 12.00', kelas: 'IX B', mapelCode: 'F', teacherId: 6 },
];

// 4. DAFTAR SISWA RESMI SMP MA'ARIF 2 PAMEKASAN (PER KELAS)
export const SISWA_SMP_MAARIF: Record<string, StudentItem[]> = {
  'VII': [
    { id: 's-7-01', nisn: '0071234501', nama: 'Achmad Fauzi Maulana', gender: 'L', kelas: 'VII' },
    { id: 's-7-02', nisn: '0071234502', nama: 'Aisyah Putri Azzahra', gender: 'P', kelas: 'VII' },
    { id: 's-7-03', nisn: '0071234503', nama: 'Bani Hidayatullah', gender: 'L', kelas: 'VII' },
    { id: 's-7-04', nisn: '0071234504', nama: 'Fathimatuz Zahro', gender: 'P', kelas: 'VII' },
    { id: 's-7-05', nisn: '0071234505', nama: 'Haidar Ali Murtadha', gender: 'L', kelas: 'VII' },
    { id: 's-7-06', nisn: '0071234506', nama: 'Khadijah Nurul Jannah', gender: 'P', kelas: 'VII' },
    { id: 's-7-07', nisn: '0071234507', nama: 'M. Rizqi Syaifullah', gender: 'L', kelas: 'VII' },
    { id: 's-7-08', nisn: '0071234508', nama: 'Najwa Maulida Syarif', gender: 'P', kelas: 'VII' },
  ],
  'VIII': [
    { id: 's-8-01', nisn: '0061234511', nama: 'Abdullah Gymnastiar', gender: 'L', kelas: 'VIII' },
    { id: 's-8-02', nisn: '0061234512', nama: 'Dewi Anjani', gender: 'P', kelas: 'VIII' },
    { id: 's-8-03', nisn: '0061234513', nama: 'Farhan Nur Qolbi', gender: 'L', kelas: 'VIII' },
    { id: 's-8-04', nisn: '0061234514', nama: 'Intan Permata Sari', gender: 'P', kelas: 'VIII' },
    { id: 's-8-05', nisn: '0061234515', nama: 'Khoirul Anam Subakti', gender: 'L', kelas: 'VIII' },
    { id: 's-8-06', nisn: '0061234516', nama: 'Lailatul Fitriyah', gender: 'P', kelas: 'VIII' },
  ],
  'IX A': [
    { id: 'c0000000-0000-0000-0000-000000000001', nisn: '0061234561', nama: 'Ahmad Rizky Pratama', gender: 'L', kelas: 'IX A' },
    { id: 'c0000000-0000-0000-0000-000000000002', nisn: '0061234562', nama: 'Siti Nurhaliza', gender: 'P', kelas: 'IX A' },
    { id: 'c0000000-0000-0000-0000-000000000003', nisn: '0061234563', nama: 'Bagus Setiawan', gender: 'L', kelas: 'IX A' },
    { id: 'c0000000-0000-0000-0000-000000000004', nisn: '0061234564', nama: 'Dewi Lestari', gender: 'P', kelas: 'IX A' },
    { id: 's-9a-05', nisn: '0051234525', nama: 'M. Zaidan Al-Farisi', gender: 'L', kelas: 'IX A' },
    { id: 's-9a-06', nisn: '0051234526', nama: 'Nurul Kamila', gender: 'P', kelas: 'IX A' },
  ],
  'IX B': [
    { id: 's-9b-01', nisn: '0051234531', nama: 'Bustomi Arifin', gender: 'L', kelas: 'IX B' },
    { id: 's-9b-02', nisn: '0051234532', nama: 'Cindy Claudia Salsabila', gender: 'P', kelas: 'IX B' },
    { id: 's-9b-03', nisn: '0051234533', nama: 'Dedy Kurniawan', gender: 'L', kelas: 'IX B' },
    { id: 's-9b-04', nisn: '0051234534', nama: 'Fatimatus Zahro H.', gender: 'P', kelas: 'IX B' },
    { id: 's-9b-05', nisn: '0051234535', nama: 'Lukman Hakim', gender: 'L', kelas: 'IX B' },
    { id: 's-9b-06', nisn: '0051234536', nama: 'Rania Husna Azzahra', gender: 'P', kelas: 'IX B' },
  ],
};

