export interface LlmRequest {
  systemPrompt: string;
  history: { role: 'user' | 'assistant'; content: string }[];
  userTurn: string;
}

export interface LlmResponse {
  reply: string;
  tokensGenerated: number;
  latencyMs: number;
}

/**
 * Fallback LLM that responds with scripted replies when the real model is
 * unavailable.
 *
 * The language is set explicitly at construction time (from the app's i18n
 * locale) so replies are always in the correct language regardless of what
 * the user types.
 */
export class LlmService {
  private loaded = false;
  private readonly language: 'en' | 'ar';

  constructor(language: 'en' | 'ar' = 'en') {
    this.language = language;
  }

  async loadModel() {
    await delay(800);
    this.loaded = true;
  }

  async unloadModel() {
    this.loaded = false;
  }

  isLoaded() {
    return this.loaded;
  }

  async completion(request: LlmRequest): Promise<LlmResponse> {
    if (!this.loaded) {
      throw new Error('LLM model not loaded');
    }

    const start = Date.now();
    const reply = generateFallbackReply(request.userTurn, request.systemPrompt, request.history, this.language);
    const latencyMs = Date.now() - start;

    return {
      reply,
      tokensGenerated: reply.split(/\s+/).length,
      latencyMs,
    };
  }
}

/**
 * Generates a context-aware fallback reply in the specified language.
 *
 * For socratic_questioning sessions the fallback cannot produce a habit-
 * creation JSON block, so it politely informs the user of this limitation.
 */
function generateFallbackReply(
  text: string,
  systemPrompt: string,
  history: { role: string; content: string }[],
  lang: 'en' | 'ar'
): string {
  const isSocratic = systemPrompt.toLowerCase().includes('socratic') ||
    systemPrompt.toLowerCase().includes('habit architect');

  // ── Socratic / habit-creation mode ────────────────────────────────────
  if (isSocratic) {
    if (lang === 'ar') {
      if (history.length === 0) {
        return 'يسعدني مساعدتك! للأسف، النموذج الذكي الكامل غير متوفر حالياً ولا يمكنني إنشاء العادات تلقائياً. يُرجى المحاولة مرة أخرى لاحقاً عندما يكون النموذج متاحاً.';
      }
      return 'أنا أعمل حالياً في الوضع البديل ولا أستطيع إنشاء العادات أو جدولتها. لإنشاء عادة، يرجى إعادة المحاولة عندما يكون الاتصال بالإنترنت متاحاً لتنزيل النموذج الكامل.';
    }
    if (history.length === 0) {
      return "I'd love to help you build a new habit! Unfortunately, the full AI model isn't available right now, so I'm unable to create habits automatically. Please try again later when the model can be downloaded.";
    }
    return "I'm currently running in fallback mode and cannot create or schedule habits. To use the full habit-creation flow, please retry when the AI model is available.";
  }

  // ── Reflective journal mode ────────────────────────────────────────────
  if (lang === 'ar') {
    if (text.includes('مرحبا') || text.includes('أهلا') || text.includes('السلام')) {
      return 'مرحباً! كيف تشعر اليوم؟ أنا هنا للاستماع إليك.';
    }
    if (text.includes('جيد') || text.includes('رائع') || text.includes('ممتاز')) {
      return 'يسعدني سماع ذلك! أخبرني المزيد عن يومك.';
    }
    if (text.includes('سيء') || text.includes('حزين') || text.includes('حزن') || text.includes('تعبان') || text.includes('صعب')) {
      return 'أنا آسف لأنك تمر بوقت صعب. أنا هنا للاستماع — أخبرني بالمزيد إن شئت.';
    }
    if (text.includes('قلق') || text.includes('خائف') || text.includes('توتر')) {
      return 'أفهم أن الأمور قد تبدو صعبة أحياناً. ما الذي يقلقك تحديداً؟';
    }
    return 'شكراً لمشاركتك هذا معي. ما الذي يدور في ذهنك أكثر؟';
  }

  // English reflective journal
  if (text.toLowerCase().includes('hello') || text.toLowerCase().includes('hi') || text.toLowerCase().includes('hey')) {
    return "Hello! How are you feeling today? I'm here to listen.";
  }
  if (text.toLowerCase().includes('good') || text.toLowerCase().includes('great') || text.toLowerCase().includes('happy')) {
    return "That sounds wonderful! Tell me more about your day.";
  }
  if (text.toLowerCase().includes('bad') || text.toLowerCase().includes('sad') || text.toLowerCase().includes('stressed')) {
    return "I'm sorry you're going through a tough time. I'm here to listen — tell me more if you'd like.";
  }
  if (text.toLowerCase().includes('anxious') || text.toLowerCase().includes('worried') || text.toLowerCase().includes('nervous')) {
    return "I understand things can feel overwhelming sometimes. What's been on your mind?";
  }
  return "Thank you for sharing that with me. What else is on your mind?";
}

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
