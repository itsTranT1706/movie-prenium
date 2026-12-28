# Đối chiếu lỗi và bằng chứng

Mỗi dòng có ít nhất một test tự động. `e2e` nghĩa là máy chủ thật, Postgres, Redis, Qdrant, MinIO thật trong Docker.

| Mã | Kết quả | Bằng chứng |
|---|---|---|
| B01 | hạn mức 10 lần mỗi phút, 100 lần mỗi ngày theo tài khoản | `test/upload.e2e-spec.ts` "limits each account on its own" |
| B02 | danh sách thư mục cố định theo vai trò | `test/upload.e2e-spec.ts` "refuses the folder ..." |
| B03 | ảnh hỏng trả 400 | `test/upload.e2e-spec.ts` "body is damaged" |
| B04 | tên tệp do máy chủ sinh, kiểm tra nội dung | `test/community.e2e-spec.ts` "under a name of ours", `subtitle-text.spec.ts` |
| B05 | bộ đếm chung trên Redis, theo tài khoản và theo phòng | `test/watch-together.e2e-spec.ts` "across servers", "many accounts guess" |
| B06 | mọi loại phòng có mật khẩu đều hỏi | `test/watch-together.e2e-spec.ts` "password of a PUBLIC room" |
| B07 | 20 lần tra mã mỗi phút | `test/watch-together.e2e-spec.ts` "slows down looking rooms up" |
| B08 | `crypto.randomInt`, `randomUUID` | `prisma-room.repository.ts` |
| B09 | đóng kết nối khi phiên kết thúc, kiểm tra lại mỗi 60 giây | `test/watch-together.e2e-spec.ts` "when the session ends" |
| B10 | chủ phòng và người cũ vào lại được | `test/watch-together.e2e-spec.ts` "back into a full room" |
| B11, B12 | watermark cho mọi nguồn, hạn 7 ngày cho bản tải | `test/exclusive.e2e-spec.ts` |
| B13 | tra mã ra tài khoản và lịch sử cấp | `test/exclusive.e2e-spec.ts` "leads an admin from a code" |
| B14 | bộ lọc câu, hạn mức, khóa trong header, lỗi không kèm chi tiết | `test/semantic-search.e2e-spec.ts`, `search-query.guard.spec.ts` |
| B15 | log không chứa email, token, mã phiên | `test/accounts.e2e-spec.ts` "writes no personal data" |
| B16 | DTO cho mọi body và query | `test/accounts.e2e-spec.ts` "refuses ...", ESLint cấm `any` |
| B17 | đọc đúng mã TMDB | `test/accounts.e2e-spec.ts` "TMDB id of a collection" |
| B18 | dựng được DB từ trống | `test/migrations.db.spec.ts`, đã chạy trong image Docker |
| B19 | không còn lệnh `KEYS` | `session.service.spec.ts` |
| B20, B21 | đã xóa | `test/route-policy.e2e-spec.ts` |
| B22 | `timingSafeEqual`, một chỗ duy nhất | `server-key.spec.ts` |
| B23 | so băm giả, đếm theo email | `login.use-case.spec.ts`, `test/accounts.e2e-spec.ts` |
| B24, B25, B26 | cùng phiên bản, một kết nối, Qdrant chạy trên Node 26 | `npm audit` 0 lỗ hổng, `test/semantic-search.e2e-spec.ts` |
| B27 | số lớp proxy là số | `setup.spec.ts` |
| B28, B29, B30 | đã sửa | `test/smoke.e2e-spec.ts`, `tmdb-api.client.spec.ts`, `test/editorial.e2e-spec.ts` |
| B31 | một dòng lỗi không kéo theo dòng khác | `test/watch-history.e2e-spec.ts` "saves everyone else" |
| B32 | phim bộ được xếp theo tên và mùa | `process-movie-for-collection.use-case.spec.ts` |
| B33, B34, B35 | nhắc đúng người, liên kết mở được, chỉ ảnh an toàn | `test/community.e2e-spec.ts` "comments", `comment-image.spec.ts` |
| B36 | có tác giả, giấu bản nháp, không lộ nguồn phát | `test/community.e2e-spec.ts` "the magazine" |
| B37 | một điểm cho mỗi mốc | `report-progress.use-case.ts`, `completion.spec.ts` |
| B38 | tính chênh lệch phiếu | `vote-skip-intro.use-case.spec.ts` |
| B39 | mỗi người một lần mỗi ngày cho một từ khóa | `save-search.use-case.spec.ts` |
| B40 | mã hóa ngay trong luồng, `GETDEL` | `pg-database-dumper.spec.ts`, `redis-leaderboards.db.spec.ts` |
| B41 | luồng đóng theo phiên | `notification.controller.ts` |

## Giới hạn phải nói rõ

- Bộ lọc câu tìm kiếm là lớp phụ. Lớp chính là kết quả luôn chỉ là phim có trong danh mục, không hiển thị chữ nào do mô hình viết ra.
- Mã watermark chỉ ra tài khoản đã nhận phim. Nó không ngăn việc quay lại màn hình bằng máy khác.
- Nguồn phim công khai (KKPhim) do bên thứ ba phát, máy chủ này không khóa được liên kết của họ. Chỉ phim "Đặc quyền" có liên kết ký và hết hạn.
