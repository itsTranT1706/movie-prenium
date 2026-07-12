export interface DecoyArticle {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  thumbnail: string;
  backdropUrl: string;
  author: string;
  authorAvatar: string;
  readTime: string;
  createdAt: string;
  categories: string[];
}

export const DECOY_ARTICLES: DecoyArticle[] = [
  {
    id: 'art-01',
    title:
      'Vũ trụ Điện ảnh Marvel hé lộ Kế hoạch Phase 6: Sự trở lại của những huyền thoại',
    slug: 'marvel-phase-6-reveal-legends-return',
    excerpt:
      'Sau nhiều đồn đoán, chủ tịch Marvel Studios đã chính thức xác nhận các dự án trọng tâm của Phase 6 với sự xuất hiện của những gương mặt kỳ cựu.',
    content: `Marvel Studios vừa làm nức lòng người hâm mộ tại sự kiện điện ảnh lớn nhất năm khi công bố lộ trình chi tiết cho Phase 6 của Vũ trụ Điện ảnh Marvel (MCU). Điểm nhấn lớn nhất là sự trở lại của các đạo diễn huyền thoại đứng sau thành công của dòng phim Avengers trước đây.

Theo thông tin được chia sẻ, Phase 6 sẽ là đỉnh điểm của kỷ nguyên đa vũ trụ (Multiverse Saga), giải quyết triệt để các vết nứt thời gian được tạo ra từ phần phim trước. Bộ phim mở màn sẽ tập trung vào sự trỗi dậy của một phản diện mới nguy hiểm hơn gấp bội.

Người hâm mộ cũng sẽ được chứng kiến sự tái hợp của dàn nhân vật quen thuộc thế hệ đầu bên cạnh những siêu anh hùng trẻ tuổi. Phim dự kiến khởi quay vào cuối năm nay và sẽ sử dụng công nghệ quay phim tối tân nhất tại các phim trường ở London.`,
    thumbnail:
      'https://images.unsplash.com/photo-1478720143033-6a972678aa30?auto=format&fit=crop&q=80&w=600',
    backdropUrl:
      'https://images.unsplash.com/photo-1478720143033-6a972678aa30?auto=format&fit=crop&q=80&w=1200',
    author: 'Phê Phim Editor',
    authorAvatar:
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=100',
    readTime: '5 phút đọc',
    createdAt: '2026-05-22T08:00:00Z',
    categories: ['Tin Điện Ảnh', 'Marvel'],
  },
  {
    id: 'art-02',
    title:
      'Đánh giá Oppenheimer: Kiệt tác điện ảnh chân thực đến nghẹt thở của Christopher Nolan',
    slug: 'oppenheimer-review-christopher-nolan-masterpiece',
    excerpt:
      'Một cái nhìn sâu sắc về bộ phim tiểu sử tâm lý chiến tranh đình đám, giải mã lý do tác phẩm này càn quét mọi giải thưởng danh giá.',
    content: `Christopher Nolan một lần nữa chứng minh tài năng kiệt xuất của mình thông qua tác phẩm tiểu sử dài 3 tiếng về cha đẻ của bom nguyên tử. Bộ phim không chỉ là một bài học lịch sử khô khan, mà là cuộc đấu tranh nội tâm dữ dội của một nhà khoa học thiên tài trước bờ vực hủy diệt nhân loại.

Diễn xuất xuất thần của nam diễn viên chính cùng phần âm nhạc dồn dập, đầy ám ảnh đã giữ chân khán giả suốt thời lượng phim. Điểm đặc biệt nhất của tác phẩm là việc Nolan kiên quyết không sử dụng kỹ xảo máy tính (CGI) cho cảnh thử nghiệm vụ nổ Trinity mà tái dựng hoàn toàn bằng hiệu ứng thực tế.

Đây chắc chắn là một bộ phim buộc phải xem tại rạp để có thể cảm nhận trọn vẹn sự hoành tráng của âm thanh và hình ảnh khổ lớn IMAX. Tác phẩm đã mở ra một chuẩn mực mới cho thể loại phim tiểu sử lịch sử vốn thường bị coi là chậm rãi.`,
    thumbnail:
      'https://images.unsplash.com/photo-1440404653325-ab127d49abc1?auto=format&fit=crop&q=80&w=600',
    backdropUrl:
      'https://images.unsplash.com/photo-1440404653325-ab127d49abc1?auto=format&fit=crop&q=80&w=1200',
    author: 'Hoàng Duy (Phê Phim)',
    authorAvatar:
      'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=100',
    readTime: '8 phút đọc',
    createdAt: '2026-05-21T14:30:00Z',
    categories: ['Đánh Giá Phim', 'Điện Ảnh US-UK'],
  },
  {
    id: 'art-03',
    title:
      'Liên hoan phim Cannes 2026: Phim châu Á tiếp tục khẳng định vị thế dẫn đầu',
    slug: 'cannes-film-festival-2026-asian-cinema-triumph',
    excerpt:
      'Nhiều nhà làm phim độc lập từ Hàn Quốc, Nhật Bản và Việt Nam đã nhận được tràng pháo tay kéo dài tại khán phòng Grand Lumière năm nay.',
    content: `LHP Cannes năm nay chứng kiến sự bùng nổ mạnh mẽ của làn sóng điện ảnh châu Á. Các tác phẩm thuộc dòng phim nghệ thuật, khai thác sâu sắc yếu tố tâm lý xã hội và bản sắc văn hóa địa phương đã thuyết phục hoàn toàn hội đồng ban giám khảo khó tính.

Đại diện đến từ Hàn Quốc gây bất ngờ lớn với bộ phim giật gân khai thác đề tài gia đình hiện đại, giành được giải thưởng Kịch bản xuất sắc nhất. Bên cạnh đó, một tác phẩm độc lập từ Việt Nam cũng nhận được sự khen ngợi nồng nhiệt từ giới phê bình quốc tế trong hạng mục Tuần lễ phê bình.

Cannes 2026 cho thấy ranh giới giữa điện ảnh thương mại và điện ảnh hàn lâm đang ngày càng xích lại gần nhau hơn, khi các phim nghệ thuật giờ đây cũng được đầu tư chỉn chu về mặt hình ảnh và kỹ thuật dựng phim đỉnh cao.`,
    thumbnail:
      'https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?auto=format&fit=crop&q=80&w=600',
    backdropUrl:
      'https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?auto=format&fit=crop&q=80&w=1200',
    author: 'Minh Thư (Phê Phim)',
    authorAvatar:
      'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=100',
    readTime: '6 phút đọc',
    createdAt: '2026-05-20T09:15:00Z',
    categories: ['Liên Hoan Phim', 'Tin Điện Ảnh'],
  },
  {
    id: 'art-04',
    title:
      '10 Bộ phim độc lập kinh phí thấp xuất sắc nhất thập kỷ bạn không nên bỏ lỡ',
    slug: 'top-10-low-budget-indie-masterpieces-decade',
    excerpt:
      'Không cần ngân sách hàng trăm triệu USD hay dàn sao hạng A, những tác phẩm này vẫn chạm đến trái tim người xem nhờ kịch bản đột phá.',
    content: `Điện ảnh độc lập luôn có một sức hút kỳ lạ đối với những người yêu phim thực thụ. Nơi đây không có sự can thiệp thô bạo của các hãng phim lớn, cho phép các đạo diễn tự do thể hiện tầm nhìn nghệ thuật của mình một cách thuần khiết nhất.

Danh sách 10 phim được ban biên tập Phê Phim lựa chọn trải dài từ thể loại khoa học viễn tưởng đen tối đến tâm lý tình cảm nhẹ nhàng. Điểm chung của chúng là kinh phí sản xuất cực kỳ khiêm tốn nhưng thu về lợi nhuận khổng lồ cùng sự đánh giá cao từ giới chuyên môn.

Đây là nguồn cảm hứng lớn cho các nhà làm phim trẻ tại Việt Nam, chứng minh rằng chỉ cần một kịch bản xuất sắc và lòng đam mê, bạn hoàn toàn có thể tạo nên những kiệt tác đi vào lịch sử điện ảnh.`,
    thumbnail:
      'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&q=80&w=600',
    backdropUrl:
      'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&q=80&w=1200',
    author: 'Phê Phim Team',
    authorAvatar:
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=100',
    readTime: '10 phút đọc',
    createdAt: '2026-05-19T16:00:00Z',
    categories: ['Tổng Hợp', 'Góc Điện Ảnh'],
  },
];
