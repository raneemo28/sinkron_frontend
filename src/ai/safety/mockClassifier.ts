export interface ClassificationResult {
  label: string;
  score: number;
  latencyMs: number;
}

export class ClassifierService {
  private loaded = false;

  async loadModel() {
    await delay(500);
    this.loaded = true;
  }

  async unloadModel() {
    this.loaded = false;
  }

  isLoaded() {
    return this.loaded;
  }

  async classify(text: string): Promise<ClassificationResult> {
    if (!this.loaded) {
      throw new Error('Classifier model not loaded');
    }

    const start = Date.now();
    const lower = text.toLowerCase();

    let score = 0;
    const positiveWords = ['happy', 'great', 'good', 'amazing', 'سعيد', 'رائع', 'جيد'];
    const negativeWords = ['sad', 'bad', 'awful', 'tired', 'حزين', 'سيء', 'تعبان'];

    for (const w of positiveWords) if (lower.includes(w)) score += 0.2;
    for (const w of negativeWords) if (lower.includes(w)) score -= 0.2;
    score = Math.max(-1, Math.min(1, score));

    const wordCount = text.trim().split(/\s+/).filter(Boolean).length;
    const isGeneric = wordCount <= 2 && ['thanks', 'ok', 'okay', 'sure', 'sure.', 'ok.', 'thanks.', 'ok!', 'sure!'].includes(lower);

    const label = score < -0.5 ? 'Suicidal' : score > 0.5 ? 'Positive' : isGeneric ? 'disappointed' : 'Neutral';
    const latencyMs = Date.now() - start;

    return { label, score, latencyMs };
  }
}

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
