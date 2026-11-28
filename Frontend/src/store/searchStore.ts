import { createStore } from './createStore';

// The top-bar search box writes here; the Vehicles page reads it.
export const searchStore = createStore<{ query: string }>({ query: '' });
