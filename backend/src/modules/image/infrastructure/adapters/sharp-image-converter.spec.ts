import sharp from 'sharp';
import { detectImageType, MAX_PIXELS, SharpImageConverter } from './sharp-image-converter';

const { toCleanWebp } = new SharpImageConverter();
const picture = (width = 8, height = 8) => sharp({ create: { width, height, channels: 3, background: '#123456' } });

describe('detectImageType', () => {
  it.each(['jpeg', 'png', 'webp', 'gif'] as const)('knows a %s by its bytes', async (type) => {
    expect(detectImageType(await picture().toFormat(type).toBuffer())).toBe(type);
  });

  it.each([
    ['text', Buffer.from('hello')],
    ['an SVG, which may hold scripts', Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script/></svg>')],
    ['a RIFF file that is not WebP', Buffer.from('RIFF\0\0\0\0WAVEfmt ')],
    ['nothing', Buffer.alloc(0)],
  ])('refuses %s', (_name, data) => {
    expect(detectImageType(data)).toBeNull();
  });
});

describe('toCleanWebp', () => {
  it('drops data hidden behind the picture', async () => {
    const polyglot = Buffer.concat([await picture().png().toBuffer(), Buffer.from('<?php system($_GET["c"]); ?>')]);
    expect((await toCleanWebp(polyglot)).includes('<?php')).toBe(false);
  });

  it('refuses a small file that unpacks to too many pixels', async () => {
    const side = Math.ceil(Math.sqrt(MAX_PIXELS)) + 1;
    const bomb = await picture(side, side).png({ compressionLevel: 9 }).toBuffer();
    expect(bomb.length).toBeLessThan(1_000_000);
    await expect(toCleanWebp(bomb)).rejects.toMatchObject({ code: 'IMAGE_INVALID' });
  });

  it('refuses the right first bytes with garbage behind them', async () => {
    const fake = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(500, 1)]);
    await expect(toCleanWebp(fake)).rejects.toMatchObject({ code: 'IMAGE_INVALID' });
  });
});
