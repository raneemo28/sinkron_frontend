import * as FileSystem from 'expo-file-system/legacy';
import { Asset } from 'expo-asset';

export interface TokenizerConfig {
  doLowerCase: boolean;
  modelMaxLength: number;
  unkToken: string;
  sepToken: string;
  padToken: string;
  clsToken: string;
  maskToken: string;
}

export class BertTokenizer {
  private vocab: Map<string, number> = new Map();
  private config: TokenizerConfig = {} as TokenizerConfig;
  private loaded = false;

  async load(vocabAsset: any, config: TokenizerConfig): Promise<void> {
    if (this.loaded) return;

    const asset = Asset.fromModule(vocabAsset);
    await asset.downloadAsync();

    if (!asset.localUri) {
      throw new Error('Failed to download vocab asset');
    }

    const content = await FileSystem.readAsStringAsync(asset.localUri);
    const lines = content.split(/\r?\n/).filter((line) => line.trim() !== '');

    this.vocab = new Map();
    for (let i = 0; i < lines.length; i++) {
      this.vocab.set(lines[i], i);
    }

    this.config = config;
    this.loaded = true;
    console.log(`[Tokenizer] Loaded ${this.vocab.size} tokens`);
  }

  isLoaded(): boolean {
    return this.loaded;
  }

  tokenize(text: string): { inputIds: number[]; attentionMask: number[] } {
    if (!this.loaded) {
      throw new Error('Tokenizer not loaded');
    }

    const maxLength = this.config.modelMaxLength;
    const tokens = this.basicTokenize(text);

    const inputIds: number[] = [];
    const attentionMask: number[] = [];

    for (let i = 0; i < maxLength; i++) {
      if (i < tokens.length) {
        const tokenId = this.vocab.get(tokens[i]) ?? this.vocab.get(this.config.unkToken) ?? 100;
        inputIds.push(tokenId);
        attentionMask.push(1);
      } else {
        inputIds.push(this.vocab.get(this.config.padToken) ?? 0);
        attentionMask.push(0);
      }
    }

    return { inputIds, attentionMask };
  }

  private basicTokenize(text: string): string[] {
    let processed = text;
    if (this.config.doLowerCase) {
      processed = processed.toLowerCase();
    }

    const tokens: string[] = [this.config.clsToken];
    const words = processed.split(/\s+/).filter((w) => w.length > 0);

    for (const word of words) {
      if (tokens.length >= this.config.modelMaxLength - 1) break;
      tokens.push(...this.wordPieceTokenize(word));
    }

    tokens.push(this.config.sepToken);
    return tokens;
  }

  private wordPieceTokenize(word: string): string[] {
    if (this.vocab.has(word)) {
      return [word];
    }

    const chars = word.split('');
    const subTokens: string[] = [];
    let start = 0;

    while (start < chars.length) {
      let end = chars.length;
      let match: string | null = null;

      while (start < end) {
        const substr = chars.slice(start, end).join('');
        const token = start > 0 ? `##${substr}` : substr;

        if (this.vocab.has(token)) {
          match = token;
          break;
        }
        end -= 1;
      }

      if (match === null) {
        return [this.config.unkToken];
      }

      subTokens.push(match);
      start = end;
    }

    return subTokens;
  }
}
