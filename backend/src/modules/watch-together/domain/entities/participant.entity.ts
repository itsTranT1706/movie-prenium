import { ParticipantRole } from '@prisma/client';
export { ParticipantRole };

export interface Participant {
  id: string;
  userId: string;
  roomId: string;
  role: ParticipantRole;
  isVideoEnabled: boolean;
  isAudioEnabled: boolean;
  socketId: string;
  agoraUid: number;
  joinedAt: Date;
  // Optional user details for display
  user?: {
    name: string;
    avatar: string;
  };
}

export interface CreateParticipantData {
  userId: string;
  roomId: string;
  role: ParticipantRole;
  socketId: string;
  agoraUid: number;
}
