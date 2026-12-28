import { ChatEvent, EpisodeEvent, JoinEvent, PlaybackEvent, ReactionEvent, readEvent } from './room-events.dto';

const command = { action: 'PLAY', state: 'playing', videoTime: 12.5, playbackRate: 1 };
const play = (over: object) => ({ roomId: 'r', control: { ...command, ...over } });

describe('readEvent', () => {
  it('keeps the fields it knows and drops what a client claims about itself', () => {
    expect(readEvent(PlaybackEvent, { ...play({ serverTime: 1 }), userId: 'someone-else' })).toEqual({
      roomId: 'r',
      control: command,
    });
  });

  it.each([
    ['an unknown action', play({ action: 'HACK' })],
    ['an unknown state', play({ state: 'running' })],
    ['a time that is text', play({ videoTime: '12' })],
    ['no number', play({ videoTime: NaN })],
    ['a negative time', play({ videoTime: -1 })],
    ['an absurd time', play({ videoTime: 1e9 })],
    ['a frozen video', play({ playbackRate: 0 })],
    ['no command', { roomId: 'r' }],
    ['a room that is an object', { roomId: { $ne: null }, control: command }],
  ])('refuses a command with %s', (_name, payload) => {
    expect(readEvent(PlaybackEvent, payload)).toBeNull();
  });

  it.each([null, undefined, 'text', 7, [], [[]]])('refuses %j instead of an event', (payload) => {
    expect(readEvent(JoinEvent, payload)).toBeNull();
  });

  it('refuses other nonsense', () => {
    expect(readEvent(JoinEvent, { roomId: 'r', password: ['x'] })).toBeNull();
    expect(readEvent(EpisodeEvent, { roomId: 'r', currentEpisode: 0, serverIndex: 0 })).toBeNull();
    expect(readEvent(EpisodeEvent, { roomId: 'r', currentEpisode: 1.5, serverIndex: 0 })).toBeNull();
    expect(readEvent(ChatEvent, { roomId: 'r', message: { content: 'a'.repeat(501) } })).toBeNull();
    expect(readEvent(ReactionEvent, { roomId: 'r', emoji: '<img>' })).toBeNull();
  });
});
