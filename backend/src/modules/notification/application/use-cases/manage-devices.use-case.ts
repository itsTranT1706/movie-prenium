import { Inject, Injectable } from '@nestjs/common';
import { DEVICE_TOKEN_REPOSITORY, DeviceTokenRepositoryPort } from '../../domain';
import { RegisterDeviceDto } from '../dto/notification.dto';

/** Which phones get the notifications of a user. */
@Injectable()
export class ManageDevicesUseCase {
  constructor(@Inject(DEVICE_TOKEN_REPOSITORY) private readonly devices: DeviceTokenRepositoryPort) {}

  register(userId: string, { token, platform }: RegisterDeviceDto): Promise<void> {
    return this.devices.save(userId, token.trim(), platform === 'ios' ? 'ios' : 'android');
  }

  remove(userId: string, token: string): Promise<void> {
    return this.devices.delete(userId, token.trim());
  }
}
