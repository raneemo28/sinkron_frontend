import { detectWritingDirection } from '../writingDirection';

describe('detectWritingDirection', () => {
  it('should return ltr for English text', () => {
    expect(detectWritingDirection('Hello world')).toBe('ltr');
  });

  it('should return rtl for Arabic text', () => {
    expect(detectWritingDirection('مرحبا بالعالم')).toBe('rtl');
  });

  it('should return ltr when Arabic is less than 30% of text', () => {
    expect(detectWritingDirection('Hello مرhaba world')).toBe('ltr');
  });

  it('should return rtl when Arabic is more than 30% of text', () => {
    expect(detectWritingDirection('مرحبا hello world')).toBe('rtl');
  });

  it('should return ltr for empty string', () => {
    expect(detectWritingDirection('')).toBe('ltr');
  });

  it('should return ltr for text with no Arabic characters', () => {
    expect(detectWritingDirection('12345 !@#$%')).toBe('ltr');
  });
});