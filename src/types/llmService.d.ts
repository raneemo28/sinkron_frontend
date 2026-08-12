declare module './llmService' {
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

  export interface ILlmService {
    loadModel(): Promise<void>;
    unloadModel(): Promise<void>;
    isLoaded(): boolean;
    completion(request: LlmRequest): Promise<LlmResponse>;
  }

  export class LlmService implements ILlmService {
    constructor();
    loadModel(): Promise<void>;
    unloadModel(): Promise<void>;
    isLoaded(): boolean;
    completion(request: LlmRequest): Promise<LlmResponse>;
  }
}
