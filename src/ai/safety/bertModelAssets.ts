import * as FileSystem from 'expo-file-system/legacy';
import { API_BASE_URL } from '../../config';

const BERT_MODEL_FILENAME = 'model_quantized.onnx';
const ARABERT_MODEL_FILENAME = 'arabert_model_quantized.onnx';
const BERT_MODEL_URL = `${API_BASE_URL}/models/${BERT_MODEL_FILENAME}`;
const ARABERT_MODEL_URL = `${API_BASE_URL}/models/${ARABERT_MODEL_FILENAME}`;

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

export async function ensureBertModelOnDisk(): Promise<string> {
  if (cachedBertPath) return cachedBertPath;
  if (inFlightBert) return inFlightBert;

  inFlightBert = withTimeout((async () => {
    const destDir = `${FileSystem.documentDirectory}models`;
    const destPath = `${destDir}/${BERT_MODEL_FILENAME}`;

    const dirInfo = await FileSystem.getInfoAsync(destDir);
    if (!dirInfo.exists) {
      await FileSystem.makeDirectoryAsync(destDir, { intermediates: true });
    }

    const existing = await FileSystem.getInfoAsync(destPath);
    if (existing.exists && existing.size && existing.size > 0) {
      cachedBertPath = destPath;
      return destPath;
    }

    await FileSystem.downloadAsync(BERT_MODEL_URL, destPath);
    cachedBertPath = destPath;
    return destPath;
  })(), 60000);

  try {
    return await inFlightBert;
  } finally {
    inFlightBert = null;
  }
}

export async function ensureArabertModelOnDisk(): Promise<string> {
  if (cachedArabertPath) return cachedArabertPath;
  if (inFlightArabert) return inFlightArabert;

  inFlightArabert = withTimeout((async () => {
    const destDir = `${FileSystem.documentDirectory}models`;
    const destPath = `${destDir}/${ARABERT_MODEL_FILENAME}`;

    const dirInfo = await FileSystem.getInfoAsync(destDir);
    if (!dirInfo.exists) {
      await FileSystem.makeDirectoryAsync(destDir, { intermediates: true });
    }

    const existing = await FileSystem.getInfoAsync(destPath);
    if (existing.exists && existing.size && existing.size > 0) {
      cachedArabertPath = destPath;
      return destPath;
    }

    await FileSystem.downloadAsync(ARABERT_MODEL_URL, destPath);
    cachedArabertPath = destPath;
    return destPath;
  })(), 60000);

  try {
    return await inFlightArabert;
  } finally {
    inFlightArabert = null;
  }
}
