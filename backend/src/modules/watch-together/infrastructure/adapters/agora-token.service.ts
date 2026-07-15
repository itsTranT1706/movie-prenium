import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  RtcTokenBuilder,
  RtcRole,
  RtmTokenBuilder,
  RtmRole,
} from 'agora-access-token';
import {
  IAgoraTokenService,
  AgoraRole,
} from '../../domain/ports/agora-token.service.port';

@Injectable()
export class AgoraTokenService implements IAgoraTokenService {
  private appId: string;
  private appCertificate: string;

  constructor(private configService: ConfigService) {
    this.appId = (this.configService.get<string>('AGORA_APP_ID') || '').trim();
    this.appCertificate =
      (this.configService.get<string>('AGORA_APP_CERTIFICATE') || '').trim();

    if (!this.appId || !this.appCertificate) {
      console.warn('Agora credentials not found in configuration');
    }
  }

  async generateRtcToken(
    channelName: string,
    uid: number,
    role: AgoraRole,
  ): Promise<string> {
    const rtcRole =
      role === AgoraRole.PUBLISHER ? RtcRole.PUBLISHER : RtcRole.SUBSCRIBER;
    const expirationTimeInSeconds = 3600;
    const currentTimestamp = Math.floor(Date.now() / 1000);
    const privilegeExpiredTs = currentTimestamp + expirationTimeInSeconds;

    return RtcTokenBuilder.buildTokenWithUid(
      this.appId,
      this.appCertificate,
      channelName,
      uid,
      rtcRole,
      privilegeExpiredTs,
    );
  }

  async generateRtmToken(userId: string): Promise<string> {
    const expirationTimeInSeconds = 3600;
    const currentTimestamp = Math.floor(Date.now() / 1000);
    const privilegeExpiredTs = currentTimestamp + expirationTimeInSeconds;

    return RtmTokenBuilder.buildToken(
      this.appId,
      this.appCertificate,
      userId,
      RtmRole.Rtm_User,
      privilegeExpiredTs,
    );
  }
}
