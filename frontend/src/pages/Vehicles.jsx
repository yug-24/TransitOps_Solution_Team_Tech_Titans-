import { useEffect, useState, useCallback } from 'react';
import Layout from '../components/Layout';
import Modal from '../components/Modal';
import StatusBadge from '../components/StatusBadge';
import ErrorBanner from '../components/ErrorBanner';
import { useAuth } from '../context/AuthContext';

const STATUSES = ['Available', 'OnTrip', 'InShop', 'Retired'];
const EMPTY_FORM = { regNumber: '', name: '', type: '', maxLoadKg: '', odometer: '', acquisitionCost: '', revenue: '', status: 'Available' };

export default function Vehicles() {
  const { api, user } = useAuth();
  const [vehicles, setVehicles] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState('');
  const [listError, setListError] = useState('');

  const canEdit = user?.role === 'FleetManager';

  const load = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (statusFilter) params.set('status', statusFilter);
      if (typeFilter) params.set('type', typeFilter);
      const data = await api.get(`/api/vehicles?${params.toString()}`);
      setVehicles(data);
    } catch (err) {
      setListError(err.message);
    }
  }, [api, statusFilter, typeFilter]);

  useEffect(() => {
    load();
  }, [load]);

  function openCreate() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setError('');
    setModalOpen(true);
  }

  function openEdit(v) {
    setEditing(v);
    setForm({
      regNumber: v.regNumber,
      name: v.name,
      type: v.type,
      maxLoadKg: v.maxLoadKg,
      odometer: v.odometer,
      acquisitionCost: v.acquisitionCost,
      revenue: v.revenue ?? '',
      status: v.status,
    });
    setError('');
    setModalOpen(true);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    const payload = {
      ...form,
      maxLoadKg: Number(form.maxLoadKg),
      odometer: Number(form.odometer || 0),
      acquisitionCost: Number(form.acquisitionCost || 0),
      revenue: Number(form.revenue || 0),
    };
    try {
      if (editing) {
        await api.put(`/api/vehicles/${editing._id}`, payload);
      } else {
        await api.post('/api/vehicles', payload);
      }
      setModalOpen(false);
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  const types = [...new Set(vehicles.map((v) => v.type))];

  return (
    <Layout title="Vehicle Registry">
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="rounded px-3 py-2 text-sm">
          <option value="">Type: All</option>
          {types.map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="rounded px-3 py-2 text-sm">
          <option value="">Status: All</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <div className="flex-1" />
        {canEdit && (
          <button onClick={openCreate} className="bg-[var(--accent)] text-black font-semibold rounded px-4 py-2 text-sm">
            + Add Vehicle
          </button>
        )}
      </div>

      {listError && <p className="text-[#e0847f] text-sm mb-3">{listError}</p>}

      <div className="bg-[var(--panel)] border border-[var(--border)] rounded-lg overflow-x-auto">
        <table className="w-full text-sm min-w-[800px]">
          <thead>
            <tr className="text-left text-[10px] uppercase tracking-widest text-[var(--text-dim)] border-b border-[var(--border)]">
              <th className="px-4 py-2">Reg. No. (unique)</th>
              <th className="px-4 py-2">Name/Model</th>
              <th className="px-4 py-2">Type</th>
              <th className="px-4 py-2">Capacity</th>
              <th className="px-4 py-2">Odometer</th>
              <th className="px-4 py-2">Acq. Cost</th>
              <th className="px-4 py-2">Status</th>
              <th className="px-4 py-2" />
            </tr>
          </thead>
          <tbody>
            {vehicles.length === 0 && (
              <tr>
                <td colSpan={8} className="px-4 py-6 text-center text-[var(--text-dim)]">No vehicles found.</td>
              </tr>
            )}
            {vehicles.map((v) => (
              <tr key={v._id} className="border-b border-[var(--border-soft)] last:border-0">
                <td className="px-4 py-2 font-medium">{v.regNumber}</td>
                <td className="px-4 py-2">{v.name}</td>
                <td className="px-4 py-2">{v.type}</td>
                <td className="px-4 py-2">{v.maxLoadKg} kg</td>
                <td className="px-4 py-2">{v.odometer?.toLocaleString()}</td>
                <td className="px-4 py-2">₹{v.acquisitionCost?.toLocaleString()}</td>
                <td className="px-4 py-2"><StatusBadge status={v.status} /></td>
                <td className="px-4 py-2">
                  {canEdit && (
                    <button onClick={() => openEdit(v)} className="text-[var(--accent)] text-xs">Edit</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="text-xs text-[var(--text-dim)] mt-3">
        Rule: Registration No. must be unique · Retired/In Shop vehicles are hidden from the Trip dispatcher.
      </p>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Vehicle' : 'Add Vehicle'}>
        <form onSubmit={handleSubmit} className="space-y-3">
          <ErrorBanner message={error} />
          <div>
            <label className="block text-[10px] tracking-widest uppercase text-[var(--text-dim)] mb-1">Reg. Number</label>
            <input required value={form.regNumber} onChange={(e) => setForm({ ...form, regNumber: e.target.value })} className="w-full rounded px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-[10px] tracking-widest uppercase text-[var(--text-dim)] mb-1">Name / Model</label>
            <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full rounded px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-[10px] tracking-widest uppercase text-[var(--text-dim)] mb-1">Type</label>
            <input required value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} placeholder="Van / Truck / Mini" className="w-full rounded px-3 py-2 text-sm" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] tracking-widest uppercase text-[var(--text-dim)] mb-1">Max Load (kg)</label>
              <input required type="number" min="0" value={form.maxLoadKg} onChange={(e) => setForm({ ...form, maxLoadKg: e.target.value })} className="w-full rounded px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-[10px] tracking-widest uppercase text-[var(--text-dim)] mb-1">Odometer</label>
              <input type="number" min="0" value={form.odometer} onChange={(e) => setForm({ ...form, odometer: e.target.value })} className="w-full rounded px-3 py-2 text-sm" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] tracking-widest uppercase text-[var(--text-dim)] mb-1">Acquisition Cost</label>
              <input type="number" min="0" value={form.acquisitionCost} onChange={(e) => setForm({ ...form, acquisitionCost: e.target.value })} className="w-full rounded px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-[10px] tracking-widest uppercase text-[var(--text-dim)] mb-1">Revenue (for ROI)</label>
              <input type="number" min="0" value={form.revenue} onChange={(e) => setForm({ ...form, revenue: e.target.value })} className="w-full rounded px-3 py-2 text-sm" />
            </div>
          </div>
          <div>
            <label className="block text-[10px] tracking-widest uppercase text-[var(--text-dim)] mb-1">Status</label>
            <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="w-full rounded px-3 py-2 text-sm">
              {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <button type="submit" className="w-full bg-[var(--accent)] text-black font-semibold rounded px-3 py-2.5 mt-2">
            {editing ? 'Save Changes' : 'Add Vehicle'}
          </button>
        </form>
      </Modal>
    </Layout>
  );
}
