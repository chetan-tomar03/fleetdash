import { env } from '../config/env';
import type { FleetApi } from './apiTypes';
import { httpApi } from './httpApi';

let cached: Promise<FleetApi> | null = null;

// The single switch between mock and real backend (VITE_USE_MOCK).
// The mock module is loaded with a dynamic import, so a production build that
// runs with VITE_USE_MOCK=false never downloads any mock code.
export function getApi(): Promise<FleetApi> {
  if (cached === null) {
    cached = env.useMock ? import('../mock/mockApi').then((module) => module.mockApi) : Promise.resolve(httpApi);
  }
  return cached;
}
