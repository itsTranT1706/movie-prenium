import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { ScheduledRelease } from '../api/schedule.service.ts';
import { dayName, daysFrom, filterReleases, isReleased, monthRange, releaseDetail, releaseLabel, shortDate, vietnamNow, weekdayInitials } from './schedule.ts';

const release = (changes: Partial<ScheduledRelease> = {}): ScheduledRelease => ({
    id: 'tv:1:2:5', titleKey: 'tv:1', kind: 'episode', date: '2026-12-30', time: null, title: 'Phim', originalTitle: null, season: 2, episode: 5,
    lastEpisode: 5, episodeName: null, posterUrl: null, backdropUrl: null, genres: [], movie: null, isReminded: false, isFollowed: false, ...changes,
});

test('days are those of Vietnam and run across the year', () => {
    assert.deepEqual(vietnamNow(Date.parse('2026-12-30T17:05:00Z')), { day: '2026-12-31', time: '00:05' });
    assert.deepEqual(daysFrom('2026-12-30', 4), ['2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02']);
    assert.deepEqual(daysFrom('2026-12-30', 4).map((day) => dayName(day, '2026-12-30')), ['Hôm nay', 'Ngày mai', 'Thứ 6', 'Thứ 7']);
    assert.deepEqual(['2026-12-30', '2027-01-03'].map(weekdayInitials), ['T4', 'CN']);
    assert.equal(shortDate('2027-01-02'), '02/01');
    assert.equal(monthRange('2026-12-30', '2027-01-05'), 'Tháng 12, 2026 – Tháng 1, 2027');
    assert.equal(monthRange('2027-01-06', '2027-01-12'), 'Tháng 1, 2027');
});

test('a release is described by what is known of it', () => {
    assert.equal(releaseDetail(release()), 'Mùa 2 · Tập 5');
    assert.equal(releaseDetail(release({ season: null, lastEpisode: 6 })), 'Tập 5-6');
    const movie = release({ kind: 'movie', season: null, episode: null, lastEpisode: null });
    assert.equal(releaseLabel(movie), 'Phim mới');
    assert.equal(releaseDetail(movie), 'Phim mới · 2026');
});

test('on its own day a release is out only when its time is known and over', () => {
    const now = { day: '2026-12-30', time: '20:00' };
    assert.equal(isReleased(release(), now), false);
    assert.equal(isReleased(release({ time: '20:00' }), now), true);
    assert.equal(isReleased(release({ time: '20:30' }), now), false);
    assert.equal(isReleased(release({ date: '2026-12-29' }), now), true);
});

test('filters by kind and by what the viewer follows', () => {
    const items = [release({ id: 'a' }), release({ id: 'b', kind: 'movie', isFollowed: true })];
    const ids = (filter: Parameters<typeof filterReleases>[1]) => filterReleases(items, filter).map((item) => item.id);
    assert.deepEqual([ids('all'), ids('movie'), ids('episode'), ids('followed')], [['a', 'b'], ['b'], ['a'], ['b']]);
});
