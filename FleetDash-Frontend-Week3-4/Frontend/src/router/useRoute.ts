import { useSyncExternalStore } from 'react';
import { isRouteId } from './routes';
import type { RouteId } from './routes';

// A tiny hash router ("#/alerts"). It needs no library and no server configuration.

function parseHash(): RouteId {
  const path = window.location.hash.replace(/^#\/?/, '');
  return isRouteId(path) ? path : 'dashboard';
}

function subscribe(listener: () => void): () => void {
  window.addEventListener('hashchange', listener);
  return () => window.removeEventListener('hashchange', listener);
}

export function useRoute(): RouteId {
  return useSyncExternalStore(subscribe, parseHash);
}

export function navigate(route: RouteId): void {
  window.location.hash = `/${route}`;
}
