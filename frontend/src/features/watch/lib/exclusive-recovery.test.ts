import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ExclusiveRecovery, playbackErrorMessage } from './exclusive-recovery.ts';

const net = (status?: number, fatal = true) => ({ fatal, kind: 'network' as const, status });

test('an expired link is replaced once, without waiting for a fatal error', () => {
    const r = new ExclusiveRecovery();
    assert.equal(r.next(net(403, false)), 'refresh');
    assert.equal(r.next(net(403, false)), 'ignore');
    assert.equal(r.next(net(403)), 'fail');
});

test('a rejected license is replaced once', () => {
    const r = new ExclusiveRecovery();
    assert.equal(r.next({ fatal: true, kind: 'key' }), 'refresh');
    assert.equal(r.next({ fatal: true, kind: 'key' }), 'fail');
});

test('after a stretch of good playback a later expiry is handled again', () => {
    const r = new ExclusiveRecovery();
    r.next(net(403));
    r.healthy();
    assert.equal(r.next(net(403)), 'refresh');
});

test('a dropped network is retried, then the link is renewed, then it gives up', () => {
    const r = new ExclusiveRecovery();
    assert.deepEqual([1, 2, 3, 4, 5].map(() => r.next(net())), ['restart', 'restart', 'restart', 'refresh', 'fail']);
});

test('a decoding error is recovered twice', () => {
    const r = new ExclusiveRecovery();
    assert.deepEqual([1, 2, 3].map(() => r.next({ fatal: true, kind: 'media' })), ['recover', 'recover', 'fail']);
});

test('minor errors are left to hls.js', () => {
    const r = new ExclusiveRecovery();
    assert.equal(r.next(net(undefined, false)), 'ignore');
    assert.equal(r.next({ fatal: false, kind: 'key' }), 'ignore');
    assert.equal(r.next({ fatal: true, kind: 'other' }), 'fail');
});

test('the message says what the viewer can do', () => {
    assert.match(playbackErrorMessage(503), /bảo trì/);
    assert.match(playbackErrorMessage(404), /chưa có nguồn/);
    assert.match(playbackErrorMessage(429), /một phút/);
    assert.match(playbackErrorMessage(undefined), /kết nối/);
});
