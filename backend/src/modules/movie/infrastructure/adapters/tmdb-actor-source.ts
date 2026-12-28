import { Injectable } from '@nestjs/common';
import { TMDBApiClient, TMDBConfigService, TmdbCredit, TmdbPerson } from '@/shared/infrastructure/tmdb';
import { isLatin } from '@/shared/utils/is-latin';
import { ActorCredit, ActorSourcePort, SourceActor } from '../../domain';

@Injectable()
export class TmdbActorSource implements ActorSourcePort {
  constructor(
    private readonly tmdb: TMDBApiClient,
    private readonly config: TMDBConfigService,
  ) {}

  async popular(page: number): Promise<SourceActor[]> {
    const { results } = await this.tmdb.getPopularPeople(page);
    const actors: SourceActor[] = [];
    // One after the other: a name may take two more requests.
    for (const person of results) {
      actors.push({
        externalId: String(person.id),
        name: await this.readableName(person),
        photoUrl: this.config.getImageUrl(person.profile_path),
        knownFor: person.known_for_department || null,
      });
    }
    return actors;
  }

  async creditsOf(externalId: string): Promise<ActorCredit[]> {
    return (await this.tmdb.getPersonCredits(externalId)).map(toCredit);
  }

  /** The usual name, else the Vietnamese, English or any other Latin spelling TMDB knows. */
  private async readableName(person: TmdbPerson): Promise<string> {
    const usual = person.original_name || person.name;
    if (isLatin(usual)) return usual;
    try {
      const vietnamese = await this.tmdb.getPersonDetails(person.id, 'vi-VN');
      if (isLatin(vietnamese.name)) return vietnamese.name;
      const english = await this.tmdb.getPersonDetails(person.id, 'en-US');
      return isLatin(english.name) ? english.name : (english.also_known_as?.find(isLatin) ?? usual);
    } catch {
      return usual;
    }
  }
}

function toCredit(credit: TmdbCredit): ActorCredit {
  const isFilm = credit.media_type === 'movie';
  const date = isFilm ? credit.release_date : credit.first_air_date;
  return {
    movieId: String(credit.id),
    originalTitle: isFilm ? credit.original_title : credit.original_name,
    year: (date && new Date(date).getFullYear()) || undefined,
  };
}
