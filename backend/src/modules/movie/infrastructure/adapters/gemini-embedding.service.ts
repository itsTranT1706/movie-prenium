import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EMBEDDING_SIZE, TextEmbedderPort } from '../../domain';

const TIMEOUT_MS = 10_000;

@Injectable()
export class GeminiEmbeddingService implements TextEmbedderPort {
  private readonly endpoint: string;
  private readonly apiKey: string;

  constructor(config: ConfigService) {
    const base = config.get<string>('GEMINI_BASE_URL', 'https://generativelanguage.googleapis.com');
    this.endpoint = `${base}/v1beta/models/gemini-embedding-001:embedContent`;
    this.apiKey = config.get<string>('GEMINI_API_KEY', '');
  }

  async embedText(text: string): Promise<number[]> {
    if (!this.apiKey) throw new Error('GEMINI_API_KEY is not configured');
    const response = await fetch(this.endpoint, {
      method: 'POST',
      // In a header, not in the address: addresses end up in logs and error reports.
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': this.apiKey },
      body: JSON.stringify({ content: { parts: [{ text }] }, outputDimensionality: EMBEDDING_SIZE }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) throw new Error(`Gemini answered ${response.status}`);
    const { embedding } = (await response.json()) as { embedding?: { values?: number[] } };
    if (embedding?.values?.length !== EMBEDDING_SIZE) throw new Error('Gemini answered without a usable vector');
    return embedding.values;
  }
}
