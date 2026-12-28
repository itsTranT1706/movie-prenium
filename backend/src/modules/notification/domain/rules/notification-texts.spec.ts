import { movieLink, replyText, upvoteText } from './notification-texts';

describe('notification texts', () => {
  it('link to the page of the movie, whatever we know about it', () => {
    expect(movieLink({ id: 'uuid', slug: 'dune', externalId: '693134' })).toBe('/movies/dune.tmdb.eutq');
    expect(movieLink({ id: 'uuid', slug: 'dune', externalId: 'dune' })).toBe('/movies/dune');
    expect(movieLink({ id: 'uuid', slug: null, externalId: '1' })).toBe('/movies/uuid');
  });

  it('quote only the start of a long comment', () => {
    const { message, data } = replyText('An', 'x'.repeat(80), 'c1', '/movies/dune');
    expect(message).toBe(`An đã trả lời bình luận của bạn: "${'x'.repeat(50)}..."`);
    expect(data.linkUrl).toBe('/movies/dune?commentId=c1');
  });

  it('name the person for the first like and the number after that', () => {
    const text = (n: number) =>
      upvoteText(n, 'An', { id: 'c', content: 'hay' }, { title: 'Dune', page: '/movies/dune' });
    expect(text(1).message).toContain('An đã thích');
    expect(text(50)).toMatchObject({ title: 'Bình luận siêu cấp! ⭐', data: { milestone: 50 } });
  });
});
