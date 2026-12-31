import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@/shared/domain';
import { SCHEDULE_REPOSITORY, ScheduleRepositoryPort } from '../../domain';

/** Turns the reminder of one title on or off. */
@Injectable()
export class SetReminderUseCase {
  constructor(@Inject(SCHEDULE_REPOSITORY) private readonly schedule: ScheduleRepositoryPort) {}

  async execute(userId: string, titleKey: string, isOn: boolean): Promise<void> {
    if (isOn && !(await this.schedule.hasTitle(titleKey))) {
      throw new AppError(404, 'SCHEDULE_TITLE_NOT_FOUND', 'Phim không có trong lịch chiếu');
    }
    await this.schedule.setReminder(userId, titleKey, isOn);
  }
}
