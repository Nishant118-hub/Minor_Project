import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import api from '../services/api';
import BinaryMatrixRain from '../components/BinaryMatrixRain';

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [token, setToken] = useState(searchParams.get('token') || '');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    if (password.length < 8 || password.length > 128) {
      setError('Password must be between 8 and 128 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    try {
      await api.post('/auth/reset-password', { token: token.trim(), password });
      navigate('/login', { replace: true, state: { registered: false, notice: 'Password reset successful. Sign in with your new password.' } });
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to reset password.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="relative min-h-screen bg-black grid place-items-center p-6 text-slate-100 overflow-hidden">
      <BinaryMatrixRain opacity={0.65} fontSize={16} />
      <form onSubmit={handleSubmit} className="relative z-10 w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900/90 backdrop-blur-md p-8 shadow-2xl shadow-emerald-950/40 space-y-4">
        <div className="mb-2">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-cyan-400 font-mono">SEC::RESET_KEY</p>
          <h1 className="mt-2 text-3xl font-bold text-white">Reset password</h1>
          <p className="mt-2 text-sm text-slate-400">Enter your reset token and choose a new password (8–128 characters).</p>
        </div>

        {error && <p role="alert" className="rounded-lg border border-rose-800 bg-rose-950/40 p-3 text-sm text-rose-200">{error}</p>}

        <label className="block text-sm font-medium text-slate-300">
          Reset Token
          <input
            required
            type="text"
            value={token}
            onChange={(event) => setToken(event.target.value)}
            placeholder="Paste your reset token"
            className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950/80 px-3.5 py-2.5 font-mono text-xs text-slate-100 outline-none focus:border-cyan-400"
          />
        </label>

        <div>
          <label className="block text-sm font-medium text-slate-300">New Password</label>
          <div className="mt-1 flex overflow-hidden rounded-lg border border-slate-700 bg-slate-950/80 focus-within:border-cyan-400">
            <input
              required
              minLength={8}
              maxLength={128}
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="min-w-0 flex-1 bg-transparent px-3.5 py-2.5 text-slate-100 outline-none"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="px-3 text-xs font-semibold text-cyan-400 hover:text-cyan-300"
            >
              {showPassword ? 'Hide' : 'Show'}
            </button>
          </div>
        </div>

        <label className="block text-sm font-medium text-slate-300">
          Confirm New Password
          <input
            required
            minLength={8}
            maxLength={128}
            type={showPassword ? 'text' : 'password'}
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950/80 px-3.5 py-2.5 text-slate-100 outline-none focus:border-cyan-400"
          />
        </label>

        <button
          disabled={submitting}
          className="w-full rounded-lg bg-cyan-500 px-4 py-2.5 font-bold text-slate-950 transition hover:bg-cyan-400 disabled:opacity-60 shadow-matrix"
        >
          {submitting ? 'Updating password…' : 'Update Password'}
        </button>

        <p className="text-center text-sm text-slate-400">
          <Link to="/login" className="font-semibold text-cyan-400 hover:underline">Back to Sign In</Link>
        </p>
      </form>
    </main>
  );
}
