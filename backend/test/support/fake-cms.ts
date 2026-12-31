import { createServer, Server } from 'http';
import { AddressInfo } from 'net';
import type { CmsMovie } from '@/modules/exclusive/domain/ports/cms-video.port';

/** Speaks the CMS's `/phephim/*` API (see http-cms-video.adapter.ts) from memory. */
export class FakeCms {
  readonly movies = new Map<string, CmsMovie>();
  readonly calls: string[] = [];
  /** Items of `/phephim/schedule`; null is a CMS that does not have that route. */
  schedule: object[] | null = null;
  private server: Server;

  async start(): Promise<string> {
    this.server = createServer((req, res) => {
      const reply = (status: number, body: unknown) =>
        res.writeHead(status, { 'content-type': 'application/json' }).end(JSON.stringify(body));
      this.calls.push(`${req.method} ${req.url}`);
      if (req.headers['x-service-key'] !== process.env.CMS_SERVICE_KEY) {
        return reply(401, { error: 'unauthorized' });
      }
      const [, , kind, rawId] = (req.url ?? '').split('?')[0].split('/');
      const id = decodeURIComponent(rawId ?? '');
      if (kind === 'schedule') {
        return this.schedule ? reply(200, { items: this.schedule }) : reply(404, { error: 'not_found' });
      }
      if (kind === 'movies' && id) {
        const movie = this.movies.get(id);
        return movie ? reply(200, movie) : reply(404, { error: 'not_found' });
      }
      const source = [...this.movies.values()]
        .flatMap((m) => m.episodes.flatMap((e) => e.sources))
        .find((s) => s.id === id);
      if (!source) return reply(404, { error: 'not_found' });
      const inOneHour = new Date(Date.now() + 3_600_000).toISOString();
      const license = {
        licenseUrl: 'https://drm.example.test/license',
        token: 'license-token',
        expiresAt: inOneHour,
        maxQuality: { l1: 1080, l3: 720 },
      };
      if (kind === 'playback') {
        return reply(200, {
          url: `https://cdn.example.test/${id}/index.m3u8?sig=abc`,
          urlExpiresAt: inOneHour,
          protection: source.protection,
          drm: source.protection === 'drm' ? license : null,
        });
      }
      if (kind === 'offline-license') {
        return source.protection === 'drm'
          ? reply(200, { ...license, licenseDurationSec: 604_800 })
          : reply(409, { error: 'not_drm' });
      }
      return reply(404, { error: 'not_found' });
    });
    await new Promise<void>((ok) => this.server.listen(0, '127.0.0.1', ok));
    return `http://127.0.0.1:${(this.server.address() as AddressInfo).port}`;
  }

  async stop(): Promise<void> {
    this.server.closeAllConnections();
    await new Promise((ok) => this.server.close(ok));
  }

  /** A movie with one source of each protection. */
  addMovie(id: string): CmsMovie {
    const movie: CmsMovie = {
      id,
      slug: id,
      name: `Phim ${id}`,
      originName: null,
      year: 2026,
      tmdbId: null,
      tmdbType: 'movie',
      posterUrl: null,
      hostedEpisodes: 1,
      type: 'single',
      overview: null,
      runtime: 100,
      releaseDate: null,
      seasonNumber: null,
      voteAverage: null,
      backdropUrl: null,
      logoUrl: null,
      genres: [],
      countries: [],
      episodes: [
        {
          id: `${id}-e1`,
          name: 'Full',
          number: 1,
          sources: [
            { id: `${id}-aes`, serverName: 'A', protection: 'aes128' },
            { id: `${id}-drm`, serverName: 'B', protection: 'drm' },
          ],
        },
      ],
    };
    this.movies.set(id, movie);
    return movie;
  }
}
