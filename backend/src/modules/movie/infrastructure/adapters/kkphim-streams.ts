import { Injectable } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { Episode, StreamSource, StreamSourcePort } from '../../domain';
import { KkDetail, KkphimClient } from './kkphim.client';

const LANGUAGES = ['Vietsub', 'Thuyết Minh', 'Lồng Tiếng', 'Engsub'];

/** "#Hà Nội (Vietsub)" is Vietsub. The Hà Nội servers without a label carry the dubbed version. */
export function languageOf(serverName: string): string {
  return LANGUAGES.find((l) => serverName.includes(l)) ?? (serverName.includes('Hà Nội') ? 'Thuyết Minh' : 'Vietsub');
}

/** 1 in "Tập 01"; the position in the list when the name has no number ("Full"). */
export function episodeNumberOf(name: string | undefined, index: number): number {
  const digits = /\d+/.exec(name ?? '')?.[0];
  return digits ? parseInt(digits, 10) : index + 1;
}

@Injectable()
export class KkphimStreams implements StreamSourcePort {
  constructor(private readonly kkphim: KkphimClient) {}

  async bySlug(slug: string): Promise<StreamSource[]> {
    return toSources(await this.kkphim.detail(slug));
  }

  async byTmdbId(tmdbId: string): Promise<StreamSource[]> {
    // A bare id does not say whether it is a film or a show.
    return toSources(
      (await this.kkphim.detailByTmdbId('movie', tmdbId)) ?? (await this.kkphim.detailByTmdbId('tv', tmdbId)),
    );
  }
}

function toSources(detail: KkDetail | null): StreamSource[] {
  return (detail?.episodes ?? []).map((server) =>
    StreamSource.create({
      provider: 'kkphim',
      serverName: server.server_name,
      quality: detail?.movie.quality || 'HD',
      language: languageOf(server.server_name),
      episodes: server.server_data.map((episode, index) =>
        Episode.create(randomUUID(), {
          episodeNumber: episodeNumberOf(episode.name, index),
          title: episode.name,
          slug: episode.slug,
          streamUrl: episode.link_m3u8 ?? '',
          embedUrl: episode.link_embed ?? '',
        }),
      ),
    }),
  );
}
