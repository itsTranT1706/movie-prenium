# Phê Phim: máy chủ API

NestJS 11, Prisma 6 trên PostgreSQL 17 (pgvector), Redis (Upstash), Qdrant, Backblaze B2. Phục vụ trang web và app Android.

## Chạy trên máy

Cần Node 22 trở lên và Docker.

```bash
npm ci
cp .env.example .env.local
npm run services:up        # Postgres, Redis, Qdrant, MinIO trong Docker
npm run db:migrate:local
npm run start:local        # http://localhost:3001/api/v1
```

`.env.example` không có khóa thật nào và giữ đủ mọi tên biến. Đừng xóa dòng để trống: Prisma tự đọc `.env` và sẽ điền giá trị thật vào biến còn thiếu. `start:local` từ chối khởi động khi thiếu tên biến, hoặc khi cơ sở dữ liệu, Redis, Qdrant hay kho tệp không nằm trên máy này.

## Kiểm tra

| Lệnh | Việc |
|---|---|
| `npm run typecheck` | TypeScript `strict` |
| `npm run lint` | ESLint, gồm luật phân lớp |
| `npm run check:dead` | mã, thư viện không ai dùng |
| `npm test` | test đơn vị và test khung thư mục, không cần dịch vụ |
| `npm run test:db`, `npm run test:e2e` | cần `services:up`, không bao giờ chạm dịch vụ thật |
| `npm run test:e2e -- --testPathPatterns security-cases` | 43 ca tấn công thử của báo cáo. Đặt `CASES_OUT=<thư mục>` để lưu bảng kết quả |
| `npm run check` | tất cả các lệnh trên |

## Kiến trúc

Mọi module trong `src/modules` có cùng một khung:

```text
<module>/
├── domain/          # entities, ports, rules: không biết NestJS, Prisma hay SDK nào
├── application/     # dto, use-cases, services: chỉ gọi port
└── infrastructure/  # adapters, controllers, gateways, jobs, listeners, <module>.module.ts
```

Phụ thuộc chỉ đi vào trong: `infrastructure` biết `application`, `application` biết `domain`. Module khác dùng `domain` và `application` của một module, không dùng adapter của nó. ESLint và `test/architecture.spec.ts` chặn vi phạm.

`src/shared` là phần dùng chung: `domain` (lỗi có mã, `Result`), `ports` (phiên, hạn mức, kho tệp, bộ nhớ đệm), `infrastructure` (bản cài đặt của chúng), `utils` (hàm thuần).

## Bảo mật

| Tính năng | Ở đâu |
|---|---|
| Phiên trên máy chủ, đăng xuất có hiệu lực ngay | `shared/infrastructure/auth/session.service.ts` |
| Token làm mới dùng một lần, phát hiện dùng lại | `auth/application/use-cases/refresh-token.use-case.ts` |
| Hạn mức chung giữa các tiến trình | `shared/infrastructure/rate-limit` |
| Tải ảnh: byte đầu tệp, vẽ lại bằng sharp, thư mục cho phép | `image` |
| Link phim đặc quyền ký và hết hạn, watermark, tra cứu rò rỉ | `exclusive` |
| Tìm kiếm thông minh, lọc câu chèn lệnh | `movie/application/services/search-query.guard.ts` |
| Xem chung: JWT khi bắt tay, dò mật khẩu, quyền điều khiển | `watch-together` |
| Sao lưu mã hóa trong luồng, không có bản rõ trên đĩa | `backup` |
| Ai được gọi đường dẫn nào | `test/route-policy.e2e-spec.ts` |

Đặc tả, danh sách lỗi đã sửa và bằng chứng: `specs/001-security-refactor`.

## Triển khai

`Dockerfile` chạy migration rồi khởi động bằng người dùng `node`. Ở `NODE_ENV=production` máy chủ từ chối khởi động khi thiếu cấu hình bắt buộc, và nêu đủ tên biến thiếu. `JWT_SECRET`, `JWT_REFRESH_SECRET`, `WATERMARK_SECRET` phải dài từ 32 ký tự và khác nhau.

Mở một bản sao lưu:

```bash
openssl enc -d -aes-256-cbc -pbkdf2 -iter 600000 -pass env:BACKUP_ENCRYPTION_KEY -in X.sql.gz.enc | gunzip > X.sql
```

## Công cụ

- `npm run backfill -- --audit`: đếm dữ liệu phim còn thiếu. `--dry-run` xem trước việc bù từ TMDB, `--apply` ghi thật, hoàn tác bằng `backfill:rollback`.
- `npm run seed:reviews`: dữ liệu mẫu cho phần bài review.
