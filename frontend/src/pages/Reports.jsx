import { useEffect, useState, useCallback } from 'react';
import Layout from '../components/Layout';
import KpiCard from '../components/KpiCard';
import { useAuth } from '../context/AuthContext';
import { API_URL } from '../api/client';

const TABS = [
  { key: 'fuel-efficiency', label: 'Fuel Efficiency' },
  { key: 'operational-cost', label: 'Operational Cost' },
  { key: 'vehicle-roi', label: 'Vehicle ROI' },
];

export default function Reports() {
  const { api, token } = useAuth();
  const [tab, setTab] = useState('fuel-efficiency');
  const [rows, setRows] = useState([]);
  const [utilization, setUtilization] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const [reportData, utilData] = await Promise.all([
        api.get(`/api/reports/${tab}`),
        api.get('/api/reports/fleet-utilization'),
      ]);
      setRows(reportData);
      setUtilization(utilData);
    } catch (err) {
      setError(err.message);
    }
  }, [api, tab]);

  useEffect(() => {
    load();
  }, [load]);

  function exportCsv() {
    const url = `${API_URL}/api/reports/export.csv?type=${tab}`;
    fetch(url, { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => res.blob())
      .then((blob) => {
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = `${tab}.csv`;
        link.click();
      })
      .catch((err) => setError(err.message));
  }

  const avgEfficiency = rows.length && tab === 'fuel-efficiency'
    ? (rows.reduce((s, r) => s + r.fuelEfficiencyKmPerL, 0) / rows.length).toFixed(1)
    : null;
  const totalCost = rows.length && tab === 'operational-cost'
    ? rows.reduce((s, r) => s + r.operationalCost, 0)
    : null;
  const avgRoi = rows.length && tab === 'vehicle-roi'
    ? (rows.reduce((s, r) => s + r.roiPercent, 0) / rows.length).toFixed(1)
    : null;

  return (
    <Layout title="Reports & Analytics">
      {error && <p className="text-[#e0847f] text-sm mb-4">{error}</p>}

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        <KpiCard label="Fuel Efficiency" value={avgEfficiency ? `${avgEfficiency} km/L` : '—'} color="blue" />
        <KpiCard label="Fleet Utilization" value={utilization ? `${utilization.utilizationPercent}%` : '—'} color="green" />
        <KpiCard label="Operational Cost" value={totalCost != null ? `₹${totalCost.toLocaleString()}` : '—'} color="orange" />
        <KpiCard label="Avg Vehicle ROI" value={avgRoi ? `${avgRoi}%` : '—'} color="green" />
      </div>

      <p className="text-xs text-[var(--text-dim)] mb-4">
        ROI = (Revenue − (Maintenance + Fuel)) / Acquisition Cost
      </p>

      <div className="flex items-center gap-2 mb-4">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`text-sm px-3 py-1.5 rounded border ${
              tab === t.key ? 'border-[var(--accent)] text-[var(--accent)]' : 'border-[var(--border)] text-[var(--text-dim)]'
            }`}
          >
            {t.label}
          </button>
        ))}
        <div className="flex-1" />
        <button onClick={exportCsv} className="text-sm bg-[var(--accent)] text-black font-semibold rounded px-4 py-1.5">
          Export CSV
        </button>
      </div>

      <div className="bg-[var(--panel)] border border-[var(--border)] rounded-lg overflow-x-auto">
        <table className="w-full text-sm min-w-[600px]">
          <thead>
            <tr className="text-left text-[10px] uppercase tracking-widest text-[var(--text-dim)] border-b border-[var(--border)]">
              <th className="px-4 py-2">Vehicle</th>
              {tab === 'fuel-efficiency' && (
                <>
                  <th className="px-4 py-2">Distance (km)</th>
                  <th className="px-4 py-2">Fuel (L)</th>
                  <th className="px-4 py-2">Efficiency (km/L)</th>
                </>
              )}
              {tab === 'operational-cost' && (
                <>
                  <th className="px-4 py-2">Fuel Cost</th>
                  <th className="px-4 py-2">Maintenance Cost</th>
                  <th className="px-4 py-2">Total</th>
                </>
              )}
              {tab === 'vehicle-roi' && (
                <>
                  <th className="px-4 py-2">Revenue</th>
                  <th className="px-4 py-2">Acquisition</th>
                  <th className="px-4 py-2">Op. Cost</th>
                  <th className="px-4 py-2">ROI %</th>
                </>
              )}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={5} className="px-4 py-6 text-center text-[var(--text-dim)]">No data yet.</td></tr>}
            {rows.map((r) => (
              <tr key={r.vehicleId} className="border-b border-[var(--border-soft)] last:border-0">
                <td className="px-4 py-2 font-medium">{r.name} <span className="text-[var(--text-dim)]">({r.regNumber})</span></td>
                {tab === 'fuel-efficiency' && (
                  <>
                    <td className="px-4 py-2">{r.totalDistanceKm}</td>
                    <td className="px-4 py-2">{r.totalFuelL}</td>
                    <td className="px-4 py-2">{r.fuelEfficiencyKmPerL}</td>
                  </>
                )}
                {tab === 'operational-cost' && (
                  <>
                    <td className="px-4 py-2">₹{r.fuelCost?.toLocaleString()}</td>
                    <td className="px-4 py-2">₹{r.maintenanceCost?.toLocaleString()}</td>
                    <td className="px-4 py-2 font-medium text-[var(--accent)]">₹{r.operationalCost?.toLocaleString()}</td>
                  </>
                )}
                {tab === 'vehicle-roi' && (
                  <>
                    <td className="px-4 py-2">₹{r.revenue?.toLocaleString()}</td>
                    <td className="px-4 py-2">₹{r.acquisitionCost?.toLocaleString()}</td>
                    <td className="px-4 py-2">₹{r.operationalCost?.toLocaleString()}</td>
                    <td className="px-4 py-2 font-medium text-[var(--accent)]">{r.roiPercent}%</td>
                  </>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Layout>
  );
}
