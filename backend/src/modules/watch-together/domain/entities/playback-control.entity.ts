export interface PlaybackControl {
  action: PlaybackAction;
  timestamp: number;
  currentTime?: number;
}

export enum PlaybackAction {
  PLAY = 'PLAY',
  PAUSE = 'PAUSE',
  SEEK = 'SEEK',
}
