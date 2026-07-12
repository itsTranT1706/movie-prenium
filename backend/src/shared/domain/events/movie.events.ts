export class MovieSavedEvent {
  constructor(
    public readonly movieId: string,
    public readonly mediaType: string,
  ) {}
}
