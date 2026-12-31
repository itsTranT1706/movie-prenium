import { TestApp, TestUser } from './support/app';

type Body<T> = { success: boolean; error?: string; data: T };
interface Comment {
  id: string;
  content: string;
  repliedToUserId: string | null;
  upvotes: number;
  replies?: Comment[];
}
interface Note {
  type: string;
  message: string;
  data: { linkUrl?: string };
}

/** Events are handled after the answer was sent. */
async function until<T>(read: () => Promise<T>, done: (value: T) => boolean): Promise<T> {
  for (let i = 0; i < 50; i++) {
    const value = await read();
    if (done(value)) return value;
    await new Promise((resolve) => setTimeout(resolve, 40));
  }
  return read();
}

describe('what users write', () => {
  let app: TestApp;
  let admin: TestUser;
  beforeAll(async () => {
    app = await TestApp.start();
    admin = await app.user('ADMIN');
  });
  afterAll(() => app.stop());

  const notesOf = async (user: TestUser) =>
    ((await user.get('/sync').expect(200)).body as Body<{ items: Note[] }>).data.items;

  describe('comments', () => {
    const post = async (user: TestUser, movieId: string, content: string) =>
      ((await user.post('/comments', { movieId, content }).expect(201)).body as Body<Comment>).data;

    it('reach the people of the thread, with a link that opens', async () => {
      const [author, first, second] = await Promise.all([app.user('PRO'), app.user('PRO'), app.user('PRO')]);
      const movie = await app.movie('phim-binh-luan', { externalId: '693134' });
      const comment = await post(author, 'phim-binh-luan', 'Phim hay quá');
      const answer = (user: TestUser, body: object) => user.post(`/comments/${comment.id}/replies`, body).expect(201);
      await answer(first, { content: 'Đồng ý' });
      const named = await answer(second, { content: 'Tôi cũng vậy', repliedToUserId: first.id });
      expect((named.body as Body<Comment>).data.repliedToUserId).toBe(first.id);

      const [note] = await until(
        () => notesOf(first),
        (notes) => notes.length > 0,
      );
      expect(note).toMatchObject({
        type: 'COMMENT_REPLY',
        data: { linkUrl: expect.stringMatching(/^\/movies\/phim-binh-luan\.tmdb\.eutq\?commentId=/) },
      });
      expect(
        await until(
          () => notesOf(author),
          (notes) => notes.length === 2,
        ),
      ).toHaveLength(2);

      // Whatever the page calls the movie, it is the same conversation.
      for (const name of [movie.id, 'phim-binh-luan', '693134']) {
        const list = (await first.get(`/comments/movie/${name}`).expect(200)).body as Body<Comment[]>;
        expect(list.data).toMatchObject([{ content: 'Phim hay quá', replies: [{}, {}] }]);
        expect((await first.get(`/comments/movie/${name}/count`)).body).toMatchObject({ data: { count: 3 } });
      }
    });

    it('cannot send a notification to someone who is not part of it', async () => {
      const [author, stranger] = await Promise.all([app.user('PRO'), app.user('PRO')]);
      const comment = await post(author, 'phim-la', 'Có ai xem chưa');
      const reply = await author
        .post(`/comments/${comment.id}/replies`, { content: 'Mời bạn', repliedToUserId: stranger.id })
        .expect(201);
      expect((reply.body as Body<Comment>).data.repliedToUserId).toBeNull();
      expect(await notesOf(stranger)).toEqual([]);
    });

    it('hold no picture from a server that could watch the readers', async () => {
      const user = await app.user('PRO');
      const imageUrl = 'https://tracker.example/pixel.gif';
      const refused = await user.post('/comments', { movieId: 'm', content: 'xem ảnh', imageUrl }).expect(400);
      expect(refused.body).toMatchObject({ code: 'IMAGE_NOT_ALLOWED' });
    });

    it('come at most five a minute from one account', async () => {
      const user = await app.user('PRO');
      for (let i = 0; i < 5; i++) await post(user, 'phim-nhanh', `Bình luận ${i}`);
      const refused = await user.post('/comments', { movieId: 'phim-nhanh', content: 'nữa' }).expect(429);
      expect(Number(refused.get('Retry-After'))).toBeGreaterThan(0);
    });

    it('count votes right, even when the same person clicks many times at once', async () => {
      const [author, voter] = await Promise.all([app.user('PRO'), app.user('PRO')]);
      const { id } = await post(author, 'phim-vote', 'Bình chọn đi');
      const vote = (voteType: string) => voter.post(`/comments/${id}/vote`, { voteType });
      await Promise.all(Array.from({ length: 5 }, () => vote('UPVOTE').expect(201)));
      expect(await app.prisma.comment.findUnique({ where: { id } })).toMatchObject({ upvotes: 1, downvotes: 0 });
      expect((await vote('DOWNVOTE')).body).toMatchObject({ data: { upvotes: 0, downvotes: 1 } });
      expect((await author.post(`/comments/${id}/vote`, { voteType: 'UPVOTE' })).status).toBe(403);
    });

    it('can be removed by their author and by an admin only', async () => {
      const [author, other] = await Promise.all([app.user('PRO'), app.user('PRO')]);
      const { id } = await post(author, 'phim-xoa', 'Nội dung cần xóa');
      await other.delete(`/comments/${id}`).expect(403);
      await other.patch(`/comments/${id}`, { content: 'sửa trộm' }).expect(403);
      await admin.delete(`/comments/${id}`).expect(200);
      await author.delete(`/comments/${id}`).expect(404);
    });
  });

  describe('the magazine', () => {
    it('remembers who wrote a post, and never shows a draft or a stream to strangers', async () => {
      await app.movie('phim-review', { streamUrl: 'https://cdn.example/secret.m3u8' });
      const category = (await admin.post('/admin/reviews/categories', { name: 'Điện ảnh' }).expect(201)).body as Body<{
        id: string;
        slug: string;
      }>;
      expect(category.data.slug).toBe('dien-anh');
      const write = async (title: string) =>
        (
          (
            await admin
              .post('/admin/reviews', {
                title,
                content: 'Nội dung',
                movieSlug: 'phim-review',
                categoryIds: [category.data.id],
              })
              .expect(201)
          ).body as Body<{ id: string; slug: string; authorId: string }>
        ).data;
      const [post, twin] = [await write('Đỉnh cao'), await write('Đỉnh cao')];
      expect(post).toMatchObject({ authorId: admin.id, slug: 'dinh-cao' });
      expect(twin.slug).toBe('dinh-cao-1');

      const stranger = app.anonymous();
      const page = await stranger.get('/reviews/dinh-cao').expect(200);
      expect(page.body).toMatchObject({ data: { post: { category: 'Điện ảnh' }, movieData: { slug: 'phim-review' } } });
      expect(page.text).not.toContain('m3u8');
      await app.prisma.reviewPost.update({ where: { id: twin.id }, data: { status: 'DRAFT' } });
      await stranger.get('/reviews/dinh-cao-1').expect(404);
      expect((await stranger.get('/reviews/category/dien-anh')).body).toMatchObject({ pagination: { total: 1 } });
    });
  });

  describe('subtitles', () => {
    const SRT = '1\n00:00:01,000 --> 00:00:02,000\nXin chào\n';
    const upload = (file: Buffer, name: string, fields: Record<string, string>) => {
      const request = admin.post('/subtitles/upload').attach('file', file, name);
      return Object.entries(fields).reduce((r, [key, value]) => r.field(key, value), request);
    };

    it('are stored under a name of ours, whatever the file is called', async () => {
      const movie = await app.movie('phim-phu-de', { exclusiveOnly: true });
      const fields = { movieId: 'phim-phu-de', language: 'vi', label: 'Tiếng Việt' };
      const { id, url } = (await upload(Buffer.from(SRT), '../../../evil.html', fields).expect(201)).body as {
        id: string;
        url: string;
      };
      expect(url).toMatch(new RegExp(`/subtitles/${movie.id}/[0-9a-f-]{36}\\.srt$`));
      const shown = await app.anonymous().get(`/subtitles/proxy/${id}`).expect(200);
      expect(shown.headers['content-type']).toMatch(/^text\/plain/);
      expect(shown.text).toBe(SRT);
      await upload(Buffer.from('<script>alert(1)</script>'), 'a.srt', fields).expect(400);

      await upload(Buffer.from(SRT), 'en.srt', { ...fields, language: 'en', label: 'English' }).expect(201);
      const badges = () =>
        app.prisma.movie.findUnique({ where: { id: movie.id }, select: { isBilingual: true, lang: true } });
      expect(await badges()).toEqual({ isBilingual: true, lang: 'Vietsub' });
      await admin.delete(`/subtitles/${id}`).expect(200);
      expect(await badges()).toEqual({ isBilingual: false, lang: null });
      await app.anonymous().get(`/subtitles/proxy/${id}`).expect(404);
    });
  });

  describe('reports and notes', () => {
    it('reach the admins, and notes of an admin reach everyone', async () => {
      const user = await app.user('PRO');
      const movie = await app.movie('phim-loi');
      await user.post('/reports', { movieId: 'phim-loi', reason: 'Không có tiếng' }).expect(201);
      const list = (await admin.get('/reports').expect(200)).body as { reports: { id: string }[]; total: number };
      expect(list).toMatchObject({ total: 1, reports: [{ movie: { id: movie.id }, status: 'PENDING' }] });
      await user.get('/reports').expect(403);
      await admin.patch(`/reports/${list.reports[0].id}/status`, { status: 'XONG' }).expect(400);
      await admin.patch(`/reports/${list.reports[0].id}/status`, { status: 'RESOLVED' }).expect(200);

      const note = { title: 'Bảo trì', message: 'Tối nay', type: 'SYSTEM' };
      await admin.post('/admin/notifications', { ...note, linkUrl: 'javascript:alert(1)' }).expect(400);
      await admin.post('/admin/notifications', { ...note, linkUrl: '/tin-tuc' }).expect(200);
      expect(await notesOf(user)).toMatchObject([{ message: 'Tối nay', data: { linkUrl: '/tin-tuc' } }]);
      expect((await user.get('/sync/unread-count')).body).toMatchObject({ data: { count: 1 } });
      await user.patch('/sync/read-all').expect(200);
      expect((await user.get('/sync/unread-count')).body).toMatchObject({ data: { count: 0 } });
    });
  });
});
