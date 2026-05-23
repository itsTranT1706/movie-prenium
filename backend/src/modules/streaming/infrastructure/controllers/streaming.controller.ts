import { Controller, Get, Param, Req, UseGuards } from '@nestjs/common';
import { RolesGuard, TierGuard, JwtAuthGuard } from '@/modules/auth/infrastructure/guards';
import { GetStreamUseCase } from '../../application';

// @UseGuards(TierGuard)
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('streaming')
export class StreamingController {
  constructor(private readonly getStreamUseCase: GetStreamUseCase) {}

  @Get(':movieId')
  async getStream(@Req() req: any, @Param('movieId') movieId: string) {
    const result = await this.getStreamUseCase.execute({
      userId: req.user.userId,
      movieId,
    });

    if (result.isFailure) {
      return { success: false, error: result.error.message };
    }

    return {
      success: true,
      data: result.value,
    };
  }
}
