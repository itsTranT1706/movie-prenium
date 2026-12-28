export type RoomErrorReason =
  | 'UNAUTHORIZED'
  | 'SESSION_ENDED'
  | 'ROOM_NOT_FOUND'
  | 'ROOM_ENDED'
  | 'ROOM_FULL'
  | 'ROOM_PASSWORD_REQUIRED'
  | 'ROOM_PASSWORD_WRONG'
  | 'ROOM_PASSWORD_LOCKED'
  | 'TOO_FAST'
  | 'INVALID'
  | 'FAILED';

const ERRORS: Record<RoomErrorReason, { code: number; message: string }> = {
  UNAUTHORIZED: { code: 401, message: 'Unauthorized' },
  SESSION_ENDED: { code: 401, message: 'Phiên đăng nhập đã kết thúc' },
  ROOM_NOT_FOUND: { code: 404, message: 'Không tìm thấy phòng' },
  ROOM_ENDED: { code: 403, message: 'Phòng này đã đóng' },
  ROOM_FULL: { code: 403, message: 'Phòng đã đủ người' },
  ROOM_PASSWORD_REQUIRED: { code: 401, message: 'Phòng này cần mật khẩu' },
  ROOM_PASSWORD_WRONG: { code: 401, message: 'Mật khẩu phòng không đúng' },
  ROOM_PASSWORD_LOCKED: { code: 429, message: 'Mật khẩu bị thử sai quá nhiều lần, hãy đợi rồi thử lại' },
  TOO_FAST: { code: 429, message: 'Bạn gửi tin nhắn quá nhanh' },
  INVALID: { code: 400, message: 'Yêu cầu không hợp lệ' },
  FAILED: { code: 500, message: 'Không thực hiện được, hãy thử lại' },
};

/** Why the room said no. `reason` is what clients act on. */
export class RoomError extends Error {
  constructor(
    readonly reason: RoomErrorReason,
    readonly retryAfterSec?: number,
  ) {
    super(ERRORS[reason].message);
  }

  toEvent() {
    return {
      ...ERRORS[this.reason],
      reason: this.reason,
      ...(this.retryAfterSec && { retryAfterSec: this.retryAfterSec }),
    };
  }
}
