import { jwtDecode } from 'jwt-decode';

const RETRY_BASE_MS = 1_000;
const RETRY_MAX_MS = 60_000;
/** 만료 직전 토큰으로 연결을 시도하지 않기 위한 여유 시간(초). */
const EXPIRY_MARGIN_SEC = 10;

export interface SseConnectOptions {
  /** 연결할 때마다 호출한다. 항상 최신 access token 을 돌려줘야 한다. */
  getToken: () => string | undefined;
  buildUrl: (token: string) => string;
  /** false 는 로그인 만료로 보고 재시도를 멈춘다. */
  refresh: () => Promise<boolean>;
  listeners: Record<string, (e: MessageEvent) => void>;
  /** 끊겼다가 다시 연결됐을 때 호출한다. */
  onReconnect?: () => void;
}

const isExpired = (token: string) => {
  try {
    const { exp } = jwtDecode(token);

    return !!exp && exp - EXPIRY_MARGIN_SEC <= Date.now() / 1000;
  } catch {
    return false;
  }
};

/**
 * EventSource 1개를 유지한다. 네트워크 단절은 브라우저가 알아서 재접속하고,
 * CLOSED 로 끝난 경우(만료 토큰 등)만 간격을 늘려가며 새 EventSource 로 다시 연결한다.
 */
export class SseClient {
  private sse: EventSource | null = null;
  private options: SseConnectOptions | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private attempts = 0;
  private hasOpened = false;
  private stopped = false;

  public connect(options: SseConnectOptions) {
    this.disconnect();
    this.options = options;
    this.open();
  }

  /** 토큰이 바뀌면 호출한다. 재시도 대기 중이거나 멈춘 상태일 때만 바로 다시 연결한다. */
  public onTokenChange() {
    if (!this.options || (!this.timer && !this.stopped)) return;

    this.clearTimer();
    this.stopped = false;
    this.attempts = 0;
    this.open();
  }

  public disconnect() {
    this.clearTimer();
    this.sse?.close();
    this.sse = null;
    // options 를 비우면 진행 중인 토큰 갱신이 끝난 뒤에도 다시 연결하지 않는다.
    this.options = null;
    this.attempts = 0;
    this.hasOpened = false;
    this.stopped = false;
  }

  public getSse() {
    return this.sse;
  }

  private open() {
    const options = this.options;
    const token = options?.getToken();

    if (!options || !token) return;

    this.sse?.close();

    const sse = new EventSource(options.buildUrl(token));
    this.sse = sse;

    sse.onopen = () => {
      this.attempts = 0;

      if (this.hasOpened) options.onReconnect?.();

      this.hasOpened = true;
    };

    sse.onerror = () => {
      // CONNECTING 이면 브라우저가 재접속 중이므로 개입하지 않는다.
      if (sse.readyState !== EventSource.CLOSED || this.sse !== sse) return;

      this.sse = null;
      void this.recover(options);
    };

    Object.entries(options.listeners).forEach(([event, listener]) => sse.addEventListener(event, listener));
  }

  private async recover(options: SseConnectOptions) {
    const token = options.getToken();

    // 만료됐거나, 유효해 보이는 토큰으로도 연속 실패하면 갱신한다.
    if (token && (isExpired(token) || this.attempts > 0)) {
      try {
        const refreshed = await options.refresh();

        if (this.options !== options) return;

        if (!refreshed) {
          this.stopped = true;

          return;
        }
      } catch {
        // 일시적인 실패는 아래 backoff 로 다시 시도한다.
        if (this.options !== options) return;
      }
    }

    // 갱신된 토큰은 다음 렌더 이후에 읽히므로 항상 지연 후 연결한다.
    const delay = Math.min(RETRY_BASE_MS * 2 ** this.attempts, RETRY_MAX_MS);
    this.attempts += 1;

    this.clearTimer();
    this.timer = setTimeout(() => {
      this.timer = null;
      this.open();
    }, delay);
  }

  private clearTimer() {
    if (this.timer) clearTimeout(this.timer);

    this.timer = null;
  }
}
