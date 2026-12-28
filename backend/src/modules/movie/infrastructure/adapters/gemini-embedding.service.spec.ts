import { GeminiEmbeddingService } from './gemini-embedding.service';

const service = new GeminiEmbeddingService({
  get: (key: string, fallback?: string) => (key === 'GEMINI_API_KEY' ? 'khoa-bi-mat' : fallback),
} as never);
const answer = (body: unknown, status = 200) =>
  jest.spyOn(global, 'fetch').mockResolvedValue(new Response(JSON.stringify(body), { status }));

describe('GeminiEmbeddingService', () => {
  afterEach(() => jest.restoreAllMocks());

  it('sends the key in a header and never in the address', async () => {
    const fetchMock = answer({ embedding: { values: Array(768).fill(0.5) } });
    expect(await service.embedText('phim')).toHaveLength(768);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url as string).not.toContain('khoa-bi-mat');
    expect(init?.headers).toMatchObject({ 'x-goog-api-key': 'khoa-bi-mat' });
  });

  it('reports a failure without repeating what the provider said', async () => {
    answer({ error: { message: 'API key khoa-bi-mat not valid' } }, 403);
    await expect(service.embedText('phim')).rejects.toThrow(/^Gemini answered 403$/);
  });

  it('refuses a vector of the wrong size', async () => {
    answer({ embedding: { values: [1, 2] } });
    await expect(service.embedText('phim')).rejects.toThrow('usable vector');
  });
});
