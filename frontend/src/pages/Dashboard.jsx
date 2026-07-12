import { useEffect, useState, useCallback } from 'react';
import Layout from '../components/Layout';
import KpiCard from '../components/KpiCard';
import StatusBadge from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';

export default function Dashboard() {
  const { api } = useAuth();
  const [kpis, setKpis] = useState(null);
  const [trips, setTrips] = useState([]);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const [kpiData, tripData] = await Promise.all([
        api.get('/api/dashboard/kpis'),
        api.get('/api/trips'),
      ]);
      setKpis(kpiData);
      setTrips(tripData.slice(0, 6));
    } catch (err) {
      setError(err.message);
    }
  }, [api]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <Layout title="Dashboard">
      {error && <p className="text-[#e0847f] text-sm mb-4">{error}</p>}

      <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-7 gap-3 mb-8">
        <KpiCard label="Active Vehicles" value={kpis?.activeVehicles ?? '—'} color="blue" />
        <KpiCard label="Available Vehicles" value={kpis?.availableVehicles ?? '—'} color="green" />
        <KpiCard label="In Maintenance" value={kpis?.vehiclesInMaintenance ?? '—'} color="orange" />
        <KpiCard label="Active Trips" value={kpis?.activeTrips ?? '—'} color="blue" />
        <KpiCard label="Pending Trips" value={kpis?.pendingTrips ?? '—'} color="blue" />
        <KpiCard label="Drivers On Duty" value={kpis?.driversOnDuty ?? '—'} color="blue" />
        <KpiCard label="Fleet Utilization" value={kpis ? `${kpis.fleetUtilization}%` : '—'} color="green" />
      </div>

      <div className="bg-[var(--panel)] border border-[var(--border)] rounded-lg overflow-hidden">
        <div className="px-4 py-3 border-b border-[var(--border)]">
          <h3 className="font-hand text-lg">Recent Trips</h3>
        </div>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-[10px] uppercase tracking-widest text-[var(--text-dim)] border-b border-[var(--border)]">
              <th className="px-4 py-2">Route</th>
              <th className="px-4 py-2">Vehicle</th>
              <th className="px-4 py-2">Driver</th>
              <th className="px-4 py-2">Status</th>
            </tr>
          </thead>
          <tbody>
            {trips.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-6 text-center text-[var(--text-dim)]">
                  No trips yet.
                </td>
              </tr>
            )}
            {trips.map((t) => (
              <tr key={t._id} className="border-b border-[var(--border-soft)] last:border-0">
                <td className="px-4 py-2">{t.source} → {t.destination}</td>
                <td className="px-4 py-2">{t.vehicle?.name || '—'}</td>
                <td className="px-4 py-2">{t.driver?.name || '—'}</td>
                <td className="px-4 py-2">
                  <StatusBadge status={t.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Layout>
  );
}
