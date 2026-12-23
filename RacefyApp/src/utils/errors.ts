import i18n from 'i18next';
import type { ApiError } from '../types/api';

/**
 * What `api.request()` throws on a non-2xx response: the parsed JSON body with
 * `status` attached. Endpoints add their own fields (`feature`, `limit`,
 * `usage_count`, `upgrade_required`, `training_week_id`…), hence the index signature.
 */
type ApiErrorBody = ApiError & Record<string, unknown>;

/** True for an error thrown by `api.request()` — a network failure has no `status`. */
export function isApiError(error: unknown): error is ApiErrorBody {
  return (
    typeof error === 'object' &&
    error !== null &&
    typeof (error as { status?: unknown }).status === 'number'
  );
}

/** Message of an `Error`, an API error body or a thrown string; `fallback` otherwise. */
export function getErrorMessage(error: unknown, fallback = ''): string {
  if (typeof error === 'string') return error || fallback;
  if (typeof error === 'object' && error !== null) {
    // fetch's own messages are untranslated and mean nothing to a person.
    if (isTimeoutError(error)) return i18n.t('network.timeout');
    const message = (error as { message?: unknown }).message;
    if (message === 'Network request failed') return i18n.t('network.requestFailed');
    if (typeof message === 'string' && message) return message;
  }
  return fallback;
}

/**
 * The API client's own 60 s timeout (`AbortController`) — fetch rejects with an
 * AbortError whose message is the untranslatable "Aborted". Screens translate it.
 */
export function isTimeoutError(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) return false;
  const { name, message } = error as { name?: unknown; message?: unknown };
  return name === 'AbortError' || message === 'Aborted';
}

export function getErrorStatus(error: unknown): number | undefined {
  return isApiError(error) ? error.status : undefined;
}

/**
 * No usable answer from the server: no HTTP status at all (offline, DNS, timeout)
 * or a 5xx / 429 — worth retrying later rather than showing as the user's mistake.
 */
export function isNetworkFailure(error: unknown): boolean {
  const status = getErrorStatus(error);
  return status == null || status >= 500 || status === 429;
}

/** `code` of a native module error (Google Sign-In, expo-sharing…). */
export function getErrorCode(error: unknown): string | undefined {
  if (typeof error !== 'object' || error === null) return undefined;
  const code = (error as { code?: unknown }).code;
  return typeof code === 'string' ? code : undefined;
}
