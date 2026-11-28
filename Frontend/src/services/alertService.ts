import { MAX_ALERTS_IN_MEMORY } from '../config/constants';
import { replaceAlerts, setAlertPending, setAlertsError, setAlertsLoading, upsertAlert } from '../store/alertStore';
import { pushToast } from '../store/toastStore';
import type { AlertAction } from '../types/alert';
import { getApi } from './api';
import { getErrorMessage } from './ApiError';

// Loads the alert history. Called on start-up and again after a socket reconnect,
// because Socket.io does not replay events that were missed while offline.
export async function loadAlerts(): Promise<void> {
  setAlertsLoading();
  try {
    const api = await getApi();
    const page = await api.listAlerts({ limit: MAX_ALERTS_IN_MEMORY });
    replaceAlerts(page.items);
  } catch (error) {
    setAlertsError(getErrorMessage(error));
  }
}

// Acknowledge or resolve one alert. The returned alert replaces the local copy.
export async function changeAlertStatus(id: string, action: AlertAction): Promise<void> {
  setAlertPending(id, true);
  try {
    const api = await getApi();
    const updated = action === 'acknowledge' ? await api.acknowledgeAlert(id) : await api.resolveAlert(id);
    upsertAlert(updated);
  } catch (error) {
    pushToast({ tone: 'error', title: `Could not ${action} alert`, message: getErrorMessage(error) });
  } finally {
    setAlertPending(id, false);
  }
}

