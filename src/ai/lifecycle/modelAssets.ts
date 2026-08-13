import * as FileSystem from 'expo-file-system/legacy';
import * as Device from 'expo-device';
import { API_BASE_URL } from '../../config';

const MODEL_FILENAME = 'qwen2.5-1.5b-instruct-q4_k_m.gguf';
const MODEL_URL = `${API_BASE_URL}/models/${MODEL_FILENAME}`;

// Minimum RAM required to load the model (in bytes) — 3 GB
const MIN_RAM_BYTES = 3 * 1024 * 1024 * 1024;

let cachedModelPath: string | null = null;
let inFlight: Promise<string> | null = null;

/** Thrown when the device does not have enough RAM to load the model. */
export class RamError extends Error {
  constructor() {
    super('Insufficient RAM to load model');
    this.name = 'RamError';
  }
}

/** Thrown when the model download fails (network, server, timeout, etc.). */
export class NetworkDownloadError extends Error {
  constructor(cause?: unknown) {
    super('Model download failed');
    this.name = 'NetworkDownloadError';
    if (cause instanceof Error) {
      this.stack = cause.stack;
    }
  }
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) =>
      setTimeout(() => reject(new Error('Operation timed out')), ms)
    ),
  ]);
}

/**
 * Checks whether the device reports enough total RAM to load the model.
 * We use total memory as a conservative proxy — if a device has less than
 * MIN_RAM_BYTES total, it definitely cannot spare enough for the model.
 */
function hasEnoughRam(): boolean {
  try {
    const totalMemory = Device.totalMemory;
    if (totalMemory == null) {
      // Cannot determine — let the download proceed and fail later if needed
      return true;
    }
    return totalMemory >= MIN_RAM_BYTES;
  } catch {
    return true;
  }
}

export async function ensureModelOnDisk(
  onProgress?: (fraction: number) => void
): Promise<string> {
  console.log(
    '[ModelAssets] ensureModelOnDisk called, cachedModelPath:',
    cachedModelPath,
    'inFlight:',
    !!inFlight
  );

  if (cachedModelPath) {
    console.log('[ModelAssets] Returning cached model path:', cachedModelPath);
    return cachedModelPath;
  }

  if (inFlight) {
    console.log('[ModelAssets] Returning in-flight promise');
    return inFlight;
  }

  inFlight = (async () => {
    // ── RAM check ──────────────────────────────────────────────────────────
    if (!hasEnoughRam()) {
      console.warn('[ModelAssets] Not enough RAM — aborting model download');
      throw new RamError();
    }

    const destDir = `${FileSystem.documentDirectory}models`;
    const destPath = `${destDir}/${MODEL_FILENAME}`;
    console.log('[ModelAssets] Model destination path:', destPath);

    const dirInfo = await FileSystem.getInfoAsync(destDir);
    if (!dirInfo.exists) {
      await FileSystem.makeDirectoryAsync(destDir, { intermediates: true });
    }

    const existing = await FileSystem.getInfoAsync(destPath);
    console.log('[ModelAssets] Existing file info:', existing);

    // Already downloaded with a reasonable size — reuse it
    if (existing.exists && existing.size && existing.size > 100 * 1024 * 1024) {
      console.log('[ModelAssets] Model already exists on disk, size:', existing.size);
      cachedModelPath = destPath;
      return destPath;
    }

    if (existing.exists && existing.size && existing.size <= 100 * 1024 * 1024) {
      console.warn('[ModelAssets] Found suspiciously small file — re-downloading. Size:', existing.size);
    }

    // ── Single download attempt (no retry) ────────────────────────────────
    console.log('[ModelAssets] Downloading model from:', MODEL_URL, '(single attempt)');
    onProgress?.(0);

    try {
      await withTimeout(FileSystem.downloadAsync(MODEL_URL, destPath), 300_000);
      console.log('[ModelAssets] Model download completed');
    } catch (e) {
      console.error('[ModelAssets] Model download failed:', e);
      cachedModelPath = null;
      // Wrap so callers can distinguish network failures from RAM failures
      throw new NetworkDownloadError(e);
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
