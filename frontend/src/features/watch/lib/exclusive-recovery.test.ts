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

/** Plays from one second to another the way `timeupdate` reports it. */
const play = (r: ExclusiveRecovery, from: number, to: number) => { for (let t = from; t <= to; t += 0.5) r.played(t); };

test('after 30 seconds of real playback a later expiry is handled again', () => {
    const r = new ExclusiveRecovery();
    r.next(net(403));
    play(r, 100, 131);
    assert.equal(r.next(net(403)), 'refresh');
});

test('waiting, seeking or a few seconds of playback do not count as recovered', () => {
    const r = new ExclusiveRecovery();
    r.next(net(403));
    for (let i = 0; i < 200; i++) r.played(100);
    r.played(5000);
    play(r, 5000, 5010);
    assert.equal(r.next(net(403)), 'fail');
});

test('a video whose segments never load ends with an error instead of trying forever', () => {
    const r = new ExclusiveRecovery();
    const steps = [];
    for (let i = 0; i < 20; i++) { r.played(0); steps.push(r.next(net(502))); }
    assert.ok(steps.indexOf('fail') <= 4);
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
