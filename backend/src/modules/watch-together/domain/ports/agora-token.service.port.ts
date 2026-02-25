export enum AgoraRole {
  PUBLISHER = 1,
  SUBSCRIBER = 2,
}

export interface IAgoraTokenService {
  generateRtcToken(
    channelName: string,
    uid: number,
    role: AgoraRole,
  ): Promise<string>;
  generateRtmToken(userId: string): Promise<string>;
}

export const AGORA_TOKEN_SERVICE = Symbol('AGORA_TOKEN_SERVICE');
