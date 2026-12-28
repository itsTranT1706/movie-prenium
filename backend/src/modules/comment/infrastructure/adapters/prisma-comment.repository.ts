import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '@/shared/infrastructure/prisma';
import { Comment, CommentRepositoryPort, NewComment, RecentComment, VoteType } from '../../domain';

const PEOPLE = {
  user: { select: { id: true, name: true, avatar: true } },
  repliedTo: { select: { id: true, name: true } },
} satisfies Prisma.CommentInclude;
const THREAD = {
  ...PEOPLE,
  replies: { include: PEOPLE, orderBy: { createdAt: 'asc' } },
} satisfies Prisma.CommentInclude;
const MOVIE = { id: true, title: true, posterUrl: true, slug: true, externalId: true, provider: true } as const;

@Injectable()
export class PrismaCommentRepository implements CommentRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  findById(id: string): Promise<Comment | null> {
    return this.prisma.comment.findUnique({ where: { id }, include: PEOPLE });
  }

  findByMovie(movieIds: string[], take: number): Promise<Comment[]> {
    return this.prisma.comment.findMany({
      where: { movieId: { in: movieIds }, parentId: null },
      include: THREAD,
      orderBy: { createdAt: 'desc' },
      take,
    });
  }

  countByMovie(movieIds: string[]): Promise<number> {
    return this.prisma.comment.count({ where: { movieId: { in: movieIds } } });
  }

  async findRecent(take: number): Promise<RecentComment[]> {
    const comments = await this.prisma.comment.findMany({
      include: { ...PEOPLE, parent: { include: { user: PEOPLE.user } } },
      orderBy: { createdAt: 'desc' },
      take,
    });
    // Not a relation: old comments name their movie by TMDB id or slug, and may be about one we never had.
    const names = [...new Set(comments.map((comment) => comment.movieId))];
    const movies = await this.prisma.movie.findMany({
      where: { OR: [{ id: { in: names } }, { slug: { in: names } }, { externalId: { in: names } }] },
      select: MOVIE,
    });
    return comments.map((comment) => {
      const name = comment.movieId;
      const movie = movies.find((m) => [m.id, m.slug, m.externalId].includes(name)) ?? {
        id: name,
        title: 'Unknown Movie',
        posterUrl: null,
        slug: 'unknown-movie',
        externalId: name,
        provider: 'tmdb',
      };
      return { ...comment, movie };
    });
  }

  async hasPosted(userId: string, content: string, since: Date): Promise<boolean> {
    return (await this.prisma.comment.count({ where: { userId, content, createdAt: { gte: since } } })) > 0;
  }

  async isInThread(userId: string, threadId: string): Promise<boolean> {
    const where = { userId, OR: [{ id: threadId }, { parentId: threadId }] };
    return (await this.prisma.comment.count({ where })) > 0;
  }

  create(data: NewComment): Promise<Comment> {
    return this.prisma.comment.create({ data, include: PEOPLE });
  }

  update(id: string, data: { content?: string; isSpoiler?: boolean }): Promise<Comment> {
    return this.prisma.comment.update({ where: { id }, data, include: PEOPLE });
  }

  async delete(id: string): Promise<void> {
    await this.prisma.comment.deleteMany({ where: { id } });
  }

  vote(commentId: string, userId: string, voteType: VoteType) {
    return this.prisma.$transaction(async (tx) => {
      // Votes on one comment take turns, or two at once would both store the count they saw.
      await tx.$queryRaw`SELECT id FROM public.comments WHERE id = ${commentId} FOR UPDATE`;
      const where = { userId_commentId: { userId, commentId } };
      const before = (await tx.commentVote.findUnique({ where }))?.voteType;
      const after = before === voteType ? undefined : voteType;
      if (after) await tx.commentVote.upsert({ where, create: { userId, commentId, voteType }, update: { voteType } });
      else await tx.commentVote.delete({ where });
      const count = (type: VoteType) => tx.commentVote.count({ where: { commentId, voteType: type } });
      const data = { upvotes: await count('UPVOTE'), downvotes: await count('DOWNVOTE') };
      return { comment: await tx.comment.update({ where: { id: commentId }, data, include: THREAD }), before, after };
    });
  }
}
