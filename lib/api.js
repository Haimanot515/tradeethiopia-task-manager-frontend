const BASE = process.env.NEXT_PUBLIC_API_URL;
const KEY = 'refreshToken';
let access = null, refreshing = null;

export const hasSession = () => !!localStorage.getItem(KEY);
export function saveSession(t) { access = t.accessToken; localStorage.setItem(KEY, t.refreshToken); }
export function clearSession() { access = null; localStorage.removeItem(KEY); }

const TEXT = {
  invalid_credentials: 'Wrong email or password.',
  email_already_registered: 'That email is already registered. Log in instead.',
  invalid_otp: 'Wrong code.',
  invalid_or_expired_otp: 'This code has expired. Request a new one.',
  too_many_otp_attempts: 'Too many attempts. Request a new code.',
  too_many_otp_requests: 'Wait before requesting another code.',
  email_delivery_failed: 'The email could not be sent. Try again.',
  category_already_exists: 'You already have that category.',
};

async function send(path, method, body) {
  const res = await fetch(BASE + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(access && { Authorization: `Bearer ${access}` }) },
    body: body ? JSON.stringify(body) : undefined,
  }).catch(() => { throw new Error('Cannot reach the server. Wait a minute and try again.'); });
  const data = await res.json().catch(() => ({}));
  if (res.ok) return data;
  const msg = res.status === 429 ? 'Too many requests. Wait a minute.'
    : Array.isArray(data.message) ? data.message.join('. ')
    : TEXT[data.message] || data.message || 'Something went wrong.';
  const extra = data.attemptsRemaining != null ? ` ${data.attemptsRemaining} attempts left.` : '';
  throw Object.assign(new Error(msg + extra), { status: res.status, data });
}

// Refresh tokens rotate, so only one refresh may run at a time (across tabs too).
function refresh() {
  const run = async () => saveSession(await send('/auth/refresh', 'POST', { refreshToken: localStorage.getItem(KEY) }));
  refreshing ||= (navigator.locks ? navigator.locks.request('refresh', run) : run()).finally(() => (refreshing = null));
  return refreshing;
}

export async function api(path, method = 'GET', body) {
  const isPublic = path.startsWith('/auth/') && !/\/auth\/(me|logout)/.test(path);
  try {
    if (!isPublic && !access) await refresh();
    try { return await send(path, method, body); }
    catch (e) {
      if (isPublic || e.status !== 401) throw e;
      await refresh();
      return await send(path, method, body);
    }
  } catch (e) {
    if (!isPublic && e.status === 401) { clearSession(); location.href = '/login'; }
    throw e;
  }
}
