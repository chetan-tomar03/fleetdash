import {
  AlertTriangle,
  BarChart3,
  Hexagon,
  Home,
  MapPin,
  Route,
  Settings,
  ShieldAlert,
  Truck,
  User,
  Wrench,
} from 'lucide-react';
import type { FleetVehicleState, LegendItem, NavItem, StatId, Tone } from '../types/dashboard';
import type { LucideIcon } from 'lucide-react';

// Presentation settings for the dashboard (not data, so not mock).

export const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: Home },
  { id: 'live-tracking', label: 'Live Tracking', icon: MapPin },
  { id: 'vehicles', label: 'Vehicles', icon: Truck },
  { id: 'alerts', label: 'Alerts', icon: ShieldAlert },
  { id: 'geofences', label: 'Geofences', icon: Hexagon },
  { id: 'trips', label: 'Trips', icon: Route, disabled: true },
  { id: 'reports', label: 'Reports', icon: BarChart3, disabled: true },
  { id: 'maintenance', label: 'Maintenance', icon: Wrench, disabled: true },
  { id: 'drivers', label: 'Drivers', icon: User, disabled: true },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export const STAT_META: Record<StatId, { label: string; tone: Tone; icon: LucideIcon }> = {
  'total-vehicles': { label: 'Total Vehicles', tone: 'info', icon: Truck },
  'active-drivers': { label: 'Active Drivers', tone: 'success', icon: User },
  'on-route': { label: 'On Route', tone: 'primary', icon: Route },
  'maintenance-due': { label: 'Maintenance Due', tone: 'error', icon: AlertTriangle },
};

export const VEHICLE_STATE_META: Record<FleetVehicleState, { label: string; tone: Tone }> = {
  moving: { label: 'Moving', tone: 'success' },
  idle: { label: 'Idle', tone: 'info' },
  stopped: { label: 'Stopped', tone: 'warning' },
  maintenance: { label: 'Maintenance', tone: 'error' },
};

// The map legend reuses the vehicle state list above.
export const MAP_LEGEND: LegendItem[] = Object.values(VEHICLE_STATE_META);
