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

export class LlmService {
  private loaded = false;

  async loadModel() {
    await delay(1200);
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
    const reply = generateMockLlmReply(request.userTurn, request.systemPrompt);
    const latencyMs = Date.now() - start;

    return {
      reply,
      tokensGenerated: reply.split(/\s+/).length,
      latencyMs,
    };
  }
}

function generateMockLlmReply(text: string, systemPrompt: string): string {
  const lower = text.toLowerCase();
  const isSocratic = systemPrompt.includes('socratic');
  if (isSocratic) {
    if (lower.includes('habit') || lower.includes('daily')) return 'What core value does this habit serve for you?';
    if (lower.includes('value') || lower.includes('قيمة')) return 'Great. What small action can you take tomorrow to live that value?';
    return 'Tell me more about why this matters to you.';
  }
  if (lower.includes('hello') || lower.includes('hi') || lower.includes('مرحب')) return 'Hello! How are you feeling today?';
  if (lower.includes('good') || lower.includes('great') || lower.includes('جيد')) return 'That sounds wonderful. Tell me more.';
  if (lower.includes('bad') || lower.includes('sad') || lower.includes('حزين')) return "I'm sorry you're feeling this way. I'm here to listen.";
  return 'Thanks for sharing. What else is on your mind?';
}

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
