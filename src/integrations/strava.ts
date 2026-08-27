const stravaStorageKey = 'ride-your-bike:strava';
const stravaStateKey = 'ride-your-bike:strava-oauth-state';

declare const process: { env?: { EXPO_PUBLIC_STRAVA_CLIENT_ID?: string; EXPO_PUBLIC_STRAVA_TOKEN_EXCHANGE_URL?: string } };

type StravaToken = {
  accessToken: string;
  refreshToken?: string;
  expiresAt?: number;
  athleteName?: string;
};

function getPublicEnv(name: string) {
  try {
    const env = typeof process !== 'undefined' ? process.env : undefined;
    if (name === 'EXPO_PUBLIC_STRAVA_CLIENT_ID') return env?.EXPO_PUBLIC_STRAVA_CLIENT_ID;
    if (name === 'EXPO_PUBLIC_STRAVA_TOKEN_EXCHANGE_URL') return env?.EXPO_PUBLIC_STRAVA_TOKEN_EXCHANGE_URL;
    return undefined;
  } catch {
    return undefined;
  }
}

export function getStravaClientId() {
  return getPublicEnv('EXPO_PUBLIC_STRAVA_CLIENT_ID') ?? '';
}

export function getStravaTokenExchangeUrl() {
  return getPublicEnv('EXPO_PUBLIC_STRAVA_TOKEN_EXCHANGE_URL') ?? '';
}

export function loadStravaToken(): StravaToken | undefined {
  try {
    const value = globalThis.localStorage?.getItem(stravaStorageKey);
    return value ? JSON.parse(value) as StravaToken : undefined;
  } catch {
    return undefined;
  }
}

export function saveStravaToken(token: StravaToken) {
  try {
    globalThis.localStorage?.setItem(stravaStorageKey, JSON.stringify(token));
  } catch {
    // Native targets keep the token in app state.
  }
}

export function clearStravaToken() {
  try {
    globalThis.localStorage?.removeItem(stravaStorageKey);
  } catch {
    // Native targets keep the token in app state.
  }
}

export function createStravaState() {
  const state = globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  try {
    globalThis.localStorage?.setItem(stravaStateKey, state);
  } catch {
    // The callback still works when storage is unavailable, but state validation is skipped.
  }
  return state;
}

export function consumeStravaState() {
  try {
    const value = globalThis.localStorage?.getItem(stravaStateKey);
    globalThis.localStorage?.removeItem(stravaStateKey);
    return value;
  } catch {
    return undefined;
  }
}

export function buildStravaAuthorizationUrl(clientId: string, state: string) {
  const redirectUri = `${window.location.origin}${window.location.pathname}`;
  const params = new URLSearchParams({
    client_id: clientId,
    response_type: 'code',
    redirect_uri: redirectUri,
    approval_prompt: 'auto',
    scope: 'read,activity:write',
    state,
  });
  return `https://www.strava.com/oauth/authorize?${params.toString()}`;
}

export async function exchangeStravaCode(code: string) {
  const exchangeUrl = getStravaTokenExchangeUrl();
  if (!exchangeUrl) throw new Error('Für Strava OAuth fehlt EXPO_PUBLIC_STRAVA_TOKEN_EXCHANGE_URL. Der Token-Tausch muss auf einem Server laufen.');
  const response = await fetch(exchangeUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code, redirectUri: `${window.location.origin}${window.location.pathname}` }),
  });
  if (!response.ok) throw new Error('Strava konnte die Anmeldung nicht abschließen.');
  const payload = await response.json() as { access_token?: string; refresh_token?: string; expires_at?: number; athlete?: { firstname?: string; lastname?: string } };
  if (!payload.access_token) throw new Error('Der Strava-Server hat kein Zugriffstoken geliefert.');
  return {
    accessToken: payload.access_token,
    refreshToken: payload.refresh_token,
    expiresAt: payload.expires_at,
    athleteName: [payload.athlete?.firstname, payload.athlete?.lastname].filter(Boolean).join(' ') || undefined,
  } satisfies StravaToken;
}
