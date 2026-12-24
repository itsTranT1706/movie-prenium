import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openThroughTunnel } from './tunnel.ts';

function headersSentTo(url: string) {
    const sent: Record<string, string> = {};
    let opened = false;
    openThroughTunnel({
        open: () => { opened = true; },
        setRequestHeader: (name: string, value: string) => { assert.ok(opened, 'a header can only be set after open()'); sent[name] = value; },
    } as unknown as XMLHttpRequest, url);
    return sent;
}

test('requests through ngrok ask it to skip its warning page', () => {
    for (const host of ['a-b.ngrok-free.dev', 'a.ngrok-free.app', 'a.ngrok.app', 'a.ngrok.io']) {
        assert.deepEqual(headersSentTo(`https://${host}/v/1.x/videos/1/master.m3u8`), { 'ngrok-skip-browser-warning': '1' }, host);
    }
});

test('other hosts get no extra header, which would cost a preflight request', () => {
    for (const url of ['https://video.example.com/v/1/a.m4s', 'https://ngrok.example.com/a', 'https://evil-ngrok-free.dev.example.com/a']) assert.deepEqual(headersSentTo(url), {});
});
