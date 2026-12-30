import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ageLabel, allScores, awardsText, mainScore, scoreLogo } from './film-info.ts';

const info = { ageRating: 'PG-13', imdbRating: 8.4, rottenTomatoes: 92, metacritic: 79 };

test('a movie of KKPhim looks as before, whatever else it carries', () => {
    for (const movie of [{ rating: 8.1 }, { rating: 8.1, info }]) {
        assert.deepEqual(mainScore(movie), { source: 'IMDb', value: '8.1' });
        assert.deepEqual(allScores(movie), [{ source: 'IMDb', value: '8.1' }]);
        assert.equal(ageLabel(movie, 'T13'), 'T13');
    }
    assert.equal(ageLabel({ ageRating: 'T18' }, 'T13'), 'T18');
    assert.equal(mainScore({ rating: 0 }), null);
});

test('a movie we host shows each score under its own name', () => {
    const movie = { rating: 8.1, isExclusive: true, info };
    assert.deepEqual(mainScore(movie), { source: 'IMDb', value: '8.4' });
    assert.deepEqual(allScores(movie).map((s) => `${s.source} ${s.value}`), ['IMDb 8.4', 'Rotten Tomatoes 92%', 'Metacritic 79', 'TMDB 8.1']);
    assert.equal(ageLabel(movie, 'T13'), 'PG-13');
});

test('a movie we host without details shows TMDB and no invented age', () => {
    const movie = { rating: 6.24, isExclusive: true };
    assert.deepEqual(allScores(movie), [{ source: 'TMDB', value: '6.2' }]);
    assert.deepEqual(allScores({ ...movie, info: { ageRating: 'TV-PG' } }), [{ source: 'TMDB', value: '6.2' }]);
    assert.equal(ageLabel(movie, 'T13'), undefined);
});

test('a score of 0 percent is shown', () => {
    assert.deepEqual(allScores({ isExclusive: true, info: { rottenTomatoes: 0 } }), [{ source: 'Rotten Tomatoes', value: '0%' }]);
});

test('every score has its logo; Rotten Tomatoes turns green below 60', () => {
    assert.equal(scoreLogo('IMDb', '8.4'), '/scores/imdb.svg');
    assert.equal(scoreLogo('Metacritic', '79'), '/scores/metacritic.svg');
    assert.equal(scoreLogo('TMDB', '8.1'), '/scores/tmdb.svg');
    assert.equal(scoreLogo('Rotten Tomatoes', '60%'), '/scores/rt-fresh.svg');
    assert.equal(scoreLogo('Rotten Tomatoes', '59%'), '/scores/rt-rotten.svg');
});

test('awards in Vietnamese', () => {
    assert.equal(awardsText('Won 2 Oscars. 126 wins & 375 nominations total'), '2 giải Oscar · 126 giải thưởng, 375 đề cử');
    assert.equal(awardsText('Nominated for 1 Oscar. 3 wins & 1 nomination total'), '1 đề cử Oscar · 3 giải thưởng, 1 đề cử');
    assert.equal(awardsText('Won 59 Primetime Emmys. 397 wins & 655 nominations total'), '59 giải Primetime Emmy · 397 giải thưởng, 655 đề cử');
    assert.equal(awardsText('5 wins'), '5 giải thưởng');
    assert.equal(awardsText('2 nominations'), '2 đề cử');
    assert.equal(awardsText('Palme d’Or'), 'Palme d’Or');
});
