import i18n from '../i18n';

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

const NETWORK_ERROR_KEYS: Record<string, string> = {
  'Network Error': 'errors.network.networkError',
  'timeout of 8000ms exceeded': 'errors.network.timeout',
  'ECONNABORTED': 'errors.network.econnaborted',
  'ENOTFOUND': 'errors.network.enotfound',
  'ECONNREFUSED': 'errors.network.econnrefused',
};

export function translateNetworkError(message: string): string {
  const key = NETWORK_ERROR_KEYS[message];
  if (!key) return message;
  const translated = i18n.t(key);
  return translated === key ? message : translated;
}
