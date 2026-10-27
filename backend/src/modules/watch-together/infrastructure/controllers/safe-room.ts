/**
 * Public view of a room: no password hash and no per-socket identifiers
 * (socket ids are credentials-adjacent: they address a live connection).
 */
export function toSafeRoom<T extends Record<string, any> | null | undefined>(
  room: T,
): any {
  if (!room) return room;
  const { password: _password, participants, ...rest } = room as Record<string, any>;
  return {
    ...rest,
    ...(Array.isArray(participants)
      ? {
          participants: participants.map((p) => {
            const { socketId: _socketId, ...safe } = p ?? {};
            return safe;
          }),
        }
      : {}),
  };
}
