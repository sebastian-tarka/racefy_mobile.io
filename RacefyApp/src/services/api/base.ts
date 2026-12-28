import { API_BASE_URL, XDEBUG_ENABLED } from '../../config/api';
import { getCurrentLanguage } from '../../i18n';
import { getDeviceTimeZone } from '../../utils/timezone';
import { logger } from '../logger';
import { secureStorage } from '../secureStorage';
import type * as Types from '../../types/api';
import { getErrorMessage, getErrorStatus } from '../../utils/errors';

/**
 * Append Xdebug trigger to URL when debugging is enabled
 * Used for all API requests to enable PHP debugging in dev mode
 */
export const appendXdebugTrigger = (url: string): string => {
  if (!XDEBUG_ENABLED) return url;
  const separator = url.includes('?') ? '&' : '?';
  return `${url}${separator}XDEBUG_TRIGGER=PHPSTORM`;
};

/**
 * Default timeout for JSON requests. `fetch` has none of its own, and on a
 * connected-but-dead network it can hang for minutes; with GET deduplication a
 * single hung request would also block every later call to that endpoint.
 * Uploads (FormData) get no default - a video on a slow uplink legitimately
 * takes longer. Callers that pass their own `signal` own the timeout.
 */
const DEFAULT_TIMEOUT_MS = 60_000;

export class ApiBase {
  private token: string | null = null;
  private onUnauthorizedCallback: (() => void) | null = null;
  private onMaintenanceModeCallback:
    | ((data: { message?: string; estimated_end?: string }) => void)
    | null = null;
  private onUpgradeRequiredCallback:
    | ((data: {
        feature?: string;
        currentTier: Types.SubscriptionTier;
        limit?: { feature: string; limit: number; current_usage: number; remaining: number };
      }) => void)
    | null = null;
  private onRateLimitCallback: ((data: { retryAfter?: number }) => void) | null = null;
  /** In-flight GET requests — concurrent identical calls share the same Promise */
  private readonly inflightRequests = new Map<string, Promise<unknown>>();

  async init() {
    // First, migrate any legacy tokens to secure storage
    await secureStorage.migrateLegacyTokens();
    // Then load the token from secure storage
    this.token = await secureStorage.getToken();
    logger.debug('auth', 'API service initialized', { hasToken: !!this.token });
  }

  /**
   * Set callback to be invoked when a 401 Unauthorized response is received.
   * This allows the app to trigger re-authentication flow.
   */
  setOnUnauthorized(callback: () => void) {
    this.onUnauthorizedCallback = callback;
  }

  /**
   * Set callback to be invoked when a 503 maintenance mode response is received.
   */
  setOnMaintenanceMode(
    callback: ((data: { message?: string; estimated_end?: string }) => void) | null,
  ) {
    this.onMaintenanceModeCallback = callback;
  }

  /**
   * Set callback to be invoked when a 403 response with upgrade_required is received.
   */
  setOnUpgradeRequired(
    callback: ((data: { feature?: string; currentTier: string; limit?: any }) => void) | null,
  ) {
    this.onUpgradeRequiredCallback = callback;
  }

  /**
   * Set callback to be invoked when a 429 rate limit response is received.
   * Use this to surface a global toast/notification to the user.
   */
  setOnRateLimit(callback: ((data: { retryAfter?: number }) => void) | null) {
    this.onRateLimitCallback = callback;
  }

  /**
   * Build full API URL with Xdebug trigger automatically appended
   */
  private buildUrl(endpoint: string): string {
    return appendXdebugTrigger(`${API_BASE_URL}${endpoint}`);
  }

  /**
   * Universal API request method. Handles both JSON and FormData requests.
   * - Auto-detects FormData and skips Content-Type (browser sets it with boundary)
   * - Adds Authorization, Accept, Accept-Language, X-Timezone headers
   * - Appends Xdebug trigger when enabled
   * - Parses JSON response and throws on error
   * - Deduplicates concurrent GET requests (same endpoint and language → shared Promise)
   */
  async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const method = options.method || 'GET';

    // Deduplicate concurrent GET requests — if the same endpoint is already in-flight,
    // return the existing Promise instead of issuing a second network call.
    if (method === 'GET') {
      // The language is part of the key: at startup the saved language is applied while the first
      // requests are still out, and the refetch must not be handed the English answer.
      const key = `${getCurrentLanguage()} ${endpoint}`;
      const existing = this.inflightRequests.get(key);
      if (existing) {
        logger.debug('api', `Deduplicating GET ${endpoint}`);
        return existing as Promise<T>;
      }
      const promise = this.doRequest<T>(endpoint, options);
      this.inflightRequests.set(key, promise);
      // `.finally()` returns a new promise that rejects along with `promise`;
      // swallow it here - the caller handles the rejection of `promise` itself.
      promise.finally(() => this.inflightRequests.delete(key)).catch(() => {});
      return promise;
    }

    return this.doRequest<T>(endpoint, options);
  }

  /**
   * Like `request()`, but hands back the HTTP status alongside the body.
   *
   * Needed by endpoints where the status *is* the answer - e.g.
   * `/activities/{id}/analysis` returns 200 (ready), 202 (being computed) and
   * 204 (will never exist), and collapsing those would make the client poll
   * forever for an analysis that is never coming. `data` is null for empty
   * bodies. Not deduplicated: callers that need it own their caching.
   */
  async requestWithStatus<T>(
    endpoint: string,
    options: RequestInit = {},
  ): Promise<{ status: number; data: T | null }> {
    return this.doRequestWithStatus<T>(endpoint, options);
  }

  /** Headers every request carries, apart from the content type and the token. */
  private commonHeaders(): Record<string, string> {
    const deviceTimeZone = getDeviceTimeZone();
    return {
      Accept: 'application/json',
      'Accept-Language': getCurrentLanguage(),
      // The phone's IANA zone, read per request: the server keeps it as the
      // user's zone while `timezone_auto` is on (time zone plan, phase 1).
      // Omitted when unknown — a 'UTC' would overwrite a zone the server knows.
      ...(deviceTimeZone && { 'X-Timezone': deviceTimeZone }),
    };
  }

  private async doRequest<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const { data } = await this.doRequestWithStatus<T>(endpoint, options);
    return data as T;
  }

  private async doRequestWithStatus<T>(
    endpoint: string,
    options: RequestInit = {},
  ): Promise<{ status: number; data: T | null }> {
    const method = options.method || 'GET';
    const startTime = Date.now();
    const isFormData = options.body instanceof FormData;

    // Log request start (skip logging for debug/logs endpoint to avoid infinite loop)
    const shouldLog = !endpoint.includes('/debug/logs');
    if (shouldLog) {
      logger.api(`${method} ${endpoint}`, {
        hasBody: !!options.body,
        isFormData,
      });
    }

    const headers: HeadersInit = {
      ...this.commonHeaders(),
      ...(!isFormData && { 'Content-Type': 'application/json' }),
      ...options.headers,
    };

    // Remembered for the 401 branch below: only a rejection of the token still in
    // use may end the session.
    const sentToken = this.token;
    if (sentToken) {
      (headers as Record<string, string>)['Authorization'] = `Bearer ${sentToken}`;
    }

    let timeout: ReturnType<typeof setTimeout> | undefined;
    let signal = options.signal;
    if (!signal && !isFormData) {
      const controller = new AbortController();
      timeout = setTimeout(() => controller.abort(), DEFAULT_TIMEOUT_MS);
      signal = controller.signal;
    }

    try {
      const response = await fetch(this.buildUrl(endpoint), {
        ...options,
        headers,
        signal,
      });

      const duration = Date.now() - startTime;
      const body = await response.text();
      let data: any = null;
      if (body) {
        try {
          data = JSON.parse(body);
        } catch {
          // Non-JSON body (HTML error page, proxy response) - keep it as null
          // and let the status carry the meaning.
          data = null;
        }
      }

      if (!response.ok) {
        if (shouldLog) {
          logger.error('api', `${method} ${endpoint} failed`, {
            status: response.status,
            duration,
            error: (data as Types.ApiError | null)?.message,
          });
        }

        throw await this.toApiError(endpoint, response.status, data, sentToken, () =>
          response.headers.get('Retry-After'),
        );
      }

      if (shouldLog) {
        logger.debug('api', `${method} ${endpoint} completed`, {
          status: response.status,
          duration,
        });
      }

      return { status: response.status, data: data as T | null };
    } catch (error) {
      const duration = Date.now() - startTime;
      if (shouldLog && !getErrorStatus(error)) {
        // Network error (not API error which has .status)
        logger.error('api', `${method} ${endpoint} network error`, {
          duration,
          error: getErrorMessage(error) || String(error),
          url: this.buildUrl(endpoint),
        });
      }
      throw error;
    } finally {
      clearTimeout(timeout);
    }
  }

  /**
   * React to a non-2xx answer (maintenance, dead session, rate limit, upgrade
   * prompt) and build the error to throw: the parsed body with `status` attached.
   */
  private async toApiError(
    endpoint: string,
    status: number,
    data: any,
    sentToken: string | null,
    retryAfter: () => string | null,
  ): Promise<Types.ApiError> {
    // Handle 503 Maintenance Mode
    if (status === 503 && data?.maintenance) {
      logger.warn('api', 'Server in maintenance mode', { endpoint });
      if (this.onMaintenanceModeCallback) {
        this.onMaintenanceModeCallback(data as any);
      }
    }

    // Handle 401 Unauthorized - token expired or invalid
    if (status === 401 && this.rejectsCurrentToken(sentToken)) {
      logger.warn('auth', 'Received 401 Unauthorized, clearing token', { endpoint });
      await this.clearToken();
      if (this.onUnauthorizedCallback) {
        this.onUnauthorizedCallback();
      }
    }

    // Handle 429 Rate Limit — surface a global toast/notification once
    if (status === 429) {
      logger.warn('api', 'Rate limit exceeded', { endpoint });
      if (this.onRateLimitCallback) {
        this.onRateLimitCallback({
          retryAfter: Number(retryAfter()) || undefined,
        });
      }
    }

    // Handle 403 with upgrade_required - premium feature access denied
    if (status === 403 && data?.upgrade_required === true) {
      const premiumData = data as Types.PremiumErrorResponse;
      logger.warn('api', 'Premium feature access denied', {
        endpoint,
        feature: premiumData.feature,
        currentTier: premiumData.current_tier,
      });
      if (this.onUpgradeRequiredCallback) {
        this.onUpgradeRequiredCallback({
          feature: premiumData.feature,
          currentTier: premiumData.current_tier,
          limit: premiumData.limit,
        });
      }
    }

    // Attach HTTP status so callers can branch on it (409, 429, etc.)
    const error: Types.ApiError = data ?? { message: `HTTP ${status}` };
    error.status = status;
    return error;
  }

  /**
   * JSON request that settles even when JS timers are frozen.
   *
   * On Android, React Native stops every JS timer once the app is in the
   * background (`JavaTimerManager.onHostPause`) — a foreground service does not
   * change that. `fetch` hands its result over through `setTimeout(…, 0)`, so with
   * the screen locked it never settles, and neither does an AbortController
   * timeout. XMLHttpRequest events come straight from native, and `timeout` is
   * enforced there too.
   *
   * Use it for whatever must finish during a locked-screen workout, and keep
   * timers and `fetch` out of this path.
   */
  async requestWithoutTimers<T>(
    endpoint: string,
    options: { method: string; body?: unknown; timeoutMs: number },
  ): Promise<T> {
    const { method, body, timeoutMs } = options;
    const startTime = Date.now();
    const sentToken = this.token;
    logger.api(`${method} ${endpoint}`, { hasBody: body !== undefined, isFormData: false });

    const xhr = new XMLHttpRequest();
    try {
      await new Promise<void>((resolve, reject) => {
        xhr.open(method, this.buildUrl(endpoint));
        xhr.timeout = timeoutMs;
        const headers = {
          ...this.commonHeaders(),
          'Content-Type': 'application/json',
          ...(sentToken && { Authorization: `Bearer ${sentToken}` }),
        };
        for (const [name, value] of Object.entries(headers)) xhr.setRequestHeader(name, value);
        xhr.onload = () => resolve();
        // Android reports its call timeout as a plain error, iOS as a timeout.
        xhr.ontimeout = () => reject(new Error('Request timeout'));
        xhr.onerror = () => reject(new Error('Network request failed'));
        xhr.send(body === undefined ? undefined : JSON.stringify(body));
      });
    } catch (error) {
      logger.error('api', `${method} ${endpoint} network error`, {
        duration: Date.now() - startTime,
        error: getErrorMessage(error) || String(error),
        url: this.buildUrl(endpoint),
      });
      throw error;
    }

    let data: any = null;
    try {
      data = xhr.responseText ? JSON.parse(xhr.responseText) : null;
    } catch {
      // Non-JSON body (HTML error page) - the status carries the meaning.
    }

    const duration = Date.now() - startTime;
    if (xhr.status < 200 || xhr.status >= 300) {
      logger.error('api', `${method} ${endpoint} failed`, {
        status: xhr.status,
        duration,
        error: (data as Types.ApiError | null)?.message,
      });
      throw await this.toApiError(endpoint, xhr.status, data, sentToken, () =>
        xhr.getResponseHeader('Retry-After'),
      );
    }
    logger.debug('api', `${method} ${endpoint} completed`, { status: xhr.status, duration });
    return data as T;
  }

  /**
   * Multipart upload with progress. `fetch` cannot report upload progress, so this one
   * endpoint-agnostic method uses XMLHttpRequest with the same headers and error shape
   * as `request()` (the thrown error is the parsed body with `status` attached). No
   * timeout — an upload on a slow uplink legitimately takes long; `signal` aborts it.
   * Only for uploads that show a progress bar (chat attachments); everything else goes
   * through `request()`.
   */
  async upload<T>(
    endpoint: string,
    body: FormData,
    options: { onProgress?: (fraction: number) => void; signal?: AbortSignal } = {},
  ): Promise<T> {
    const deviceTimeZone = getDeviceTimeZone();
    const headers: Record<string, string> = {
      Accept: 'application/json',
      'Accept-Language': getCurrentLanguage(),
      ...(deviceTimeZone && { 'X-Timezone': deviceTimeZone }),
      ...(this.token && { Authorization: `Bearer ${this.token}` }),
    };
    const sentToken = this.token;
    logger.api(`POST ${endpoint}`, { hasBody: true, isFormData: true, upload: true });
    const startTime = Date.now();

    return new Promise<T>((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('POST', this.buildUrl(endpoint));
      for (const [name, value] of Object.entries(headers)) xhr.setRequestHeader(name, value);

      const onAbort = () => xhr.abort();
      options.signal?.addEventListener('abort', onAbort);

      if (xhr.upload && options.onProgress) {
        xhr.upload.onprogress = (event) => {
          if (event.lengthComputable && event.total > 0) {
            options.onProgress?.(Math.min(1, event.loaded / event.total));
          }
        };
      }
      xhr.onload = () => {
        options.signal?.removeEventListener('abort', onAbort);
        let data: any = null;
        if (xhr.responseText) {
          try {
            data = JSON.parse(xhr.responseText);
          } catch {
            data = null;
          }
        }
        const duration = Date.now() - startTime;
        if (xhr.status >= 200 && xhr.status < 300) {
          logger.debug('api', `POST ${endpoint} completed`, { status: xhr.status, duration });
          resolve(data as T);
          return;
        }
        logger.error('api', `POST ${endpoint} failed`, {
          status: xhr.status,
          duration,
          error: (data as Types.ApiError | null)?.message,
        });
        if (xhr.status === 401 && this.rejectsCurrentToken(sentToken)) {
          void this.clearToken();
          this.onUnauthorizedCallback?.();
        }
        const error: Types.ApiError = data ?? { message: `HTTP ${xhr.status}` };
        error.status = xhr.status;
        reject(error);
      };
      xhr.onerror = () => {
        options.signal?.removeEventListener('abort', onAbort);
        logger.error('api', `POST ${endpoint} network error`, {
          duration: Date.now() - startTime,
          url: this.buildUrl(endpoint),
        });
        reject(new Error('Network request failed'));
      };
      xhr.onabort = () => {
        options.signal?.removeEventListener('abort', onAbort);
        const error = new Error('Aborted');
        error.name = 'AbortError';
        reject(error);
      };
      xhr.send(body);
    });
  }

  async setToken(token: string) {
    this.token = token;
    await secureStorage.setToken(token);
  }

  async clearToken() {
    this.token = null;
    await secureStorage.clearToken();
  }

  /**
   * Does a 401 for a request sent with `sentToken` say that the session is over?
   * Only when it rejects the token still in use. Not when nothing was sent (a
   * guest, a wrong password), and not when the token has been replaced since —
   * several requests are usually in flight, and the late 401s of a token that was
   * already dropped must not wipe the one that took its place (a new login, the
   * admin token restored after an impersonation expired).
   */
  private rejectsCurrentToken(sentToken: string | null): boolean {
    return sentToken !== null && sentToken === this.token;
  }

  isAuthenticated(): boolean {
    return !!this.token;
  }

  getToken(): string | null {
    return this.token;
  }
}
