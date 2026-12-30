import type { Room, RoomParticipant } from '../../domain/entities/room.entity';

/** A socket id addresses a live connection, so it stays here. */
const toMember = ({ socketId: _, ...member }: RoomParticipant) => member;

/** A room as its visitors see it: whether it has a password, never the hash. */
export function toRoomView({ password, participants, ...room }: Room) {
  return { ...room, hasPassword: !!password, ...(participants && { participants: participants.map(toMember) }) };
}

/**
 * A room looked up by its code or id. Behind a password, someone who is not in it learns enough to recognise the room and
 * be asked for the password; who is inside, what they watch and their voice channel come with joining.
 */
export function toRoomFor(userId: string | undefined, room: Room) {
  const isInside = !!userId && (room.ownerId === userId || !!room.participants?.some((p) => p.userId === userId));
  if (!room.password || isInside) return toRoomView(room);
  const { id, publicCode, title, visibility, status, currentParticipants, maxParticipants } = room;
  return { id, publicCode, title, visibility, status, currentParticipants, maxParticipants, hasPassword: true };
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
