import { STAT_META } from '../config/dashboardConfig';
import type { StatCardData, StatDto } from '../types/dashboard';

// Joins the numbers from the API with the labels/icons/colors kept in the UI config.
export function buildStatCards(stats: StatDto[]): StatCardData[] {
  return stats.map((stat) => ({ ...stat, ...STAT_META[stat.id] }));
}
