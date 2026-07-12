import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import ErrorBanner from '../components/ErrorBanner';

const ROLES = ['FleetManager', 'Driver', 'SafetyOfficer', 'FinancialAnalyst'];

export default function Signup() {
  const { signup } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'FleetManager' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await signup(form.name, form.email, form.password, form.role);
      navigate('/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--bg)] text-[var(--text)] px-6">
      <form onSubmit={handleSubmit} className="w-full max-w-sm">
        <h1 className="font-hand text-2xl mb-1">TransitOps</h1>
        <p className="text-sm text-[var(--text-dim)] mb-6">Create your account and pick a role</p>

        <ErrorBanner message={error} />

        <label className="block text-[10px] tracking-widest uppercase text-[var(--text-dim)] mb-1">Name</label>
        <input
          required
          value={form.name}
          onChange={(e) => update('name', e.target.value)}
          className="w-full rounded px-3 py-2 mb-4 text-sm"
        />

        <label className="block text-[10px] tracking-widest uppercase text-[var(--text-dim)] mb-1">Email</label>
        <input
          type="email"
          required
          value={form.email}
          onChange={(e) => update('email', e.target.value)}
          className="w-full rounded px-3 py-2 mb-4 text-sm"
        />

        <label className="block text-[10px] tracking-widest uppercase text-[var(--text-dim)] mb-1">Password</label>
        <input
          type="password"
          required
          minLength={6}
          value={form.password}
          onChange={(e) => update('password', e.target.value)}
          className="w-full rounded px-3 py-2 mb-4 text-sm"
        />

        <label className="block text-[10px] tracking-widest uppercase text-[var(--text-dim)] mb-1">Role (RBAC)</label>
        <select
          value={form.role}
          onChange={(e) => update('role', e.target.value)}
          className="w-full rounded px-3 py-2 mb-6 text-sm"
        >
          {ROLES.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-[var(--accent)] hover:bg-[#c0741f] text-black font-semibold rounded px-3 py-2.5 mb-4 disabled:opacity-60"
        >
          {loading ? 'Creating account…' : 'Sign Up'}
        </button>

        <p className="text-sm text-center text-[var(--text-dim)]">
          Already have an account?{' '}
          <Link to="/login" className="text-[var(--accent)]">
            Sign in
          </Link>
        </p>
      </form>
    </div>
  );
}
