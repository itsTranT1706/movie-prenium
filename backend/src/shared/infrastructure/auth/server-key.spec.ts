import { isServerCall } from './server-key';

describe('isServerCall', () => {
  const before = process.env.SERVER_API_KEY;
  afterEach(() => (process.env.SERVER_API_KEY = before));

  it('accepts the configured key only', () => {
    process.env.SERVER_API_KEY = 'khoa';
    expect(isServerCall({ 'x-server-api-key': 'khoa' })).toBe(true);
    expect(isServerCall({ 'x-server-api-key': 'khoa-khac' })).toBe(false);
    expect(isServerCall({ 'x-server-api-key': ['khoa', 'khoa'] })).toBe(false);
    expect(isServerCall({})).toBe(false);
    expect(isServerCall(undefined)).toBe(false);
  });

  it('is off without a configured key', () => {
    process.env.SERVER_API_KEY = '';
    expect(isServerCall({ 'x-server-api-key': '' })).toBe(false);
  });
});
