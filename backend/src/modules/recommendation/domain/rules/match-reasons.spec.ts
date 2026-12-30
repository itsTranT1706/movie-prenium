import type { LikedMovie } from '../entities/match.entity';
import { matchReasons } from './match-reasons';

const movie = {
  id: 'dune',
  title: 'Dune',
  genres: ['Khoa Học', 'Viễn Tưởng', 'Phiêu Lưu'],
  castNames: ['Zendaya', 'Timothée Chalamet'],
  directors: ['Denis Villeneuve'],
};
const liked = (title: string, changes: Partial<LikedMovie> = {}): LikedMovie => ({
  id: title,
  title,
  genres: [],
  castNames: [],
  directors: [],
  isLoved: false,
  ...changes,
});

describe('matchReasons', () => {
  it('names what the viewer has in common with the movie', () => {
    const runner = liked('Blade Runner 2049', { isLoved: true, directors: ['Denis Villeneuve'] });
    const history = [
      runner,
      liked('A', { genres: ['Viễn Tưởng'], castNames: ['Timothée Chalamet'] }),
      liked('B', { genres: ['viễn tưởng ', 'Khoa Học'], castNames: ['timothée chalamet'] }),
      liked('C', { genres: ['Viễn Tưởng', 'Khoa Học'] }),
      liked('D', { genres: ['Khoa Học', 'Phiêu Lưu'] }),
    ];
    expect(matchReasons(movie, history, runner)).toEqual([
      'Bạn thường xem phim Khoa Học, Viễn Tưởng',
      'Có Timothée Chalamet, diễn viên trong 2 phim bạn đã xem hoặc yêu thích',
      'Tương đồng với Blade Runner 2049 bạn yêu thích',
    ]);
    expect(matchReasons(movie, [runner], null)).toEqual(['Cùng đạo diễn với Blade Runner 2049 bạn yêu thích']);
  });

  it('says nothing that the history does not show', () => {
    const history = [
      liked('A', { genres: ['Khoa Học'], castNames: ['Zendaya'] }),
      liked('B', { genres: ['Khoa Học'] }),
      liked('C', { genres: ['Hài'] }),
    ];
    expect(matchReasons(movie, history, null)).toEqual([]);
  });

  it('does not call three movies among many a habit', () => {
    const three = ['A', 'B', 'C'].map((title) => liked(title, { genres: ['Khoa Học'] }));
    const others = Array.from({ length: 17 }, (_, i) => liked(`x${i}`));
    expect(matchReasons(movie, three, null)).toHaveLength(1);
    expect(matchReasons(movie, [...three, ...others], null)).toEqual([]);
  });
});
