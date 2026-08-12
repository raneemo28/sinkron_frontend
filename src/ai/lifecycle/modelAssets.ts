import * as FileSystem from 'expo-file-system/legacy';
import { API_BASE_URL } from '../../config';

const MODEL_FILENAME = 'qwen2.5-1.5b-instruct-q4_k_m.gguf';
const MODEL_URL = `${API_BASE_URL}/models/${MODEL_FILENAME}`;

let cachedModelPath: string | null = null;
let inFlight: Promise<string> | null = null;

export async function ensureModelOnDisk(onProgress?: (fraction: number) => void): Promise<string> {
  if (cachedModelPath) return cachedModelPath;
  if (inFlight) return inFlight;

  inFlight = (async () => {
    const destDir = `${FileSystem.documentDirectory}models`;
    const destPath = `${destDir}/${MODEL_FILENAME}`;

    const dirInfo = await FileSystem.getInfoAsync(destDir);
    if (!dirInfo.exists) {
      await FileSystem.makeDirectoryAsync(destDir, { intermediates: true });
    }

    const existing = await FileSystem.getInfoAsync(destPath);
    if (existing.exists && existing.size && existing.size > 0) {
      cachedModelPath = destPath;
      return destPath;
    }

    onProgress?.(0);
    await FileSystem.downloadAsync(MODEL_URL, destPath);
    onProgress?.(1);

    cachedModelPath = destPath;
    return destPath;
  })();

  try {
    return await inFlight;
  } finally {
    inFlight = null;
  }
}

export function getCachedModelPath(): string | null {
  return cachedModelPath;
}
