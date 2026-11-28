import { useSyncExternalStore } from 'react';

// Tiny external store (no dependency). Used for state that is shared between
// the socket handlers (outside React) and components.
export interface Store<S> {
  getState: () => S;
  setState: (update: Partial<S> | ((current: S) => Partial<S>)) => void;
  subscribe: (listener: () => void) => () => void;
}

export function createStore<S extends object>(initial: S): Store<S> {
  let state = initial;
  const listeners = new Set<() => void>();

  return {
    getState: () => state,
    setState: (update) => {
      const patch = typeof update === 'function' ? update(state) : update;
      state = { ...state, ...patch };
      listeners.forEach((listener) => listener());
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

// Subscribe a component to ONE slice of a store. The component re-renders only
// when the selected value changes (compared with Object.is), so selectors must
// return an existing reference, never a freshly built object or array.
export function useStore<S extends object, T>(store: Store<S>, selector: (state: S) => T): T {
  return useSyncExternalStore(store.subscribe, () => selector(store.getState()));
}
