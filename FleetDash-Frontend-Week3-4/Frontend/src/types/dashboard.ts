import type { LucideIcon } from 'lucide-react';
import type { UserRole } from './api';

export type Tone = 'primary' | 'success' | 'warning' | 'error' | 'info' | 'muted';

export interface StatCardData {
  id: string;
  label: string;
  value: number;
  delta: string;
  deltaDirection: 'up' | 'down';
  deltaTone: Tone;
  tone: Tone;
  icon: LucideIcon;
  series: number[];
}

export type FleetVehicleState = 'moving' | 'idle' | 'stopped' | 'maintenance';

export interface RecentVehicle {
  id: string;
  plate: string;
  driver: string;
  state: FleetVehicleState;
  location: string;
  updated: string;
}

export type TripStatus = 'On Time' | 'Delayed';

export interface RecentTrip {
  id: string;
  plate: string;
  from: string;
  to: string;
  status: TripStatus;
  time: string;
}

export interface PerformanceBreakdown {
  onTime: number;
  delayed: number;
  cancelled: number;
  totalTrips: number;
}

export interface NavItem {
  id: string;
  label: string;
  icon: LucideIcon;
  disabled?: boolean; // screen is not part of this release yet
}

export interface LegendItem {
  label: string;
  tone: Tone;
}

export interface CurrentUser {
  name: string;
  firstName: string;
  role: UserRole;
  initials: string;
}
// ---- GET /dashboard/summary (shared contract) ----
// Labels, icons and colors of the KPI cards are UI concerns and live in
// config/dashboardConfig.ts, keyed by StatId. The backend only sends numbers.
export type StatId = 'total-vehicles' | 'active-drivers' | 'on-route' | 'maintenance-due';

export interface StatDto {
  id: StatId;
  value: number;
  delta: string; // e.g. "+2 this week"
  deltaDirection: 'up' | 'down';
  deltaTone: Tone;
  series: number[]; // sparkline, oldest first
}

export interface DashboardSummary {
  stats: StatDto[];
  performance: PerformanceBreakdown;
  recentVehicles: RecentVehicle[];
  recentTrips: RecentTrip[];
}
