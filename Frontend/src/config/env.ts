function readPositiveNumber(value: string | undefined, fallback: number): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export const env = {
  // Real backend is the default; mocks require explicit opt-in.
  useMock: import.meta.env.VITE_USE_MOCK === 'true',
  // Socket.io server (telemetry + alert events).
  socketUrl: import.meta.env.VITE_SOCKET_URL ?? 'http://localhost:5000',
  // REST base URL, no trailing slash. Example: http://localhost:5000/api
  apiUrl: (import.meta.env.VITE_API_URL ?? 'http://localhost:5000/api').replace(/\/+$/, ''),
  apiTimeoutMs: readPositiveNumber(import.meta.env.VITE_API_TIMEOUT_MS, 10000),
  mockVehicleCount: readPositiveNumber(import.meta.env.VITE_MOCK_VEHICLE_COUNT, 3000),
  mockHz: readPositiveNumber(import.meta.env.VITE_MOCK_HZ, 10),
} as const;
