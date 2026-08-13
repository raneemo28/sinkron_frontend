import * as FileSystem from 'expo-file-system/legacy';
import { API_BASE_URL } from '../../config';

const MODEL_FILENAME = 'qwen2.5-1.5b-instruct-q4_k_m.gguf';
const MODEL_URL = `${API_BASE_URL}/models/${MODEL_FILENAME}`;

let cachedModelPath: string | null = null;
let inFlight: Promise<string> | null = null;

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) => setTimeout(() => reject(new Error('Operation timed out')), ms)),
  ]);
}

async function downloadWithRetry(url: string, destPath: string, retries = 2): Promise<void> {
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      console.log(`[ModelAssets] Download attempt ${attempt + 1} of ${retries + 1}`);
      await withTimeout(FileSystem.downloadAsync(url, destPath), 60000);
      return;
    } catch (e) {
      console.error(`[ModelAssets] Download attempt ${attempt + 1} failed:`, e);
      if (attempt === retries) throw e;
      await new Promise((resolve) => setTimeout(resolve, 2000 * (attempt + 1)));
    }
  }
}

export async function ensureModelOnDisk(onProgress?: (fraction: number) => void): Promise<string> {
  console.log('[ModelAssets] ensureModelOnDisk called, cachedModelPath:', cachedModelPath, 'inFlight:', !!inFlight);
  if (cachedModelPath) {
    console.log('[ModelAssets] Returning cached model path:', cachedModelPath);
    return cachedModelPath;
  }
  if (inFlight) {
    console.log('[ModelAssets] Returning in-flight promise');
    return inFlight;
  }

  inFlight = (async () => {
    const destDir = `${FileSystem.documentDirectory}models`;
    const destPath = `${destDir}/${MODEL_FILENAME}`;
    console.log('[ModelAssets] Model destination path:', destPath);

    const dirInfo = await FileSystem.getInfoAsync(destDir);
    console.log('[ModelAssets] Directory info:', dirInfo);
    if (!dirInfo.exists) {
      await FileSystem.makeDirectoryAsync(destDir, { intermediates: true });
    }

    const existing = await FileSystem.getInfoAsync(destPath);
    console.log('[ModelAssets] Existing file info:', existing);
    if (existing.exists && existing.size && existing.size > 100 * 1024 * 1024) {
      console.log('[ModelAssets] Model already exists on disk, size:', existing.size);
      cachedModelPath = destPath;
      return destPath;
    } else if (existing.exists && existing.size && existing.size <= 100 * 1024 * 1024) {
      console.log('[ModelAssets] Found suspiciously small file, re-downloading. Size:', existing.size);
    }

    console.log('[ModelAssets] Downloading model from:', MODEL_URL);
    onProgress?.(0);
    try {
      await downloadWithRetry(MODEL_URL, destPath);
      console.log('[ModelAssets] Model download completed');
    } catch (e) {
      console.error('[ModelAssets] Model download failed after retries:', e);
      cachedModelPath = null;
      throw e;
    }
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
