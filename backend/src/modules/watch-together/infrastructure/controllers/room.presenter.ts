import type { Room, RoomParticipant } from '../../domain/entities/room.entity';

/** A socket id addresses a live connection, so it stays here. */
const toMember = ({ socketId: _, ...member }: RoomParticipant) => member;

/** A room as its visitors see it: whether it has a password, never the hash. */
export function toRoomView({ password, participants, ...room }: Room) {
  return { ...room, hasPassword: !!password, ...(participants && { participants: participants.map(toMember) }) };
}

/** A room in a list. */
export function toRoomCard({
  id,
  title,
  currentParticipants,
  maxParticipants,
  createdAt,
  status,
  password,
  owner,
  movie,
}: Room) {
  return { id, title, currentParticipants, maxParticipants, createdAt, status, hasPassword: !!password, owner, movie };
}

export { toMember };
