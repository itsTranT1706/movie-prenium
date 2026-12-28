import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  Param,
  Post,
  Query,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Public } from '@/shared/infrastructure/auth/decorators';
import { Roles } from '@/shared/infrastructure/auth/guards';
import {
  DeleteSubtitleUseCase,
  GetSubtitlesUseCase,
  ReadSubtitleUseCase,
  SubtitlesQuery,
  UploadSubtitleDto,
  UploadSubtitleUseCase,
} from '../../application';

const MAX_SUBTITLE_BYTES = 5 * 1024 * 1024;

@Controller('subtitles')
export class SubtitleController {
  constructor(
    private readonly uploadSubtitle: UploadSubtitleUseCase,
    private readonly getSubtitles: GetSubtitlesUseCase,
    private readonly readSubtitle: ReadSubtitleUseCase,
    private readonly deleteSubtitle: DeleteSubtitleUseCase,
  ) {}

  @Post('upload')
  @Roles('ADMIN')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: MAX_SUBTITLE_BYTES, files: 1, fields: 10 } }))
  upload(@UploadedFile() file: Express.Multer.File | undefined, @Body() dto: UploadSubtitleDto) {
    return this.uploadSubtitle.execute(file?.buffer, dto);
  }

  @Public()
  @Get('proxy/:id')
  @Header('Content-Type', 'text/plain; charset=utf-8')
  read(@Param('id') id: string) {
    return this.readSubtitle.execute(id);
  }

  @Public()
  @Get(':movieId')
  list(@Param('movieId') movieId: string, @Query() { episodeNumber }: SubtitlesQuery) {
    return this.getSubtitles.execute(movieId, episodeNumber);
  }

  @Get(':movieId/all')
  @Roles('ADMIN')
  listAll(@Param('movieId') movieId: string) {
    return this.getSubtitles.ofEveryEpisode(movieId);
  }

  @Delete(':id')
  @Roles('ADMIN')
  async remove(@Param('id') id: string) {
    await this.deleteSubtitle.execute(id);
    return { message: 'Subtitle deleted successfully' };
  }
}
