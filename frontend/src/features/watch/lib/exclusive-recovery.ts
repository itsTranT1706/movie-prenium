export interface PlaybackFailure {
    fatal: boolean;
    kind: 'network' | 'media' | 'key' | 'other';
    /** HTTP status of the failed request, when there was one. */
    status?: number;
}

/** refresh: ask the backend for a new link and token, and go on from the same second. */
export type RecoveryStep = 'ignore' | 'restart' | 'recover' | 'refresh' | 'fail';

const MAX_RESTARTS = 3;
const MAX_MEDIA_RECOVERIES = 2;
/** This much playback without an error counts as recovered. */
const HEALTHY_AFTER_S = 30;
/** A bigger step between two reports is a seek. */
const MAX_STEP_S = 2;

/** Decides what to do about an error of a self-hosted video: its link lives 6 hours and its DRM token 5 minutes. */
export class ExclusiveRecovery {
    private refreshed = false;
    private restarts = 0;
    private mediaRecoveries = 0;
    private lastTime = 0;
    private playedFor = 0;

    /** Report the video's time as it plays. After a stretch of real playback, later errors are new ones. */
    played(time: number) {
        const step = time - this.lastTime;
        this.lastTime = time;
        if (step <= 0 || step > MAX_STEP_S) return;
        this.playedFor += step;
        if (this.playedFor < HEALTHY_AFTER_S) return;
        this.playedFor = 0;
        this.refreshed = false;
        this.restarts = 0;
        this.mediaRecoveries = 0;
    }

    next(failure: PlaybackFailure): RecoveryStep {
        const step = this.decide(failure);
        if (step !== 'ignore') this.playedFor = 0;
        return step;
    }

    private decide(failure: PlaybackFailure): RecoveryStep {
        if (failure.status === 403 && !this.refreshed) return this.refresh();
        if (!failure.fatal) return 'ignore';
        if (failure.kind === 'network' && failure.status !== 403 && this.restarts < MAX_RESTARTS) {
            this.restarts++;
            return 'restart';
        }
        if (failure.kind === 'media') {
            if (this.mediaRecoveries >= MAX_MEDIA_RECOVERIES) return 'fail';
            this.mediaRecoveries++;
            return 'recover';
        }
        if (failure.kind === 'other' || this.refreshed) return 'fail';
        return this.refresh();
    }

    private refresh(): RecoveryStep {
        this.refreshed = true;
        return 'refresh';
    }
}

/** Why the backend gave no playback data, by HTTP status (undefined: it could not be reached). */
export function playbackErrorMessage(status: number | undefined): string {
    switch (status) {
        case 503: return 'Nguồn đặc quyền đang bảo trì';
        case 404: return 'Tạm thời chưa có nguồn';
        case 429: return 'Bạn mở video quá nhanh, hãy thử lại sau một phút';
        case 401: return 'Phiên đăng nhập đã hết hạn, hãy đăng nhập lại';
        default: return 'Không lấy được video, hãy kiểm tra kết nối mạng';
    }
}

export const DRM_UNSUPPORTED = 'Trình duyệt này chưa hỗ trợ phim được bảo vệ. Hãy dùng Chrome, Edge, Firefox hoặc app PhePhim';
