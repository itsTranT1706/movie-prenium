import { Inject, Injectable } from '@nestjs/common';
import { CURATED_MOVIE_REPOSITORY, CuratedMovieRepositoryPort } from '../../domain';

/** The entries of the country row, by the country an editor filed them under. */
@Injectable()
export class GetCountrySectionsUseCase {
  constructor(@Inject(CURATED_MOVIE_REPOSITORY) private readonly entries: CuratedMovieRepositoryPort) {}

  async execute() {
    const key = await this.entries.findCountryListKey();
    const items = key ? (await this.entries.findByListKey(key, { activeOnly: true })).items : [];
    const of = (category: string) => items.filter((entry) => entry.category === category);
    return { korea: of('KOREA'), china: of('CHINA'), usuk: of('USUK') };
  }
}
