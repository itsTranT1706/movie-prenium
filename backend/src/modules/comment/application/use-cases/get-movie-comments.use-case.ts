import { Inject, Injectable } from '@nestjs/common';
import { Comment, COMMENT_REPOSITORY, CommentRepositoryPort } from '../../domain';
import { MovieNamesService } from '../services/movie-names.service';

/** The website shows all comments of a movie at once. */
const MAX_COMMENTS = 500;

@Injectable()
export class GetMovieCommentsUseCase {
  constructor(
    @Inject(COMMENT_REPOSITORY) private readonly comments: CommentRepositoryPort,
    private readonly names: MovieNamesService,
  ) {}

  async execute(movieId: string): Promise<Comment[]> {
    return this.comments.findByMovie(await this.names.of(movieId), MAX_COMMENTS);
  }
}
