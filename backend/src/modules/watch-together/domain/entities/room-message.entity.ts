import { MessageType } from '@prisma/client';

export interface RoomMessage {
  id: string;
  roomId: string;
  userId: string;
  content: string;
  type: MessageType;
  createdAt: Date;
  // Optional user details for display
  user?: {
    name: string;
    avatar: string;
  };
}

export interface CreateMessageData {
  roomId: string;
  userId: string;
  content: string;
  type: MessageType;
}
