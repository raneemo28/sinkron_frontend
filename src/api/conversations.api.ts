import api from './client';
import { API_BASE_URL } from '../config';

export const MODEL_URLS = {
  bertOnnx: `${API_BASE_URL}/models/model_quantized.onnx`,
  arabertOnnx: `${API_BASE_URL}/models/arabert_model_quantized.onnx`,
};

export const conversationsApi = {
  startSession: () => api.post('/conversations/session'),
  finalizeSession: (id: string, entries: [
  {
    moodRating: number,
    toneTag: string,
    cbtTechnique: string
  }
  ]) => api.patch(`/conversations/session/${id}/finalize`, entries),
  getSafetyTree: () => api.get('/conversations/safety-check'),
  downloadQwenModel: () => api.get('/models/qwen2.5-1.5b-instruct-q4_k_m.gguf', { responseType: 'blob' }),
};