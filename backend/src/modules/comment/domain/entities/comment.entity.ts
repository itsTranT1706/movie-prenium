export interface Comment {
  id: string;
  userId: string;
  movieId: string;
  parentId: string | null;
  content: string;
  type: string;
  imageUrl: string | null;
  isSpoiler: boolean;
  upvotes: number;
  downvotes: number;
  createdAt: Date;
  updatedAt: Date;
  repliedToUserId: string | null;

  // Relations
  user?: {
    id: string;
    name: string | null;
    avatar: string | null;
  };
  movie?: {
    id: string;
    title: string;
    posterUrl?: string | null;
    slug?: string;
    externalId?: string;
    provider?: string;
  };
  parent?: Comment;
  replies?: Comment[];
  repliedTo?: {
    id: string;
    name: string | null;
  };
  votes?: Array<{
    id: string;
    userId: string;
    voteType: 'UPVOTE' | 'DOWNVOTE';
  }>;
}

export interface CreateCommentData {
  userId: string;
  movieId: string;
  parentId?: string | null;
  content: string;
  type?: string;
  imageUrl?: string | null;
  isSpoiler?: boolean;
  repliedToUserId?: string | null;
}

export interface UpdateCommentData {
  content?: string;
  isSpoiler?: boolean;
}
