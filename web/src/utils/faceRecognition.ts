import * as faceapi from '@vladmandic/face-api';

// Ambang batas jarak Euclidean (ResNet-34 128-dimensi):
// Semakin kecil jarak = semakin mirip wajahnya.
// 0.00 - 0.48 : Orang yang sama (Lolos verifikasi ketat, >= 80% kemiripan)
// > 0.48      : Orang berbeda / wajah tidak cocok (Ditolak, < 80% kemiripan)
export const FACE_MATCH_DISTANCE_THRESHOLD = 0.48;

let modelsLoadPromise: Promise<void> | null = null;
let modelsLoaded = false;

export async function loadFaceModels(): Promise<void> {
  if (modelsLoaded) return;
  if (!modelsLoadPromise) {
    modelsLoadPromise = (async () => {
      const MODEL_URL = '/models';
      await Promise.all([
        faceapi.nets.ssdMobilenetv1.loadFromUri(MODEL_URL),
        faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
        faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL),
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
    // Map [0 .. 0.48] -> [1.0 .. 0.80]
    const sim = 0.80 + ((FACE_MATCH_DISTANCE_THRESHOLD - distance) / FACE_MATCH_DISTANCE_THRESHOLD) * 0.195;
    return parseFloat(Math.min(0.995, Math.max(0.80, sim)).toFixed(3));
  } else {
    // Map (0.48 .. 1.0+] -> [0.78 .. 0.05]
    const sim = 0.78 - ((distance - FACE_MATCH_DISTANCE_THRESHOLD) / 0.52) * 0.73;
    return parseFloat(Math.max(0.05, Math.min(0.78, sim)).toFixed(3));
  }
}

export interface LiveFaceExtractionResult {
  descriptor: number[];
  detectionScore: number;
  box: { x: number; y: number; width: number; height: number };
  snapshotDataUrl: string;
}

/**
 * Menangkap frame dari elemen <video> webcam secara real-time,
 * mendeteksi keberadaan wajah, dan mengekstrak vektor biometrik 128-dimensi.
 */
export async function extractFaceDescriptorFromVideo(
  video: HTMLVideoElement | null
): Promise<LiveFaceExtractionResult | null> {
  if (!video || video.readyState < 2 || video.videoWidth === 0 || video.videoHeight === 0) {
    return null;
  }

  await loadFaceModels();

  // Gambar frame kamera saat ini ke canvas offscreen untuk konsistensi ukuran & snapshot
  const canvas = document.createElement('canvas');
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
  const snapshotDataUrl = canvas.toDataURL('image/jpeg', 0.85);

  const detection = await faceapi
    .detectSingleFace(canvas, new faceapi.SsdMobilenetv1Options({ minConfidence: 0.45 }))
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
    .detectSingleFace(img, new faceapi.SsdMobilenetv1Options({ minConfidence: 0.4 }))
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
  for (const photo of photos.slice(0, 3)) {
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
 * Membandingkan wajah live kamera terhadap satu siswa target spesifik.
 */
export async function verifyLiveFaceAgainstPerson(
  liveDescriptor: number[],
  person: any
): Promise<{
  hasEnrolledFace: boolean;
  isMatch: boolean;
  distance: number;
  similarity: number;
  computedDescriptors?: number[][];
}> {
  const descriptors = await ensurePersonDescriptors(person);
  if (descriptors.length === 0) {
    return {
      hasEnrolledFace: false,
      isMatch: false,
      distance: 999,
      similarity: 0,
    };
  }

  let minDistance = 999;
  for (const ref of descriptors) {
    const dist = computeEuclideanDistance(liveDescriptor, ref);
    if (dist < minDistance) {
      minDistance = dist;
    }
  }

  return {
    hasEnrolledFace: true,
    isMatch: minDistance <= FACE_MATCH_DISTANCE_THRESHOLD,
    distance: minDistance,
    similarity: distanceToSimilarity(minDistance),
    computedDescriptors: descriptors,
  };
}

/**
 * Mencari kecocokan wajah live kamera terhadap seluruh daftar siswa & guru yang memiliki foto biometrik.
 */
export async function identifyLiveFaceInRoster(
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

    // Cache descriptors jika sebelumnya belum ada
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
