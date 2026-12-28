import { ApiBase } from '../api/base';

/**
 * React Native freezes every JS timer on Android while the screen is locked, and
 * `fetch` settles through `setTimeout(…, 0)`. Fake timers that nobody advances
 * reproduce exactly that: anything below that settles does so without a timer.
 */

jest.mock('../logger', () => ({
  logger: { debug: jest.fn(), info: jest.fn(), warn: jest.fn(), error: jest.fn(), api: jest.fn() },
}));
jest.mock('../secureStorage', () => ({
  secureStorage: {
    migrateLegacyTokens: jest.fn(),
    getToken: jest.fn(async () => null),
    setToken: jest.fn(),
    clearToken: jest.fn(),
  },
}));
jest.mock('../../i18n', () => ({ getCurrentLanguage: () => 'pl' }));
jest.mock('../../config/api', () => ({ API_BASE_URL: 'https://api.test', XDEBUG_ENABLED: false }));

class FakeXhr {
  static last: FakeXhr;
  method = '';
  url = '';
  headers: Record<string, string> = {};
  sent: unknown = undefined;
  timeout = 0;
  status = 0;
  responseText = '';
  responseHeaders: Record<string, string> = {};
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  ontimeout: (() => void) | null = null;

  constructor() {
    FakeXhr.last = this;
  }
  open(method: string, url: string) {
    this.method = method;
    this.url = url;
  }
  setRequestHeader(name: string, value: string) {
    this.headers[name] = value;
  }
  getResponseHeader(name: string) {
    return this.responseHeaders[name] ?? null;
  }
  send(body?: unknown) {
    this.sent = body;
  }
  respond(status: number, body: string) {
    this.status = status;
    this.responseText = body;
    this.onload?.();
  }
}

describe('ApiBase.requestWithoutTimers', () => {
  const realXhr = global.XMLHttpRequest;

  beforeEach(() => {
    jest.useFakeTimers();
    (global as any).XMLHttpRequest = FakeXhr;
  });
  afterEach(() => {
    jest.useRealTimers();
    global.XMLHttpRequest = realXhr;
  });

  const post = (api: ApiBase) =>
    api.requestWithoutTimers<{ ok: boolean }>('/tts', {
      method: 'POST',
      body: { text: 'Kilometr 1' },
      timeoutMs: 8000,
    });

  it('resolves while timers are frozen, with the same headers as request()', async () => {
    const api = new ApiBase();
    await api.setToken('secret');
    const pending = post(api);
    const xhr = FakeXhr.last;

    expect([xhr.method, xhr.url, xhr.sent]).toEqual([
      'POST',
      'https://api.test/tts',
      '{"text":"Kilometr 1"}',
    ]);
    expect(xhr.headers).toMatchObject({
      Accept: 'application/json',
      'Accept-Language': 'pl',
      'Content-Type': 'application/json',
      Authorization: 'Bearer secret',
    });

    xhr.respond(200, '{"ok":true}');
    await expect(pending).resolves.toEqual({ ok: true });
    expect(jest.getTimerCount()).toBe(0);
  });

  it('leaves the timeout to the native client and rejects when it strikes', async () => {
    const pending = post(new ApiBase());
    expect(FakeXhr.last.timeout).toBe(8000);

    FakeXhr.last.ontimeout?.();
    await expect(pending).rejects.toThrow('Request timeout');
  });

  it('rejects on a network error', async () => {
    const pending = post(new ApiBase());
    FakeXhr.last.onerror?.();
    await expect(pending).rejects.toThrow('Network request failed');
  });

  it('attaches the status to the error and ends a rejected session, like request()', async () => {
    const api = new ApiBase();
    await api.setToken('secret');
    const onUnauthorized = jest.fn();
    api.setOnUnauthorized(onUnauthorized);

    const pending = post(api);
    FakeXhr.last.respond(401, '{"message":"Unauthenticated."}');

    await expect(pending).rejects.toMatchObject({ status: 401, message: 'Unauthenticated.' });
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
    expect(api.getToken()).toBeNull();
  });

  it('reports a rate limit with its Retry-After', async () => {
    const api = new ApiBase();
    const onRateLimit = jest.fn();
    api.setOnRateLimit(onRateLimit);

    const pending = post(api);
    FakeXhr.last.responseHeaders['Retry-After'] = '30';
    FakeXhr.last.respond(429, '');

    await expect(pending).rejects.toMatchObject({ status: 429 });
    expect(onRateLimit).toHaveBeenCalledWith({ retryAfter: 30 });
  });
});
