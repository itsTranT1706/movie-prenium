import { createServer, IncomingMessage, Server, ServerResponse } from 'http';
import { AddressInfo } from 'net';
import { CmsUnavailableError } from '../../domain/ports/cms-video.port';
import { HttpCmsVideoAdapter } from './http-cms-video.adapter';

describe('HttpCmsVideoAdapter', () => {
  let server: Server;
  let base: string;
  let answer: (req: IncomingMessage, res: ServerResponse) => void;
  const seen: { method?: string; url?: string; key?: string | string[]; ngrok?: string | string[] }[] = [];

  beforeAll(async () => {
    server = createServer((req, res) => {
      seen.push({
        method: req.method,
        url: req.url,
        key: req.headers['x-service-key'],
        ngrok: req.headers['ngrok-skip-browser-warning'],
      });
      answer(req, res);
    });
    await new Promise<void>((ok) => server.listen(0, '127.0.0.1', ok));
    base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });
  afterAll(() => {
    server.closeAllConnections();
    server.close();
  });
  beforeEach(() => {
    seen.length = 0;
  });

  const json =
    (body: unknown, status = 200) =>
    (_: IncomingMessage, res: ServerResponse) => {
      res.writeHead(status, { 'content-type': 'application/json' }).end(JSON.stringify(body));
    };
  const make = (env: Record<string, string | undefined> = {}, timeoutMs = 8000) => {
    const values: Record<string, string | undefined> = { CMS_BASE_URL: `${base}/`, CMS_SERVICE_KEY: 'k3y', ...env };
    return new HttpCmsVideoAdapter({ get: (k: string) => values[k] } as any, timeoutMs);
  };

  it('sends the service key and encodes the search text', async () => {
    answer = json({ items: [], page: 2, pageSize: 24, total: 0 });
    await make().listMovies({ search: 'a&b=c', page: 2 });
    expect(seen[0]).toEqual({ method: 'GET', url: '/phephim/movies?page=2&search=a%26b%3Dc', key: 'k3y', ngrok: '1' });
  });

  it('asks for playback and offline licenses with POST', async () => {
    answer = json({ url: 'u' });
    await make().playback('s1');
    await make().offlineLicense('s1');
    expect(seen.map((s) => `${s.method} ${s.url}`)).toEqual([
      'POST /phephim/playback/s1',
      'POST /phephim/offline-license/s1',
    ]);
  });

  it('never lets an id change the path', async () => {
    answer = json({});
    await make().getMovie('../key/x');
    expect(seen[0].url).toBe('/phephim/movies/..%2Fkey%2Fx');
  });

  it('answers null for a missing movie and for a source that has no DRM license', async () => {
    answer = json({ error: 'not_found' }, 404);
    expect(await make().getMovie('m')).toBeNull();
    answer = json({ error: 'not_drm' }, 409);
    expect(await make().offlineLicense('s')).toBeNull();
  });

  it.each([
    ['a wrong service key', json({ error: 'unauthorized' }, 401)],
    ['a CMS error', json({}, 502)],
    [
      'an HTML page from the tunnel',
      (_: IncomingMessage, res: ServerResponse) => {
        res.writeHead(200, { 'content-type': 'text/html' }).end('<html>');
      },
    ],
    [
      'an HTML 404 from the tunnel',
      (_: IncomingMessage, res: ServerResponse) => {
        res.writeHead(404, { 'content-type': 'text/html' }).end('<html>');
      },
    ],
  ])('reports %s as unavailable without the key', async (_name, reply) => {
    answer = reply;
    const error = await make()
      .getMovie('m')
      .catch((e) => e);
    expect(error).toBeInstanceOf(CmsUnavailableError);
    expect(error.message).not.toContain('k3y');
  });

  it('gives up on a slow or absent CMS', async () => {
    answer = () => undefined;
    await expect(make({}, 50).getMovie('m')).rejects.toBeInstanceOf(CmsUnavailableError);
    await expect(make({ CMS_BASE_URL: 'http://127.0.0.1:1' }).getMovie('m')).rejects.toBeInstanceOf(
      CmsUnavailableError,
    );
  });

  it.each([{ CMS_BASE_URL: undefined }, { CMS_SERVICE_KEY: '' }])('is off without configuration: %j', async (env) => {
    const cms = make(env);
    expect(cms.enabled).toBe(false);
    await expect(cms.listMovies({})).rejects.toBeInstanceOf(CmsUnavailableError);
    expect(seen).toHaveLength(0);
  });
});
