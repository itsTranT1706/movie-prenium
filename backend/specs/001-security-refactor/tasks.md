# Tasks: Hoàn thiện bảo mật và làm sạch backend

**Input**: `specs/001-security-refactor/` | **Tests**: bắt buộc với mọi thay đổi hành vi, viết trước và phải thất bại trước.

`[P]` là việc làm song song được. `[USn]` là câu chuyện người dùng tương ứng.

## Phase 1: Lưới an toàn

- [x] T001 Tạo `docker/compose.local.yml` (pgvector, Redis, serverless-redis-http, Qdrant, MinIO) và script `services:up`, `services:down` trong `package.json`
- [x] T002 Tạo `.env.example` đủ mọi biến, chỉ có giá trị local. Sửa `.gitignore`, `.dockerignore`
- [x] T003 [US6] Viết `test/migrations.db-spec.ts`: DB trống, DB đã có dữ liệu, so với schema. Xác nhận thất bại
- [x] T004 [US6] Viết migration `20260715000000_schema_from_db_push`, không đụng DB đang dùng
- [x] T005 [US6] Đưa SQL chạy tay của `view_events`, `app_settings` thành migration
- [x] T006 Thêm script `typecheck`, `lint` (không tự sửa), `lint:fix`, `test:db`, `test:e2e`, `db:migrate:local`, `start:local`
- [x] T007 Dựng `test/support/`: khởi động ứng dụng thật với container, CMS giả lập, Gemini giả lập, tạo người dùng, tạo phiên
- [x] T008 Viết `test/smoke.e2e-spec.ts` ghi lại hành vi hiện tại của đăng ký, đăng nhập, làm mới, danh mục, yêu thích, danh sách, lịch sử, phòng. Đạt trên mã cũ

**Checkpoint**: refactor từ đây có lưới bắt lỗi.

## Phase 2: Dọn rác

- [x] T009 Xóa `remove-guards.js`, `src/test-db.ts`, `src/test-upsert.ts`, `src/app.controller.ts`, `src/app.service.ts` và test của chúng, `prisma/schema_pull.prisma`, `prisma/seed-top-banners.*`
- [x] T010 [P] Xóa module `monitoring`, `streaming`, `shared/logger`, `decoy-articles.mock.ts`, adapter giả của `ai` và các port không ai cài đặt
- [x] T011 [P] Xóa DTO, entity, tệp `index.ts` và export không ai dùng theo kết quả `knip`
- [x] T012 Gỡ `notifications/test-me`
- [x] T013 Gỡ 12 thư viện thừa, đưa `express` vào danh sách chính thức
- [x] T014 Đồng bộ `@prisma/adapter-pg` với `@prisma/client`, nâng `firebase-admin` 14.7, nâng bản vá các thư viện còn lại, chạy `npm audit`
- [x] T015 Thêm `src/config/env.validation.ts`: thiếu biến ở production thì dừng và nêu tên biến
- [x] T016 Thêm cấu hình `knip.json` và script `check:dead`

## Phase 3: Phần dùng chung

- [x] T017 [P] `shared/domain/app-error.ts`: lỗi có `code`, và bộ lọc lỗi toàn cục thay cho các khối `try/catch` bọc lại 500
- [x] T018 [P] `shared/infrastructure/auth/server-key.ts`: so khóa máy chủ bằng `timingSafeEqual`, dùng ở ba guard
- [x] T019 [P] Decorator `@CurrentUser()` và kiểu `AuthenticatedUser`, thay `@Req() req: any`
- [x] T020 Test rồi viết `shared/infrastructure/rate-limit/rate-limiter.service.ts` (Redis, dự phòng RAM, `Retry-After`)
- [x] T021 Test rồi viết `UserRateLimitGuard` với decorator `@UserRateLimit()`
- [x] T022 `SessionService` với sự kiện `session.changed`, mã phiên đọc từ `refresh_tokens`

## Phase 4: US1 Tải ảnh

- [x] T023 [US1] Viết `test/upload.e2e-spec.ts` theo sáu kịch bản trong spec
- [x] T024 [US1] `upload-folders.ts`: danh sách thư mục và vai trò
- [x] T025 [US1] `image-processor.ts`: giải mã, giới hạn điểm ảnh kể cả ảnh động, xoay, bỏ metadata, xuất WebP
- [x] T026 [US1] Viết lại `image.controller.ts`, `image.service.ts`. Mọi nơi tải ảnh từ mạng dùng chung bộ xử lý và giới hạn dung lượng
- [x] T027 [US1] Khóa lưu trữ phụ đề do máy chủ sinh, kiểm tra đuôi và nội dung là văn bản

## Phase 5: US2 Xem chung

- [x] T028 [US2] Viết `test/watch-together.e2e-spec.ts` với hai tiến trình máy chủ và `socket.io-client`
- [x] T029 [US2] `room-access.service.ts`: mật khẩu cho mọi loại phòng, hai lớp hạn mức, phòng đầy vẫn cho người cũ vào lại
- [x] T030 [US2] Mã lỗi `reason` cho sự kiện `error`, DTO cho từng sự kiện
- [x] T031 [US2] Đóng socket khi phiên bị thu hồi, vòng kiểm tra lại mỗi 60 giây
- [x] T032 [US2] Mã phòng, tên kênh, số định danh thoại sinh bằng `crypto`. Hạn mức tra mã phòng
- [x] T033 [US2] Thêm `hasPassword`, báo `room-closed` khi chủ phòng xóa phòng qua REST
- [x] T034 [US2] Tách gateway thành phần nhận sự kiện, `room-session.registry.ts` và `playback-sync.service.ts`

## Phase 6: US3 Cấp link và truy vết

- [x] T035 [US3] Viết `test/exclusive.e2e-spec.ts` với CMS giả lập
- [x] T036 [US3] Watermark cho mọi nguồn, `offlineExpiresAt`
- [x] T037 [US3] `GET /users/me/watermark` và `GET /admin/exclusive/trace/:code`

## Phase 7: US4 Tìm kiếm thông minh

- [x] T038 [US4] Test bảng cho `search-query.guard.ts`: câu bị chặn, tên phim thật không bị chặn, ký tự ẩn
- [x] T039 [US4] Viết `search-query.guard.ts` và `semantic-search.use-case.ts`
- [x] T040 [US4] `gemini-embedding.service.ts`: khóa trong header, có thời gian chờ, lỗi không kèm nội dung gốc

## Phase 8: US5 Tài khoản và dữ liệu vào

- [x] T041 [US5] Hạn mức đăng nhập theo email và so băm giả
- [x] T042 [US5] DTO cho `watchlist`, `favorite`, `watch-history`, `user`, `notification`, `skip-intro`, `reviews`, `curated-*`, `top-banner`, `report`
- [x] T043 [US5] Thay `KEYS session:*` bằng chỉ mục phiên khi đổi hạng tài khoản
- [x] T044 [US5] Bỏ mọi `console.*`, thêm test quét log tìm email, token, mã phiên
- [x] T045 [US5] Sửa `GET /movies/:id/collection` đọc đúng mã TMDB

## Phase 9: US7 Tách tệp lớn và lint

- [x] T046 [US7] Tách `movie.controller.ts` thành sáu controller và một bộ định dạng đầu ra
- [x] T047 [US7] Tách `kkphim-movie.provider.ts`, `tmdb-movie.provider.ts`, `tmdb-api.client.ts`, khai báo kiểu cho phản hồi bên ngoài
- [x] T048 [US7] Tách `prisma-room.repository.ts`, `prisma-comment.repository.ts`, `notification.listener.ts`
- [x] T049 [US7] Đưa logic nghiệp vụ khỏi controller `favorite`, `watch-history`, `watchlist`, `user`
- [x] T050 [US7] Tách `telegram-backup.service.ts`, ghi luồng mã hóa thẳng từ `pg_dump` để không có tệp rõ trên đĩa
- [x] T051 [US7] Bật `strict` trong `tsconfig.json`, sửa hết lỗi kiểu
- [x] T052 [US7] Định dạng toàn bộ bằng Prettier trong một commit riêng, rồi đưa ESLint về 0

## Phase 9b: Một kiến trúc chung

- [x] T057 Hiến chương mục VI, luật ESLint chặn import sai chiều, `test/architecture.spec.ts`
- [x] T058 Đưa cả 26 module về khung `domain`, `application`, `infrastructure`
- [x] T059 Phiên, hạn mức, kho tệp, bộ nhớ đệm, TMDB, vector và Gemini đứng sau port

## Phase 10: Hoàn tất

- [x] T053 Viết lại `README.md`: kiến trúc, cách chạy, bảng tính năng bảo mật và nơi cài đặt
- [x] T054 Chạy đủ bốn cổng chất lượng và build ảnh Docker
- [x] T055 Đối chiếu B01 đến B41, ghi bằng chứng vào `checklists/verification.md`
- [x] T056 Rà soát toàn bộ thay đổi so với `main`

## Phụ thuộc

Pha 1 chặn mọi pha sau. Pha 3 chặn pha 4 đến 8. Pha 4 đến 8 độc lập với nhau. Pha 9 chạy sau pha 8 để không phải sửa một tệp hai lần.
