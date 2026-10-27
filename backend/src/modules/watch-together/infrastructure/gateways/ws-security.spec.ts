import {
  extractAccessToken,
  sanitizeControl,
  sanitizeChatContent,
  SlidingWindowLimiter,
  canControlPlayback,
} from './ws-security';

describe('extractAccessToken', () => {
  it('reads handshake auth token', () => {
    expect(extractAccessToken({ auth: { token: 'abc' } })).toBe('abc');
  });

  it('reads Bearer authorization header', () => {
    expect(extractAccessToken({ headers: { authorization: 'Bearer xyz' } })).toBe('xyz');
  });

  it('prefers auth token and rejects empty or non-string values', () => {
    expect(extractAccessToken({ auth: { token: 'a' }, headers: { authorization: 'Bearer b' } })).toBe('a');
    expect(extractAccessToken({ auth: { token: '' } })).toBeNull();
    expect(extractAccessToken({ auth: { token: 42 as any } })).toBeNull();
    expect(extractAccessToken({})).toBeNull();
  });
});

describe('sanitizeControl', () => {
  const valid = { action: 'PLAY', state: 'playing', videoTime: 12.5, serverTime: 1, playbackRate: 1 };

  it('stamps serverTime with the server clock and ignores the client value', () => {
    const out = sanitizeControl(valid, 5000);
    expect(out).toEqual({ action: 'PLAY', state: 'playing', videoTime: 12.5, serverTime: 5000, playbackRate: 1 });
  });

  it.each([
    ['unknown action', { ...valid, action: 'HACK' }],
    ['bad state', { ...valid, state: 'running' }],
    ['NaN time', { ...valid, videoTime: NaN }],
    ['negative time', { ...valid, videoTime: -1 }],
    ['absurd time', { ...valid, videoTime: 1e9 }],
    ['zero rate', { ...valid, playbackRate: 0 }],
    ['huge rate', { ...valid, playbackRate: 100 }],
    ['string time', { ...valid, videoTime: '5' }],
  ])('rejects %s', (_name, control) => {
    expect(sanitizeControl(control as any, 1)).toBeNull();
  });

  it('rejects non-objects', () => {
    expect(sanitizeControl(null as any, 1)).toBeNull();
    expect(sanitizeControl('x' as any, 1)).toBeNull();
  });
});

describe('sanitizeChatContent', () => {
  it('trims and accepts normal text', () => {
    expect(sanitizeChatContent('  xin chào  ')).toBe('xin chào');
  });

  it('rejects empty, non-string and over-long content', () => {
    expect(sanitizeChatContent('   ')).toBeNull();
    expect(sanitizeChatContent(5 as any)).toBeNull();
    expect(sanitizeChatContent('a'.repeat(501))).toBeNull();
    expect(sanitizeChatContent('a'.repeat(500))).toHaveLength(500);
  });
});

describe('SlidingWindowLimiter', () => {
  it('allows up to max per window then blocks, per key', () => {
    const l = new SlidingWindowLimiter(3, 1000);
    expect([1, 2, 3].map(() => l.allow('u1', 0))).toEqual([true, true, true]);
    expect(l.allow('u1', 10)).toBe(false);
    expect(l.allow('u2', 10)).toBe(true);
  });

  it('allows again after the window slides', () => {
    const l = new SlidingWindowLimiter(1, 1000);
    expect(l.allow('u', 0)).toBe(true);
    expect(l.allow('u', 500)).toBe(false);
    expect(l.allow('u', 1001)).toBe(true);
  });

  it('forgets a key on delete', () => {
    const l = new SlidingWindowLimiter(1, 1000);
    l.allow('u', 0);
    l.delete('u');
    expect(l.allow('u', 1)).toBe(true);
  });
});

describe('canControlPlayback', () => {
  it('only owner and moderator can control', () => {
    expect(canControlPlayback('OWNER')).toBe(true);
    expect(canControlPlayback('MODERATOR')).toBe(true);
    expect(canControlPlayback('VIEWER')).toBe(false);
    expect(canControlPlayback(undefined)).toBe(false);
  });
});
