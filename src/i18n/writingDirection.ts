const ARABIC_REGEX = /[\u0600-\u06FF]/g;

export function detectWritingDirection(text: string): 'rtl' | 'ltr' {
  const matches = text.match(ARABIC_REGEX);
  if (!matches) return 'ltr';
  const arabicCount = matches.length;
  const totalLength = text.replace(/\s/g, '').length;
  return arabicCount / totalLength > 0.3 ? 'rtl' : 'ltr';
}
