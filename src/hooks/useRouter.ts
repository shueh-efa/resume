import { useCallback, useEffect, useState } from 'react';
import type { RouteKey } from '../types/content';
import { buildRouteUrl, parseRouteFromPathname } from '../utils/router';

export function useRouter() {
  const [route, setRoute] = useState<RouteKey>(() => {
    if (typeof window === 'undefined') return 'home';
    return parseRouteFromPathname(window.location.pathname);
  });

  useEffect(() => {
    const onPopState = () => {
      setRoute(parseRouteFromPathname(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((nextRoute: RouteKey, options?: { hash?: string }) => {
    if (typeof window === 'undefined') return;
    const nextUrl = buildRouteUrl(nextRoute, window.location.search, options?.hash);
    window.history.pushState({ route: nextRoute }, '', nextUrl);
    setRoute(nextRoute);

    if (options?.hash) {
      const targetId = options.hash.replace(/^#/, '');
      window.setTimeout(() => {
        const el = document.getElementById(targetId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  return { route, navigate };
}
