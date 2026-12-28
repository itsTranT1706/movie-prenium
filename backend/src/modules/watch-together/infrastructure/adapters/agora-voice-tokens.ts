import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { RtcRole, RtcTokenBuilder } from 'agora-access-token';
import { VoiceTokensPort } from '../../domain';

const VALID_SEC = 3600;

@Injectable()
export class AgoraVoiceTokens implements VoiceTokensPort {
  private readonly appId: string;
  private readonly certificate: string;

  constructor(config: ConfigService) {
    this.appId = config.get<string>('AGORA_APP_ID', '').trim();
    this.certificate = config.get<string>('AGORA_APP_CERTIFICATE', '').trim();
  }

  tokenFor(channel: string, uid: number): string {
    if (!this.appId || !this.certificate) return '';
    const expiresAt = Math.floor(Date.now() / 1000) + VALID_SEC;
    return RtcTokenBuilder.buildTokenWithUid(this.appId, this.certificate, channel, uid, RtcRole.PUBLISHER, expiresAt);
  }
}
