import type { LinkedMovie } from './linked-movie.entity';

export class ActorProfile {
  id: number;
  name: string;
  biography: string;
  birthday: string | null;
  deathday: string | null;
  placeOfBirth: string | null;
  profileUrl: string | null;
  knownForDepartment: string;
  movies: LinkedMovie[];

  constructor(props: ActorProfile) {
    Object.assign(this, props);
  }
}
