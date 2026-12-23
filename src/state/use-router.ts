import { useCallback, useEffect, useState } from 'react';

const screens = ['home', 'workouts', 'routes', 'heart-rate', 'workout', 'route', 'history', 'settings'] as const;
export type Screen = (typeof screens)[number];
export type Location = { screen: Screen; id?: string };

const hasBrowser = () => typeof window !== 'undefined' && typeof window.history?.pushState === 'function';

function readLocation(): Location {
  if (!hasBrowser()) return { screen: 'home' };
  const [, screen, id] = window.location.hash.split('/');
  return screens.includes(screen as Screen) ? { screen: screen as Screen, id: id && decodeURIComponent(id) } : { screen: 'home' };
}

const toHash = ({ screen, id }: Location) => `#/${screen}${id ? `/${encodeURIComponent(id)}` : ''}`;

/** Keeps the screen in the URL hash, so the browser's back button and a reload work. Native targets use the stack in memory. */
export function useRouter() {
  const [stack, setStack] = useState<Location[]>(() => [readLocation()]);
  const location = stack[stack.length - 1];

  useEffect(() => {
    if (!hasBrowser()) return undefined;
    const onPopState = () => setStack((current) => {
      const next = readLocation();
      const previous = current[current.length - 2];
      return previous && toHash(previous) === toHash(next) ? current.slice(0, -1) : [next];
    });
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((screen: Screen, id?: string) => {
    const next = { screen, id };
    if (hasBrowser() && window.location.hash !== toHash(next)) window.history.pushState(null, '', toHash(next));
    setStack((current) => toHash(current[current.length - 1]) === toHash(next) ? current : [...current, next]);
  }, []);

  /** Goes back in the app. After a reload there is no app history, so it opens `fallback`. */
  const back = useCallback((fallback: Screen) => {
    if (stack.length < 2) navigate(fallback);
    else if (hasBrowser()) window.history.back();
    else setStack((current) => current.slice(0, -1));
  }, [navigate, stack.length]);

  return { location, navigate, back };
}
