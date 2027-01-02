import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { SseClient, type SseConnectOptions } from '@/shared/api/sse/sse-client';

class FakeEventSource {
  static CONNECTING = 0;
  static OPEN = 1;
  static CLOSED = 2;
  static instances: FakeEventSource[] = [];

  readyState = FakeEventSource.CONNECTING;
  onopen: (() => void) | null = null;
  onerror: (() => void) | null = null;
  close = vi.fn(() => {
    this.readyState = FakeEventSource.CLOSED;
  });
  addEventListener = vi.fn();

  constructor(public url: string) {
    FakeEventSource.instances.push(this);
  }

  open() {
    this.readyState = FakeEventSource.OPEN;
    this.onopen?.();
  }

  fail(readyState = FakeEventSource.CLOSED) {
    this.readyState = readyState;
    this.onerror?.();
  }
}

const jwt = (expiresInSec: number) =>
  `x.${btoa(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + expiresInSec }))}.x`;

const last = () => FakeEventSource.instances.at(-1)!;
const count = () => FakeEventSource.instances.length;

describe('SseClient', () => {
  let client: SseClient;
  let token: string;
  let refresh: ReturnType<typeof vi.fn<() => Promise<boolean>>>;
  let onReconnect: ReturnType<typeof vi.fn<() => void>>;

  const connect = (overrides: Partial<SseConnectOptions> = {}) =>
    client.connect({ getToken: () => token, buildUrl: (t) => t, refresh, listeners: {}, onReconnect, ...overrides });

  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal('EventSource', FakeEventSource);
    FakeEventSource.instances = [];
    client = new SseClient();
    token = jwt(600);
    refresh = vi.fn(async () => {
      token = jwt(1200);

      return true;
    });
    onReconnect = vi.fn();
  });

  afterEach(() => {
    client.disconnect();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('만료 토큰으로 CLOSED 되면 갱신한 토큰으로 다시 연결하고 onReconnect 를 부른다', async () => {
    connect();
    last().open();
    token = jwt(-1);

    last().fail();
    await vi.advanceTimersByTimeAsync(1_000);

    expect(refresh).toHaveBeenCalledTimes(1);
    expect(count()).toBe(2);
    expect(last().url).toBe(token);

    last().open();
    expect(onReconnect).toHaveBeenCalledTimes(1);
  });

  it('브라우저가 재접속 중(CONNECTING)이면 새 연결을 만들지 않는다', async () => {
    connect();

    last().fail(FakeEventSource.CONNECTING);
    await vi.advanceTimersByTimeAsync(60_000);

    expect(count()).toBe(1);
    expect(refresh).not.toHaveBeenCalled();
  });

  it('갱신에 실패하면 멈추고, 이후 토큰이 바뀌면 다시 연결한다', async () => {
    refresh.mockResolvedValue(false);
    token = jwt(-1);
    connect();

    last().fail();
    await vi.advanceTimersByTimeAsync(600_000);
    expect(count()).toBe(1);

    token = jwt(1200);
    client.onTokenChange();
    expect(count()).toBe(2);
  });

  it('계속 실패하면 간격을 늘린다', async () => {
    connect();

    last().fail();
    await vi.advanceTimersByTimeAsync(1_000);
    expect(count()).toBe(2);

    last().fail();
    await vi.advanceTimersByTimeAsync(1_999);
    expect(count()).toBe(2);
    await vi.advanceTimersByTimeAsync(1);
    expect(count()).toBe(3);
  });

  it('CONNECTING 상태에서 disconnect 하면 닫는다', () => {
    connect();
    const sse = last();

    client.disconnect();

    expect(sse.close).toHaveBeenCalled();
  });

  it('disconnect 는 예약된 재시도를 취소한다', async () => {
    connect();
    last().fail();
    await vi.advanceTimersByTimeAsync(0);

    client.disconnect();
    await vi.advanceTimersByTimeAsync(60_000);

    expect(count()).toBe(1);
  });

  it('갱신 중에 disconnect 하면 끝난 뒤에도 연결하지 않는다', async () => {
    let resolve!: (v: boolean) => void;
    refresh.mockReturnValue(new Promise((r) => (resolve = r)));
    token = jwt(-1);
    connect();
    last().fail();

    client.disconnect();
    resolve(true);
    await vi.advanceTimersByTimeAsync(60_000);

    expect(count()).toBe(1);
  });
});
