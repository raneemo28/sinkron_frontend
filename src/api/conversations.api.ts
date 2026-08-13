import api from './client';

export const conversationsApi = {
  startSession: (payload: { userId: string }) => api.post('/conversations/session', payload),
  finalizeSession: (id: string, entries: [
  {
    moodRating: number,
    toneTag: string,
    cbtTechnique: string
  }
]) => api.patch(`/conversations/session/${id}/finalize`, entries),
  getSafetyTree: () => api.get('/conversations/safety-check'),
  downloadQwenModel: () => api.get('/models/qwen2.5-1.5b-instruct-q4_k_m.gguf', { responseType: 'blob' }),
  downloadBertOnnx: () => api.get('/models/model_quantized.onnx', { responseType: 'blob' }),
  downloadArabertOnnx: () => api.get('/models/arabert_model_quantized.onnx', { responseType: 'blob' }),
};