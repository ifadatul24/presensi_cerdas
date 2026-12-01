/**
 * Helper utilitas kamera cross-browser untuk SmartFace
 * Mendukung deteksi izin, fallback resolusi ideal, dan penanganan error detail
 */

export interface CameraStreamResult {
  stream: MediaStream;
  error?: undefined;
}

export interface CameraErrorResult {
  stream?: undefined;
  error: {
    type: 'PERMISSION_DENIED' | 'NOT_FOUND' | 'IN_USE' | 'UNSUPPORTED' | 'UNKNOWN';
    message: string;
    instructions?: string[];
  };
}

export async function requestWebcamStream(idealWidth = 1280, idealHeight = 720): Promise<MediaStream> {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    throw new Error('BROWSER_UNSUPPORTED: Browser Anda tidak mendukung akses WebRTC MediaDevices.');
  }

  // Percobaan 1: Menggunakan ideal constraints (toleran terhadap webcam yang tidak mendukung facingMode: user)
  try {
    return await navigator.mediaDevices.getUserMedia({
      video: {
        width: { ideal: idealWidth },
        height: { ideal: idealHeight },
        facingMode: { ideal: 'user' },
      },
    });
  } catch (err1: any) {
    console.warn('[Camera] Ideal constraints failed, trying 640x480 fallback...', err1);
    
    // Percobaan 2: Fallback ke resolusi standar 640x480 tanpa facingMode ketat
    try {
      return await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 640 },
          height: { ideal: 480 },
        },
      });
    } catch (err2: any) {
      console.warn('[Camera] 640x480 constraints failed, trying basic video: true...', err2);
      
      // Percobaan 3: Fallback ke video: true paling dasar
      try {
        return await navigator.mediaDevices.getUserMedia({ video: true });
      } catch (err3: any) {
        throw err3;
      }
    }
  }
}

export function parseCameraError(err: any): {
  type: 'PERMISSION_DENIED' | 'NOT_FOUND' | 'IN_USE' | 'UNSUPPORTED' | 'UNKNOWN';
  message: string;
  instructions: string[];
} {
  const errName = err?.name || '';
  const errMsg = err?.message || '';

  if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError') {
    return {
      type: 'PERMISSION_DENIED',
      message: 'Izin kamera diblokir atau belum diberikan di browser Anda.',
      instructions: [
        'Klik ikon 🔒 Gembok / 📷 Kamera / Setelan Situs di sebelah kiri URL browser (di samping http://localhost:3000).',
        'Ubah setelan Kamera menjadi "Izinkan" (Allow).',
        'Jika di Windows 10/11, pastikan "Let desktop apps access your camera" di Windows Settings dalam posisi ON.',
        'Klik tombol "Izinkan & Nyalakan Ulang Kamera" di bawah ini.',
      ],
    };
  }

  if (errName === 'NotFoundError' || errName === 'DevicesNotFoundError') {
    return {
      type: 'NOT_FOUND',
      message: 'Perangkat kamera webcam tidak ditemukan di komputer / laptop Anda.',
      instructions: [
        'Pastikan webcam eksternal (USB) tercolok dengan baik atau kamera laptop terdeteksi di Device Manager.',
        'Periksa apakah tombol privasi fisik (slider penutup kamera / tombol F-key kamera) di laptop sedang terkunci.',
        'Anda tetap dapat menggunakan fitur "Upload Foto Wajah" sebagai alternatif.',
      ],
    };
  }

  if (errName === 'NotReadableError' || errName === 'TrackStartError') {
    return {
      type: 'IN_USE',
      message: 'Kamera sedang digunakan oleh aplikasi lain.',
      instructions: [
        'Tutup aplikasi lain yang sedang mengakses kamera (misalnya Zoom, Google Meet, Microsoft Teams, OBS, atau aplikasi Camera bawaan Windows).',
        'Muat ulang halaman browser atau klik tombol "Coba Lagi".',
      ],
    };
  }

  return {
    type: 'UNKNOWN',
    message: errMsg || 'Gagal mengakses kamera.',
    instructions: [
      'Pastikan Anda mengizinkan akses kamera saat diminta oleh browser.',
      'Klik tombol "Izinkan & Coba Lagi" di bawah.',
    ],
  };
}

