import { useEffect } from 'react';
import { X } from 'lucide-react';
import { ALERT_TOAST_MS } from '../../config/constants';
import { locateAlertOnMap } from '../../lib/mapNavigation';
import { alertStore } from '../../store/alertStore';
import { useStore } from '../../store/createStore';
import { dismissToast, toastStore } from '../../store/toastStore';
import type { Toast } from '../../store/toastStore';

function ToastItem({ toast }: { toast: Toast }) {
  // Auto-dismiss. The cleanup cancels the timer if the toast is closed earlier.
  useEffect(() => {
    const timer = window.setTimeout(() => dismissToast(toast.id), ALERT_TOAST_MS);
    return () => window.clearTimeout(timer);
  }, [toast.id]);

  function handleLocate(): void {
    const alert = alertStore.getState().alerts.find((item) => item.id === toast.alertId);
    if (alert) locateAlertOnMap(alert);
    dismissToast(toast.id);
  }

  return (
    <li className={`fd-toast fd-toast--${toast.tone}`} role={toast.tone === 'error' ? 'alert' : 'status'}>
      <div className="fd-toast__text">
        <strong>{toast.title}</strong>
        <span>{toast.message}</span>
        {toast.alertId && (
          <button type="button" className="fd-link" onClick={handleLocate}>
            Locate on map
          </button>
        )}
      </div>
      <button type="button" className="fd-toast__close" onClick={() => dismissToast(toast.id)} aria-label="Dismiss">
        <X size={14} aria-hidden="true" />
      </button>
    </li>
  );
}

// Pop-ups for new breaches (and for errors from actions).
export function AlertToasts() {
  const toasts = useStore(toastStore, (state) => state.toasts);
  if (toasts.length === 0) return null;

  return (
    <ul className="fd-toasts" aria-label="Notifications">
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} />
      ))}
    </ul>
  );
}
