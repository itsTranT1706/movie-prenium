# Hợp đồng API thay đổi

Mọi đường dẫn có tiền tố `/api/v1`. Những gì không ghi ở đây giữ nguyên.

## Tải ảnh: `POST /images/upload`

Yêu cầu: `multipart/form-data` với `image` và `folder` (tùy chọn, mặc định `general`). Mọi tài khoản: `general`, `avatars`, `comments`, `chat`, `backdrops`. Chỉ quản trị viên: `banners`, `collections`, `notifications`, `reviews`.

| Mã HTTP | `code` | Khi nào |
|---|---|---|
| 200 | | `{ success: true, data: { url } }` như cũ |
| 400 | `UPLOAD_FOLDER_INVALID` | thư mục ngoài danh sách |
| 400 | `IMAGE_INVALID` | không phải ảnh hoặc ảnh hỏng |
| 403 | `UPLOAD_FOLDER_FORBIDDEN` | thư mục chỉ dành cho quản trị viên |
| 413 | | quá 10 MiB |
| 429 | `RATE_LIMITED` | quá hạn mức, kèm header `Retry-After` |

## Phim độc quyền

`GET /movies/:slug/exclusive`: không đổi.

`POST /movies/:slug/exclusive/:sourceId/playback`: `watermark` từ nay luôn là chuỗi 8 ký tự, kể cả nguồn `aes128`.

`POST /movies/:slug/exclusive/:sourceId/offline`: thêm trường.

```json
{
  "success": true,
  "data": {
    "url": "https://...",
    "urlExpiresAt": "2026-12-28T10:00:00.000Z",
    "protection": "aes128",
    "drm": null,
    "watermark": "K7QX2MNP",
    "offlineExpiresAt": "2027-01-04T10:00:00.000Z"
  }
}
```

## Watermark

`GET /users/me/watermark` (mới, cần hạng PRO hoặc quản trị viên): `{ success, data: { code } }`. App dùng mã này cho nguồn phim thường.

`GET /admin/exclusive/trace/:code` (mới, quản trị viên):

```json
{
  "success": true,
  "data": {
    "user": { "id": "...", "email": "...", "name": "...", "tier": "PRO" },
    "playbacks": [
      { "movieTitle": "...", "movieSlug": "...", "sourceId": "...", "kind": "offline", "ip": "...", "createdAt": "..." }
    ]
  }
}
```

Mã sai định dạng trả 400, không tìm thấy trả 404.

## Xem chung

REST: đối tượng phòng thêm `hasPassword: boolean` và `movie.slug` (thiếu khi phim không có trong cơ sở dữ liệu). `POST /watch-together/rooms` nhận `password` dài 4 đến 64 ký tự. `GET /watch-together/rooms/code/:publicCode` giới hạn 20 lần mỗi phút theo tài khoản.

Socket.IO, không gian tên `/watch-together`. Sự kiện `error` giữ `message` và `code` như cũ, thêm `reason`:

| `reason` | `code` | Ý nghĩa |
|---|---|---|
| `UNAUTHORIZED` | 401 | token hoặc phiên không hợp lệ |
| `SESSION_ENDED` | 401 | phiên bị thu hồi khi đang kết nối, máy chủ đóng kết nối ngay sau đó |
| `ROOM_NOT_FOUND` | 404 | không có phòng |
| `ROOM_ENDED` | 403 | phòng đã đóng |
| `ROOM_FULL` | 403 | phòng đầy |
| `ROOM_PASSWORD_REQUIRED` | 401 | phòng cần mật khẩu |
| `ROOM_PASSWORD_WRONG` | 401 | sai mật khẩu |
| `ROOM_PASSWORD_LOCKED` | 429 | thử quá nhiều lần |

## Tìm kiếm thông minh: `GET /movies/search/semantic`

| Mã HTTP | `code` | Khi nào |
|---|---|---|
| 200 | | như cũ |
| 400 | `SEARCH_QUERY_INVALID` | ngoài khoảng 2 đến 200 ký tự |
| 400 | `SEARCH_QUERY_REJECTED` | câu có dạng ra lệnh cho mô hình |
| 429 | `RATE_LIMITED` | quá 20 lần mỗi phút |
| 503 | `SEARCH_UNAVAILABLE` | dịch vụ vector lỗi |

Câu trống vẫn trả danh sách rỗng như cũ.

## Bình luận

| Việc | Thay đổi |
|---|---|
| Quá 5 bình luận mỗi phút | trả 429 kèm `Retry-After`, trước đây là 409 |
| `imageUrl` | chỉ nhận ảnh đã tải lên kho của mình, Giphy và Tenor. Khác đi trả 400 `IMAGE_NOT_ALLOWED` |
| `repliedToUserId` | được lưu nếu người đó có trong luồng, bỏ qua nếu không |
| `DELETE /comments/:id` | quản trị viên cũng xóa được |

## Lịch sử xem

`POST /watch-history/progress` trả 404 khi phim không tồn tại. Thời lượng tối đa 5 giờ.

## Phụ đề: `POST /subtitles/upload`

Nội dung phải là SRT hoặc WebVTT, UTF-8 hoặc UTF-16 có dấu đầu tệp. Khác đi trả 400 `SUBTITLE_INVALID`. Tên tệp do máy chủ đặt.

## Bài review

`GET /reviews/:slug` chỉ trả bài đã đăng. `movieData` không còn `streamUrl`.

## Skip-intro

Không tự bỏ phiếu cho đóng góp của mình. Tự duyệt khi số phiếu thuận hơn phiếu chống ít nhất 3.

## Giới hạn chung

Body JSON tối đa 1 MB. Trường không khai báo bị bỏ qua, trường sai kiểu hoặc quá dài trả 400. Lỗi 5xx ở bản chạy thật không kèm chi tiết.

## Đường dẫn bị gỡ

- `GET /streaming/:movieId`: phần thân chỉ là mã giả, luôn trả "Stream not available".
- `GET /sync/test-me`: endpoint thử nghiệm.
- `GET /`: câu chào mặc định của NestJS. `GET /health` (không có tiền tố) vẫn còn.

## Hạn mức theo tài khoản

Vượt hạn mức trả 429 `RATE_LIMITED` kèm `Retry-After`.

| Đường dẫn | Hạn mức |
|---|---|
| `POST /auth/login` | 10 lần sai trong 15 phút cho mỗi email |
| `PATCH /users/:id/password` | 5 lần trong 15 phút |
| `POST /images/upload` | 10 lần mỗi phút, 100 lần mỗi ngày |
| `GET /movies/search/semantic` | 20 lần mỗi phút |
| `POST /movies/:slug/exclusive/:sourceId/playback` và `/offline` | chung 30 lần mỗi phút |
| `POST /comments` và `/comments/:id/replies` | chung 5 lần mỗi phút |
| `GET /watch-together/rooms/code/:publicCode` | 20 lần mỗi phút |
| Mật khẩu phòng | 5 lần mỗi phút cho mỗi người, 30 lần sai trong 10 phút cho cả phòng |
| `POST /reports` | 10 lần trong 10 phút |
| `POST /skip-intro` | 20 lần trong 10 phút |
| `POST /search-history` | 30 lần mỗi phút |
| `POST /user-events` | 60 lần mỗi phút |
