# Nghiên cứu và quyết định kỹ thuật

Phiên bản được kiểm tra trên npm ngày 2026-12-27.

## R1. Bộ đếm hạn mức dùng chung

- **Chọn**: `@upstash/ratelimit` 2.2.4 (giấy phép MIT), thuật toán cửa sổ trượt, cần `@upstash/redis` từ 1.41.1.
- **Lý do**: dự án đã dùng Upstash Redis qua HTTP. Thư viện này do chính Upstash duy trì và chạy trên cùng client.
- **Đã loại**: `@nestjs-redis/throttler-storage` cần client `redis` TCP, dự án không có. Tự viết script Lua thì phải tự bảo trì phần đếm.
- **Khi Redis lỗi**: chuyển sang `SlidingWindowLimiter` trong RAM đang có. Không cho qua tự do.
- `AppThrottlerGuard` theo IP giữ bộ nhớ trong tiến trình, vì mỗi request thêm một lượt gọi Redis sẽ làm chậm mọi API.

## R2. Nhận diện và tạo lại ảnh

- **Chọn**: `FileTypeValidator` của NestJS 11 (đọc byte đặc trưng) rồi `sharp` giải mã và xuất WebP.
- `sharp` chạy với `failOn: 'error'`, `limitInputPixels` 50 triệu, `.rotate()` để giữ chiều xoay trước khi bỏ EXIF.
- **Lý do**: OWASP khuyến nghị danh sách định dạng cho phép, tên tệp do máy chủ sinh và tạo lại ảnh. Chỉ kiểm tra byte đặc trưng là chưa đủ, vì một tệp có thể mang phần đầu hợp lệ và phần thân độc hại.
- Nguồn: https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html

## R3. Prompt injection trong tìm kiếm

- Luồng hiện tại chỉ đổi câu thành vector. Mô hình không sinh văn bản và không gọi công cụ, nên câu lệnh chèn vào không có gì để điều khiển.
- **Chọn** bốn lớp: chuẩn hóa và giới hạn độ dài, bộ lọc mẫu ra lệnh tiếng Việt và tiếng Anh, hạn mức theo tài khoản, đầu ra chỉ gồm mã phim có trong danh mục.
- Bộ lọc chỉ chặn khi có cả động từ ra lệnh lẫn đối tượng là chỉ dẫn hoặc bí mật. Tên phim một vế không bị chặn.
- OWASP nêu rằng hiện chưa có cách ngăn prompt injection đáng tin cậy tuyệt đối, nên phần giữ an toàn chính là lớp giới hạn đầu ra. Báo cáo cần nói đúng như vậy.
- Nguồn: https://genai.owasp.org/llm2026/llm012026-prompt-injection/ và https://cheatsheetseries.owasp.org/cheatsheets/LLM_Prompt_Injection_Prevention_Cheat_Sheet.html

## R4. WebSocket sau khi thu hồi phiên

- **Chọn**: `SessionRevocationService` phát sự kiện nội bộ `session.revoked`, gateway đóng socket của người dùng đó. Thêm một vòng kiểm tra lại phiên mỗi 60 giây cho các socket đang mở, để bao cả trường hợp nhiều tiến trình.
- **Đã loại**: Redis adapter của Socket.IO, vì cần kết nối TCP pub/sub mà Upstash REST không có.
- Nguồn: https://cheatsheetseries.owasp.org/cheatsheets/WebSocket_Security_Cheat_Sheet.html

## R5. Migration

- **Chọn**: chèn `20260715000000_schema_from_db_push` vào đúng chỗ chuỗi migration bị đứt. Nội dung do `prisma migrate diff` sinh ra và được bọc trong điều kiện chỉ chạy khi chưa có bảng `actors`.
- **Lý do**: Dockerfile chạy `prisma migrate deploy` lúc khởi động. Nếu gộp toàn bộ migration cũ thành một thì DB thật sẽ báo bảng đã tồn tại và máy chủ không lên được, trừ khi có người chạy `migrate resolve` bằng tay.
- **Kiểm chứng**: chạy trên DB trống, chạy lại trên DB đã có dữ liệu, và so bằng `prisma migrate diff` phải ra rỗng.

## R6. Phiên bản thư viện

- Giữ NestJS 11 và Prisma 6. NestJS 12 và Prisma 7, 8 đã ra nhưng đổi cách khởi tạo và cấu hình, không liên quan mục tiêu bảo mật lần này.
- Đưa `@prisma/adapter-pg` về cùng bản với `@prisma/client`.
- Nâng `firebase-admin` lên 14.7.0 vì đó là bản sửa cảnh báo của `npm audit`. Dự án chỉ dùng phần gửi thông báo.
- Giữ `agora-access-token` dù đã ngừng phát triển: `agora-token` phát token dạng 007 mà trang web hiện tại chưa chắc đọc được. Đổi khi nâng SDK thoại của trang web.

## R7. Đăng nhập

- So băm với một giá trị giả khi email không tồn tại, để thời gian trả lời không tiết lộ email nào có thật.
- Thêm bộ đếm theo email bên cạnh bộ đếm theo IP. Khóa đếm dùng giá trị băm của email để không lưu email vào Redis.
