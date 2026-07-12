import { useEffect, useState, useCallback } from 'react';
import Layout from '../components/Layout';
import StatusBadge from '../components/StatusBadge';
import ErrorBanner from '../components/ErrorBanner';
import { useAuth } from '../context/AuthContext';

const EMPTY_FORM = { vehicle: '', description: '', cost: '' };

export default function Maintenance() {
  const { api } = useAuth();
  const [logs, setLogs] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const [logData, vehicleData] = await Promise.all([
        api.get('/api/maintenance'),
        api.get('/api/vehicles'),
      ]);
      setLogs(logData);
      setVehicles(vehicleData.filter((v) => v.status !== 'Retired' && v.status !== 'OnTrip'));
    } catch (err) {
      setError(err.message);
    }
  }, [api]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    try {
      await api.post('/api/maintenance', { ...form, cost: Number(form.cost) });
      setForm(EMPTY_FORM);
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleClose(id) {
    setError('');
    try {
      await api.post(`/api/maintenance/${id}/close`);
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <Layout title="Maintenance">
      <div className="grid md:grid-cols-2 gap-6">
        <div>
          <h3 className="font-hand text-lg mb-3">Log Service Record</h3>
          <form onSubmit={handleSubmit} className="space-y-3 bg-[var(--panel)] border border-[var(--border)] rounded-lg p-4">
            <ErrorBanner message={error} />
            <div>
              <label className="block text-[10px] tracking-widest uppercase text-[var(--text-dim)] mb-1">Vehicle</label>
              <select required value={form.vehicle} onChange={(e) => setForm({ ...form, vehicle: e.target.value })} className="w-full rounded px-3 py-2 text-sm">
                <option value="">Select vehicle…</option>
                {vehicles.map((v) => <option key={v._id} value={v._id}>{v.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-[10px] tracking-widest uppercase text-[var(--text-dim)] mb-1">Service Type</label>
              <input required value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Oil Change / Engine Repair" className="w-full rounded px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-[10px] tracking-widest uppercase text-[var(--text-dim)] mb-1">Cost</label>
              <input required type="number" min="0" value={form.cost} onChange={(e) => setForm({ ...form, cost: e.target.value })} className="w-full rounded px-3 py-2 text-sm" />
            </div>
            <button type="submit" className="w-full bg-[var(--accent)] text-black font-semibold rounded px-3 py-2.5">Save</button>
          </form>
          <p className="text-xs text-[var(--text-dim)] mt-3">
            Available → creating active record → In Shop<br />
            In Shop → closing record (not Retired) → Available<br />
            Note: In Shop vehicles are removed from the dispatch pool.
          </p>
        </div>

        <div>
          <h3 className="font-hand text-lg mb-3">Service Log</h3>
          <div className="bg-[var(--panel)] border border-[var(--border)] rounded-lg overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-[10px] uppercase tracking-widest text-[var(--text-dim)] border-b border-[var(--border)]">
                  <th className="px-4 py-2">Vehicle</th>
                  <th className="px-4 py-2">Service</th>
                  <th className="px-4 py-2">Cost</th>
                  <th className="px-4 py-2">Status</th>
                  <th className="px-4 py-2" />
                </tr>
              </thead>
              <tbody>
                {logs.length === 0 && (
                  <tr><td colSpan={5} className="px-4 py-6 text-center text-[var(--text-dim)]">No maintenance records yet.</td></tr>
                )}
                {logs.map((l) => (
                  <tr key={l._id} className="border-b border-[var(--border-soft)] last:border-0">
                    <td className="px-4 py-2">{l.vehicle?.name}</td>
                    <td className="px-4 py-2">{l.description}</td>
                    <td className="px-4 py-2">₹{l.cost?.toLocaleString()}</td>
                    <td className="px-4 py-2"><StatusBadge status={l.status} /></td>
                    <td className="px-4 py-2">
                      {l.status === 'Active' && (
                        <button onClick={() => handleClose(l._id)} className="text-xs text-[var(--accent)]">Close</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </Layout>
  );
}
