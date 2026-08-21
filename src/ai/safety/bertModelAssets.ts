import * as FileSystem from 'expo-file-system/legacy';
import { MODEL_URLS } from '../../api/conversations.api';

const BERT_MODEL_FILENAME = 'model_quantized.onnx';
const ARABERT_MODEL_FILENAME = 'arabert_model_quantized.onnx';
const MIN_BERT_FILE_SIZE = 50 * 1024 * 1024;

let cachedBertPath: string | null = null;
let cachedArabertPath: string | null = null;
let inFlightBert: Promise<string> | null = null;
let inFlightArabert: Promise<string> | null = null;

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) => setTimeout(() => reject(new Error('Operation timed out')), ms)),
  ]);
}

async function downloadModelWithRetry(url: string, destPath: string, retries = 2): Promise<void> {
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      console.log(`[BertAssets] Download attempt ${attempt + 1} of ${retries + 1}`);
      await withTimeout(
        FileSystem.downloadAsync(url, destPath),
        600_000
      );
      return;
    } catch (e) {
      console.error(`[BertAssets] Download attempt ${attempt + 1} failed:`, e);
      if (attempt === retries) throw e;
      await new Promise((resolve) => setTimeout(resolve, 2000 * (attempt + 1)));
    }
  }
}

export async function ensureBertModelOnDisk(): Promise<string> {
  console.log('[BertAssets] ensureBertModelOnDisk called, cachedBertPath:', cachedBertPath, 'inFlightBert:', !!inFlightBert);
  if (cachedBertPath) {
    console.log('[BertAssets] Returning cached BERT path:', cachedBertPath);
    return cachedBertPath;
  }
  if (inFlightBert) {
    console.log('[BertAssets] Returning in-flight BERT promise');
    return inFlightBert;
  }

  inFlightBert = (async () => {
    const destDir = `${FileSystem.documentDirectory}models`;
    const destPath = `${destDir}/${BERT_MODEL_FILENAME}`;
    console.log('[BertAssets] BERT destination path:', destPath);

    const dirInfo = await FileSystem.getInfoAsync(destDir);
    console.log('[BertAssets] BERT directory info:', dirInfo);
    if (!dirInfo.exists) {
      await FileSystem.makeDirectoryAsync(destDir, { intermediates: true });
    }

    const existing = await FileSystem.getInfoAsync(destPath);
    console.log('[BertAssets] BERT existing file info:', existing);
    if (existing.exists && existing.size && existing.size > MIN_BERT_FILE_SIZE) {
      console.log('[BertAssets] BERT model already exists on disk, size:', existing.size);
      cachedBertPath = destPath;
      return destPath;
    } else if (existing.exists && existing.size && existing.size <= MIN_BERT_FILE_SIZE) {
      console.log('[BertAssets] Found suspiciously small BERT file, re-downloading. Size:', existing.size);
    }

    console.log('[BertAssets] Downloading BERT via FileSystem.downloadAsync');
    try {
      await downloadModelWithRetry(MODEL_URLS.bertOnnx, destPath);
      console.log('[BertAssets] BERT download completed');
    } catch (e) {
      console.error('[BertAssets] BERT download failed after retries:', e);
      cachedBertPath = null;
      throw e;
    }

    const info = await FileSystem.getInfoAsync(destPath);
    if (info.exists) {
      if (info.size && info.size < MIN_BERT_FILE_SIZE) {
        console.error('[BertAssets] Downloaded BERT file is suspiciously small:', info.size);
        cachedBertPath = null;
        throw new Error(`BERT model file is too small (${info.size} bytes), expected at least ${MIN_BERT_FILE_SIZE}`);
      }
      console.log('[BertAssets] Downloaded BERT file size:', info.size);
    }
    cachedBertPath = destPath;
    return destPath;
  })();

  try {
    return await inFlightBert;
  } finally {
    inFlightBert = null;
  }
}

export async function ensureArabertModelOnDisk(): Promise<string> {
  console.log('[BertAssets] ensureArabertModelOnDisk called, cachedArabertPath:', cachedArabertPath, 'inFlightArabert:', !!inFlightArabert);
  if (cachedArabertPath) {
    console.log('[BertAssets] Returning cached AraBERT path:', cachedArabertPath);
    return cachedArabertPath;
  }
  if (inFlightArabert) {
    console.log('[BertAssets] Returning in-flight AraBERT promise');
    return inFlightArabert;
  }

  inFlightArabert = (async () => {
    const destDir = `${FileSystem.documentDirectory}models`;
    const destPath = `${destDir}/${ARABERT_MODEL_FILENAME}`;
    console.log('[BertAssets] AraBERT destination path:', destPath);

    const dirInfo = await FileSystem.getInfoAsync(destDir);
    console.log('[BertAssets] AraBERT directory info:', dirInfo);
    if (!dirInfo.exists) {
      await FileSystem.makeDirectoryAsync(destDir, { intermediates: true });
    }

    const existing = await FileSystem.getInfoAsync(destPath);
    console.log('[BertAssets] AraBERT existing file info:', existing);
    if (existing.exists && existing.size && existing.size > MIN_BERT_FILE_SIZE) {
      console.log('[BertAssets] AraBERT model already exists on disk, size:', existing.size);
      cachedArabertPath = destPath;
      return destPath;
    } else if (existing.exists && existing.size && existing.size <= MIN_BERT_FILE_SIZE) {
      console.log('[BertAssets] Found suspiciously small AraBERT file, re-downloading. Size:', existing.size);
    }

    console.log('[BertAssets] Downloading AraBERT via FileSystem.downloadAsync');
    try {
      await downloadModelWithRetry(MODEL_URLS.arabertOnnx, destPath);
      console.log('[BertAssets] AraBERT download completed');
    } catch (e) {
      console.error('[BertAssets] AraBERT download failed after retries:', e);
      cachedArabertPath = null;
      throw e;
    }

    const info = await FileSystem.getInfoAsync(destPath);
    if (info.exists) {
      if (info.size && info.size < MIN_BERT_FILE_SIZE) {
        console.error('[BertAssets] Downloaded AraBERT file is suspiciously small:', info.size);
        cachedArabertPath = null;
        throw new Error(`AraBERT model file is too small (${info.size} bytes), expected at least ${MIN_BERT_FILE_SIZE}`);
      }
      console.log('[BertAssets] Downloaded AraBERT file size:', info.size);
    }
    cachedArabertPath = destPath;
    return destPath;
  })();

  try {
    return await inFlightArabert;
  } finally {
    inFlightArabert = null;
  }
}
