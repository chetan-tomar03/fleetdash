import type { Geofence } from '../types/geofence';

// Zones placed over the mock fleet area (Bengaluru). Development only.
const CREATED = '2026-10-01T08:00:00.000Z';

export function createMockGeofences(): Geofence[] {
  return [
    {
      id: 'gf-operating-area',
      name: 'Operating Area',
      rule: 'stay-inside',
      severity: 'warning',
      shape: {
        kind: 'polygon',
        vertices: [
          { lat: 12.84, lng: 77.5 },
          { lat: 12.83, lng: 77.72 },
          { lat: 12.98, lng: 77.78 },
          { lat: 13.12, lng: 77.7 },
          { lat: 13.11, lng: 77.52 },
          { lat: 12.97, lng: 77.46 },
        ],
      },
      enabled: true,
      createdAt: CREATED,
      updatedAt: CREATED,
    },
    {
      id: 'gf-electronic-city',
      name: 'Electronic City Restricted',
      rule: 'stay-outside',
      severity: 'critical',
      shape: { kind: 'circle', center: { lat: 12.845, lng: 77.665 }, radiusMeters: 3500 },
      enabled: true,
      createdAt: CREATED,
      updatedAt: CREATED,
    },
    {
      id: 'gf-hebbal-no-entry',
      name: 'Hebbal No-Entry Zone',
      rule: 'stay-outside',
      severity: 'critical',
      shape: {
        kind: 'polygon',
        vertices: [
          { lat: 13.09, lng: 77.57 },
          { lat: 13.09, lng: 77.63 },
          { lat: 13.04, lng: 77.64 },
          { lat: 13.03, lng: 77.58 },
        ],
      },
      enabled: true,
      createdAt: CREATED,
      updatedAt: CREATED,
    },
    {
      id: 'gf-whitefield-depot',
      name: 'Whitefield Depot',
      rule: 'stay-inside',
      severity: 'warning',
      shape: { kind: 'circle', center: { lat: 12.975, lng: 77.75 }, radiusMeters: 2500 },
      enabled: true,
      createdAt: CREATED,
      updatedAt: CREATED,
    },
    {
      id: 'gf-night-parking',
      name: 'Night Parking (disabled)',
      rule: 'stay-outside',
      severity: 'warning',
      shape: { kind: 'circle', center: { lat: 12.93, lng: 77.55 }, radiusMeters: 1500 },
      enabled: false,
      createdAt: CREATED,
      updatedAt: CREATED,
    },
  ];
}
