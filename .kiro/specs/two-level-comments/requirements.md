# Requirements Document

## Introduction

Hệ thống bình luận 2 cấp cho phép người dùng thêm bình luận vào phim và trả lời các bình luận khác. Tính năng này giúp tăng tương tác giữa người dùng và tạo cộng đồng xung quanh nội dung phim.

## Glossary

- **Comment_System**: Hệ thống quản lý bình luận
- **User**: Người dùng đã đăng nhập
- **Parent_Comment**: Bình luận cấp 1 (bình luận trực tiếp vào phim)
- **Reply_Comment**: Bình luận cấp 2 (trả lời một bình luận khác)
- **Movie**: Phim hoặc nội dung video
- **Comment_Repository**: Kho lưu trữ dữ liệu bình luận
- **Database**: Cơ sở dữ liệu lưu trữ

## Requirements

### Requirement 1: Tạo bình luận cấp 1

**User Story:** Là một người dùng đã đăng nhập, tôi muốn thêm bình luận vào phim, để tôi có thể chia sẻ ý kiến của mình về nội dung.

#### Acceptance Criteria

1. WHEN a User submits a comment with valid content and movieId, THE Comment_System SHALL create a new Parent_Comment
2. WHEN a User attempts to submit an empty comment, THE Comment_System SHALL reject the submission and return an error
3. WHEN a User submits a comment with content exceeding 1000 characters, THE Comment_System SHALL reject the submission and return an error
4. WHEN a Parent_Comment is created, THE Comment_System SHALL store the userId, movieId, content, and timestamp
5. WHEN a Parent_Comment is created, THE Comment_System SHALL set parentId to null

### Requirement 2: Tạo bình luận cấp 2 (Reply)

**User Story:** Là một người dùng đã đăng nhập, tôi muốn trả lời bình luận của người khác, để tôi có thể tham gia thảo luận.

#### Acceptance Criteria

1. WHEN a User submits a reply with valid content and parentId, THE Comment_System SHALL create a new Reply_Comment
2. WHEN a User attempts to reply to a non-existent comment, THE Comment_System SHALL reject the submission and return an error
3. WHEN a User attempts to reply to a Reply_Comment, THE Comment_System SHALL reject the submission and return an error
4. WHEN a Reply_Comment is created, THE Comment_System SHALL store the userId, movieId, content, parentId, and timestamp
5. WHEN a Reply_Comment is created, THE Comment_System SHALL associate it with the Parent_Comment

### Requirement 3: Hiển thị bình luận

**User Story:** Là một người dùng, tôi muốn xem tất cả bình luận của một phim, để tôi có thể đọc ý kiến của người khác.

#### Acceptance Criteria

1. WHEN a User requests comments for a movieId, THE Comment_System SHALL return all Parent_Comments with their Reply_Comments
2. WHEN displaying comments, THE Comment_System SHALL include user information (username, avatar) for each comment
3. WHEN displaying comments, THE Comment_System SHALL order Parent_Comments by creation time descending
4. WHEN displaying comments, THE Comment_System SHALL order Reply_Comments by creation time ascending
5. WHEN a movie has no comments, THE Comment_System SHALL return an empty list

### Requirement 4: Xóa bình luận

**User Story:** Là một người dùng, tôi muốn xóa bình luận của mình, để tôi có thể gỡ bỏ nội dung không mong muốn.

#### Acceptance Criteria

1. WHEN a User requests to delete their own comment, THE Comment_System SHALL remove the comment from the Database
2. WHEN a User attempts to delete another user's comment, THE Comment_System SHALL reject the request and return an error
3. WHEN a Parent_Comment is deleted, THE Comment_System SHALL also delete all associated Reply_Comments
4. WHEN a Reply_Comment is deleted, THE Comment_System SHALL not affect the Parent_Comment or other Reply_Comments
5. WHEN a comment is deleted, THE Comment_System SHALL return a success confirmation

### Requirement 5: Chỉnh sửa bình luận

**User Story:** Là một người dùng, tôi muốn chỉnh sửa bình luận của mình, để tôi có thể sửa lỗi hoặc cập nhật nội dung.

#### Acceptance Criteria

1. WHEN a User requests to edit their own comment with valid content, THE Comment_System SHALL update the comment content
2. WHEN a User attempts to edit another user's comment, THE Comment_System SHALL reject the request and return an error
3. WHEN a comment is edited, THE Comment_System SHALL update the updatedAt timestamp
4. WHEN a User submits empty content for edit, THE Comment_System SHALL reject the update and return an error
5. WHEN a User submits content exceeding 1000 characters for edit, THE Comment_System SHALL reject the update and return an error

### Requirement 6: Đếm số lượng bình luận

**User Story:** Là một người dùng, tôi muốn biết tổng số bình luận của một phim, để đánh giá mức độ thảo luận.

#### Acceptance Criteria

1. WHEN a User requests comment count for a movieId, THE Comment_System SHALL return the total number of Parent_Comments and Reply_Comments
2. WHEN a movie has no comments, THE Comment_System SHALL return zero
3. THE Comment_System SHALL count both Parent_Comments and Reply_Comments in the total
4. WHEN comments are added or deleted, THE Comment_System SHALL reflect the updated count immediately

### Requirement 7: Chống spam bình luận

**User Story:** Là hệ thống, tôi muốn ngăn chặn spam bình luận, để duy trì chất lượng thảo luận và trải nghiệm người dùng.

#### Acceptance Criteria

1. WHEN a User submits more than 5 comments within 1 minute, THE Comment_System SHALL reject subsequent comments and return a rate limit error
2. WHEN a User submits identical comment content within 5 minutes, THE Comment_System SHALL reject the duplicate and return an error
3. WHEN a User's rate limit expires, THE Comment_System SHALL allow new comments
4. THE Comment_System SHALL track comment submission timestamps per user
5. WHEN a rate limit error occurs, THE Comment_System SHALL include the remaining wait time in the error response

### Requirement 8: Đánh dấu spoiler

**User Story:** Là một người dùng, tôi muốn đánh dấu bình luận có spoiler, để người khác có thể chọn xem hoặc ẩn nội dung tiết lộ cốt truyện.

#### Acceptance Criteria

1. WHEN a User creates a comment, THE Comment_System SHALL allow marking it as spoiler
2. WHEN a comment is marked as spoiler, THE Comment_System SHALL store the spoiler flag with the comment
3. WHEN displaying a spoiler comment, THE Comment_System SHALL hide the content by default
4. WHEN a User clicks to reveal a spoiler comment, THE Comment_System SHALL display the full content
5. WHEN editing a comment, THE Comment_System SHALL allow changing the spoiler flag

### Requirement 9: Vote bình luận

**User Story:** Là một người dùng đã đăng nhập, tôi muốn upvote hoặc downvote bình luận, để đánh giá chất lượng và độ hữu ích của bình luận.

#### Acceptance Criteria

1. WHEN a User upvotes a comment, THE Comment_System SHALL increment the upvote count and record the user's vote
2. WHEN a User downvotes a comment, THE Comment_System SHALL increment the downvote count and record the user's vote
3. WHEN a User changes their vote from upvote to downvote, THE Comment_System SHALL decrement upvote count and increment downvote count
4. WHEN a User removes their vote, THE Comment_System SHALL decrement the corresponding vote count
5. WHEN a User attempts to vote on the same comment twice with the same vote type, THE Comment_System SHALL remove the vote
6. WHEN displaying a comment, THE Comment_System SHALL show the net vote score (upvotes minus downvotes)
7. WHEN a User attempts to vote without authentication, THE Comment_System SHALL reject the request and return an authentication error
8. THE Comment_System SHALL prevent users from voting on their own comments

### Requirement 10: Xác thực người dùng

**User Story:** Là hệ thống, tôi muốn xác thực người dùng trước khi cho phép thao tác bình luận, để đảm bảo an toàn và trách nhiệm.

#### Acceptance Criteria

1. WHEN a User attempts to create a comment without authentication, THE Comment_System SHALL reject the request and return an authentication error
2. WHEN a User attempts to edit a comment without authentication, THE Comment_System SHALL reject the request and return an authentication error
3. WHEN a User attempts to delete a comment without authentication, THE Comment_System SHALL reject the request and return an authentication error
4. WHEN viewing comments, THE Comment_System SHALL allow unauthenticated users to read comments
5. WHEN a User's session is valid, THE Comment_System SHALL extract userId from the authentication token
