import type { Tone } from '../types/dashboard';
import { createStore } from './createStore';

export interface Toast {
  id: number;
  tone: Tone;
  title: string;
  message: string;
  alertId?: string; // when set, the toast offers a "View" action
}

const MAX_TOASTS = 4;
let nextId = 1;

export const toastStore = createStore<{ toasts: readonly Toast[] }>({ toasts: [] });

export function pushToast(toast: Omit<Toast, 'id'>): void {
  const list = [...toastStore.getState().toasts, { ...toast, id: nextId++ }];
  toastStore.setState({ toasts: list.slice(-MAX_TOASTS) });
}

export function dismissToast(id: number): void {
  toastStore.setState({ toasts: toastStore.getState().toasts.filter((toast) => toast.id !== id) });
}
