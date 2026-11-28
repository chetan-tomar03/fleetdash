import type { ConnectionStatus } from '../types/telemetry';
import { createStore } from './createStore';

// Written once by <App />; any component can read it without prop drilling.
export const connectionStore = createStore<{ status: ConnectionStatus }>({ status: 'connecting' });
