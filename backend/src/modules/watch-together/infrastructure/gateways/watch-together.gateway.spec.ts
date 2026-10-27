import { WatchTogetherGateway } from './watch-together.gateway';

describe('WatchTogetherGateway reaction', () => {
  const makeGateway = () => {
    const stub = {} as any;
    const gateway = new WatchTogetherGateway(stub, stub, stub, stub, stub, stub, stub);
    (gateway as any).clientRoomMap.set('s1', { userId: 'u1', roomId: 'r1' });
    return gateway;
  };

  const makeClient = (id = 's1') => {
    const emit = jest.fn();
    const to = jest.fn().mockReturnValue({ emit });
    return { client: { id, to } as any, to, emit };
  };

  it('phát cảm xúc hợp lệ cho những người còn lại trong phòng của người gửi', () => {
    const gateway = makeGateway();
    const { client, to, emit } = makeClient();
    gateway.handleReaction(client, { emoji: '❤️' });
    expect(to).toHaveBeenCalledWith('r1');
    expect(emit).toHaveBeenCalledWith('reaction', { userId: 'u1', emoji: '❤️' });
  });

  it('bỏ qua biểu tượng ngoài danh sách cho phép', () => {
    const gateway = makeGateway();
    const { client, emit } = makeClient();
    gateway.handleReaction(client, { emoji: '💩' });
    expect(emit).not.toHaveBeenCalled();
  });

  it('bỏ qua socket chưa vào phòng nào', () => {
    const gateway = makeGateway();
    const { client, emit } = makeClient('chua-vao-phong');
    gateway.handleReaction(client, { emoji: '🔥' });
    expect(emit).not.toHaveBeenCalled();
  });

  it('chặn quá 10 cảm xúc trong một giây', () => {
    const gateway = makeGateway();
    const { client, emit } = makeClient();
    for (let i = 0; i < 25; i++) gateway.handleReaction(client, { emoji: '👏' });
    expect(emit).toHaveBeenCalledTimes(10);
  });
});
