# Kế hoạch triển khai: Hoàn thiện bảo mật và làm sạch backend

**Branch**: `refactor/security-hardening` | **Date**: 2026-12-27 | **Spec**: [spec.md](./spec.md)

## Summary

Làm theo thứ tự: dựng lưới an toàn (container, test đầu cuối, migration), xóa mã chết, siết phần dùng chung, sửa từng tính năng bảo mật bằng test trước, rồi mới tách các tệp lớn và đưa lint về 0. Refactor lớn đặt sau khi có test đầu cuối để phát hiện ngay nếu hành vi đổi.

## Technical Context

**Language/Version**: TypeScript 5.9, Node 26 trong Docker, tối thiểu 22

**Primary Dependencies**: NestJS 11, Prisma 6.19, Socket.IO 4.8, sharp 0.35, `@upstash/redis`, thêm `@upstash/ratelimit`

**Storage**: PostgreSQL với pgvector, Upstash Redis, Qdrant, Backblaze B2 (giao thức S3)

**Testing**: Jest 30, supertest, `socket.io-client`, container Docker

**Target Platform**: máy chủ Linux trong Docker

**Project Type**: web service

**Performance Goals**: hạn mức mới thêm tối đa một lượt gọi Redis cho mỗi yêu cầu nhạy cảm, không thêm vào các API đọc danh mục

**Constraints**: giữ hợp đồng API cũ, không dùng dịch vụ thật khi test

**Scale/Scope**: khoảng 29.700 dòng mã nguồn, 30 module

## Constitution Check

| Nguyên tắc | Đạt | Ghi chú |
|---|---|---|
| I. Máy chủ quyết định quyền | Có | gateway kiểm tra lại phiên khi đang kết nối |
| II. Dữ liệu vào có kiểu | Có | DTO cho mọi route ghi và mọi sự kiện WebSocket |
| III. Test trước | Có | mỗi task sửa hành vi có test đi trước |
| IV. Giữ hợp đồng | Có | thay đổi liệt kê hết trong `contracts/api.md` |
| V. Đơn giản | Có | chỉ thêm một thư viện, gỡ 12 |
| VI. Không lộ thông tin | Có | test quét log |

## Project Structure

### Tài liệu

```text
specs/001-security-refactor/
├── spec.md  plan.md  research.md  data-model.md  quickstart.md  tasks.md
├── contracts/api.md
└── checklists/requirements.md
```

### Mã nguồn sau refactor

```text
src/
├── main.ts, app.module.ts, instrument.ts
├── config/                      # đọc và kiểm tra biến môi trường một lần
├── shared/
│   ├── domain/                  # kết quả, quyền PRO, lỗi có mã
│   └── infrastructure/
│       ├── auth/                # guard, decorator CurrentUser, khóa máy chủ, thu hồi phiên
│       ├── http/                # bộ lọc lỗi, giới hạn IP
│       ├── rate-limit/          # RateLimiterService (Redis, dự phòng RAM)
│       ├── prisma/ redis/ b2/ cdn/ tmdb/ crypto/
├── modules/
│   ├── <module>/
│   │   ├── domain/{entities,ports,rules}
│   │   ├── application/{dto,use-cases,services}
│   │   └── infrastructure/{adapters,controllers,gateways,jobs,listeners}, <module>.module.ts
│   └── ... mọi module cùng khung domain / application / infrastructure (hiến chương, mục VI)
└── tools/backfill/
test/                            # test đầu cuối và công cụ dựng dữ liệu
docker/compose.local.yml
prisma/schema/migrations/
```

**Structure Decision**: giữ cách chia module theo nghiệp vụ, và mọi module dùng chung một khung lớp. Trước đợt này 9 module viết phẳng, số còn lại đặt tên thư mục mỗi nơi một kiểu. Không gộp hay đổi tên module để lịch sử và phần trang web đang dùng không bị xáo trộn.

## Thứ tự và cổng kiểm tra

| Pha | Nội dung | Cổng |
|---|---|---|
| 1 | Container, script, migration, test đầu cuối nền | DB trống dựng được, test đầu cuối nền đạt trên mã cũ |
| 2 | Xóa mã chết, nâng thư viện, cấu hình có kiểm tra | 587 test cũ vẫn đạt sau khi trừ test của mã đã xóa |
| 3 | Phần dùng chung: lỗi có mã, `CurrentUser`, hạn mức | có test riêng |
| 4 đến 8 | US1 đến US5 | kịch bản trong spec đạt |
| 9 | Tách tệp lớn, `strict`, lint 0 | bốn cổng chất lượng đạt |
| 10 | README, đối chiếu B01 đến B41, rà soát cuối | mọi mục có bằng chứng |

## Complexity Tracking

| Ngoại lệ | Vì sao cần | Cách đơn giản hơn bị loại vì |
|---|---|---|
| Hai bộ giới hạn: theo IP trong RAM và theo tài khoản trên Redis | bộ IP chạy trên mọi request | đưa hết lên Redis làm mỗi API chậm thêm một lượt mạng |
| Giữ một số API trả 200 kèm `success: false` | trang web đang đọc dạng này | đổi mã HTTP làm hỏng client không nằm trong tầm kiểm soát |
