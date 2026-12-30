/** Only the fields we read. Everything TMDB sends besides these is ignored on purpose. */
export interface TmdbGenre {
  id: number;
  name: string;
}

interface TmdbTitle {
  id: number;
  overview: string | null;
  poster_path: string | null;
  backdrop_path: string | null;
  vote_average: number;
  original_language?: string;
  imdb_id?: string | null;
  genres?: TmdbGenre[];
}

export interface TmdbMovie extends TmdbTitle {
  title: string;
  original_title: string;
  release_date: string | null;
  runtime?: number;
  belongs_to_collection?: { id: number; name: string } | null;
}

export interface TmdbShow extends TmdbTitle {
  name: string;
  original_name: string;
  first_air_date: string | null;
  episode_run_time?: number[];
}

export interface TmdbVideo {
  key: string;
  site: string;
  type: string;
  official: boolean;
}

export interface TmdbImage {
  file_path: string;
  iso_639_1: string | null;
}

export interface TmdbImages {
  backdrops: TmdbImage[];
  logos: TmdbImage[];
  posters: TmdbImage[];
}

export interface TmdbCastMember {
  id: number;
  name: string;
  original_name: string;
  character: string;
  profile_path: string | null;
  order: number;
}

export interface TmdbCrewMember {
  id: number;
  name: string;
  original_name: string;
  job: string;
}

export interface TmdbCredits {
  cast: TmdbCastMember[];
  crew: TmdbCrewMember[];
}

/** An entry of a person's filmography: a film has `title`, a show has `name`. */
export type TmdbCredit = TmdbTitle &
  (
    | { media_type: 'movie'; title: string; original_title: string; release_date: string | null }
    | { media_type: 'tv'; name: string; original_name: string; first_air_date: string | null }
  );

export interface TmdbPerson {
  id: number;
  name: string;
  original_name?: string;
  also_known_as?: string[];
  biography: string;
  birthday: string | null;
  deathday: string | null;
  known_for_department: string;
  place_of_birth: string | null;
  profile_path: string | null;
}

export interface TmdbCollection {
  id: number;
  name: string;
  overview: string | null;
  poster_path: string | null;
  backdrop_path: string | null;
  parts?: TmdbMovie[];
}

export interface TmdbPage<T> {
  page: number;
  results: T[];
}
