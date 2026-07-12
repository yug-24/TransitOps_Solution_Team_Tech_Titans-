import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import ErrorBanner from '../components/ErrorBanner';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
      navigate('/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex bg-[var(--bg)] text-[var(--text)]">
      <div className="hidden md:flex w-[420px] bg-[#d9d7db] text-black flex-col justify-between p-10">
        <div>
          <div className="w-12 h-12 rounded-md bg-[repeating-linear-gradient(45deg,#d98324,#d98324_4px,#c07118_4px,#c07118_8px)] mb-6" />
          <h1 className="font-hand text-3xl mb-1">TransitOps</h1>
          <p className="text-sm text-gray-600 mb-10">Smart Transport Operations Platform</p>
          <p className="text-sm font-medium mb-3">One login, four roles:</p>
          <ul className="space-y-2 text-sm">
            <li>• Fleet Manager</li>
            <li>• Driver</li>
            <li>• Safety Officer</li>
            <li>• Financial Analyst</li>
          </ul>
        </div>
        <p className="text-xs text-gray-500">TRANSITOPS © 2026 · RBAC ENABLED</p>
      </div>

      <div className="flex-1 flex items-center justify-center px-6">
        <form onSubmit={handleSubmit} className="w-full max-w-sm">
          <h2 className="font-hand text-2xl mb-1">Sign in to your account</h2>
          <p className="text-sm text-[var(--text-dim)] mb-6">Enter your credentials to continue</p>

          <ErrorBanner message={error} />

          <label className="block text-[10px] tracking-widest uppercase text-[var(--text-dim)] mb-1">Email</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@transitops.in"
            className="w-full rounded px-3 py-2 mb-4 text-sm"
          />

          <label className="block text-[10px] tracking-widest uppercase text-[var(--text-dim)] mb-1">Password</label>
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            className="w-full rounded px-3 py-2 mb-6 text-sm"
          />

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[var(--accent)] hover:bg-[#c0741f] text-black font-semibold rounded px-3 py-2.5 mb-4 disabled:opacity-60"
          >
            {loading ? 'Signing in…' : 'Sign In'}
          </button>

          <p className="text-sm text-center text-[var(--text-dim)]">
            No account yet?{' '}
            <Link to="/signup" className="text-[var(--accent)]">
              Create one
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
