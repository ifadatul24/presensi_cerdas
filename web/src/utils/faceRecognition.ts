import * as faceapi from '@vladmandic/face-api';

// Ambang batas jarak Euclidean (ResNet-34 128-dimensi):
// Dikalibrasi agar tetap akurat mendeteksi pengguna yang memakai kacamata (terdaftar tanpa kacamata)
// namun tetap menolak wajah orang lain yang berbeda.
// 0.00 - 0.58 : Wajah cocok (termasuk variasi memakai kacamata / pencahayaan)
// > 0.58      : Wajah tidak cocok / orang berbeda (Ditolak)
export const FACE_MATCH_DISTANCE_THRESHOLD = 0.58;

let modelsLoadPromise: Promise<void> | null = null;
let modelsLoaded = false;

export async function loadFaceModels(): Promise<void> {
  if (modelsLoaded) return;
  if (!modelsLoadPromise) {
    modelsLoadPromise = (async () => {
      const MODEL_URL = '/models';
      await Promise.all([
        faceapi.nets.ssdMobilenetv1.loadFromUri(MODEL_URL),
        faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
        faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
        faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL),
        faceapi.nets.faceExpressionNet.loadFromUri(MODEL_URL),
      ]);
      modelsLoaded = true;
    })().catch((err) => {
      modelsLoadPromise = null;
      throw err;
    });
  }
  return modelsLoadPromise;
}

export function distanceToSimilarity(distance: number): number {
  if (distance <= FACE_MATCH_DISTANCE_THRESHOLD) {
    // Map [0 .. 0.58] -> [0.995 .. 0.80]
    const sim = 0.80 + ((FACE_MATCH_DISTANCE_THRESHOLD - distance) / FACE_MATCH_DISTANCE_THRESHOLD) * 0.195;
    return parseFloat(Math.min(0.995, Math.max(0.80, sim)).toFixed(3));
  } else {
    // Map (0.58 .. 1.05+] -> [0.75 .. 0.05]
    const sim = 0.75 - ((distance - FACE_MATCH_DISTANCE_THRESHOLD) / 0.47) * 0.70;
    return parseFloat(Math.max(0.05, Math.min(0.75, sim)).toFixed(3));
  }
}

export interface LiveFaceExtractionResult {
  descriptor: number[];
  detectionScore: number;
  box: { x: number; y: number; width: number; height: number };
  snapshotDataUrl: string;
}

export interface MultiFaceFrameResult {
  frameWidth: number;
  frameHeight: number;
  frameDataUrl: string;
  faces: Array<{
    descriptor: number[];
    detectionScore: number;
    box: { x: number; y: number; width: number; height: number };
  }>;
}

/**
 * Mendeteksi SEMUA wajah sekaligus dari frame <video> webcam (mendukung banyak siswa bersamaan).
 */
export async function extractAllFacesFromVideo(
  video: HTMLVideoElement | null
): Promise<MultiFaceFrameResult | null> {
  if (!video || video.readyState < 2 || video.videoWidth === 0 || video.videoHeight === 0) {
    return null;
  }

  await loadFaceModels();

  const canvas = document.createElement('canvas');
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
  const frameDataUrl = canvas.toDataURL('image/jpeg', 0.80);

  // Gunakan minConfidence 0.35 + fallback TinyFaceDetector agar wajah dengan kacamata/pantulan cahaya tetap terdeteksi
  let detections = await faceapi
    .detectAllFaces(canvas, new faceapi.SsdMobilenetv1Options({ minConfidence: 0.35 }))
    .withFaceLandmarks()
    .withFaceDescriptors();

  if (detections.length === 0) {
    detections = await faceapi
      .detectAllFaces(canvas, new faceapi.TinyFaceDetectorOptions({ inputSize: 416, scoreThreshold: 0.35 }))
      .withFaceLandmarks()
      .withFaceDescriptors();
  }

  return {
    frameWidth: canvas.width,
    frameHeight: canvas.height,
    frameDataUrl,
    faces: detections.map((det) => ({
      descriptor: Array.from(det.descriptor),
      detectionScore: det.detection.score,
      box: {
        x: det.detection.box.x,
        y: det.detection.box.y,
        width: det.detection.box.width,
        height: det.detection.box.height,
      },
    })),
  };
}

/**
 * Menangkap 1 wajah dari elemen <video> webcam secara real-time.
 */
export async function extractFaceDescriptorFromVideo(
  video: HTMLVideoElement | null
): Promise<LiveFaceExtractionResult | null> {
  if (!video || video.readyState < 2 || video.videoWidth === 0 || video.videoHeight === 0) {
    return null;
  }

  await loadFaceModels();

  const canvas = document.createElement('canvas');
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
  const snapshotDataUrl = canvas.toDataURL('image/jpeg', 0.85);

  const detection = await faceapi
    .detectSingleFace(canvas, new faceapi.SsdMobilenetv1Options({ minConfidence: 0.42 }))
    .withFaceLandmarks()
    .withFaceDescriptor();

  if (!detection) {
    return null;
  }

  return {
    descriptor: Array.from(detection.descriptor),
    detectionScore: detection.detection.score,
    box: {
      x: detection.detection.box.x,
      y: detection.detection.box.y,
      width: detection.detection.box.width,
      height: detection.detection.box.height,
    },
    snapshotDataUrl,
  };
}

/**
 * Menghitung Eye Aspect Ratio (EAR) untuk deteksi kedipan mata (blink).
 */
function calcEyeAspectRatio(eye: faceapi.Point[]): number {
  if (!eye || eye.length < 6) return 0.30;
  const dist = (a: faceapi.Point, b: faceapi.Point) =>
    Math.hypot(a.x - b.x, a.y - b.y);
  const vertical1 = dist(eye[1], eye[5]);
  const vertical2 = dist(eye[2], eye[4]);
  const horizontal = dist(eye[0], eye[3]);
  if (horizontal === 0) return 0.30;
  return (vertical1 + vertical2) / (2.0 * horizontal);
}

export interface VideoPoseAnalysis {
  faceDetected: boolean;
  yawRatio: number; // < 0.36: Noleh Kanan (di cermin), > 0.64: Noleh Kiri (di cermin), ~0.50: Depan
  ear: number;      // Eye Aspect Ratio (< 0.23 atau turun drastis = Berkedip)
  smileScore: number; // expressions.happy (0..1)
  isFrontal: boolean;
  isTurnRight: boolean;
  isTurnLeft: boolean;
  isSmiling: boolean;
  isBlinking: boolean;
  descriptor: number[];
  snapshotDataUrl: string;
}

/**
 * Menganalisis pose kepala (Depan, Noleh Kanan, Noleh Kiri), Senyum, dan Kedipan Mata
 * dari video live untuk pendaftaran wajah berbasis video terpandu.
 */
export async function analyzeVideoPoseAndExpression(
  video: HTMLVideoElement | null,
  baselineEar: number = 0.29
): Promise<VideoPoseAnalysis | null> {
  if (!video || video.readyState < 2 || video.videoWidth === 0 || video.videoHeight === 0) {
    return null;
  }

  await loadFaceModels();

  const canvas = document.createElement('canvas');
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

  const detection = await faceapi
    .detectSingleFace(canvas, new faceapi.SsdMobilenetv1Options({ minConfidence: 0.42 }))
    .withFaceLandmarks()
    .withFaceExpressions()
    .withFaceDescriptor();

  if (!detection) {
    return null;
  }

  const positions = detection.landmarks.positions;
  // Titik pipi kiri (#2), pipi kanan (#14), dan ujung hidung (#30)
  const leftCheek = positions[2];
  const rightCheek = positions[14];
  const noseTip = positions[30];
  const faceSpan = Math.max(1, rightCheek.x - leftCheek.x);
  const yawRatio = (noseTip.x - leftCheek.x) / faceSpan;

  // Hitung rata-rata Eye Aspect Ratio (EAR) kedua mata
  const leftEAR = calcEyeAspectRatio(detection.landmarks.getLeftEye());
  const rightEAR = calcEyeAspectRatio(detection.landmarks.getRightEye());
  const avgEAR = (leftEAR + rightEAR) / 2.0;

  const smileScore = detection.expressions.happy || 0;

  // Deteksi pose sesuai tampilan cermin (video di-mirror scaleX(-1))
  const isTurnRight = yawRatio < 0.36;
  const isTurnLeft = yawRatio > 0.64;
  const isFrontal = yawRatio >= 0.40 && yawRatio <= 0.60;
  const isSmiling = smileScore >= 0.58;
  // Berkedip jika EAR turun di bawah 0.23 atau turun <= 78% dari baseline mata terbuka
  const blinkThreshold = Math.max(0.20, Math.min(0.245, baselineEar * 0.78));
  const isBlinking = avgEAR <= blinkThreshold;

  const snapshotDataUrl = canvas.toDataURL('image/jpeg', 0.85);

  return {
    faceDetected: true,
    yawRatio,
    ear: avgEAR,
    smileScore,
    isFrontal,
    isTurnRight,
    isTurnLeft,
    isSmiling,
    isBlinking,
    descriptor: Array.from(detection.descriptor),
    snapshotDataUrl,
  };
}

/**
 * Mengekstrak vektor biometrik 128-dimensi dari gambar base64 / URL foto terdaftar.
 */
export async function extractFaceDescriptorFromDataUrl(dataUrl: string): Promise<number[] | null> {
  if (!dataUrl || !dataUrl.startsWith('data:image')) {
    return null;
  }

  await loadFaceModels();

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => resolve(image);
    image.onerror = (err) => reject(err);
    image.src = dataUrl;
  });

  const detection = await faceapi
    .detectSingleFace(img, new faceapi.SsdMobilenetv1Options({ minConfidence: 0.38 }))
    .withFaceLandmarks()
    .withFaceDescriptor();

  if (!detection) {
    return null;
  }

  return Array.from(detection.descriptor);
}

/**
 * Menghitung jarak Euclidean antara 2 vektor wajah.
 */
export function computeEuclideanDistance(descA: number[], descB: number[]): number {
  if (!descA || !descB || descA.length !== descB.length) return 999;
  let sum = 0;
  for (let i = 0; i < descA.length; i++) {
    const diff = descA[i] - descB[i];
    sum += diff * diff;
  }
  return Math.sqrt(sum);
}

/**
 * Memastikan daftar vektor biometrik siswa/guru tersedia (komputasi lazy jika baru ada sample_photos).
 */
export async function ensurePersonDescriptors(person: any): Promise<number[][]> {
  if (Array.isArray(person.face_descriptors) && person.face_descriptors.length > 0) {
    return person.face_descriptors.filter(
      (d: any) => Array.isArray(d) && d.length === 128
    );
  }

  const photos: string[] = Array.isArray(person.sample_photos) ? person.sample_photos : [];
  if (photos.length === 0) return [];

  const computed: number[][] = [];
  for (const photo of photos.slice(0, 5)) {
    try {
      const desc = await extractFaceDescriptorFromDataUrl(photo);
      if (desc) computed.push(desc);
    } catch {
      // Abaikan foto yang rusak
    }
  }

  return computed;
}

/**
 * Mencocokkan satu wajah live terhadap daftar peserta yang memiliki vektor wajah terdaftar.
 */
export async function matchDescriptorAgainstRoster(
  liveDescriptor: number[],
  roster: any[]
): Promise<{
  totalEnrolledPersons: number;
  matchedPerson: any | null;
  bestCandidate: any | null;
  distance: number;
  similarity: number;
  isMatch: boolean;
}> {
  let totalEnrolledPersons = 0;
  let bestCandidate: any | null = null;
  let minDistance = 999;

  for (const person of roster) {
    const descriptors = await ensurePersonDescriptors(person);
    if (descriptors.length === 0) continue;

    if (!person.face_descriptors || person.face_descriptors.length === 0) {
      person.face_descriptors = descriptors;
    }

    totalEnrolledPersons++;
    for (const ref of descriptors) {
      const dist = computeEuclideanDistance(liveDescriptor, ref);
      if (dist < minDistance) {
        minDistance = dist;
        bestCandidate = person;
      }
    }
  }

  const isMatch = bestCandidate !== null && minDistance <= FACE_MATCH_DISTANCE_THRESHOLD;
  return {
    totalEnrolledPersons,
    matchedPerson: isMatch ? bestCandidate : null,
    bestCandidate,
    distance: minDistance,
    similarity: bestCandidate ? distanceToSimilarity(minDistance) : 0,
    isMatch,
  };
}
