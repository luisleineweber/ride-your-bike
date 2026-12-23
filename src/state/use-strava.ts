import { useCallback, useEffect, useState } from 'react';
import { Platform } from 'react-native';

import { buildStravaAuthorizationUrl, clearStravaToken, consumeStravaState, createStravaState, exchangeStravaCode, getStravaClientId, loadStravaToken, saveStravaToken } from '@/integrations/strava';

type StravaStatus = 'disconnected' | 'connecting' | 'connected' | 'error';

/** Strava sign-in, including the return from Strava's page. */
export function useStrava() {
  const [status, setStatus] = useState<StravaStatus>(() => loadStravaToken() ? 'connected' : 'disconnected');
  const [error, setError] = useState<string>();
  const fail = useCallback((message: string) => {
    setStatus('error');
    setError(message);
  }, []);

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const params = new URLSearchParams(window.location.search);
    const code = params.get('code');
    const denied = params.get('error');
    if (!code && !denied) return;
    const expectedState = consumeStravaState();
    window.history.replaceState({}, '', window.location.pathname);
    if (denied) fail('Die Strava-Anmeldung wurde abgebrochen.');
    else if (!code || !expectedState || expectedState !== params.get('state')) fail('Die Strava-Anmeldung ist ungültig. Starte sie erneut.');
    else {
      setStatus('connecting');
      exchangeStravaCode(code).then((token) => {
        saveStravaToken(token);
        setStatus('connected');
      }).catch((cause: unknown) => fail(cause instanceof Error ? cause.message : 'Strava konnte die Anmeldung nicht abschließen.'));
    }
  }, [fail]);

  const disconnect = useCallback(() => {
    clearStravaToken();
    setStatus('disconnected');
    setError(undefined);
  }, []);

  const connect = useCallback(() => {
    if (Platform.OS !== 'web') return fail('Die Strava-Anmeldung gibt es nur in der Web-Version.');
    const clientId = getStravaClientId();
    if (!clientId) return fail('Setze EXPO_PUBLIC_STRAVA_CLIENT_ID, bevor du Strava verbindest.');
    setStatus('connecting');
    window.location.assign(buildStravaAuthorizationUrl(clientId, createStravaState()));
  }, [fail]);

  return { status, error, connect, disconnect };
}
