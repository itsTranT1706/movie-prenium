export class MovieCastMember {
  id: number;
  name: string;
  originalName: string;
  character: string;
  profileUrl: string | null;
  order: number;

  constructor(props: MovieCastMember) {
    Object.assign(this, props);
  }
}
