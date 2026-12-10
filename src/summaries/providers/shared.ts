/**
 * Fetch with a timeout, and an error path that never leaks request details
 * (the Gemini key rides in the URL query string; Groq's rides in the
 * Authorization header) into whatever it throws. Callers only see
 * `<Provider> request failed (status N)` or `<Provider> request timed out`.
 */
export async function fetchJson(
  provider: string,
  url: string,
  init: RequestInit,
  timeoutMs = 8000,
): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  let response: Response;
  try {
    response = await fetch(url, { ...init, signal: controller.signal });
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw new Error(`${provider} request timed out`);
    }
    // Network-level failure only — never rethrow the original error object,
    // it can carry the request (URL/headers) on some platforms.
    throw new Error(`${provider} request failed (network)`);
  } finally {
    clearTimeout(timer);
  }

  if (!response.ok) {
    throw new Error(`${provider} request failed (status ${response.status})`);
  }

  try {
    return await response.json();
  } catch {
    throw new Error(`${provider} returned an unreadable response`);
  }
}

/**
 * Metro only inlines `process.env.EXPO_PUBLIC_*` when written as a literal
 * `process.env.NAME` property access — a dynamic `process.env[name]` lookup is
 * NOT replaced and would silently read undefined at runtime. So each provider
 * reads its own env var as a literal expression and just passes the resulting
 * value through here to check it's present.
 */
export function requireKey(key: string | undefined, provider: string): string {
  if (!key) {
    throw new Error(`${provider} is not configured (missing API key)`);
  }
  return key;
}
