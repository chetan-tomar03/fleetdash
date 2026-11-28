import { AlertTriangle, Loader2 } from 'lucide-react';
import '../styles/pages.css';

interface FullPageStateProps {
  tone: 'loading' | 'error';
  title: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
}

// Full-screen loading / error message (used before the main layout can be shown).
export function FullPageState({ tone, title, message, actionLabel, onAction }: FullPageStateProps) {
  return (
    <div className="fd-fullpage" role={tone === 'error' ? 'alert' : 'status'}>
      {tone === 'loading' ? (
        <Loader2 size={32} className="fd-spin" aria-hidden="true" />
      ) : (
        <AlertTriangle size={32} className="fd-fullpage__icon" aria-hidden="true" />
      )}
      <h1>{title}</h1>
      {message && <p>{message}</p>}
      {actionLabel && onAction && (
        <button type="button" className="fd-btn fd-btn--primary" onClick={onAction}>
          {actionLabel}
        </button>
      )}
    </div>
  );
}
