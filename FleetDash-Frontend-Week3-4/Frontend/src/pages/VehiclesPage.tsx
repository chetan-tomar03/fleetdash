import { useEffect, useState } from 'react';
import { Filters } from '../components/Filters';
import { VehicleList } from '../components/VehicleList';
import { Card } from '../components/dashboard/Card';
import { PageHeader } from '../components/layout/PageHeader';
import { connectionStore } from '../store/connectionStore';
import { useStore } from '../store/createStore';
import { searchStore } from '../store/searchStore';
import type { VehicleFilters } from '../types/telemetry';

export function VehiclesPage() {
  const status = useStore(connectionStore, (state) => state.status);
  // Filter state lives here so typing never re-renders anything above this page.
  const [filters, setFilters] = useState<VehicleFilters>(() => ({
    query: searchStore.getState().query,
    status: 'all',
  }));

  // The top-bar search box can change the query while this page is open.
  useEffect(
    () => searchStore.subscribe(() => setFilters((current) => ({ ...current, query: searchStore.getState().query }))),
    [],
  );

  return (
    <div className="fd-page">
      <PageHeader title="Vehicles" subtitle="Latest reported position of every vehicle. Click a row to see it on the map." />
      <Card title="All vehicles">
        <Filters filters={filters} onChange={setFilters} />
        <VehicleList filters={filters} status={status} />
      </Card>
    </div>
  );
}
