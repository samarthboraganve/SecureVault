import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { Lock, Mail, KeyRound } from 'lucide-react';
import VaultMark from '../components/VaultMark';

export default function LoginPage() {
  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(form);
      toast.success('Welcome back');
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-ink-900 flex items-center justify-center px-4">
      <div className="absolute inset-0 bg-dial-grid [background-size:22px_22px] opacity-40" />
      <div className="absolute -top-40 left-1/2 h-96 w-96 -translate-x-1/2 rounded-full bg-brass-400/10 blur-3xl" />

      <div className="relative w-full max-w-md card p-8">
        <div className="flex flex-col items-center text-center mb-8">
          <VaultMark size={52} spin />
          <h1 className="mt-4 font-display text-2xl font-semibold text-white">SecureVault</h1>
          <p className="mt-1 text-sm text-mist">Sign in to your encrypted document vault</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-ink-300">Email</label>
            <div className="relative">
              <Mail size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-mist" />
              <input
                type="email"
                required
                placeholder="you@example.com"
                className="input-field pl-9"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-ink-300">Password</label>
            <div className="relative">
              <KeyRound size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-mist" />
              <input
                type="password"
                required
                placeholder="••••••••"
                className="input-field pl-9"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
            </div>
          </div>
          <button type="submit" disabled={loading} className="btn-primary w-full py-2.5">
            <Lock size={15} />
            {loading ? 'Signing in...' : 'Sign in'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-mist">
          Don't have an account?{' '}
          <Link to="/register" className="font-medium text-brass-400 hover:text-brass-300">Create one</Link>
        </p>
      </div>
    </div>
  );
}
