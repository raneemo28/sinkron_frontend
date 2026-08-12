export function extractErrorMessage(error: unknown, fallback: string): string {
  const raw = (error as { response?: { data?: { message?: string } } })?.response?.data?.message
    || (error as { response?: { data?: string } })?.response?.data
    || (error as { message?: string })?.message
    || fallback;
  if (Array.isArray(raw)) return raw.join(', ');
  if (typeof raw === 'string') return raw;
  try {
    return JSON.stringify(raw);
  } catch {
    return fallback;
  }
}

export const NETWORK_ERROR_TRANSLATIONS: Record<string, string> = {
  'Network Error': 'خطأ في الشبكة. يرجى التحقق من الاتصال.',
  'timeout of 8000ms exceeded': 'انتهت مهلة الاتصال. يرجى المحاولة مرة أخرى.',
  'ECONNABORTED': 'انتهت مهلة الاتصال.',
  'ENOTFOUND': 'لا يمكن العثور على الخادم. يرجى التحقق من الاتصال.',
  'ECONNREFUSED': 'تم رفض الاتصال بالخادم.',
};

export function translateNetworkError(message: string): string {
  return NETWORK_ERROR_TRANSLATIONS[message] || message;
}
