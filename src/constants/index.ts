export const SYNC = {
  MAX_RETRIES: 5,
  BASE_DELAY_MS: 1000,
  MAX_BACKOFF_MS: 30000,
  DEBOUNCE_MS: 1500,
  BATCH_SIZE: 5,
} as const;

export const UI = {
  FALLBACK_TIMER_MS: 5000,
} as const;

export const AUTH = {
  SESSION_CHECK_TIMEOUT_MS: 8000,
} as const;

export const LLM = {
  N_CTX: 2048,
  N_BATCH: 512,
  N_THREADS: 4,
  N_GPU_LAYERS: 0,
  USE_MLOCK: true,
  MODEL_FILENAME: 'qwen2.5-1.5b-instruct-q4_k_m.gguf',
} as const;

export const CLASSIFIER = {
  BERT_MAX_LENGTH: 128,
  BERT_MODEL_FILENAME: 'model_quantized.onnx',
  ARABERT_MODEL_FILENAME: 'arabert_model_quantized.onnx',
} as const;

export const STREAK = {
  GRACE_DAYS: 3,
  MS_PER_DAY: 24 * 60 * 60 * 1000,
} as const;

export const CALENDAR = {
  CELL_WIDTH: 75,
  HOUR_CELL_WIDTH: 65,
  START_HOUR: 7,
  END_HOUR: 21,
  HOUR_HEIGHT: 60,
  DEFAULT_DURATION_MINUTES: 60,
} as const;

export const REMINDER = {
  HOUR: 18,
  MINUTE: 0,
  SECOND: 0,
  MILLISECOND: 0,
} as const;

export const ORCHESTRATOR = {
  MAX_REPHRASE_RETRIES: 3,
  CATEGORIES_CACHE_TTL_MS: 5 * 60 * 1000,
} as const;

export const MOCK_DELAYS = {
  CLASSIFIER_LOAD_MS: 500,
  TTS_LOAD_MS: 600,
  STT_LOAD_MS: 800,
  LLM_LOAD_MS: 1200,
  STT_TRANSCRIBE_MS: 400,
} as const;