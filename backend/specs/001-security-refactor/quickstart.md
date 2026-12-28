# Chạy và kiểm chứng trên máy

Cần Node 22 trở lên và Docker.

```bash
npm ci
cp .env.example .env.local
npm run services:up      # Postgres (pgvector), Redis, Qdrant, MinIO
npm run db:migrate:local
npm run start:local
```

`.env.local` chỉ chứa địa chỉ local. Không có khóa thật nào trong tệp mẫu.

## Kiểm chứng

```bash
npm run typecheck
npm run lint
npm test            # test đơn vị, không cần dịch vụ
npm run test:db     # test cần Postgres
npm run test:e2e    # máy chủ thật, Socket.IO thật, CMS giả lập
```

## Kịch bản đối chiếu với báo cáo

| Kịch bản | Test |
|---|---|
| Hai tài khoản chung IP tải ảnh | `test/upload.e2e-spec.ts` |
| Dò mật khẩu phòng qua hai tiến trình | `test/watch-together.e2e-spec.ts` |
| Đăng xuất khi đang mở phòng | `test/watch-together.e2e-spec.ts` |
| Cấp link, watermark và tra cứu | `test/exclusive.e2e-spec.ts` |
| Câu tìm kiếm có lệnh chèn | `test/semantic-search.e2e-spec.ts` |
