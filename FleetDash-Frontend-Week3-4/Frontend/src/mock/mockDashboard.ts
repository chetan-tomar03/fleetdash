import type {
  DashboardSummary,
  PerformanceBreakdown,
  RecentTrip,
  RecentVehicle,
} from '../types/dashboard';

// Sample response for GET /dashboard/summary. Development only.

const PERFORMANCE: PerformanceBreakdown = {
  onTime: 78,
  delayed: 12,
  cancelled: 5,
  totalTrips: 96,
};

const RECENT_VEHICLES: RecentVehicle[] = [
  { id: 'v1', plate: 'TN 45 AB 1234', driver: 'Rakesh', state: 'moving', location: 'Coimbatore', updated: '2 min ago' },
  { id: 'v2', plate: 'TN 38 CD 5678', driver: 'Suresh', state: 'moving', location: 'Avinashi', updated: '5 min ago' },
  { id: 'v3', plate: 'TN 72 EF 9012', driver: 'Vijay', state: 'idle', location: 'Tiruppur', updated: '12 min ago' },
  { id: 'v4', plate: 'TN 09 GH 3456', driver: 'Karthik', state: 'moving', location: 'Pollachi', updated: '18 min ago' },
  { id: 'v5', plate: 'TN 55 IJ 7890', driver: 'Mohan', state: 'maintenance', location: 'Erode', updated: '32 min ago' },
];

const RECENT_TRIPS: RecentTrip[] = [
  { id: 't1', plate: 'TN 45 AB 1234', from: 'Coimbatore', to: 'Chennai', status: 'On Time', time: 'Today, 09:15 AM' },
  { id: 't2', plate: 'TN 38 CD 5678', from: 'Salem', to: 'Bangalore', status: 'On Time', time: 'Today, 08:42 AM' },
  { id: 't3', plate: 'TN 72 EF 9012', from: 'Tiruppur', to: 'Coimbatore', status: 'Delayed', time: 'Today, 07:20 AM' },
  { id: 't4', plate: 'TN 09 GH 3456', from: 'Madurai', to: 'Coimbatore', status: 'On Time', time: 'Today, 06:50 AM' },
];

export const MOCK_DASHBOARD_SUMMARY: DashboardSummary = {
  stats: [
    { id: 'total-vehicles', value: 12, delta: '+2 this week', deltaDirection: 'up', deltaTone: 'success', series: [4, 5, 5, 6, 7, 6, 8, 9, 10, 12] },
    { id: 'active-drivers', value: 10, delta: '+1 today', deltaDirection: 'up', deltaTone: 'success', series: [3, 4, 3, 5, 6, 5, 7, 8, 7, 10] },
    { id: 'on-route', value: 8, delta: '+2 new', deltaDirection: 'up', deltaTone: 'success', series: [2, 3, 3, 4, 3, 5, 5, 6, 7, 8] },
    { id: 'maintenance-due', value: 2, delta: '-1 this week', deltaDirection: 'down', deltaTone: 'error', series: [1, 1, 2, 1, 2, 2, 3, 2, 3, 2] },
  ],
  performance: PERFORMANCE,
  recentVehicles: RECENT_VEHICLES,
  recentTrips: RECENT_TRIPS,
};
