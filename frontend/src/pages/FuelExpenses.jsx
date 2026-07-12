import { useEffect, useState, useCallback } from 'react';
import Layout from '../components/Layout';
import Modal from '../components/Modal';
import ErrorBanner from '../components/ErrorBanner';
import { useAuth } from '../context/AuthContext';

const EMPTY_FUEL = { vehicle: '', liters: '', cost: '', date: '' };
const EMPTY_EXPENSE = { vehicle: '', type: 'Toll', amount: '', date: '', description: '' };

export default function FuelExpenses() {
  const { api } = useAuth();
  const [fuelLogs, setFuelLogs] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [operationalCosts, setOperationalCosts] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [fuelModalOpen, setFuelModalOpen] = useState(false);
  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [fuelForm, setFuelForm] = useState(EMPTY_FUEL);
  const [expenseForm, setExpenseForm] = useState(EMPTY_EXPENSE);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const [fuelData, expenseData, costData, vehicleData] = await Promise.all([
        api.get('/api/fuel'),
        api.get('/api/expenses'),
        api.get('/api/operational-cost'),
        api.get('/api/vehicles'),
      ]);
      setFuelLogs(fuelData);
      setExpenses(expenseData);
      setOperationalCosts(costData);
      setVehicles(vehicleData);
    } catch (err) {
      setError(err.message);
    }
  }, [api]);

  useEffect(() => {
    load();
  }, [load]);

  const totalOperationalCost = operationalCosts.reduce((sum, v) => sum + v.totalOperationalCost, 0);

  async function handleFuelSubmit(e) {
    e.preventDefault();
    setError('');
    try {
      await api.post('/api/fuel', { ...fuelForm, liters: Number(fuelForm.liters), cost: Number(fuelForm.cost) });
      setFuelModalOpen(false);
      setFuelForm(EMPTY_FUEL);
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleExpenseSubmit(e) {
    e.preventDefault();
    setError('');
    try {
      await api.post('/api/expenses', { ...expenseForm, amount: Number(expenseForm.amount) });
      setExpenseModalOpen(false);
      setExpenseForm(EMPTY_EXPENSE);
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <Layout title="Fuel & Expense Management">
      {error && <p className="text-[#e0847f] text-sm mb-4">{error}</p>}

      <div className="flex justify-end gap-2 mb-4">
        <button onClick={() => setFuelModalOpen(true)} className="bg-[var(--accent)] text-black font-semibold rounded px-4 py-2 text-sm">+ Log Fuel</button>
        <button onClick={() => setExpenseModalOpen(true)} className="bg-[var(--accent)] text-black font-semibold rounded px-4 py-2 text-sm">+ Add Expense</button>
      </div>

      <h3 className="font-hand text-lg mb-2">Fuel Logs</h3>
      <div className="bg-[var(--panel)] border border-[var(--border)] rounded-lg overflow-hidden mb-8">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-[10px] uppercase tracking-widest text-[var(--text-dim)] border-b border-[var(--border)]">
              <th className="px-4 py-2">Vehicle</th>
              <th className="px-4 py-2">Date</th>
              <th className="px-4 py-2">Liters</th>
              <th className="px-4 py-2">Cost</th>
            </tr>
          </thead>
          <tbody>
            {fuelLogs.length === 0 && <tr><td colSpan={4} className="px-4 py-6 text-center text-[var(--text-dim)]">No fuel logs yet.</td></tr>}
            {fuelLogs.map((f) => (
              <tr key={f._id} className="border-b border-[var(--border-soft)] last:border-0">
                <td className="px-4 py-2">{f.vehicle?.name}</td>
                <td className="px-4 py-2">{new Date(f.date).toLocaleDateString()}</td>
                <td className="px-4 py-2">{f.liters} L</td>
                <td className="px-4 py-2">₹{f.cost?.toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h3 className="font-hand text-lg mb-2">Other Expenses (Toll / Misc)</h3>
      <div className="bg-[var(--panel)] border border-[var(--border)] rounded-lg overflow-hidden mb-8">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-[10px] uppercase tracking-widest text-[var(--text-dim)] border-b border-[var(--border)]">
              <th className="px-4 py-2">Vehicle</th>
              <th className="px-4 py-2">Type</th>
              <th className="px-4 py-2">Amount</th>
              <th className="px-4 py-2">Date</th>
              <th className="px-4 py-2">Description</th>
            </tr>
          </thead>
          <tbody>
            {expenses.length === 0 && <tr><td colSpan={5} className="px-4 py-6 text-center text-[var(--text-dim)]">No expenses logged yet.</td></tr>}
            {expenses.map((exp) => (
              <tr key={exp._id} className="border-b border-[var(--border-soft)] last:border-0">
                <td className="px-4 py-2">{exp.vehicle?.name}</td>
                <td className="px-4 py-2">{exp.type}</td>
                <td className="px-4 py-2">₹{exp.amount?.toLocaleString()}</td>
                <td className="px-4 py-2">{new Date(exp.date).toLocaleDateString()}</td>
                <td className="px-4 py-2">{exp.description}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between bg-[var(--panel)] border border-[var(--border)] rounded-lg px-4 py-3">
        <span className="text-sm text-[var(--text-dim)]">Total Operational Cost (auto) = Fuel + Maintenance</span>
        <span className="text-lg font-semibold text-[var(--accent)]">₹{totalOperationalCost.toLocaleString()}</span>
      </div>

      <Modal open={fuelModalOpen} onClose={() => setFuelModalOpen(false)} title="Log Fuel">
        <form onSubmit={handleFuelSubmit} className="space-y-3">
          <div>
            <label className="block text-[10px] tracking-widest uppercase text-[var(--text-dim)] mb-1">Vehicle</label>
            <select required value={fuelForm.vehicle} onChange={(e) => setFuelForm({ ...fuelForm, vehicle: e.target.value })} className="w-full rounded px-3 py-2 text-sm">
              <option value="">Select vehicle…</option>
              {vehicles.map((v) => <option key={v._id} value={v._id}>{v.name}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] tracking-widest uppercase text-[var(--text-dim)] mb-1">Liters</label>
              <input required type="number" min="0" value={fuelForm.liters} onChange={(e) => setFuelForm({ ...fuelForm, liters: e.target.value })} className="w-full rounded px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-[10px] tracking-widest uppercase text-[var(--text-dim)] mb-1">Cost</label>
              <input required type="number" min="0" value={fuelForm.cost} onChange={(e) => setFuelForm({ ...fuelForm, cost: e.target.value })} className="w-full rounded px-3 py-2 text-sm" />
            </div>
          </div>
          <div>
            <label className="block text-[10px] tracking-widest uppercase text-[var(--text-dim)] mb-1">Date</label>
            <input type="date" value={fuelForm.date} onChange={(e) => setFuelForm({ ...fuelForm, date: e.target.value })} className="w-full rounded px-3 py-2 text-sm" />
          </div>
          <button type="submit" className="w-full bg-[var(--accent)] text-black font-semibold rounded px-3 py-2.5">Save</button>
        </form>
      </Modal>

      <Modal open={expenseModalOpen} onClose={() => setExpenseModalOpen(false)} title="Add Expense">
        <form onSubmit={handleExpenseSubmit} className="space-y-3">
          <div>
            <label className="block text-[10px] tracking-widest uppercase text-[var(--text-dim)] mb-1">Vehicle</label>
            <select required value={expenseForm.vehicle} onChange={(e) => setExpenseForm({ ...expenseForm, vehicle: e.target.value })} className="w-full rounded px-3 py-2 text-sm">
              <option value="">Select vehicle…</option>
              {vehicles.map((v) => <option key={v._id} value={v._id}>{v.name}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] tracking-widest uppercase text-[var(--text-dim)] mb-1">Type</label>
              <select value={expenseForm.type} onChange={(e) => setExpenseForm({ ...expenseForm, type: e.target.value })} className="w-full rounded px-3 py-2 text-sm">
                <option value="Toll">Toll</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] tracking-widest uppercase text-[var(--text-dim)] mb-1">Amount</label>
              <input required type="number" min="0" value={expenseForm.amount} onChange={(e) => setExpenseForm({ ...expenseForm, amount: e.target.value })} className="w-full rounded px-3 py-2 text-sm" />
            </div>
          </div>
          <div>
            <label className="block text-[10px] tracking-widest uppercase text-[var(--text-dim)] mb-1">Date</label>
            <input type="date" value={expenseForm.date} onChange={(e) => setExpenseForm({ ...expenseForm, date: e.target.value })} className="w-full rounded px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-[10px] tracking-widest uppercase text-[var(--text-dim)] mb-1">Description</label>
            <input value={expenseForm.description} onChange={(e) => setExpenseForm({ ...expenseForm, description: e.target.value })} className="w-full rounded px-3 py-2 text-sm" />
          </div>
          <button type="submit" className="w-full bg-[var(--accent)] text-black font-semibold rounded px-3 py-2.5">Save</button>
        </form>
      </Modal>
    </Layout>
  );
}
