import { parseSeasonTitle } from './season-title';

it.each([
  ['Squid Game (Phần 2)', 'Squid Game', 2],
  ['Rocky Part IV', 'Rocky', 4],
  ['Doraemon - Season 12', 'Doraemon', 12],
  ['Friends: Mùa IX', 'Friends', 9],
  ['Dune', 'Dune', null],
  ['Partners', 'Partners', null],
])('parseSeasonTitle(%j)', (title, name, season) => expect(parseSeasonTitle(title)).toEqual({ name, season }));
