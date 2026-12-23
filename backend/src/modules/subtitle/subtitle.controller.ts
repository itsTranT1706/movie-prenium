import {
  Controller,
  Post,
  Get,
  Delete,
  Param,
  Query,
  Body,
  UseInterceptors,
  UploadedFile,
  UseGuards,
  Res,
} from '@nestjs/common';
import { Response } from 'express';
import { SubtitleService } from './subtitle.service';
import { FileInterceptor } from '@nestjs/platform-express';
import { Roles } from '@/shared/infrastructure/auth/guards';
import { Public } from '@/shared/infrastructure/auth/decorators';

@Controller('subtitles')
export class SubtitleController {
  constructor(private readonly subtitleService: SubtitleService) {}

  @Post('upload')
  @Roles('ADMIN')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 5 * 1024 * 1024, files: 1 } }))
  async uploadSubtitle(
    @UploadedFile() file: Express.Multer.File,
    @Body('movieId') movieId: string,
    @Body('language') language: string,
    @Body('label') label: string,
    @Body('episodeNumber') episodeNumber?: string,
    @Body('isDefault') isDefault?: string,
  ) {
    return this.subtitleService.uploadSubtitle(
      file,
      movieId,
      language,
      label,
      episodeNumber ? Number(episodeNumber) : undefined,
      isDefault === 'true',
    );
  }

  @Public()
  @Get('proxy/:id')
  async proxySubtitle(@Param('id') id: string, @Res() res: Response) {
    try {
      const text = await this.subtitleService.proxySubtitle(id);
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      return res.send(text);
    } catch (error) {
      return res.status(404).send('Subtitle not found');
    }
  }

  @Public()
  @Get(':movieId')
  async getSubtitles(
    @Param('movieId') movieId: string,
    @Query('episodeNumber') episodeNumber?: string,
  ) {
    return this.subtitleService.getSubtitles(
      movieId,
      episodeNumber ? Number(episodeNumber) : undefined,
    );
  }

  @Delete(':id')
  @Roles('ADMIN')
  async deleteSubtitle(@Param('id') id: string) {
    return this.subtitleService.deleteSubtitle(id);
  }
}
