import { ReviewPostStatus } from '@prisma/client';

export class ReviewPost {
  constructor(
    public readonly id: string,
    public readonly title: string,
    public readonly slug: string,
    public readonly content: string,
    public readonly thumbnail: string | null,
    public readonly backdrop: string | null,
    public readonly logoUrl: string | null,
    public readonly images: string[],
    public readonly color: string | null,
    public readonly excerpt: string | null,
    public readonly viewCount: number,
    public readonly isFeatured: boolean,
    public readonly status: ReviewPostStatus,
    public readonly movieSlug: string | null,
    public readonly tmdbId: number | null,
    public readonly authorId: string,
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
    public readonly sectionId?: string | null,
    public readonly categories?: any[],
    public readonly section?: any,
    public readonly likes?: any[],
    public readonly comments?: any[],
  ) {}

  static create(id: string, props: Partial<ReviewPost>): ReviewPost {
    return new ReviewPost(
      id,
      props.title || '',
      props.slug || '',
      props.content || '',
      props.thumbnail || null,
      props.backdrop || null,
      props.logoUrl || null,
      props.images || [],
      props.color || null,
      props.excerpt || null,
      props.viewCount || 0,
      props.isFeatured || false,
      props.status || ReviewPostStatus.DRAFT,
      props.movieSlug || null,
      props.tmdbId || null,
      props.authorId || '',
      props.createdAt || new Date(),
      props.updatedAt || new Date(),
      props.sectionId || null,
      props.categories,
      props.section,
      props.likes,
      props.comments,
    );
  }

  getProps() {
    return {
      title: this.title,
      slug: this.slug,
      content: this.content,
      thumbnail: this.thumbnail,
      backdrop: this.backdrop,
      logoUrl: this.logoUrl,
      images: this.images,
      color: this.color,
      excerpt: this.excerpt,
      viewCount: this.viewCount,
      isFeatured: this.isFeatured,
      status: this.status,
      movieSlug: this.movieSlug,
      tmdbId: this.tmdbId,
      authorId: this.authorId,
      sectionId: this.sectionId,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    };
  }
}
