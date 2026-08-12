const CBT_KEYWORDS: Array<{ technique: string; keywords: string[] }> = [
  { technique: 'Cognitive Restructuring', keywords: ['thought record', 'cognitive restructuring', 'challenge your thoughts', 'reframe'] },
  { technique: 'Behavioral Activation', keywords: ['behavioral activation', 'schedule activity', 'do one small thing'] },
  { technique: 'Socratic Questioning', keywords: ['socratic', 'what evidence', 'alternative explanation'] },
  { technique: 'Exposure', keywords: ['exposure', 'face the fear', 'gradually approach'] },
  { technique: 'Relaxation', keywords: ['relaxation', 'breathing exercise', 'grounding', 'mindful breathing'] },
  { technique: 'Gratitude', keywords: ['gratitude', 'three good things', 'write down'] },
  { technique: 'Journaling', keywords: ['journal', 'write down', 'log your mood'] },
  { technique: 'Problem Solving', keywords: ['problem solving', 'break it down', 'next step'] },
];

export class CbtTechniqueDetector {
  static detect(text: string): string | undefined {
    const lower = text.toLowerCase();
    for (const item of CBT_KEYWORDS) {
      if (item.keywords.some((k) => lower.includes(k))) {
        return item.technique;
      }
    }
    return undefined;
  }
}
