-- Seed Top Banners with Popular Movies
-- Run this SQL in Supabase SQL Editor

-- Clear existing banners
DELETE FROM top_banners;

-- Insert 6 popular movies as top banners
INSERT INTO top_banners (id, "externalId", title, "originalTitle", "mediaType", description, "posterUrl", "backdropUrl", "logoUrl", "trailerUrl", "releaseDate", duration, rating, genres, "order", "isActive", "createdAt", "updatedAt")
VALUES
-- 1. Dune: Part Two
(gen_random_uuid(), '693134', 'Dune: Part Two', 'Dune: Part Two', 'MOVIE', 
'Paul Atreides cùng Chani và người Fremen bắt đầu hành trình trả thù những kẻ đã hủy diệt gia đình anh.', 
'https://image.tmdb.org/t/p/w500/8b8R8l88Qje9dn9OE8PY05Nxl1X.jpg',
'https://image.tmdb.org/t/p/original/xOMo8BRK7PfcJv9JCnx7s5hj0PX.jpg',
NULL, NULL, '2024-02-27', 166, 8.3, ARRAY['Khoa Học Viễn Tưởng', 'Phiêu Lưu'], 1, true, NOW(), NOW()),

-- 2. Oppenheimer
(gen_random_uuid(), '872585', 'Oppenheimer', 'Oppenheimer', 'MOVIE',
'Câu chuyện về J. Robert Oppenheimer và vai trò của ông trong việc phát triển bom nguyên tử.',
'https://image.tmdb.org/t/p/w500/8Gxv8gSFCU0XGDykEGv7zR1n2ua.jpg',
'https://image.tmdb.org/t/p/original/fm6KqXpk3M2HVveHwCrBSSBaO0V.jpg',
NULL, NULL, '2023-07-19', 181, 8.4, ARRAY['Chính Kịch', 'Lịch Sử'], 2, true, NOW(), NOW()),

-- 3. The Batman
(gen_random_uuid(), '414906', 'The Batman', 'The Batman', 'MOVIE',
'Khi một kẻ giết người tàn bạo nhắm vào giới thượng lưu Gotham, Batman buộc phải điều tra.',
'https://image.tmdb.org/t/p/w500/74xTEgt7R36Fvez7fgEODDrB8Ck.jpg',
'https://image.tmdb.org/t/p/original/b0PlSFdDwbyK0cf5RxwDpaOJQvQ.jpg',
NULL, NULL, '2022-03-01', 176, 7.8, ARRAY['Tội Phạm', 'Bí Ẩn', 'Hành Động'], 3, true, NOW(), NOW()),

-- 4. Spider-Man: No Way Home
(gen_random_uuid(), '634649', 'Spider-Man: No Way Home', 'Spider-Man: No Way Home', 'MOVIE',
'Peter Parker cần sự giúp đỡ từ Doctor Strange khi danh tính của anh bị tiết lộ.',
'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg',
'https://image.tmdb.org/t/p/original/14QbnygCuTO0vl7CAFmPf1fgZfV.jpg',
NULL, NULL, '2021-12-15', 148, 8.0, ARRAY['Hành Động', 'Phiêu Lưu', 'Khoa Học Viễn Tưởng'], 4, true, NOW(), NOW()),

-- 5. Avatar: The Way of Water
(gen_random_uuid(), '76600', 'Avatar: The Way of Water', 'Avatar: The Way of Water', 'MOVIE',
'Jake Sully và gia đình phải rời bỏ nhà cửa và khám phá các vùng đất mới của Pandora.',
'https://image.tmdb.org/t/p/w500/t6HIqrRAclMCA60NsSmeqe9RmNV.jpg',
'https://image.tmdb.org/t/p/original/s16H6tpK2utvwDtzZ8Qy4qm5Emw.jpg',
NULL, NULL, '2022-12-14', 192, 7.7, ARRAY['Khoa Học Viễn Tưởng', 'Phiêu Lưu', 'Hành Động'], 5, true, NOW(), NOW()),

-- 6. Top Gun: Maverick
(gen_random_uuid(), '361743', 'Top Gun: Maverick', 'Top Gun: Maverick', 'MOVIE',
'Sau hơn 30 năm phục vụ, Pete Mitchell vẫn là một trong những phi công thử nghiệm hàng đầu.',
'https://image.tmdb.org/t/p/w500/62HCnUTziyWcpDaBO2i1DX17ljH.jpg',
'https://image.tmdb.org/t/p/original/AaV1YIdWKhxX5RVJxzXy2otziPe.jpg',
NULL, NULL, '2022-05-24', 131, 8.3, ARRAY['Hành Động', 'Chính Kịch'], 6, true, NOW(), NOW());

-- Verify insertion
SELECT id, title, "order", "isActive" FROM top_banners ORDER BY "order";
