import { Inject, Injectable } from '@nestjs/common';
import { COMMENT_REPOSITORY, CommentRepositoryPort } from '../../domain';
import { MovieNamesService } from '../services/movie-names.service';

/** Comments and replies. */
@Injectable()
export class GetCommentCountUseCase {
  constructor(
    @Inject(COMMENT_REPOSITORY) private readonly comments: CommentRepositoryPort,
    private readonly names: MovieNamesService,
  ) {}

  async execute(movieId: string): Promise<number> {
    return this.comments.countByMovie(await this.names.of(movieId));
  }
}
