import { useEffect } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { env } from './config/env';
import { useBootstrap } from './hooks/useBootstrap';
import { useMockRealtime } from './hooks/useMockRealtime';
import { useMockTelemetry } from './hooks/useMockTelemetry';
import { useTelemetrySocket } from './hooks/useTelemetrySocket';
import { renderCounts } from './lib/renderProbe';
import { AppRoutes } from './router/AppRoutes';
import { connectionStore } from './store/connectionStore';
import { useStore } from './store/createStore';
import { sessionStore } from './store/sessionStore';
import type { ConnectionStatus } from './types/telemetry';

export default function App() {
  // Count each commit of <App />. Used for the mid-review demo.
  useEffect(() => {
    renderCounts.app += 1;
  });

  const hasUser = useStore(sessionStore, (state) => state.user !== null);

  // Only ONE data source is active, decided by VITE_USE_MOCK.
  useMockTelemetry(env.useMock && hasUser, env.mockVehicleCount, env.mockHz);
  useMockRealtime(env.useMock && hasUser);
  const socketStatus = useTelemetrySocket(env.socketUrl, !env.useMock && hasUser);

  const status: ConnectionStatus = env.useMock ? 'mock' : socketStatus;
  useEffect(() => {
    connectionStore.setState({ status });
  }, [status]);

  useBootstrap(status);

  return (
    <ErrorBoundary>
      <AppRoutes />
    </ErrorBoundary>
  );
}
