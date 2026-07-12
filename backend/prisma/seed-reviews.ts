import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding PheReviews data...');

  // 1. Create Categories
  const cat1 = await prisma.reviewCategory.upsert({
    where: { slug: 'spotlight' },
    update: {},
    create: {
      name: 'Spotlight',
      slug: 'spotlight',
      color: '#e50914',
      order: 1,
    },
  });

  const cat2 = await prisma.reviewCategory.upsert({
    where: { slug: 'tin-moi' },
    update: {},
    create: {
      name: 'Tin mới',
      slug: 'tin-moi',
      color: '#004d37',
      order: 2,
    },
  });

  // 2. Create Sample Posts
  const posts = [
    {
      title: 'Dune: Part Two - Đỉnh cao của sử thi điện ảnh hiện đại',
      slug: 'review-dune-part-two',
      content: 'Nội dung review chi tiết về Dune 2...',
      excerpt:
        'Hành trình của Paul Atreides tiếp tục trong một bản hùng ca đầy cát và quyền lực.',
      thumbnail:
        'https://images.unsplash.com/photo-1536440136628-849c177e76a1?q=80&w=1925',
      isFeatured: true,
      status: 'PUBLISHED',
      authorId: 'system',
      categories: { connect: [{ id: cat1.id }] },
    },
    {
      title: 'One Piece Live Action: Phá bỏ lời nguyền chuyển thể',
      slug: 'one-piece-live-action-review',
      content: 'Luffy và băng Mũ Rơm đã thực sự sống dậy...',
      excerpt:
        'Netflix đã thành công trong việc mang thế giới của Oda lên màn ảnh rộng.',
      thumbnail:
        'https://images.unsplash.com/photo-1509281373149-e957c6296406?q=80&w=2069',
      status: 'PUBLISHED',
      authorId: 'system',
      categories: { connect: [{ id: cat1.id }] },
    },
    {
      title: 'Glass Onion: Kẻ đâm sau lưng - Một vụ án hack não',
      slug: 'glass-onion-review',
      content:
        'Benoit Blanc trở lại với một hòn đảo đầy rẫy những kẻ dối trá...',
      excerpt:
        'Rian Johnson tiếp tục khẳng định vị thế ông vua dòng phim trinh thám hiện đại.',
      thumbnail:
        'https://images.unsplash.com/photo-1594909122845-11baa439b7bf?q=80&w=2070',
      status: 'PUBLISHED',
      authorId: 'system',
      categories: { connect: [{ id: cat1.id }, { id: cat2.id }] },
    },
    {
      title: 'Cái chết của "The Gray Man"? Liệu có phần 2?',
      slug: 'gray-man-future',
      content: 'Dàn sao khủng nhưng kịch bản có đủ sức hút...',
      excerpt:
        'Ryan Gosling và Chris Evans đối đầu trong một bom tấn hành động mãn nhãn.',
      thumbnail:
        'https://images.unsplash.com/photo-1485846234645-a62644f84728?q=80&w=2059',
      status: 'PUBLISHED',
      authorId: 'system',
      categories: { connect: [{ id: cat2.id }] },
    },
  ];

  for (const post of posts) {
    await prisma.reviewPost.upsert({
      where: { slug: post.slug },
      update: {},
      create: post as any,
    });
  }

  console.log('✅ Seeding completed!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
