import { Type } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';

const PAGES = { message: 'pages must be between 1 and 5' };

export class SyncActorsDto {
  /** Of 20 actors each; a page takes over a minute. */
  @IsOptional() @Type(() => Number) @IsInt(PAGES) @Min(1, PAGES) @Max(5, PAGES) pages = 1;
}
