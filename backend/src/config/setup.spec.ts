import express from 'express';
import request from 'supertest';
import { trustProxy } from './setup';

describe('trustProxy', () => {
  it.each([
    [undefined, 1],
    ['', 1],
    ['1', 1],
    ['2', 2],
    ['loopback', 'loopback'],
  ])('%j becomes %j', (value, expected) => {
    expect(trustProxy(value)).toBe(expected);
  });

  it('makes Express see the visitor instead of the proxy', async () => {
    const app = express();
    app.set('trust proxy', trustProxy('1'));
    app.get('/', (req, res) => void res.send(req.ip));
    const res = await request(app).get('/').set('X-Forwarded-For', '6.6.6.6, 203.0.113.7');
    // The last hop is what our proxy wrote; the first could be anything the visitor made up.
    expect(res.text).toBe('203.0.113.7');
  });
});
