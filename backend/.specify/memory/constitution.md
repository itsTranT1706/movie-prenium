# Hiến chương backend Phê Phim

## Nguyên tắc

### I. Máy chủ quyết định quyền
Danh tính chỉ lấy từ JWT đã xác minh và phiên Redis. Không tin `userId`, vai trò, giá trị thời gian hay loại tệp do client gửi. Khi không kiểm tra được phiên thì từ chối.

### II. Dữ liệu vào phải có kiểu và có giới hạn
Mọi body, query và sự kiện WebSocket đi qua DTO có `class-validator`, có độ dài và khoảng giá trị tối đa. Không dùng `any` cho dữ liệu từ ngoài vào.

### III. Test trước với hành vi bảo mật (bắt buộc)
Mỗi quy tắc bảo mật có test thất bại trước khi có mã. Test phải kiểm tra trường hợp bị từ chối, không chỉ trường hợp thành công. Test cần cơ sở dữ liệu chạy trên container dùng một lần, không bao giờ dùng `.env` thật.

### IV. Giữ hợp đồng API
Trang web và app đang chạy dùng chung API này. Đường dẫn, dạng `{ success, data }` và mã lỗi hiện có không đổi. Chỉ được thêm trường, thêm đường dẫn mới, hoặc siết điều kiện đầu vào đã ghi trong `contracts/`.

### V. Đơn giản trước
Trong khung lớp của nguyên tắc VI, không thêm lớp trừu tượng nào khác khi chỉ có một cách dùng. Mã không ai gọi thì xóa, git giữ lịch sử. Dùng thư viện có sẵn trước khi tự viết.

### VI. Một kiến trúc chung
Mọi module trong `src/modules` có cùng một khung lớp, không có ngoại lệ "module nhỏ nên để phẳng":

```text
<module>/
├── domain/          # entities/, ports/, rules/ : kiểu dữ liệu, giao diện, quy tắc nghiệp vụ thuần
├── application/     # dto/, use-cases/, services/ : mỗi hành động một use case, chỉ gọi port
└── infrastructure/  # adapters/, controllers/, gateways/, jobs/, listeners/ và <module>.module.ts
```

- `domain` không import `application`, `infrastructure`, NestJS, Prisma hay SDK nào.
- `application` không import `infrastructure`, Prisma, Redis hay SDK nào. Cần gì từ ngoài thì khai báo port.
- Module khác chỉ dùng `domain`, `application` và lớp `*.module.ts` của một module, không chạm vào adapter của nó.
- ESLint chặn import sai chiều, `test/architecture.spec.ts` chặn thư mục sai chỗ.

### VII. Không lộ thông tin
Log không chứa email, token, mã phiên, đường dẫn có chữ ký hay nội dung body. Lỗi 5xx trả cho client không kèm chi tiết nội bộ.

## Ràng buộc kỹ thuật
- NestJS 11, Prisma 6, TypeScript `strict`. Không nâng phiên bản lớn của khung trong đợt refactor này.
- Một tệp nguồn không quá 400 dòng. Controller chỉ đọc dữ liệu vào, gọi use case và định dạng đầu ra.

## Cổng chất lượng
Một nhóm việc chỉ xong khi cả bốn lệnh cùng đạt: `npm run typecheck`, `npm run lint`, `npm test`, `npm run test:db`.

## Quản trị
Hiến chương được ưu tiên hơn thói quen cũ trong mã. Ngoại lệ phải ghi lý do trong mục Complexity Tracking của plan.

**Version**: 1.1.0 | **Ratified**: 2026-12-27 | **Last Amended**: 2026-12-27
