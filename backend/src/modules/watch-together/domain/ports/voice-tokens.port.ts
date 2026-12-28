/** Tokens for the voice chat of the web app. */
export interface VoiceTokensPort {
  /** Empty while voice chat is not configured: rooms work without it. */
  tokenFor(channel: string, uid: number): string;
}

export const VOICE_TOKENS = Symbol('VOICE_TOKENS');
