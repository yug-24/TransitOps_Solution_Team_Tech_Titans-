import { useEffect, useState, useCallback } from 'react';
import Layout from '../components/Layout';
import Modal from '../components/Modal';
import StatusBadge from '../components/StatusBadge';
import ErrorBanner from '../components/ErrorBanner';
import { useAuth } from '../context/AuthContext';

const STATUSES = ['Available', 'OnTrip', 'OffDuty', 'Suspended'];
const EMPTY_FORM = { name: '', licenseNumber: '', licenseCategory: '', licenseExpiry: '', contactNumber: '', safetyScore: 100, status: 'Available' };

function isExpired(dateStr) {
  return new Date(dateStr) < new Date();
}

export default function Drivers() {
  const { api, user } = useAuth();
  const [drivers, setDrivers] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState('');
  const [listError, setListError] = useState('');

  const canEdit = user?.role === 'FleetManager' || user?.role === 'SafetyOfficer';

  const load = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (statusFilter) params.set('status', statusFilter);
      const data = await api.get(`/api/drivers?${params.toString()}`);
      setDrivers(data);
    } catch (err) {
      setListError(err.message);
    }
  }, [api, statusFilter]);

  useEffect(() => {
    load();
  }, [load]);

  function openCreate() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setError('');
    setModalOpen(true);
  }

  function openEdit(d) {
    setEditing(d);
    setForm({
      name: d.name,
      licenseNumber: d.licenseNumber,
      licenseCategory: d.licenseCategory,
      licenseExpiry: d.licenseExpiry?.slice(0, 10),
      contactNumber: d.contactNumber,
      safetyScore: d.safetyScore,
      status: d.status,
    });
    setError('');
    setModalOpen(true);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    const payload = { ...form, safetyScore: Number(form.safetyScore) };
    try {
      if (editing) {
        await api.put(`/api/drivers/${editing._id}`, payload);
      } else {
        await api.post('/api/drivers', payload);
      }
      setModalOpen(false);
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <Layout title="Drivers & Safety Profiles">
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="rounded px-3 py-2 text-sm">
          <option value="">Status: All</option>
          {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <div className="flex-1" />
        {canEdit && (
          <button onClick={openCreate} className="bg-[var(--accent)] text-black font-semibold rounded px-4 py-2 text-sm">
            + Add Driver
          </button>
        )}
      </div>

      {listError && <p className="text-[#e0847f] text-sm mb-3">{listError}</p>}

      <div className="bg-[var(--panel)] border border-[var(--border)] rounded-lg overflow-x-auto">
        <table className="w-full text-sm min-w-[900px]">
          <thead>
            <tr className="text-left text-[10px] uppercase tracking-widest text-[var(--text-dim)] border-b border-[var(--border)]">
              <th className="px-4 py-2">Driver</th>
              <th className="px-4 py-2">License No</th>
              <th className="px-4 py-2">Category</th>
              <th className="px-4 py-2">Expiry</th>
              <th className="px-4 py-2">Contact</th>
              <th className="px-4 py-2">Safety</th>
              <th className="px-4 py-2">Status</th>
              <th className="px-4 py-2" />
            </tr>
          </thead>
          <tbody>
            {drivers.length === 0 && (
              <tr><td colSpan={8} className="px-4 py-6 text-center text-[var(--text-dim)]">No drivers found.</td></tr>
            )}
            {drivers.map((d) => (
              <tr key={d._id} className="border-b border-[var(--border-soft)] last:border-0">
                <td className="px-4 py-2 font-medium">{d.name}</td>
                <td className="px-4 py-2">{d.licenseNumber}</td>
                <td className="px-4 py-2">{d.licenseCategory}</td>
                <td className="px-4 py-2">
                  {new Date(d.licenseExpiry).toLocaleDateString()}
                  {isExpired(d.licenseExpiry) && <span className="text-[#e0847f] ml-1 text-xs">EXPIRED</span>}
                </td>
                <td className="px-4 py-2">{d.contactNumber}</td>
                <td className="px-4 py-2">{d.safetyScore}%</td>
                <td className="px-4 py-2"><StatusBadge status={d.status} /></td>
                <td className="px-4 py-2">
                  {canEdit && <button onClick={() => openEdit(d)} className="text-[var(--accent)] text-xs">Edit</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="text-xs text-[var(--text-dim)] mt-3">
        Rule: Expired license or Suspended status → blocked from trip assignment.
      </p>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Driver' : 'Add Driver'}>
        <form onSubmit={handleSubmit} className="space-y-3">
          <ErrorBanner message={error} />
          <div>
            <label className="block text-[10px] tracking-widest uppercase text-[var(--text-dim)] mb-1">Name</label>
            <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full rounded px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-[10px] tracking-widest uppercase text-[var(--text-dim)] mb-1">License Number</label>
            <input required value={form.licenseNumber} onChange={(e) => setForm({ ...form, licenseNumber: e.target.value })} className="w-full rounded px-3 py-2 text-sm" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] tracking-widest uppercase text-[var(--text-dim)] mb-1">Category</label>
              <input required value={form.licenseCategory} onChange={(e) => setForm({ ...form, licenseCategory: e.target.value })} placeholder="LMV / HMV" className="w-full rounded px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-[10px] tracking-widest uppercase text-[var(--text-dim)] mb-1">Expiry</label>
              <input required type="date" value={form.licenseExpiry} onChange={(e) => setForm({ ...form, licenseExpiry: e.target.value })} className="w-full rounded px-3 py-2 text-sm" />
            </div>
          </div>
          <div>
            <label className="block text-[10px] tracking-widest uppercase text-[var(--text-dim)] mb-1">Contact Number</label>
            <input required value={form.contactNumber} onChange={(e) => setForm({ ...form, contactNumber: e.target.value })} className="w-full rounded px-3 py-2 text-sm" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] tracking-widest uppercase text-[var(--text-dim)] mb-1">Safety Score</label>
              <input type="number" min="0" max="100" value={form.safetyScore} onChange={(e) => setForm({ ...form, safetyScore: e.target.value })} className="w-full rounded px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-[10px] tracking-widest uppercase text-[var(--text-dim)] mb-1">Status</label>
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="w-full rounded px-3 py-2 text-sm">
                {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          </div>
          <button type="submit" className="w-full bg-[var(--accent)] text-black font-semibold rounded px-3 py-2.5 mt-2">
            {editing ? 'Save Changes' : 'Add Driver'}
          </button>
        </form>
      </Modal>
    </Layout>
  );
}
