import { vehicleName } from '../lib/vehicle';
import type { AlertVehicle } from '../types/alert';

const DRIVERS = ['Rakesh', 'Suresh', 'Vijay', 'Karthik', 'Mohan', 'Anita', 'Priya', 'Deepak', 'Lakshmi', 'Imran'];
const LETTERS = 'ABCDEFGHJKLMNPRSTUVWXYZ';

// Deterministic fake vehicle details. In production this data comes from the backend
// inside every alert (GeofenceAlert.vehicle).
export function mockVehicle(id: number): AlertVehicle {
  const series = String(10 + (id % 80)).padStart(2, '0');
  const letters = LETTERS[id % LETTERS.length] + LETTERS[(id * 7) % LETTERS.length];
  const number = String(1000 + ((id * 37) % 9000));
  return {
    id,
    name: vehicleName(id),
    plate: `KA ${series} ${letters} ${number}`,
    driver: DRIVERS[id % DRIVERS.length],
  };
}
