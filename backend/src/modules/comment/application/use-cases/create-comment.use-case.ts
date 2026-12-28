import { Inject, Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { MOVIE_LOCATOR, MovieLocatorPort } from '@/modules/movie/domain';
import { USER_EVENT_CREATED, UserEventType, userEventPayload } from '@/modules/user-event/domain';
import { Comment, COMMENT_REPOSITORY, CommentRepositoryPort } from '../../domain';
import { CreateCommentDto } from '../dto/comment.dto';
import { CommentDraftService } from '../services/comment-draft.service';

@Injectable()
export class CreateCommentUseCase {
  constructor(
    @Inject(COMMENT_REPOSITORY) private readonly comments: CommentRepositoryPort,
    @Inject(MOVIE_LOCATOR) private readonly movies: MovieLocatorPort,
    private readonly drafts: CommentDraftService,
    private readonly events: EventEmitter2,
  ) {}

  async execute(userId: string, dto: CreateCommentDto): Promise<Comment> {
    const draft = await this.drafts.prepare(userId, dto);
    // The website also has pages for movies we do not have yet. Their comments keep the id the page has.
    const movie = await this.movies.find(dto.movieId, dto.movieSlug);
    const comment = await this.comments.create({ ...draft, movieId: movie?.id ?? dto.movieId });
    if (movie) this.events.emit(USER_EVENT_CREATED, userEventPayload(userId, movie.id, UserEventType.COMMENT_POST));
    return comment;
  }
}
