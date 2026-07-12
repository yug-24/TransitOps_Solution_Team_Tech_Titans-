import { useEffect, useState, useCallback } from 'react';
import Layout from '../components/Layout';
import StatusBadge from '../components/StatusBadge';
import ErrorBanner from '../components/ErrorBanner';
import { useAuth } from '../context/AuthContext';

const EMPTY_FORM = { source: '', destination: '', vehicle: '', driver: '', cargoWeightKg: '', plannedDistanceKm: '' };

export default function Trips() {
  const { api } = useAuth();
  const [trips, setTrips] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState('');
  const [completingTrip, setCompletingTrip] = useState(null);
  const [completeForm, setCompleteForm] = useState({ actualDistanceKm: '', fuelConsumedL: '' });
  const [completeError, setCompleteError] = useState('');

  const load = useCallback(async () => {
    try {
      const [tripData, vehicleData, driverData] = await Promise.all([
        api.get('/api/trips'),
        api.get('/api/vehicles?availableOnly=true'),
        api.get('/api/drivers?eligibleOnly=true'),
      ]);
      setTrips(tripData);
      setVehicles(vehicleData);
      setDrivers(driverData);
    } catch (err) {
      setError(err.message);
    }
  }, [api]);

  useEffect(() => {
    load();
  }, [load]);

  const selectedVehicle = vehicles.find((v) => v._id === form.vehicle);
  const cargoOverLimit = selectedVehicle && form.cargoWeightKg && Number(form.cargoWeightKg) > selectedVehicle.maxLoadKg;

  async function handleCreate(e) {
    e.preventDefault();
    setError('');
    try {
      await api.post('/api/trips', {
        ...form,
        cargoWeightKg: Number(form.cargoWeightKg),
        plannedDistanceKm: Number(form.plannedDistanceKm),
      });
      setForm(EMPTY_FORM);
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDispatch(id) {
    setError('');
    try {
      await api.post(`/api/trips/${id}/dispatch`);
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleCancel(id) {
    setError('');
    try {
      await api.post(`/api/trips/${id}/cancel`);
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  function openComplete(trip) {
    setCompletingTrip(trip);
    setCompleteForm({ actualDistanceKm: trip.plannedDistanceKm, fuelConsumedL: '' });
    setCompleteError('');
  }

  async function handleComplete(e) {
    e.preventDefault();
    setCompleteError('');
    try {
      await api.post(`/api/trips/${completingTrip._id}/complete`, {
        actualDistanceKm: Number(completeForm.actualDistanceKm),
        fuelConsumedL: Number(completeForm.fuelConsumedL),
      });
      setCompletingTrip(null);
      load();
    } catch (err) {
      setCompleteError(err.message);
    }
  }

  return (
    <Layout title="Trip Dispatcher">
      <div className="grid md:grid-cols-2 gap-6">
        <div>
          <h3 className="font-hand text-lg mb-3">Create Trip</h3>
          <form onSubmit={handleCreate} className="space-y-3 bg-[var(--panel)] border border-[var(--border)] rounded-lg p-4">
            <ErrorBanner message={error} />
            <div>
              <label className="block text-[10px] tracking-widest uppercase text-[var(--text-dim)] mb-1">Source</label>
              <input required value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })} className="w-full rounded px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-[10px] tracking-widest uppercase text-[var(--text-dim)] mb-1">Destination</label>
              <input required value={form.destination} onChange={(e) => setForm({ ...form, destination: e.target.value })} className="w-full rounded px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-[10px] tracking-widest uppercase text-[var(--text-dim)] mb-1">Vehicle (available only)</label>
              <select required value={form.vehicle} onChange={(e) => setForm({ ...form, vehicle: e.target.value })} className="w-full rounded px-3 py-2 text-sm">
                <option value="">Select vehicle…</option>
                {vehicles.map((v) => (
                  <option key={v._id} value={v._id}>{v.name} — {v.maxLoadKg}kg capacity</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[10px] tracking-widest uppercase text-[var(--text-dim)] mb-1">Driver (available only)</label>
              <select required value={form.driver} onChange={(e) => setForm({ ...form, driver: e.target.value })} className="w-full rounded px-3 py-2 text-sm">
                <option value="">Select driver…</option>
                {drivers.map((d) => (
                  <option key={d._id} value={d._id}>{d.name}</option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] tracking-widest uppercase text-[var(--text-dim)] mb-1">Cargo Weight (kg)</label>
                <input required type="number" min="1" value={form.cargoWeightKg} onChange={(e) => setForm({ ...form, cargoWeightKg: e.target.value })} className="w-full rounded px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-[10px] tracking-widest uppercase text-[var(--text-dim)] mb-1">Planned Distance (km)</label>
                <input required type="number" min="1" value={form.plannedDistanceKm} onChange={(e) => setForm({ ...form, plannedDistanceKm: e.target.value })} className="w-full rounded px-3 py-2 text-sm" />
              </div>
            </div>

            {cargoOverLimit && (
              <div className="border border-[#5c2323] bg-[#2a1414] text-[#e0847f] text-xs rounded px-3 py-2">
                Vehicle Capacity: {selectedVehicle.maxLoadKg} kg<br />
                Cargo Weight: {form.cargoWeightKg} kg<br />
                ✕ Capacity exceeded by {Number(form.cargoWeightKg) - selectedVehicle.maxLoadKg} kg — creation blocked
              </div>
            )}

            <button
              type="submit"
              disabled={cargoOverLimit}
              className="w-full bg-[var(--accent)] text-black font-semibold rounded px-3 py-2.5 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Create Trip (Draft)
            </button>
          </form>
        </div>

        <div>
          <h3 className="font-hand text-lg mb-3">Live Board</h3>
          <div className="space-y-3">
            {trips.length === 0 && (
              <p className="text-sm text-[var(--text-dim)]">No trips yet — create one on the left.</p>
            )}
            {trips.map((t) => (
              <div key={t._id} className="bg-[var(--panel)] border border-[var(--border)] rounded-lg p-4">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm font-medium">{t.source} → {t.destination}</span>
                  <StatusBadge status={t.status} />
                </div>
                <div className="text-xs text-[var(--text-dim)] mb-3">
                  {t.vehicle?.name || 'Unassigned'} / {t.driver?.name || '—'} · Cargo {t.cargoWeightKg}kg
                </div>
                <div className="flex gap-2">
                  {t.status === 'Draft' && (
                    <>
                      <button onClick={() => handleDispatch(t._id)} className="text-xs border border-[var(--accent)] text-[var(--accent)] rounded px-3 py-1.5">Dispatch</button>
                      <button onClick={() => handleCancel(t._id)} className="text-xs border border-[var(--border)] text-[var(--text-dim)] rounded px-3 py-1.5">Cancel</button>
                    </>
                  )}
                  {t.status === 'Dispatched' && (
                    <>
                      <button onClick={() => openComplete(t)} className="text-xs border border-[#2c5c3f] text-[#4caf6d] rounded px-3 py-1.5">Complete</button>
                      <button onClick={() => handleCancel(t._id)} className="text-xs border border-[var(--border)] text-[var(--text-dim)] rounded px-3 py-1.5">Cancel</button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {completingTrip && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4">
          <form onSubmit={handleComplete} className="bg-[var(--panel)] border border-[var(--border)] rounded-lg w-full max-w-sm p-5">
            <h3 className="font-hand text-xl mb-3">Complete Trip</h3>
            <ErrorBanner message={completeError} />
            <label className="block text-[10px] tracking-widest uppercase text-[var(--text-dim)] mb-1">Actual Distance (km)</label>
            <input required type="number" min="0" value={completeForm.actualDistanceKm} onChange={(e) => setCompleteForm({ ...completeForm, actualDistanceKm: e.target.value })} className="w-full rounded px-3 py-2 text-sm mb-3" />
            <label className="block text-[10px] tracking-widest uppercase text-[var(--text-dim)] mb-1">Fuel Consumed (L)</label>
            <input required type="number" min="0" value={completeForm.fuelConsumedL} onChange={(e) => setCompleteForm({ ...completeForm, fuelConsumedL: e.target.value })} className="w-full rounded px-3 py-2 text-sm mb-4" />
            <div className="flex gap-2">
              <button type="submit" className="flex-1 bg-[var(--accent)] text-black font-semibold rounded px-3 py-2">Confirm Complete</button>
              <button type="button" onClick={() => setCompletingTrip(null)} className="flex-1 border border-[var(--border)] rounded px-3 py-2">Cancel</button>
            </div>
          </form>
        </div>
      )}
    </Layout>
  );
}
