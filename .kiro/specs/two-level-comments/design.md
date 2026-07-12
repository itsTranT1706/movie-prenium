# Design Document: Two-Level Comments System

## Overview

Hệ thống bình luận 2 cấp cho phép người dùng tương tác với nội dung phim thông qua bình luận và trả lời. Hệ thống được thiết kế theo kiến trúc Clean Architecture với Domain-Driven Design, tách biệt rõ ràng giữa domain logic, application use cases, và infrastructure.

Hệ thống hỗ trợ:

- Bình luận cấp 1 (parent comments) trực tiếp vào phim
- Bình luận cấp 2 (reply comments) trả lời bình luận khác
- Chống spam với rate limiting và duplicate detection
- Đánh dấu spoiler để ẩn/hiện nội dung
- Upvote/downvote để đánh giá chất lượng bình luận
- CRUD operations với authorization

## Architecture

Hệ thống tuân theo Clean Architecture pattern hiện có trong codebase:

```
backend/src/modules/comment/
├── domain/
│   ├── entities/
│   │   ├── comment.entity.ts
│   │   └── comment-vote.entity.ts
│   └── ports/
│       ├── comment.repository.port.ts
│       └── spam-detector.port.ts
├── application/
│   ├── dto/
│   │   ├── create-comment.dto.ts
│   │   ├── update-comment.dto.ts
│   │   └── vote-comment.dto.ts
│   └── use-cases/
│       ├── create-comment.use-case.ts
│       ├── create-reply.use-case.ts
│       ├── get-movie-comments.use-case.ts
│       ├── update-comment.use-case.ts
│       ├── delete-comment.use-case.ts
│       ├── vote-comment.use-case.ts
│       └── get-comment-count.use-case.ts
└── infrastructure/
    ├── adapters/
    │   ├── prisma-comment.repository.ts
    │   └── rate-limit-spam-detector.ts
    ├── controllers/
    │   └── comment.controller.ts
    └── comment.module.ts
```

Frontend structure:

```
frontend/src/
├── lib/api/services/
│   └── comment.service.ts
└── components/features/
    ├── comment-section.tsx
    ├── comment-item.tsx
    ├── comment-form.tsx
    └── reply-list.tsx
```

## Components and Interfaces

### Domain Layer

#### Comment Entity

```typescript
interface Comment {
  id: string;
  userId: string;
  movieId: string;
  parentId: string | null;
  content: string;
  isSpoiler: boolean;
  upvotes: number;
  downvotes: number;
  createdAt: Date;
  updatedAt: Date;

  // Relations
  user?: User;
  parent?: Comment;
  replies?: Comment[];
  votes?: CommentVote[];
}
```

#### CommentVote Entity

```typescript
interface CommentVote {
  id: string;
  userId: string;
  commentId: string;
  voteType: "UPVOTE" | "DOWNVOTE";
  createdAt: Date;

  // Relations
  user?: User;
  comment?: Comment;
}
```

#### Repository Port

```typescript
interface ICommentRepository {
  create(data: CreateCommentData): Promise<Comment>;
  findById(id: string): Promise<Comment | null>;
  findByMovieId(movieId: string): Promise<Comment[]>;
  update(id: string, data: UpdateCommentData): Promise<Comment>;
  delete(id: string): Promise<void>;
  countByMovieId(movieId: string): Promise<number>;

  // Vote operations
  createVote(data: CreateVoteData): Promise<CommentVote>;
  findVote(userId: string, commentId: string): Promise<CommentVote | null>;
  deleteVote(id: string): Promise<void>;
  updateVoteCounts(commentId: string): Promise<void>;

  // Spam detection
  countUserCommentsInTimeWindow(
    userId: string,
    minutes: number,
  ): Promise<number>;
  findDuplicateComment(
    userId: string,
    content: string,
    minutes: number,
  ): Promise<Comment | null>;
}
```

#### Spam Detector Port

```typescript
interface ISpamDetector {
  checkRateLimit(
    userId: string,
  ): Promise<{ allowed: boolean; waitTime?: number }>;
  checkDuplicate(userId: string, content: string): Promise<boolean>;
}
```

### Application Layer

#### DTOs

**CreateCommentDto**

```typescript
{
  movieId: string;
  content: string;
  isSpoiler?: boolean;
  parentId?: string;
}
```

**UpdateCommentDto**

```typescript
{
  content?: string;
  isSpoiler?: boolean;
}
```

**VoteCommentDto**

```typescript
{
  voteType: "UPVOTE" | "DOWNVOTE";
}
```

#### Use Cases

1. **CreateCommentUseCase**: Tạo bình luận cấp 1
   - Validate content (not empty, max 1000 chars)
   - Check spam (rate limit, duplicate)
   - Create comment with parentId = null

2. **CreateReplyUseCase**: Tạo bình luận cấp 2
   - Validate parent exists
   - Validate parent is not a reply (only 2 levels)
   - Check spam
   - Create comment with parentId

3. **GetMovieCommentsUseCase**: Lấy tất cả bình luận của phim
   - Fetch parent comments with replies
   - Include user information
   - Order: parents by createdAt DESC, replies by createdAt ASC

4. **UpdateCommentUseCase**: Cập nhật bình luận
   - Verify ownership
   - Validate content
   - Update content and/or isSpoiler flag

5. **DeleteCommentUseCase**: Xóa bình luận
   - Verify ownership
   - If parent: cascade delete all replies
   - If reply: delete only the reply

6. **VoteCommentUseCase**: Vote bình luận
   - Prevent self-voting
   - Handle vote toggle (same vote = remove, different = change)
   - Update vote counts

7. **GetCommentCountUseCase**: Đếm số bình luận
   - Count all comments (parents + replies) for a movie

### Infrastructure Layer

#### Prisma Schema

```prisma
model Comment {
  id        String   @id @default(uuid())
  userId    String
  movieId   String
  parentId  String?
  content   String   @db.Text
  isSpoiler Boolean  @default(false)
  upvotes   Int      @default(0)
  downvotes Int      @default(0)
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  user    User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  movie   Movie     @relation(fields: [movieId], references: [id], onDelete: Cascade)
  parent  Comment?  @relation("CommentReplies", fields: [parentId], references: [id], onDelete: Cascade)
  replies Comment[] @relation("CommentReplies")
  votes   CommentVote[]

  @@index([movieId])
  @@index([parentId])
  @@index([userId, createdAt])
  @@map("comments")
}

model CommentVote {
  id        String   @id @default(uuid())
  userId    String
  commentId String
  voteType  VoteType
  createdAt DateTime @default(now())

  user    User    @relation(fields: [userId], references: [id], onDelete: Cascade)
  comment Comment @relation(fields: [commentId], references: [id], onDelete: Cascade)

  @@unique([userId, commentId])
  @@map("comment_votes")
}

enum VoteType {
  UPVOTE
  DOWNVOTE
}
```

#### API Endpoints

**POST /api/comments**

- Body: CreateCommentDto
- Auth: Required
- Response: Comment with user info

**POST /api/comments/:id/replies**

- Body: CreateCommentDto (without parentId)
- Auth: Required
- Response: Reply comment with user info

**GET /api/comments/movie/:movieId**

- Auth: Optional
- Response: Comment[] (nested structure with replies)

**PATCH /api/comments/:id**

- Body: UpdateCommentDto
- Auth: Required (owner only)
- Response: Updated comment

**DELETE /api/comments/:id**

- Auth: Required (owner only)
- Response: Success message

**POST /api/comments/:id/vote**

- Body: VoteCommentDto
- Auth: Required
- Response: Updated comment with vote counts

**GET /api/comments/movie/:movieId/count**

- Auth: Optional
- Response: { count: number }

## Data Models

### Comment

- **id**: UUID primary key
- **userId**: Foreign key to User
- **movieId**: Foreign key to Movie
- **parentId**: Self-referencing foreign key (null for parent comments)
- **content**: Text content (max 1000 chars)
- **isSpoiler**: Boolean flag
- **upvotes**: Integer counter
- **downvotes**: Integer counter
- **createdAt**: Timestamp
- **updatedAt**: Timestamp

### CommentVote

- **id**: UUID primary key
- **userId**: Foreign key to User
- **commentId**: Foreign key to Comment
- **voteType**: Enum (UPVOTE, DOWNVOTE)
- **createdAt**: Timestamp
- **Unique constraint**: (userId, commentId)

### Relationships

- User → Comments (1:N)
- Movie → Comments (1:N)
- Comment → Replies (1:N self-reference)
- User → CommentVotes (1:N)
- Comment → CommentVotes (1:N)

## Correctness Properties

_A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees._

### Property 1: Parent comment creation

_For any_ valid user, movie, and non-empty content (≤1000 chars), creating a parent comment should result in a comment with parentId = null and all required fields (userId, movieId, content, timestamps) populated.
**Validates: Requirements 1.1, 1.4, 1.5**

### Property 2: Empty content rejection

_For any_ string composed entirely of whitespace or empty string, attempting to create or update a comment should be rejected with a validation error.
**Validates: Requirements 1.2, 5.4**

### Property 3: Reply comment creation

_For any_ valid user, existing parent comment, and non-empty content (≤1000 chars), creating a reply should result in a comment with parentId set to the parent comment's id and all required fields populated.
**Validates: Requirements 2.1, 2.4, 2.5**

### Property 4: Non-existent parent rejection

_For any_ non-existent comment id, attempting to create a reply with that parentId should be rejected with an error.
**Validates: Requirements 2.2**

### Property 5: Two-level constraint

_For any_ reply comment (comment with non-null parentId), attempting to create a reply to it should be rejected with an error.
**Validates: Requirements 2.3**

### Property 6: Comment retrieval completeness

_For any_ movie with comments, fetching comments should return all parent comments with their nested replies, and each comment should include user information (username, avatar).
**Validates: Requirements 3.1, 3.2**

### Property 7: Parent comment ordering

_For any_ set of parent comments for a movie, they should be ordered by createdAt in descending order (newest first).
**Validates: Requirements 3.3**

### Property 8: Reply comment ordering

_For any_ parent comment with replies, the replies should be ordered by createdAt in ascending order (oldest first).
**Validates: Requirements 3.4**

### Property 9: Comment deletion ownership

_For any_ comment, only the user who created it should be able to delete it; attempts by other users should be rejected with an authorization error.
**Validates: Requirements 4.2**

### Property 10: Cascade deletion

_For any_ parent comment with replies, deleting the parent should also delete all associated replies.
**Validates: Requirements 4.3**

### Property 11: Isolated reply deletion

_For any_ reply comment, deleting it should not affect the parent comment or sibling replies.
**Validates: Requirements 4.4**

### Property 12: Comment update ownership

_For any_ comment, only the user who created it should be able to update it; attempts by other users should be rejected with an authorization error.
**Validates: Requirements 5.2**

### Property 13: Update timestamp tracking

_For any_ comment that is updated, the updatedAt timestamp should be greater than the original updatedAt timestamp.
**Validates: Requirements 5.3**

### Property 14: Comment count accuracy

_For any_ movie, the comment count should equal the total number of parent comments plus reply comments associated with that movie.
**Validates: Requirements 6.1, 6.3, 6.4**

### Property 15: Rate limiting

_For any_ user, attempting to create more than 5 comments within a 1-minute window should result in the 6th and subsequent comments being rejected with a rate limit error.
**Validates: Requirements 7.1**

### Property 16: Duplicate detection

_For any_ user and comment content, attempting to create a comment with identical content within 5 minutes should be rejected with a duplicate error.
**Validates: Requirements 7.2**

### Property 17: Spoiler flag persistence

_For any_ comment created or updated with isSpoiler flag, the flag should be stored and returned when fetching the comment.
**Validates: Requirements 8.1, 8.2, 8.5**

### Property 18: Upvote behavior

_For any_ comment and authenticated user (not the comment author), upvoting should increment the upvote count by 1 and record the user's vote.
**Validates: Requirements 9.1**

### Property 19: Downvote behavior

_For any_ comment and authenticated user (not the comment author), downvoting should increment the downvote count by 1 and record the user's vote.
**Validates: Requirements 9.2**

### Property 20: Vote switching

_For any_ comment with an existing vote, changing the vote type should decrement the old vote count and increment the new vote count.
**Validates: Requirements 9.3**

### Property 21: Vote toggle

_For any_ comment with an existing vote, voting with the same type again should remove the vote and decrement the corresponding count.
**Validates: Requirements 9.4, 9.5**

### Property 22: Vote score calculation

_For any_ comment, the net vote score should equal upvotes minus downvotes.
**Validates: Requirements 9.6**

### Property 23: Self-vote prevention

_For any_ comment, the user who created it should not be able to vote on it; attempts should be rejected with an error.
**Validates: Requirements 9.8**

### Property 24: Authentication requirement for mutations

_For any_ comment creation, update, deletion, or vote operation, unauthenticated requests should be rejected with an authentication error.
**Validates: Requirements 9.7, 10.1, 10.2, 10.3**

### Property 25: Public read access

_For any_ movie, unauthenticated users should be able to fetch and read comments without authentication.
**Validates: Requirements 10.4**

## Error Handling

### Validation Errors

- Empty or whitespace-only content → 400 Bad Request
- Content exceeding 1000 characters → 400 Bad Request
- Invalid movieId format → 400 Bad Request
- Invalid parentId format → 400 Bad Request

### Authorization Errors

- Unauthenticated mutation attempts → 401 Unauthorized
- Attempting to modify another user's comment → 403 Forbidden
- Attempting to vote on own comment → 403 Forbidden

### Business Logic Errors

- Parent comment not found → 404 Not Found
- Attempting to reply to a reply → 400 Bad Request
- Rate limit exceeded → 429 Too Many Requests
- Duplicate comment detected → 409 Conflict

### Database Errors

- Connection failures → 500 Internal Server Error
- Constraint violations → 500 Internal Server Error

All errors should return consistent JSON format:

```json
{
  "statusCode": number,
  "message": string,
  "error": string
}
```

## Testing Strategy

### Unit Tests

Unit tests will verify specific examples and edge cases:

- Empty content validation
- Content length validation (exactly 1000, 1001 characters)
- Empty movie with no comments returns empty array
- Empty movie count returns 0
- Malformed IDs are rejected
- Error response formats

### Property-Based Tests

Property-based tests will verify universal properties across all inputs using a testing library (e.g., fast-check for TypeScript). Each test will run a minimum of 100 iterations with randomly generated inputs.

**Test Configuration:**

- Library: fast-check (TypeScript)
- Minimum iterations: 100 per property
- Each test tagged with: `Feature: two-level-comments, Property N: [property text]`

**Property Test Coverage:**

- Properties 1-25 as defined above
- Each property maps to specific requirements
- Generators will create valid users, movies, comments, and content
- Generators will handle edge cases (empty strings, max length, special characters)

**Generator Strategy:**

- User generator: random UUIDs
- Movie generator: random UUIDs
- Content generator: random strings (1-1000 chars), including edge cases
- Comment structure generator: parent comments with 0-10 replies
- Vote generator: random vote types and users

### Integration Tests

- End-to-end API tests for complete workflows
- Database transaction rollback tests
- Concurrent vote handling
- Cascade deletion verification

### Test Organization

```
backend/src/modules/comment/
├── domain/
│   └── __tests__/
│       ├── comment.entity.spec.ts
│       └── comment-vote.entity.spec.ts
├── application/
│   └── __tests__/
│       ├── create-comment.use-case.spec.ts
│       ├── vote-comment.use-case.spec.ts
│       └── ... (other use cases)
└── infrastructure/
    └── __tests__/
        ├── prisma-comment.repository.spec.ts
        └── comment.controller.spec.ts
```

Frontend tests:

```
frontend/src/components/features/__tests__/
├── comment-section.test.tsx
├── comment-item.test.tsx
└── comment-form.test.tsx
```
