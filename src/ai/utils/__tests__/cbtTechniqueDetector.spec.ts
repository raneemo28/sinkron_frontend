import { CbtTechniqueDetector } from '../cbtTechniqueDetector';

describe('CbtTechniqueDetector', () => {
  describe('detect', () => {
    it('should return undefined for text with no CBT keywords', () => {
      const result = CbtTechniqueDetector.detect('hello world');
      expect(result).toBeUndefined();
    });

    it('should detect Cognitive Restructuring', () => {
      expect(CbtTechniqueDetector.detect('Let us reframe your thoughts')).toBe('Cognitive Restructuring');
      expect(CbtTechniqueDetector.detect('challenge your thoughts about this')).toBe('Cognitive Restructuring');
    });

    it('should detect Behavioral Activation', () => {
      expect(CbtTechniqueDetector.detect('schedule activity for tomorrow')).toBe('Behavioral Activation');
    });

    it('should detect Socratic Questioning', () => {
      expect(CbtTechniqueDetector.detect('What evidence supports this?')).toBe('Socratic Questioning');
    });

    it('should detect Exposure', () => {
      expect(CbtTechniqueDetector.detect('gradually approach your fear')).toBe('Exposure');
    });

    it('should detect Relaxation', () => {
      expect(CbtTechniqueDetector.detect('Try a breathing exercise')).toBe('Relaxation');
      expect(CbtTechniqueDetector.detect('mindful breathing can help')).toBe('Relaxation');
    });

    it('should detect Gratitude', () => {
      expect(CbtTechniqueDetector.detect('Write down three good things')).toBe('Gratitude');
    });

    it('should detect Journaling', () => {
      expect(CbtTechniqueDetector.detect('Log your mood daily')).toBe('Journaling');
    });

    it('should detect Problem Solving', () => {
      expect(CbtTechniqueDetector.detect('break it down into next steps')).toBe('Problem Solving');
    });

    it('should be case-insensitive', () => {
      expect(CbtTechniqueDetector.detect('breathing exercise')).toBe('Relaxation');
      expect(CbtTechniqueDetector.detect('grounding')).toBe('Relaxation');
      expect(CbtTechniqueDetector.detect('JOURNAL')).toBe('Journaling');
    });
  });
});
