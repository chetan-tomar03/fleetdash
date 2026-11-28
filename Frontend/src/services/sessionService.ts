import { sessionStore } from '../store/sessionStore';
import { getApi } from './api';
import { getErrorMessage } from './ApiError';

export async function loadSession(): Promise<void> {
  sessionStore.setState({ status: 'loading', error: null });
  try {
    const api = await getApi();
    sessionStore.setState({ user: await api.getCurrentUser(), status: 'ready', error: null });
  } catch (error) {
    sessionStore.setState({ user: null, status: 'error', error: getErrorMessage(error) });
  }
}
