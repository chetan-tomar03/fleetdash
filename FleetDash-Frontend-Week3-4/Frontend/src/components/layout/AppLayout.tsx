import type { ReactNode } from 'react';
import '../../styles/dashboard.css';
import '../../styles/pages.css';
import { AlertToasts } from '../alerts/AlertToasts';
import { ConnectionBanner } from '../ConnectionBanner';
import { SidebarNav } from './SidebarNav';
import { TopBar } from './TopBar';

// The frame shared by every screen: sidebar, top bar, connection banner, toasts.
export function AppLayout({ children }: { children: ReactNode }) {
  return (
    <div className="fd-shell">
      <SidebarNav />
      <div className="fd-content">
        <TopBar />
        <ConnectionBanner />
        {children}
      </div>
      <AlertToasts />
    </div>
  );
}
