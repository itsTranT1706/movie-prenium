# Mô hình dữ liệu

## Thay đổi trong Postgres

Không đổi cột nào đang dùng.

| Migration | Nội dung |
|---|---|
| `20260715000000_schema_from_db_push` | Tạo mọi thứ từng được thêm bằng `prisma db push`. Không làm gì khi bảng `actors` đã có, tức là trên DB đang dùng. |
| `20261223000000_admin_analytics_settings` | `view_events` và `app_settings`, trước đây phải chạy tay. Bỏ qua khi đã có. |
| `20261228010000_playback_trace_index` | Chỉ mục `exclusive_playbacks (userId, createdAt desc)` nếu chỉ mục hiện có chưa phục vụ được truy vấn tra cứu. |

## Khóa trong Redis

| Khóa | Giá trị | Hạn |
|---|---|---|
| `session:<sessionId>` | tài khoản, vai trò, hạng | 1 giờ, gia hạn khi dùng (giữ nguyên) |
| `session:<sessionId>` của phiên cũ | `{ movedTo }` trỏ tới phiên mới | 5 phút sau khi làm mới token, để kết nối đang mở đi theo |
| `rl:upload:<userId>` | bộ đếm | 1 phút và 1 ngày |
| `rl:room-pw:<userId>:<roomId>` | bộ đếm 5 lần | 60 giây |
| `rl:room-pw-all:<roomId>` | bộ đếm 30 lần sai | 10 phút |
| `rl:room-code:<userId>` | bộ đếm 20 lần | 60 giây |
| `rl:search:<userId>` | bộ đếm 20 lần | 60 giây |
| `rl:login:<băm email>` | bộ đếm 10 lần sai | 15 phút |

## Thư mục ảnh

| Tên | Ai được ghi |
|---|---|
| `general`, `avatars`, `comments`, `chat`, `backdrops` | mọi tài khoản đã đăng nhập |
| `banners`, `reviews`, `collections` | quản trị viên |

Không có khóa riêng liệt kê phiên của một tài khoản: mã phiên đọc từ các dòng `refresh_tokens` của tài khoản đó.
