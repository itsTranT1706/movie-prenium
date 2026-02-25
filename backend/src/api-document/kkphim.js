// Tổng hợp danh sách phim có thể sử dụng: phim-bo, phim-le, tv-shows, hoat-hinh, phim-chieu-rap, ....
// GET https://phimapi.com/v1/api/danh-sach/{type_list}?page={page}&sort_field={sort_field}&sort_type={sort_type}&sort_lang={sort_lang}&category={category}&country={country}&year={year}&limit={limit}
// Ví dụ: GET https://phimapi.com/v1/api/danh-sach/phim-bo?page=1&sort_field=_id&sort_type=asc&sort_lang=long-tieng&category=hanh-dong&country=trung-quoc&year=2024&limit=10

// Thông số kỹ thuật:
// - type_list = phim-bo, phim-le, tv-shows, hoat-hinh, phim-vietsub, phim-thuyet-minh, phim-long-tieng
// - page = Số trang cần truy xuất, sử dụng [totalPages] để biết tổng trang khả dụng.
// - sort_field = modified.time > tính theo thời gian cập nhật, _id > lấy theo ID của phim, year > lấy theo số năm phát hành của phim.
// - sort_type = desc hoặc asc.
// - sort_lang = vietsub > phim có Vietsub, thuyet-minh > phim có Thuyết Minh, long-tieng > phim có Lồng Tiếng.
// - category = Thể loại phim cần lấy, sử dụng API phimapi.com/the-loai để lấy chi tiết slug.
// - country = Quốc gia phim cần lấy, sử dụng API phimapi.com/quoc-gia để lấy chi tiết slug.
// - year = Năm phát hành của phim (1970 - hiện tại).
// - limit = Giới hạn kết quả (tối đa 64).


// Phim mới cập nhật
// example: https://phimapi.com/danh-sach/phim-moi-cap-nhat-v3?page=1
// response:
{
"status": true,
"msg": "done",
"items": [
{
"tmdb": {
"type": "tv",
"id": "139798",
"season": 5,
"vote_average": 7.6,
"vote_count": 80
},
"imdb": {
"id": null
},
"modified": {
"time": "2026-01-20T23:51:32.000Z"
},
"_id": "cfda2dd6e273afdd8bb4a8bd6c49da94",
"name": "Địa Ngục Độc Thân (Phần 5)",
"slug": "dia-nguc-doc-than-phan-5",
"origin_name": "Single's Inferno (Season 5)",
"type": "tvshows",
"poster_url": "https://phimimg.com/upload/vod/20260120-1/58166ddd12293c253590fa7250eac046.jpg",
"thumb_url": "https://phimimg.com/upload/vod/20260120-1/722c1e8ecdabbd64cdef432e33230326.jpg",
"sub_docquyen": false,
"time": "60 phút/tập",
"episode_current": "Tập 4",
"quality": "FHD",
"lang": "Vietsub",
"year": 2026,
"category": [
{
"id": "37a7b38b6184a5ebd3c43015aa20709d",
"name": "Chính Kịch",
"slug": "chinh-kich"
},
{
"id": "ba6fd52e5a3aca80eaaf1a3b50a182db",
"name": "Hài Hước",
"slug": "hai-huoc"
},
{
"id": "bb2b4b030608ca5984c8dd0770f5b40b",
"name": "Tình Cảm",
"slug": "tinh-cam"
},
{
"id": "a7b065b92ad356387ef2e075dee66529",
"name": "Tâm Lý",
"slug": "tam-ly"
}
],
"country": [
{
"id": "05de95be5fc404da9680bbb3dd8262e6",
"name": "Hàn Quốc",
"slug": "han-quoc"
}
]
},
{
"tmdb": {
"type": "tv",
"id": "234776",
"season": 2,
"vote_average": 7.6,
"vote_count": 14
},
"imdb": {
"id": null
},
"modified": {
"time": "2026-01-20T17:39:18.000Z"
},
"_id": "3bb7e223dd6fe07da16874517cf3fa54",
"name": "Ao no Miburo (Phần 2)",
"slug": "ao-no-miburo-phan-2",
"origin_name": "Blue Miburo (Season 2)",
"type": "hoathinh",
"poster_url": "https://phimimg.com/upload/vod/20251223-1/f7807e71d414227b43d57cdf1a5fe679.jpg",
"thumb_url": "https://phimimg.com/upload/vod/20251223-1/f08247a88309e8566077f19389d474a5.jpg",
"sub_docquyen": false,
"time": "23 phút/tập",
"episode_current": "Tập 4",
"quality": "FHD",
"lang": "Vietsub",
"year": 2025,
"category": [
{
"id": "9822be111d2ccc29c7172c78b8af8ff5",
"name": "Hành Động",
"slug": "hanh-dong"
},
{
"id": "66c78b23908113d478d8d85390a244b4",
"name": "Phiêu Lưu",
"slug": "phieu-luu"
},
{
"id": "37a7b38b6184a5ebd3c43015aa20709d",
"name": "Chính Kịch",
"slug": "chinh-kich"
},
{
"id": "a7b065b92ad356387ef2e075dee66529",
"name": "Tâm Lý",
"slug": "tam-ly"
}
],
"country": [
{
"id": "d4097fbffa8f7149a61281437171eb83",
"name": "Nhật Bản",
"slug": "nhat-ban"
}
]
}
],
"pagination": {
"totalItems": 26072,
"totalItemsPerPage": 24,
"currentPage": 1,
"totalPages": 1087,
"updateToday": 6
}
}


// Thông tin Phim & Danh sách tập phim
// GET https://phimapi.com/phim/{slug}
// example: https://phimapi.com/phim/ngoi-truong-xac-song
// response:
{
"status": true,
"msg": "done",
"movie": {
"tmdb": {
"type": "tv",
"id": "99966",
"season": 2,
"vote_average": 8.287,
"vote_count": 4010
},
"imdb": {
"id": null
},
"created": {
"time": "2024-05-24T02:45:20.000Z"
},
"modified": {
"time": "2025-03-25T17:16:13.000Z"
},
"_id": "15341840eedadf2f53ad8571ac6078a2",
"name": "Ngôi Trường Xác Sống",
"slug": "ngoi-truong-xac-song",
"origin_name": "All of Us Are Dead",
"content": "Một trường cấp ba trở thành điểm bùng phát virus thây ma. Các học sinh mắc kẹt phải nỗ lực thoát ra – hoặc biến thành một trong những người nhiễm bệnh hung tợn.",
"type": "series",
"status": "completed",
"poster_url": "https://phimimg.com/upload/vod/20250325-1/6db202d6161c123d96b0180c2da9b1e5.jpg",
"thumb_url": "https://phimimg.com/upload/vod/20250325-1/6985255433cba78af7f28fe63c5126c9.jpg",
"is_copyright": false,
"sub_docquyen": false,
"chieurap": false,
"trailer_url": "https://www.youtube.com/watch?v=IN5TD4VRcSM",
"time": "65 phút/tập",
"episode_current": "Hoàn Tất (12/12)",
"episode_total": "12",
"quality": "FHD",
"lang": "Vietsub + Lồng Tiếng",
"notify": "",
"showtimes": "",
"year": 2022,
"view": 1,
"actor": [
"Park Ji-hu",
"Yoon Chan-young",
"Cho Yi-hyun",
"Lomon",
"Yoo In-soo",
"Lee You-mi",
"Kim Byung-chul",
"Lee Kyoo-hyung",
"Jeon Bae-soo"
],
"director": [
"Đang cập nhật"
],
"category": [
{
"id": "9822be111d2ccc29c7172c78b8af8ff5",
"name": "Hành Động",
"slug": "hanh-dong"
},
{
"id": "66c78b23908113d478d8d85390a244b4",
"name": "Phiêu Lưu",
"slug": "phieu-luu"
},
{
"id": "37a7b38b6184a5ebd3c43015aa20709d",
"name": "Chính Kịch",
"slug": "chinh-kich"
},
{
"id": "0bcf4077916678de9b48c89221fcf8ae",
"name": "Khoa Học",
"slug": "khoa-hoc"
},
{
"id": "68564911f00849030f9c9c144ea1b931",
"name": "Viễn Tưởng",
"slug": "vien-tuong"
}
],
"country": [
{
"id": "05de95be5fc404da9680bbb3dd8262e6",
"name": "Hàn Quốc",
"slug": "han-quoc"
}
]
},
"episodes": [
{
"server_name": "#Hà Nội (Vietsub)",
"server_data": [
{
"name": "Tập 01",
"slug": "tap-01",
"filename": "Ngôi Trường Xác Sống - All of Us Are Dead - 2022 - 1080p - Vietsub - Tập 01",
"link_embed": "https://player.phimapi.com/player/?url=https://s4.phim1280.tv/20250325/15U0OSx5/index.m3u8",
"link_m3u8": "https://s4.phim1280.tv/20250325/15U0OSx5/index.m3u8"
},
{
"name": "Tập 02",
"slug": "tap-02",
"filename": "Ngôi Trường Xác Sống - All of Us Are Dead - 2022 - 1080p - Vietsub - Tập 02",
"link_embed": "https://player.phimapi.com/player/?url=https://s4.phim1280.tv/20250325/L13mtaK3/index.m3u8",
"link_m3u8": "https://s4.phim1280.tv/20250325/L13mtaK3/index.m3u8"
},
{
"name": "Tập 03",
"slug": "tap-03",
"filename": "Ngôi Trường Xác Sống - All of Us Are Dead - 2022 - 1080p - Vietsub - Tập 03",
"link_embed": "https://player.phimapi.com/player/?url=https://s4.phim1280.tv/20250325/xqyp5Z1I/index.m3u8",
"link_m3u8": "https://s4.phim1280.tv/20250325/xqyp5Z1I/index.m3u8"
},
{
"name": "Tập 04",
"slug": "tap-04",
"filename": "Ngôi Trường Xác Sống - All of Us Are Dead - 2022 - 1080p - Vietsub - Tập 04",
"link_embed": "https://player.phimapi.com/player/?url=https://s4.phim1280.tv/20250325/urYLPIR6/index.m3u8",
"link_m3u8": "https://s4.phim1280.tv/20250325/urYLPIR6/index.m3u8"
},
{
"name": "Tập 05",
"slug": "tap-05",
"filename": "Ngôi Trường Xác Sống - All of Us Are Dead - 2022 - 1080p - Vietsub - Tập 05",
"link_embed": "https://player.phimapi.com/player/?url=https://s4.phim1280.tv/20250325/PzPUQ6vI/index.m3u8",
"link_m3u8": "https://s4.phim1280.tv/20250325/PzPUQ6vI/index.m3u8"
},
{
"name": "Tập 06",
"slug": "tap-06",
"filename": "Ngôi Trường Xác Sống - All of Us Are Dead - 2022 - 1080p - Vietsub - Tập 06",
"link_embed": "https://player.phimapi.com/player/?url=https://s4.phim1280.tv/20250325/BqradtcC/index.m3u8",
"link_m3u8": "https://s4.phim1280.tv/20250325/BqradtcC/index.m3u8"
},
{
"name": "Tập 07",
"slug": "tap-07",
"filename": "Ngôi Trường Xác Sống - All of Us Are Dead - 2022 - 1080p - Vietsub - Tập 07",
"link_embed": "https://player.phimapi.com/player/?url=https://s4.phim1280.tv/20250325/NOt6t0Kl/index.m3u8",
"link_m3u8": "https://s4.phim1280.tv/20250325/NOt6t0Kl/index.m3u8"
},
{
"name": "Tập 08",
"slug": "tap-08",
"filename": "Ngôi Trường Xác Sống - All of Us Are Dead - 2022 - 1080p - Vietsub - Tập 08",
"link_embed": "https://player.phimapi.com/player/?url=https://s4.phim1280.tv/20250325/7lkLmHTd/index.m3u8",
"link_m3u8": "https://s4.phim1280.tv/20250325/7lkLmHTd/index.m3u8"
},
{
"name": "Tập 09",
"slug": "tap-09",
"filename": "Ngôi Trường Xác Sống - All of Us Are Dead - 2022 - 1080p - Vietsub - Tập 09",
"link_embed": "https://player.phimapi.com/player/?url=https://s4.phim1280.tv/20250325/CX7skR5r/index.m3u8",
"link_m3u8": "https://s4.phim1280.tv/20250325/CX7skR5r/index.m3u8"
},
{
"name": "Tập 10",
"slug": "tap-10",
"filename": "Ngôi Trường Xác Sống - All of Us Are Dead - 2022 - 1080p - Vietsub - Tập 10",
"link_embed": "https://player.phimapi.com/player/?url=https://s4.phim1280.tv/20250325/BceIVv5Y/index.m3u8",
"link_m3u8": "https://s4.phim1280.tv/20250325/BceIVv5Y/index.m3u8"
},
{
"name": "Tập 11",
"slug": "tap-11",
"filename": "Ngôi Trường Xác Sống - All of Us Are Dead - 2022 - 1080p - Vietsub - Tập 11",
"link_embed": "https://player.phimapi.com/player/?url=https://s4.phim1280.tv/20250325/maF3oplG/index.m3u8",
"link_m3u8": "https://s4.phim1280.tv/20250325/maF3oplG/index.m3u8"
},
{
"name": "Tập 12",
"slug": "tap-12",
"filename": "Ngôi Trường Xác Sống - All of Us Are Dead - 2022 - 1080p - Vietsub - Tập 12",
"link_embed": "https://player.phimapi.com/player/?url=https://s4.phim1280.tv/20250325/YbkatJrM/index.m3u8",
"link_m3u8": "https://s4.phim1280.tv/20250325/YbkatJrM/index.m3u8"
}
]
},
{
"server_name": "#Hà Nội (Lồng Tiếng)",
"server_data": [
{
"name": "Tập 01",
"slug": "tap-01",
"filename": "Ngôi Trường Xác Sống - All of Us Are Dead - 2022 - 1080p - Lồng Tiếng - Tập 01",
"link_embed": "https://player.phimapi.com/player/?url=https://s4.phim1280.tv/20250325/JpYZg7Jp/index.m3u8",
"link_m3u8": "https://s4.phim1280.tv/20250325/JpYZg7Jp/index.m3u8"
},
{
"name": "Tập 02",
"slug": "tap-02",
"filename": "Ngôi Trường Xác Sống - All of Us Are Dead - 2022 - 1080p - Lồng Tiếng - Tập 02",
"link_embed": "https://player.phimapi.com/player/?url=https://s4.phim1280.tv/20250325/1dVXUeaC/index.m3u8",
"link_m3u8": "https://s4.phim1280.tv/20250325/1dVXUeaC/index.m3u8"
},
{
"name": "Tập 03",
"slug": "tap-03",
"filename": "Ngôi Trường Xác Sống - All of Us Are Dead - 2022 - 1080p - Lồng Tiếng - Tập 03",
"link_embed": "https://player.phimapi.com/player/?url=https://s4.phim1280.tv/20250325/RI9PdPPK/index.m3u8",
"link_m3u8": "https://s4.phim1280.tv/20250325/RI9PdPPK/index.m3u8"
},
{
"name": "Tập 04",
"slug": "tap-04",
"filename": "Ngôi Trường Xác Sống - All of Us Are Dead - 2022 - 1080p - Lồng Tiếng - Tập 04",
"link_embed": "https://player.phimapi.com/player/?url=https://s4.phim1280.tv/20250325/8uxFiwTD/index.m3u8",
"link_m3u8": "https://s4.phim1280.tv/20250325/8uxFiwTD/index.m3u8"
},
{
"name": "Tập 05",
"slug": "tap-05",
"filename": "Ngôi Trường Xác Sống - All of Us Are Dead - 2022 - 1080p - Lồng Tiếng - Tập 05",
"link_embed": "https://player.phimapi.com/player/?url=https://s4.phim1280.tv/20250325/ZIgjYXZN/index.m3u8",
"link_m3u8": "https://s4.phim1280.tv/20250325/ZIgjYXZN/index.m3u8"
},
{
"name": "Tập 06",
"slug": "tap-06",
"filename": "Ngôi Trường Xác Sống - All of Us Are Dead - 2022 - 1080p - Lồng Tiếng - Tập 06",
"link_embed": "https://player.phimapi.com/player/?url=https://s4.phim1280.tv/20250325/KgGB3Yva/index.m3u8",
"link_m3u8": "https://s4.phim1280.tv/20250325/KgGB3Yva/index.m3u8"
},
{
"name": "Tập 07",
"slug": "tap-07",
"filename": "Ngôi Trường Xác Sống - All of Us Are Dead - 2022 - 1080p - Lồng Tiếng - Tập 07",
"link_embed": "https://player.phimapi.com/player/?url=https://s4.phim1280.tv/20250325/ZnlWLvub/index.m3u8",
"link_m3u8": "https://s4.phim1280.tv/20250325/ZnlWLvub/index.m3u8"
},
{
"name": "Tập 08",
"slug": "tap-08",
"filename": "Ngôi Trường Xác Sống - All of Us Are Dead - 2022 - 1080p - Lồng Tiếng - Tập 08",
"link_embed": "https://player.phimapi.com/player/?url=https://s4.phim1280.tv/20250325/3mBOdB1h/index.m3u8",
"link_m3u8": "https://s4.phim1280.tv/20250325/3mBOdB1h/index.m3u8"
},
{
"name": "Tập 09",
"slug": "tap-09",
"filename": "Ngôi Trường Xác Sống - All of Us Are Dead - 2022 - 1080p - Lồng Tiếng - Tập 09",
"link_embed": "https://player.phimapi.com/player/?url=https://s4.phim1280.tv/20250325/fBrzVXfH/index.m3u8",
"link_m3u8": "https://s4.phim1280.tv/20250325/fBrzVXfH/index.m3u8"
},
{
"name": "Tập 10",
"slug": "tap-10",
"filename": "Ngôi Trường Xác Sống - All of Us Are Dead - 2022 - 1080p - Lồng Tiếng - Tập 10",
"link_embed": "https://player.phimapi.com/player/?url=https://s4.phim1280.tv/20250325/faYd8qAt/index.m3u8",
"link_m3u8": "https://s4.phim1280.tv/20250325/faYd8qAt/index.m3u8"
},
{
"name": "Tập 11",
"slug": "tap-11",
"filename": "Ngôi Trường Xác Sống - All of Us Are Dead - 2022 - 1080p - Lồng Tiếng - Tập 11",
"link_embed": "https://player.phimapi.com/player/?url=https://s4.phim1280.tv/20250325/xLFFPtQq/index.m3u8",
"link_m3u8": "https://s4.phim1280.tv/20250325/xLFFPtQq/index.m3u8"
},
{
"name": "Tập 12",
"slug": "tap-12",
"filename": "Ngôi Trường Xác Sống - All of Us Are Dead - 2022 - 1080p - Lồng Tiếng - Tập 12",
"link_embed": "https://player.phimapi.com/player/?url=https://s4.phim1280.tv/20250325/RgQ9zXvf/index.m3u8",
"link_m3u8": "https://s4.phim1280.tv/20250325/RgQ9zXvf/index.m3u8"
}
]
}
]
}

// Thông tin dựa theo TMDB ID 
// GET https://phimapi.com/tmdb/{type}/{id}  //- Mục này chỉ dành cho những phim mà KKPhim có hỗ trợ TMDB ID.
// example: https://phimapi.com/tmdb/tv/280945
// return: 
{
"status": true,
"msg": "done",
"movie": {
"tmdb": {
"type": "tv",
"id": "280945",
"season": 1,
"vote_average": 0,
"vote_count": 0
},
"imdb": {
"id": null
},
"created": {
"time": "2025-08-23T22:49:39.000Z"
},
"modified": {
"time": "2025-10-02T08:49:17.000Z"
},
"_id": "37db198a94d1b7770f36244f1fda20ca",
"name": "Ngự Trù Của Bạo Chúa",
"slug": "ngu-tru-cua-bao-chua",
"origin_name": "Bon Appétit, Your Majesty",
"content": "Xuyên không về thời Joseon, đầu bếp tài năng nọ gặp vị quân chủ bạo chúa. Các món ăn hiện đại của cô chinh phục khẩu vị của ngài, song thử thách chốn hoàng cung cũng đang chờ đợi.",
"type": "series",
"status": "completed",
"poster_url": "https://phimimg.com/upload/vod/20250823-1/6cecd0755934def609b834127974dab8.jpg",
"thumb_url": "https://phimimg.com/upload/vod/20250823-1/a3e5e347cfb12b8b836670069dd5b777.jpg",
"is_copyright": false,
"sub_docquyen": false,
"chieurap": false,
"trailer_url": "https://www.youtube.com/watch?v=rkB623sLOiM",
"time": "80 phút/tập",
"episode_current": "Hoàn Tất (12/12)",
"episode_total": "12",
"quality": "FHD",
"lang": "Vietsub + Thuyết Minh",
"notify": "",
"showtimes": "",
"year": 2025,
"view": 0,
"actor": [
"Yoona",
"Lee Chae-min",
"Kang Hanna",
"Choi Gwi-hwa",
"Oh Eui-sik",
"Seo Yi-sook",
"Park Young-woon",
"Yoon Seo-ah",
"Lee Joo-Ahn",
"Kim Hyeon-mok",
"Kim Kwang-kyu",
"Jeong Gyu-su",
"Jang Kwang",
"Park Jun-myun",
"Shin Eun-jung",
"Nam Kyung-eup",
"Son Jong-hak",
"Cho Seung-yeon",
"Jo Young-"
],
"director": [
"Chang Tae You",
"fGRD"
],
"category": [
{
"id": "68564911f00849030f9c9c144ea1b931",
"name": "Viễn Tưởng",
"slug": "vien-tuong"
},
{
"id": "37a7b38b6184a5ebd3c43015aa20709d",
"name": "Chính Kịch",
"slug": "chinh-kich"
},
{
"id": "bb2b4b030608ca5984c8dd0770f5b40b",
"name": "Tình Cảm",
"slug": "tinh-cam"
},
{
"id": "a7b065b92ad356387ef2e075dee66529",
"name": "Tâm Lý",
"slug": "tam-ly"
},
{
"id": "ba6fd52e5a3aca80eaaf1a3b50a182db",
"name": "Hài Hước",
"slug": "hai-huoc"
}
],
"country": [
{
"id": "05de95be5fc404da9680bbb3dd8262e6",
"name": "Hàn Quốc",
"slug": "han-quoc"
}
]
},
"episodes": [
{
"server_name": "#Hà Nội (Vietsub)",
"server_data": [
{
"name": "Tập 01",
"slug": "tap-01",
"filename": "Ngự Trù Của Bạo Chúa - Bon Appétit, Your Majesty - 2025 - 1080p - Vietsub - Tập 01",
"link_embed": "https://player.phimapi.com/player/?url=https://s6.kkphimplayer6.com/20250823/gc18wyoF/index.m3u8",
"link_m3u8": "https://s6.kkphimplayer6.com/20250823/gc18wyoF/index.m3u8"
},
{
"name": "Tập 02",
"slug": "tap-02",
"filename": "Ngự Trù Của Bạo Chúa - Bon Appétit, Your Majesty - 2025 - 1080p - Vietsub - Tập 02",
"link_embed": "https://player.phimapi.com/player/?url=https://s6.kkphimplayer6.com/20250824/jWtiLxeh/index.m3u8",
"link_m3u8": "https://s6.kkphimplayer6.com/20250824/jWtiLxeh/index.m3u8"
},
{
"name": "Tập 03",
"slug": "tap-03",
"filename": "Ngự Trù Của Bạo Chúa - Bon Appétit, Your Majesty - 2025 - 1080p - Vietsub - Tập 03",
"link_embed": "https://player.phimapi.com/player/?url=https://s6.kkphimplayer6.com/20250831/V4dImyGY/index.m3u8",
"link_m3u8": "https://s6.kkphimplayer6.com/20250831/V4dImyGY/index.m3u8"
},
{
"name": "Tập 04",
"slug": "tap-04",
"filename": "Ngự Trù Của Bạo Chúa - Bon Appétit, Your Majesty - 2025 - 1080p - Vietsub - Tập 04",
"link_embed": "https://player.phimapi.com/player/?url=https://s6.kkphimplayer6.com/20250831/IFEl4OHS/index.m3u8",
"link_m3u8": "https://s6.kkphimplayer6.com/20250831/IFEl4OHS/index.m3u8"
},
{
"name": "Tập 05",
"slug": "tap-05",
"filename": "Ngự Trù Của Bạo Chúa - Bon Appétit, Your Majesty - 2025 - 1080p - Vietsub - Tập 05",
"link_embed": "https://player.phimapi.com/player/?url=https://s6.kkphimplayer6.com/20250906/FhDb6PgZ/index.m3u8",
"link_m3u8": "https://s6.kkphimplayer6.com/20250906/FhDb6PgZ/index.m3u8"
},
{
"name": "Tập 06",
"slug": "tap-06",
"filename": "Ngự Trù Của Bạo Chúa - Bon Appétit, Your Majesty - 2025 - 1080p - Vietsub - Tập 06",
"link_embed": "https://player.phimapi.com/player/?url=https://s6.kkphimplayer6.com/20250908/DJOKwfdr/index.m3u8",
"link_m3u8": "https://s6.kkphimplayer6.com/20250908/DJOKwfdr/index.m3u8"
},
{
"name": "Tập 07",
"slug": "tap-07",
"filename": "Ngự Trù Của Bạo Chúa - Bon Appétit, Your Majesty - 2025 - 1080p - Vietsub - Tập 07",
"link_embed": "https://player.phimapi.com/player/?url=https://s6.kkphimplayer6.com/20250913/wxtPasml/index.m3u8",
"link_m3u8": "https://s6.kkphimplayer6.com/20250913/wxtPasml/index.m3u8"
},
{
"name": "Tập 08",
"slug": "tap-08",
"filename": "Ngự Trù Của Bạo Chúa - Bon Appétit, Your Majesty - 2025 - 1080p - Vietsub - Tập 08",
"link_embed": "https://player.phimapi.com/player/?url=https://s6.kkphimplayer6.com/20250914/zI9Ber6C/index.m3u8",
"link_m3u8": "https://s6.kkphimplayer6.com/20250914/zI9Ber6C/index.m3u8"
},
{
"name": "Tập 09",
"slug": "tap-09",
"filename": "Ngự Trù Của Bạo Chúa - Bon Appétit, Your Majesty - 2025 - 1080p - Vietsub - Tập 09",
"link_embed": "https://player.phimapi.com/player/?url=https://s6.kkphimplayer6.com/20250920/F5LKr6dI/index.m3u8",
"link_m3u8": "https://s6.kkphimplayer6.com/20250920/F5LKr6dI/index.m3u8"
},
{
"name": "Tập 10",
"slug": "tap-10",
"filename": "Ngự Trù Của Bạo Chúa - Bon Appétit, Your Majesty - 2025 - 1080p - Vietsub - Tập 10",
"link_embed": "https://player.phimapi.com/player/?url=https://s6.kkphimplayer6.com/20250922/2jolIQa7/index.m3u8",
"link_m3u8": "https://s6.kkphimplayer6.com/20250922/2jolIQa7/index.m3u8"
},
{
"name": "Tập 11",
"slug": "tap-11",
"filename": "Ngự Trù Của Bạo Chúa - Bon Appétit, Your Majesty - 2025 - 1080p - Vietsub - Tập 11",
"link_embed": "https://player.phimapi.com/player/?url=https://s6.kkphimplayer6.com/20250927/M63Gd0ro/index.m3u8",
"link_m3u8": "https://s6.kkphimplayer6.com/20250927/M63Gd0ro/index.m3u8"
},
{
"name": "Tập 12",
"slug": "tap-12",
"filename": "Ngự Trù Của Bạo Chúa - Bon Appétit, Your Majesty - 2025 - 1080p - Vietsub - Tập 12",
"link_embed": "https://player.phimapi.com/player/?url=https://s6.kkphimplayer6.com/20250928/V1BRHAn0/index.m3u8",
"link_m3u8": "https://s6.kkphimplayer6.com/20250928/V1BRHAn0/index.m3u8"
}
]
},
{
"server_name": "#Hà Nội (Thuyết Minh)",
"server_data": [
{
"name": "Tập 01",
"slug": "tap-01",
"filename": "Ngự Trù Của Bạo Chúa - Bon Appétit, Your Majesty - 2025 - 1080p - Thuyết Minh - Tập 01",
"link_embed": "https://player.phimapi.com/player/?url=https://s6.kkphimplayer6.com/20250827/ylEBbwZo/index.m3u8",
"link_m3u8": "https://s6.kkphimplayer6.com/20250827/ylEBbwZo/index.m3u8"
},
{
"name": "Tập 02",
"slug": "tap-02",
"filename": "Ngự Trù Của Bạo Chúa - Bon Appétit, Your Majesty - 2025 - 1080p - Thuyết Minh - Tập 02",
"link_embed": "https://player.phimapi.com/player/?url=https://s6.kkphimplayer6.com/20250827/GrQGiCzD/index.m3u8",
"link_m3u8": "https://s6.kkphimplayer6.com/20250827/GrQGiCzD/index.m3u8"
},
{
"name": "Tập 03",
"slug": "tap-03",
"filename": "Ngự Trù Của Bạo Chúa - Bon Appétit, Your Majesty - 2025 - 1080p - Thuyết Minh - Tập 03",
"link_embed": "https://player.phimapi.com/player/?url=https://s6.kkphimplayer6.com/20250904/Br7IC5hH/index.m3u8",
"link_m3u8": "https://s6.kkphimplayer6.com/20250904/Br7IC5hH/index.m3u8"
},
{
"name": "Tập 04",
"slug": "tap-04",
"filename": "Ngự Trù Của Bạo Chúa - Bon Appétit, Your Majesty - 2025 - 1080p - Thuyết Minh - Tập 04",
"link_embed": "https://player.phimapi.com/player/?url=https://s6.kkphimplayer6.com/20250914/n5Ijn3fv/index.m3u8",
"link_m3u8": "https://s6.kkphimplayer6.com/20250914/n5Ijn3fv/index.m3u8"
},
{
"name": "Tập 05",
"slug": "tap-05",
"filename": "Ngự Trù Của Bạo Chúa - Bon Appétit, Your Majesty - 2025 - 1080p - Thuyết Minh - Tập 05",
"link_embed": "https://player.phimapi.com/player/?url=https://s6.kkphimplayer6.com/20250914/S8CgL51L/index.m3u8",
"link_m3u8": "https://s6.kkphimplayer6.com/20250914/S8CgL51L/index.m3u8"
},
{
"name": "Tập 06",
"slug": "tap-06",
"filename": "Ngự Trù Của Bạo Chúa - Bon Appétit, Your Majesty - 2025 - 1080p - Thuyết Minh - Tập 06",
"link_embed": "https://player.phimapi.com/player/?url=https://s6.kkphimplayer6.com/20250914/L21rZusA/index.m3u8",
"link_m3u8": "https://s6.kkphimplayer6.com/20250914/L21rZusA/index.m3u8"
},
{
"name": "Tập 07",
"slug": "tap-07",
"filename": "Ngự Trù Của Bạo Chúa - Bon Appétit, Your Majesty - 2025 - 1080p - Thuyết Minh - Tập 07",
"link_embed": "https://player.phimapi.com/player/?url=https://s6.kkphimplayer6.com/20250923/w2PaRBeD/index.m3u8",
"link_m3u8": "https://s6.kkphimplayer6.com/20250923/w2PaRBeD/index.m3u8"
},
{
"name": "Tập 08",
"slug": "tap-08",
"filename": "Ngự Trù Của Bạo Chúa - Bon Appétit, Your Majesty - 2025 - 1080p - Thuyết Minh - Tập 08",
"link_embed": "https://player.phimapi.com/player/?url=https://s6.kkphimplayer6.com/20250923/EE4vKwtG/index.m3u8",
"link_m3u8": "https://s6.kkphimplayer6.com/20250923/EE4vKwtG/index.m3u8"
},
{
"name": "Tập 09",
"slug": "tap-09",
"filename": "Ngự Trù Của Bạo Chúa - Bon Appétit, Your Majesty - 2025 - 1080p - Thuyết Minh - Tập 09",
"link_embed": "https://player.phimapi.com/player/?url=https://s6.kkphimplayer6.com/20250923/pHrsJl34/index.m3u8",
"link_m3u8": "https://s6.kkphimplayer6.com/20250923/pHrsJl34/index.m3u8"
},
{
"name": "Tập 10",
"slug": "tap-10",
"filename": "Ngự Trù Của Bạo Chúa - Bon Appétit, Your Majesty - 2025 - 1080p - Thuyết Minh - Tập 10",
"link_embed": "https://player.phimapi.com/player/?url=https://s6.kkphimplayer6.com/20250923/uUIhAjdj/index.m3u8",
"link_m3u8": "https://s6.kkphimplayer6.com/20250923/uUIhAjdj/index.m3u8"
},
{
"name": "Tập 11",
"slug": "tap-11",
"filename": "Ngự Trù Của Bạo Chúa - Bon Appétit, Your Majesty - 2025 - 1080p - Thuyết Minh - Tập 11",
"link_embed": "https://player.phimapi.com/player/?url=https://s6.kkphimplayer6.com/20250930/f7Gcm1FN/index.m3u8",
"link_m3u8": "https://s6.kkphimplayer6.com/20250930/f7Gcm1FN/index.m3u8"
},
{
"name": "Tập 12",
"slug": "tap-12",
"filename": "Ngự Trù Của Bạo Chúa - Bon Appétit, Your Majesty - 2025 - 1080p - Thuyết Minh - Tập 12",
"link_embed": "https://player.phimapi.com/player/?url=https://s6.kkphimplayer6.com/20251002/tW0nqwxL/index.m3u8",
"link_m3u8": "https://s6.kkphimplayer6.com/20251002/tW0nqwxL/index.m3u8"
}
]
}
]
}

// #Tìm kiếm phim
// GET https://phimapi.com/v1/api/tim-kiem?keyword={keyword}?page={page}&sort_field={sort_field}&sort_type={sort_type}&sort_lang={sort_lang}&category={category}&country={country}&year={year}&limit={limit}
// Ví dụ: GET https://phimapi.com/v1/api/tim-kiem?keyword=th&page=1&sort_field=_id&sort_type=asc&sort_lang=long-tieng&category=hanh-dong&country=trung-quoc&year=2024&limit=10
// Thông số kỹ thuật:
// - keyword = Từ khóa bạn cần tìm kiếm.
// - page = Số trang cần truy xuất, sử dụng [totalPages] để biết tổng trang khả dụng.
// - sort_field = modified.time > tính theo thời gian cập nhật, _id > lấy theo ID của phim, year > lấy theo số năm phát hành của phim.
// - sort_type = desc hoặc asc.
// - sort_lang = vietsub > phim có Vietsub, thuyet-minh > phim có Thuyết Minh, long-tieng > phim có Lồng Tiếng.
// - category = Thể loại phim cần lấy, sử dụng API phimapi.com/the-loai để lấy chi tiết slug.
// - country = Quốc gia phim cần lấy, sử dụng API phimapi.com/quoc-gia để lấy chi tiết slug.
// - year = Năm phát hành của phim (1970 - hiện tại).
// - limit = Giới hạn kết quả (tối đa 64).
//response:
{
"status": "success",
"msg": "done",
"data": {
"seoOnPage": {
"og_type": "website",
"titleHead": "Phim th | th vietsub | Phim th hay | Tuyển tập th mới nhất 2026",
"descriptionHead": "Phim th hay tuyển tập, phim th mới nhất, tổng hợp phim th, th full HD, th vietsub, xem th online",
"og_image": [
"/upload/vod/20240410-1/79a25ff0bc4f37bb2ea7f6fe1fe1a0e2.jpg"
],
"og_url": "tim-kiem?keyword=th"
},
"breadCrumb": [
{
"name": "Tìm kiếm từ khóa: th - Trang 1",
"isCurrent": true,
"position": 2
}
],
"titlePage": "Tìm kiếm từ khóa: th",
"items": [
{
"tmdb": {
"type": null,
"id": null,
"season": null,
"vote_average": 0,
"vote_count": 0
},
"imdb": {
"id": null
},
"created": {
"time": "2024-04-10T01:04:01.000Z"
},
"modified": {
"time": "2024-05-13T03:00:36.000Z"
},
"_id": "2e565cdec9dcdff44afa2b1ea71c2c2c",
"name": "Nghịch Thiên Kỳ Án 2",
"slug": "nghich-thien-ky-an-2",
"origin_name": "Sinister Beings 2",
"type": "series",
"poster_url": "upload/vod/20240410-1/79a25ff0bc4f37bb2ea7f6fe1fe1a0e2.jpg",
"thumb_url": "upload/vod/20240411-1/aa89a78fe2f97c31f1c531d24c4ad3c1.jpg",
"sub_docquyen": false,
"chieurap": false,
"time": "45 phút/tập",
"episode_current": "Hoàn Tất (30/30)",
"quality": "FHD",
"lang": "Lồng Tiếng",
"year": 2024,
"category": [
{
"id": "a7b065b92ad356387ef2e075dee66529",
"name": "Tâm Lý",
"slug": "tam-ly"
},
{
"id": "9822be111d2ccc29c7172c78b8af8ff5",
"name": "Hành Động",
"slug": "hanh-dong"
}
],
"country": [
{
"id": "dcd5551cbd22ea2372726daafcd679c1",
"name": "Hồng Kông",
"slug": "hong-kong"
},
{
"id": "3e075636c731fe0f889c69e0bf82c083",
"name": "Trung Quốc",
"slug": "trung-quoc"
}
]
}
],
"params": {
"type_slug": "tim-kiem",
"keyword": "th",
"filterCategory": [
"hanh-dong"
],
"filterCountry": [
"trung-quoc"
],
"filterYear": [
"2024"
],
"filterType": [
"long-tieng"
],
"sortField": "_id",
"sortType": "asc",
"pagination": {
"totalItems": 1,
"totalItemsPerPage": 10,
"currentPage": 1,
"totalPages": 1
}
},
"type_list": "",
"APP_DOMAIN_FRONTEND": "https://phimapi.com",
"APP_DOMAIN_CDN_IMAGE": "https://phimimg.com"
}
}

// Thể loại phim: Hành Động, Cổ Trang, Chiến Tranh, Viễn Tưởng, Kinh Dị, Tài Liệu, Bí Ẩn, Phim 18+, Tình Cảm, Tâm Lý, Thể Thao, Phiêu Lưu, Âm Nhạc, Gia Đình, Học Đường, Hài Hước, Hình Sự, Võ Thuật, Khoa Học, Thần Thoại, Chính Kịch, Kinh Điển, Phim Ngắn
// GET https://phimapi.com/the-loai
// Chi tiết của thể loại
// GET https://phimapi.com/v1/api/the-loai/{type_list}?page={page}&sort_field={sort_field}&sort_type={sort_type}&sort_lang={sort_lang}&country={country}&year={year}&limit={limit}
// Ví dụ: GET https://phimapi.com/v1/api/the-loai/hanh-dong?page=1&sort_field=_id&sort_type=asc&sort_lang=long-tieng&country=trung-quoc&year=2024&limit=10

// Thông số kỹ thuật:
// - type_list = Thể loại phim cần lấy, sử dụng API phimapi.com/the-loai để lấy chi tiết slug.
// - page = Số trang cần truy xuất, sử dụng [totalPages] để biết tổng trang khả dụng.
// - sort_field = modified.time > tính theo thời gian cập nhật, _id > lấy theo ID của phim, year > lấy theo số năm phát hành của phim.
// - sort_type = desc hoặc asc.
// - sort_lang = vietsub > phim có Vietsub, thuyet-minh > phim có Thuyết Minh, long-tieng > phim có Lồng Tiếng.
// - country = Quốc gia phim cần lấy, sử dụng API phimapi.com/quoc-gia để lấy chi tiết slug.
// - year = Năm phát hành của phim (1970 - hiện tại).
// - limit = Giới hạn kết quả (tối đa 64).
//response:
{
"status": true,
"msg": "done",
"data": {
"seoOnPage": {
"og_type": "website",
"titleHead": "Phim Hành Động | Phim Hành Động hay tuyển chọn | Phim Hành Động mới nhất 2026",
"descriptionHead": "Phim Hành Động mới nhất tuyển chọn chất lượng cao, phim Hành Động vietsub cập nhật nhanh nhất. Phim Hành Động vietsub nhanh nhất",
"og_image": [
"/upload/vod/20240410-1/79a25ff0bc4f37bb2ea7f6fe1fe1a0e2.jpg",
"/upload/vod/20240714-1/748752557306e462e2a8356f2c6e5b8e.jpg",
"/upload/vod/20250313-1/531372020d2f804a76c5913dad1517fa.jpg"
],
"og_url": "the-loai/hanh-dong"
},
"breadCrumb": [
{
"name": "Hành Động",
"slug": "/the-loai/hanh-dong",
"isCurrent": false,
"position": 2
},
{
"name": "Trang 1",
"isCurrent": true,
"position": 3
}
],
"titlePage": "Hành Động",
"items": [
{
"tmdb": {
"type": null,
"id": null,
"season": null,
"vote_average": 0,
"vote_count": 0
},
"imdb": {
"id": null
},
"created": {
"time": "2024-04-10T01:04:01.000Z"
},
"modified": {
"time": "2024-05-13T03:00:36.000Z"
},
"_id": "2e565cdec9dcdff44afa2b1ea71c2c2c",
"name": "Nghịch Thiên Kỳ Án 2",
"slug": "nghich-thien-ky-an-2",
"origin_name": "Sinister Beings 2",
"type": "series",
"poster_url": "upload/vod/20240410-1/79a25ff0bc4f37bb2ea7f6fe1fe1a0e2.jpg",
"thumb_url": "upload/vod/20240411-1/aa89a78fe2f97c31f1c531d24c4ad3c1.jpg",
"sub_docquyen": false,
"chieurap": false,
"time": "45 phút/tập",
"episode_current": "Hoàn Tất (30/30)",
"quality": "FHD",
"lang": "Lồng Tiếng",
"year": 2024,
"category": [
{
"id": "a7b065b92ad356387ef2e075dee66529",
"name": "Tâm Lý",
"slug": "tam-ly"
},
{
"id": "9822be111d2ccc29c7172c78b8af8ff5",
"name": "Hành Động",
"slug": "hanh-dong"
}
],
"country": [
{
"id": "dcd5551cbd22ea2372726daafcd679c1",
"name": "Hồng Kông",
"slug": "hong-kong"
},
{
"id": "3e075636c731fe0f889c69e0bf82c083",
"name": "Trung Quốc",
"slug": "trung-quoc"
}
]
},
{
"tmdb": {
"type": null,
"id": null,
"season": null,
"vote_average": 0,
"vote_count": 0
},
"imdb": {
"id": null
},
"created": {
"time": "2024-07-14T13:47:46.000Z"
},
"modified": {
"time": "2024-07-26T21:25:19.000Z"
},
"_id": "c5218f6c84f93bd3d2d9a888a720ccd9",
"name": "Anh Hùng Phản Hắc",
"slug": "anh-hung-phan-hac",
"origin_name": "No Room for Crime",
"type": "series",
"poster_url": "upload/vod/20240714-1/748752557306e462e2a8356f2c6e5b8e.jpg",
"thumb_url": "upload/vod/20240714-1/92dc8a67a51ab3708df5a66c90a4dbb5.jpg",
"sub_docquyen": false,
"chieurap": false,
"time": "43 phút/tập",
"episode_current": "Hoàn Tất (25/25)",
"quality": "FHD",
"lang": "Lồng Tiếng",
"year": 2024,
"category": [
{
"id": "7a035ac0b37f5854f0f6979260899c90",
"name": "Hình Sự",
"slug": "hinh-su"
},
{
"id": "37a7b38b6184a5ebd3c43015aa20709d",
"name": "Chính Kịch",
"slug": "chinh-kich"
},
{
"id": "9822be111d2ccc29c7172c78b8af8ff5",
"name": "Hành Động",
"slug": "hanh-dong"
}
],
"country": [
{
"id": "3e075636c731fe0f889c69e0bf82c083",
"name": "Trung Quốc",
"slug": "trung-quoc"
},
{
"id": "a0cd53c9875b96640ac264ca81996f9f",
"name": "Hồng Kông",
"slug": "hong-kong"
}
]
},
{
"tmdb": {
"type": "movie",
"id": "1339149",
"season": null,
"vote_average": 5.875,
"vote_count": 4
},
"imdb": {
"id": null
},
"created": {
"time": "2025-03-13T15:57:50.000Z"
},
"modified": {
"time": "2025-03-13T15:57:50.000Z"
},
"_id": "4260ccc84d7f06c14d2f4d6ca383f0cc",
"name": "12 Giờ Của Lửa Giận",
"slug": "12-gio-cua-lua-gian",
"origin_name": "Fury 12 Hours",
"type": "single",
"poster_url": "upload/vod/20250313-1/531372020d2f804a76c5913dad1517fa.jpg",
"thumb_url": "upload/vod/20250313-1/47c967937a6ed0506582e96e0a26b675.jpg",
"sub_docquyen": false,
"chieurap": false,
"time": "83 phút",
"episode_current": "Full",
"quality": "FHD",
"lang": "Vietsub + Lồng Tiếng",
"year": 2024,
"category": [
{
"id": "9822be111d2ccc29c7172c78b8af8ff5",
"name": "Hành Động",
"slug": "hanh-dong"
},
{
"id": "2fb53017b3be83cd754a08adab3e916c",
"name": "Bí Ẩn",
"slug": "bi-an"
}
],
"country": [
{
"id": "3e075636c731fe0f889c69e0bf82c083",
"name": "Trung Quốc",
"slug": "trung-quoc"
}
]
}
],
"params": {
"type_slug": "the-loai",
"slug": "hanh-dong",
"filterCategory": [
"hanh-dong"
],
"filterCountry": [
"trung-quoc"
],
"filterYear": [
"2024"
],
"filterType": [
"long-tieng"
],
"sortField": "_id",
"sortType": "asc",
"pagination": {
"totalItems": 3,
"totalItemsPerPage": 10,
"currentPage": 1,
"totalPages": 1
}
},
"type_list": "hanh-dong",
"APP_DOMAIN_FRONTEND": "https://phimapi.com",
"APP_DOMAIN_CDN_IMAGE": "https://phimimg.com"
}
}

// Quốc gia phim: Trung Quốc, Thái Lan, Hồng Kông, Pháp, Đức, Hà Lan, Mexico, Thụy Điển, Philippines, Đan Mạch, Thụy Sĩ, Ukraina, Hàn Quốc, Âu Mỹ, Ấn Độ, Canada, Tây Ban Nha, Indonesia, Ba Lan, Malaysia, Bồ Đào Nha, UAE, Châu Phi, Ả Rập Xê Út, Nhật Bản, Đài Loan, Anh, Thổ Nhĩ Kỳ, Nga, Úc, Brazil, Ý, Na Uy, Nam Phi, Việt Nam, Quốc Gia Khác
// GET https://phimapi.com/quoc-gia

// Chi tiết của quốc gia
// GET https://phimapi.com/v1/api/quoc-gia/{type_list}?page={page}&sort_field={sort_field}&sort_type={sort_type}&sort_lang={sort_lang}&category={category}&country={country}&year={year}&limit={limit}
// Ví dụ: GET https://phimapi.com/v1/api/quoc-gia/trung-quoc?page=1&sort_field=_id&sort_type=asc&sort_lang=long-tieng&category=hanh-dong&year=2024&limit=10

// Thông số kỹ thuật:
// - type_list = Quốc gia phim cần lấy, sử dụng API phimapi.com/quoc-gia để lấy chi tiết slug.
// - page = Số trang cần truy xuất, sử dụng [totalPages] để biết tổng trang khả dụng.
// - sort_field = modified.time > tính theo thời gian cập nhật, _id > lấy theo ID của phim, year > lấy theo số năm phát hành của phim.
// - sort_type = desc hoặc asc.
// - sort_lang = vietsub > phim có Vietsub, thuyet-minh > phim có Thuyết Minh, long-tieng > phim có Lồng Tiếng.
// - category = Thể loại phim cần lấy, sử dụng API phimapi.com/the-loai để lấy chi tiết slug.
// - year = Năm phát hành của phim (1970 - hiện tại).
// - limit = Giới hạn kết quả (tối đa 64).
//response:
{
"status": "success",
"msg": "",
"data": {
"seoOnPage": {
"og_type": "website",
"titleHead": "Phim Trung Quốc | Phim Trung Quốc hay tuyển chọn | Phim Trung Quốc mới nhất 2026",
"descriptionHead": "Phim Trung Quốc mới nhất tuyển chọn chất lượng cao, phim Trung Quốc vietsub cập nhật nhanh nhất. Phim Trung Quốc vietsub nhanh nhất",
"og_image": [
"/upload/vod/20240410-1/79a25ff0bc4f37bb2ea7f6fe1fe1a0e2.jpg",
"/upload/vod/20240714-1/748752557306e462e2a8356f2c6e5b8e.jpg",
"/upload/vod/20250313-1/531372020d2f804a76c5913dad1517fa.jpg"
],
"og_url": "quoc-gia/trung-quoc"
},
"breadCrumb": [
{
"name": "Trung Quốc",
"slug": "/quoc-gia/trung-quoc",
"isCurrent": false,
"position": 2
},
{
"name": "Trang 1",
"isCurrent": true,
"position": 3
}
],
"titlePage": "Trung Quốc",
"items": [
{
"tmdb": {
"type": null,
"id": null,
"season": null,
"vote_average": 0,
"vote_count": 0
},
"imdb": {
"id": null
},
"created": {
"time": "2024-04-10T01:04:01.000Z"
},
"modified": {
"time": "2024-05-13T03:00:36.000Z"
},
"_id": "2e565cdec9dcdff44afa2b1ea71c2c2c",
"name": "Nghịch Thiên Kỳ Án 2",
"slug": "nghich-thien-ky-an-2",
"origin_name": "Sinister Beings 2",
"type": "series",
"poster_url": "upload/vod/20240410-1/79a25ff0bc4f37bb2ea7f6fe1fe1a0e2.jpg",
"thumb_url": "upload/vod/20240411-1/aa89a78fe2f97c31f1c531d24c4ad3c1.jpg",
"sub_docquyen": false,
"chieurap": false,
"time": "45 phút/tập",
"episode_current": "Hoàn Tất (30/30)",
"quality": "FHD",
"lang": "Lồng Tiếng",
"year": 2024,
"category": [
{
"id": "a7b065b92ad356387ef2e075dee66529",
"name": "Tâm Lý",
"slug": "tam-ly"
},
{
"id": "9822be111d2ccc29c7172c78b8af8ff5",
"name": "Hành Động",
"slug": "hanh-dong"
}
],
"country": [
{
"id": "dcd5551cbd22ea2372726daafcd679c1",
"name": "Hồng Kông",
"slug": "hong-kong"
},
{
"id": "3e075636c731fe0f889c69e0bf82c083",
"name": "Trung Quốc",
"slug": "trung-quoc"
}
]
},
{
"tmdb": {
"type": null,
"id": null,
"season": null,
"vote_average": 0,
"vote_count": 0
},
"imdb": {
"id": null
},
"created": {
"time": "2024-07-14T13:47:46.000Z"
},
"modified": {
"time": "2024-07-26T21:25:19.000Z"
},
"_id": "c5218f6c84f93bd3d2d9a888a720ccd9",
"name": "Anh Hùng Phản Hắc",
"slug": "anh-hung-phan-hac",
"origin_name": "No Room for Crime",
"type": "series",
"poster_url": "upload/vod/20240714-1/748752557306e462e2a8356f2c6e5b8e.jpg",
"thumb_url": "upload/vod/20240714-1/92dc8a67a51ab3708df5a66c90a4dbb5.jpg",
"sub_docquyen": false,
"chieurap": false,
"time": "43 phút/tập",
"episode_current": "Hoàn Tất (25/25)",
"quality": "FHD",
"lang": "Lồng Tiếng",
"year": 2024,
"category": [
{
"id": "7a035ac0b37f5854f0f6979260899c90",
"name": "Hình Sự",
"slug": "hinh-su"
},
{
"id": "37a7b38b6184a5ebd3c43015aa20709d",
"name": "Chính Kịch",
"slug": "chinh-kich"
},
{
"id": "9822be111d2ccc29c7172c78b8af8ff5",
"name": "Hành Động",
"slug": "hanh-dong"
}
],
"country": [
{
"id": "3e075636c731fe0f889c69e0bf82c083",
"name": "Trung Quốc",
"slug": "trung-quoc"
},
{
"id": "a0cd53c9875b96640ac264ca81996f9f",
"name": "Hồng Kông",
"slug": "hong-kong"
}
]
},
{
"tmdb": {
"type": "movie",
"id": "1339149",
"season": null,
"vote_average": 5.875,
"vote_count": 4
},
"imdb": {
"id": null
},
"created": {
"time": "2025-03-13T15:57:50.000Z"
},
"modified": {
"time": "2025-03-13T15:57:50.000Z"
},
"_id": "4260ccc84d7f06c14d2f4d6ca383f0cc",
"name": "12 Giờ Của Lửa Giận",
"slug": "12-gio-cua-lua-gian",
"origin_name": "Fury 12 Hours",
"type": "single",
"poster_url": "upload/vod/20250313-1/531372020d2f804a76c5913dad1517fa.jpg",
"thumb_url": "upload/vod/20250313-1/47c967937a6ed0506582e96e0a26b675.jpg",
"sub_docquyen": false,
"chieurap": false,
"time": "83 phút",
"episode_current": "Full",
"quality": "FHD",
"lang": "Vietsub + Lồng Tiếng",
"year": 2024,
"category": [
{
"id": "9822be111d2ccc29c7172c78b8af8ff5",
"name": "Hành Động",
"slug": "hanh-dong"
},
{
"id": "2fb53017b3be83cd754a08adab3e916c",
"name": "Bí Ẩn",
"slug": "bi-an"
}
],
"country": [
{
"id": "3e075636c731fe0f889c69e0bf82c083",
"name": "Trung Quốc",
"slug": "trung-quoc"
}
]
}
],
"params": {
"type_slug": "quoc-gia",
"slug": "trung-quoc",
"filterCategory": [
"hanh-dong"
],
"filterCountry": [
"trung-quoc"
],
"filterYear": [
"2024"
],
"filterType": [
"long-tieng"
],
"sortField": "_id",
"sortType": "asc",
"pagination": {
"totalItems": 3,
"totalItemsPerPage": 10,
"currentPage": 1,
"totalPages": 1
}
},
"type_list": "trung-quoc",
"APP_DOMAIN_FRONTEND": "https://phimapi.com",
"APP_DOMAIN_CDN_IMAGE": "https://phimimg.com"
}
}

// Năm: 2026, 2025, 2024, 2023, 2022, 2021, 2020, 2019, 2018, 2017, 2016, 2015, 2014, 2013, 2012, 2011, 2010, 2009, 2008, 2007, 2006, 2005, 2004, 2003, 2002, 2001, 2000
// GET https://phimapi.com/v1/api/nam/{type_list}?page={page}&sort_field={sort_field}&sort_type={sort_type}&sort_lang={sort_lang}&category={category}&country={country}&limit={limit}
// Ví dụ: GET https://phimapi.com/v1/api/nam/2024?page=1&sort_field=_id&sort_type=asc&sort_lang=long-tieng&category=hanh-dong&country=trung-quoc&limit=10
// Thông số kỹ thuật:
// - type_list = Năm phát hành của phim (1970 - hiện tại).
// - page = Số trang cần truy xuất, sử dụng [totalPages] để biết tổng trang khả dụng.
// - sort_field = modified.time > tính theo thời gian cập nhật, _id > lấy theo ID của phim, year > lấy theo số năm phát hành của phim.
// - sort_type = desc hoặc asc.
// - sort_lang = vietsub > phim có Vietsub, thuyet-minh > phim có Thuyết Minh, long-tieng > phim có Lồng Tiếng.
// - category = Thể loại phim cần lấy, sử dụng API phimapi.com/the-loai để lấy chi tiết slug.
// - country = Quốc gia phim cần lấy, sử dụng API phimapi.com/quoc-gia để lấy chi tiết slug.
// - limit = Giới hạn kết quả (tối đa 64).
//response:
{
"status": true,
"msg": "done",
"data": {
"seoOnPage": {
"og_type": "website",
"titleHead": "Phim năm 2024 | Phim năm 2024 hay tuyển chọn | Phim năm 2024 mới nhất ",
"descriptionHead": "Phim năm 2024 mới nhất tuyển chọn chất lượng cao, phim năm 2024 vietsub cập nhật nhanh nhất. Phim năm 2024 vietsub nhanh nhất",
"og_image": [
"/upload/vod/20240410-1/79a25ff0bc4f37bb2ea7f6fe1fe1a0e2.jpg",
"/upload/vod/20250313-1/531372020d2f804a76c5913dad1517fa.jpg"
],
"og_url": "nam/2024"
},
"breadCrumb": [
{
"name": "Phim năm 2024",
"slug": "/nam/2024",
"isCurrent": false,
"position": 2
},
{
"name": "Trang 1",
"isCurrent": true,
"position": 3
}
],
"titlePage": "Năm 2024",
"items": [
{
"tmdb": {
"type": null,
"id": null,
"season": null,
"vote_average": 0,
"vote_count": 0
},
"imdb": {
"id": null
},
"created": {
"time": "2024-04-10T01:04:01.000Z"
},
"modified": {
"time": "2024-05-13T03:00:36.000Z"
},
"_id": "2e565cdec9dcdff44afa2b1ea71c2c2c",
"name": "Nghịch Thiên Kỳ Án 2",
"slug": "nghich-thien-ky-an-2",
"origin_name": "Sinister Beings 2",
"type": "series",
"poster_url": "upload/vod/20240410-1/79a25ff0bc4f37bb2ea7f6fe1fe1a0e2.jpg",
"thumb_url": "upload/vod/20240411-1/aa89a78fe2f97c31f1c531d24c4ad3c1.jpg",
"sub_docquyen": false,
"chieurap": false,
"time": "45 phút/tập",
"episode_current": "Hoàn Tất (30/30)",
"quality": "FHD",
"lang": "Lồng Tiếng",
"year": 2024,
"category": [
{
"id": "a7b065b92ad356387ef2e075dee66529",
"name": "Tâm Lý",
"slug": "tam-ly"
},
{
"id": "9822be111d2ccc29c7172c78b8af8ff5",
"name": "Hành Động",
"slug": "hanh-dong"
}
],
"country": [
{
"id": "dcd5551cbd22ea2372726daafcd679c1",
"name": "Hồng Kông",
"slug": "hong-kong"
},
{
"id": "3e075636c731fe0f889c69e0bf82c083",
"name": "Trung Quốc",
"slug": "trung-quoc"
}
]
},
{
"tmdb": {
"type": "movie",
"id": "1339149",
"season": null,
"vote_average": 5.875,
"vote_count": 4
},
"imdb": {
"id": null
},
"created": {
"time": "2025-03-13T15:57:50.000Z"
},
"modified": {
"time": "2025-03-13T15:57:50.000Z"
},
"_id": "4260ccc84d7f06c14d2f4d6ca383f0cc",
"name": "12 Giờ Của Lửa Giận",
"slug": "12-gio-cua-lua-gian",
"origin_name": "Fury 12 Hours",
"type": "single",
"poster_url": "upload/vod/20250313-1/531372020d2f804a76c5913dad1517fa.jpg",
"thumb_url": "upload/vod/20250313-1/47c967937a6ed0506582e96e0a26b675.jpg",
"sub_docquyen": false,
"chieurap": false,
"time": "83 phút",
"episode_current": "Full",
"quality": "FHD",
"lang": "Vietsub + Lồng Tiếng",
"year": 2024,
"category": [
{
"id": "9822be111d2ccc29c7172c78b8af8ff5",
"name": "Hành Động",
"slug": "hanh-dong"
},
{
"id": "2fb53017b3be83cd754a08adab3e916c",
"name": "Bí Ẩn",
"slug": "bi-an"
}
],
"country": [
{
"id": "3e075636c731fe0f889c69e0bf82c083",
"name": "Trung Quốc",
"slug": "trung-quoc"
}
]
}
],
"params": {
"type_slug": "nam",
"filterCategory": [
"hanh-dong"
],
"filterCountry": [
"trung-quoc"
],
"filterYear": "2024",
"filterType": "long-tieng",
"sortField": "_id",
"sortType": "asc",
"pagination": {
"totalItems": 2,
"totalItemsPerPage": 10,
"currentPage": 1,
"totalPages": 1
}
},
"type_list": "2024",
"APP_DOMAIN_FRONTEND": "https://phimapi.com",
"APP_DOMAIN_CDN_IMAGE": "https://phimimg.com"
}
}
