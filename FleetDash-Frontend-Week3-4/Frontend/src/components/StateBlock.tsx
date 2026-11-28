import { AlertTriangle, Inbox, Loader2 } from 'lucide-react';
import type { ReactNode } from 'react';

interface StateBlockProps {
  kind: 'loading' | 'empty' | 'error';
  title: string;
  message?: string;
  action?: ReactNode;
}

// Inline loading / empty / error message for a card or section.
export function StateBlock({ kind, title, message, action }: StateBlockProps) {
  const Icon = kind === 'loading' ? Loader2 : kind === 'error' ? AlertTriangle : Inbox;
  return (
    <div className={`fd-stateblock fd-stateblock--${kind}`} role={kind === 'error' ? 'alert' : 'status'}>
      <Icon size={24} className={kind === 'loading' ? 'fd-spin' : undefined} aria-hidden="true" />
      <strong>{title}</strong>
      {message && <span>{message}</span>}
      {action}
    </div>
  );
}
