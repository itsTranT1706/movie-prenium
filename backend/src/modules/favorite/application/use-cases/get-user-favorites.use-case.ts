import { Inject, Injectable } from '@nestjs/common';
import { FAVORITE_REPOSITORY, FavoriteRepositoryPort, FavoriteWithMovie } from '../../domain';

@Injectable()
export class GetUserFavoritesUseCase {
  constructor(@Inject(FAVORITE_REPOSITORY) private readonly favorites: FavoriteRepositoryPort) {}

  execute(userId: string): Promise<FavoriteWithMovie[]> {
    return this.favorites.findByUser(userId);
  }
}
