# Implementation Plan: Two-Level Comments System

## Overview

Triển khai hệ thống bình luận 2 cấp theo kiến trúc Clean Architecture, bao gồm domain entities, use cases, repository adapters, API controllers, và frontend components. Hệ thống hỗ trợ bình luận cấp 1 (parent), bình luận cấp 2 (reply), vote, chống spam, và đánh dấu spoiler.

## Tasks

- [x] 1. Setup database schema và migrations
  - Tạo Prisma schema cho Comment và CommentVote models
  - Thêm enum VoteType (UPVOTE, DOWNVOTE)
  - Tạo indexes cho performance (movieId, parentId, userId+createdAt)
  - Chạy migration để tạo tables
  - _Requirements: 1.4, 1.5, 2.4, 8.1, 9.1, 9.2_

- [ ] 2. Implement domain layer
  - [x] 2.1 Create Comment entity
    - Định nghĩa Comment interface với tất cả fields
    - Include relations (user, parent, replies, votes)
    - _Requirements: 1.1, 1.4, 2.1, 2.4_
  
  - [x] 2.2 Create CommentVote entity
    - Định nghĩa CommentVote interface
    - Include relations (user, comment)
    - _Requirements: 9.1, 9.2_
  
  - [x] 2.3 Create repository port interface
    - Định nghĩa ICommentRepository với CRUD methods
    - Thêm vote operations methods
    - Thêm spam detection methods
    - _Requirements: 1.1, 2.1, 3.1, 4.1, 5.1, 6.1, 7.1, 7.2, 9.1_
  
  - [x] 2.4 Create spam detector port interface
    - Định nghĩa ISpamDetector với checkRateLimit và checkDuplicate
    - _Requirements: 7.1, 7.2_

- [ ] 3. Implement application layer DTOs
  - [x] 3.1 Create CreateCommentDto
    - Validate movieId (required, UUID format)
    - Validate content (required, not empty, max 1000 chars)
    - Optional isSpoiler flag
    - Optional parentId for replies
    - _Requirements: 1.1, 1.2, 1.3, 2.1, 8.1_
  
  - [x] 3.2 Create UpdateCommentDto
    - Optional content (if provided: not empty, max 1000 chars)
    - Optional isSpoiler flag
    - _Requirements: 5.1, 5.4, 5.5, 8.5_
  
  - [x] 3.3 Create VoteCommentDto
    - Validate voteType (UPVOTE or DOWNVOTE)
    - _Requirements: 9.1, 9.2_

- [ ] 4. Implement use cases
  - [x] 4.1 CreateCommentUseCase
    - Validate content (not empty, max 1000 chars)
    - Check rate limit (max 5 comments per minute)
    - Check duplicate content (within 5 minutes)
    - Create parent comment with parentId = null
    - Return comment with user info
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 7.1, 7.2, 10.1_
  
  - [x] 4.2 CreateReplyUseCase
    - Validate parent comment exists
    - Validate parent is not a reply (two-level constraint)
    - Check rate limit and duplicate
    - Create reply with parentId set
    - Return reply with user info
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 7.1, 7.2, 10.1_
  
  - [x] 4.3 GetMovieCommentsUseCase
    - Fetch all parent comments for movieId
    - Include nested replies for each parent
    - Include user info (username, avatar) for all comments
    - Order parents by createdAt DESC
    - Order replies by createdAt ASC
    - Return empty array if no comments
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 10.4_
  
  - [x] 4.4 UpdateCommentUseCase
    - Verify user owns the comment
    - Validate content if provided
    - Update content and/or isSpoiler flag
    - Update updatedAt timestamp
    - Return updated comment
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 8.5, 10.2_
  
  - [x] 4.5 DeleteCommentUseCase
    - Verify user owns the comment
    - If parent: cascade delete all replies
    - If reply: delete only the reply
    - Return success confirmation
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 10.3_
  
  - [x] 4.6 VoteCommentUseCase
    - Prevent self-voting (reject if userId = comment.userId)
    - Check if user already voted
    - If same vote type: remove vote (toggle)
    - If different vote type: update vote
    - If no existing vote: create new vote
    - Update upvotes/downvotes counts
    - Return updated comment with vote counts
    - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5, 9.6, 9.7, 9.8_
  
  - [x] 4.7 GetCommentCountUseCase
    - Count all comments (parents + replies) for movieId
    - Return 0 if no comments
    - _Requirements: 6.1, 6.2, 6.3, 6.4_

- [ ] 5. Checkpoint - Review use cases implementation
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 6. Implement infrastructure layer
  - [x] 6.1 Create PrismaCommentRepository
    - Implement all ICommentRepository methods
    - Use Prisma client for database operations
    - Handle cascade deletion for parent comments
    - Implement vote operations (create, find, delete, update counts)
    - Implement spam detection queries (count in time window, find duplicate)
    - _Requirements: 1.1, 2.1, 3.1, 4.1, 4.3, 5.1, 6.1, 7.1, 7.2, 9.1_
  
  - [x] 6.2 Create RateLimitSpamDetector
    - Implement checkRateLimit (max 5 comments per minute)
    - Implement checkDuplicate (same content within 5 minutes)
    - Calculate and return wait time for rate limit errors
    - Use repository to query comment history
    - _Requirements: 7.1, 7.2, 7.3, 7.5_
  
  - [x] 6.3 Create CommentController
    - POST /api/comments - create parent comment
    - POST /api/comments/:id/replies - create reply
    - GET /api/comments/movie/:movieId - get all comments
    - PATCH /api/comments/:id - update comment
    - DELETE /api/comments/:id - delete comment
    - POST /api/comments/:id/vote - vote on comment
    - GET /api/comments/movie/:movieId/count - get comment count
    - Apply authentication guards (except GET endpoints)
    - Extract userId from JWT token
    - Handle all error cases with proper status codes
    - _Requirements: All requirements_
  
  - [x] 6.4 Create CommentModule
    - Register all providers (use cases, repository, spam detector)
    - Configure dependency injection
    - Export controller
    - Import required modules (PrismaModule, AuthModule)
    - _Requirements: All requirements_

- [ ] 7. Checkpoint - Review backend implementation
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 8. Implement frontend service layer
  - [x] 8.1 Create comment.service.ts
    - createComment(movieId, content, isSpoiler) - POST /api/comments
    - createReply(parentId, content, isSpoiler) - POST /api/comments/:id/replies
    - getMovieComments(movieId) - GET /api/comments/movie/:movieId
    - updateComment(commentId, content, isSpoiler) - PATCH /api/comments/:id
    - deleteComment(commentId) - DELETE /api/comments/:id
    - voteComment(commentId, voteType) - POST /api/comments/:id/vote
    - getCommentCount(movieId) - GET /api/comments/movie/:movieId/count
    - Handle authentication headers
    - Handle error responses
    - _Requirements: All requirements_

- [ ] 9. Implement frontend components
  - [x] 9.1 Create CommentSection component
    - Display comment count
    - Show CommentForm for creating parent comments
    - List all parent comments with CommentItem
    - Handle loading and error states
    - Refresh comments after create/update/delete
    - _Requirements: 1.1, 3.1, 6.1_
  
  - [x] 9.2 Create CommentItem component
    - Display comment content, user info, timestamps
    - Show/hide spoiler content with toggle button
    - Display vote counts and net score
    - Show upvote/downvote buttons (authenticated users only)
    - Show edit/delete buttons (owner only)
    - Show reply button
    - Display ReplyList for nested replies
    - Handle vote toggle logic
    - Prevent self-voting
    - _Requirements: 3.2, 4.2, 5.2, 8.3, 8.4, 9.1, 9.2, 9.6, 9.8_
  
  - [x] 9.3 Create CommentForm component
    - Text input for comment content
    - Character counter (max 1000)
    - Spoiler checkbox
    - Submit button
    - Validate content (not empty, max length)
    - Handle create/update modes
    - Show loading state during submission
    - Display error messages
    - _Requirements: 1.1, 1.2, 1.3, 5.1, 5.4, 5.5, 8.1_
  
  - [x] 9.4 Create ReplyList component
    - Display all replies for a parent comment
    - Order replies by createdAt ASC
    - Show CommentForm for creating replies
    - Render each reply with CommentItem
    - _Requirements: 2.1, 3.4_

- [ ] 10. Integration and wiring
  - [x] 10.1 Add CommentSection to movie detail page
    - Import and render CommentSection component
    - Pass movieId prop
    - Position below movie information
    - _Requirements: 3.1_
  
  - [x] 10.2 Register CommentModule in app.module.ts
    - Import CommentModule
    - Add to imports array
    - _Requirements: All requirements_
  
  - [ ] 10.3 Update User and Movie models
    - Add comments relation to User model
    - Add commentVotes relation to User model
    - Add comments relation to Movie model
    - _Requirements: 1.4, 2.4, 9.1_

- [ ] 11. Final checkpoint - End-to-end testing
  - Test complete comment workflow (create, read, update, delete)
  - Test reply workflow
  - Test vote functionality
  - Test spoiler toggle
  - Test rate limiting
  - Test authentication guards
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation
- Backend implementation follows Clean Architecture pattern
- Frontend components use React with TypeScript
- All mutations require authentication except read operations