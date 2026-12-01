import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../services/api';
import BinaryMatrixRain from '../components/BinaryMatrixRain';

export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setResult(null);
    setSubmitting(true);
    try {
      const { data } = await api.post('/auth/forgot-password', { email: email.trim() });
      setResult(data);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to process password reset request.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="relative min-h-screen bg-black grid place-items-center p-6 text-slate-100 overflow-hidden">
      <BinaryMatrixRain opacity={0.65} fontSize={16} />
      <div className="relative z-10 w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900/90 backdrop-blur-md p-8 shadow-2xl shadow-emerald-950/40 space-y-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-cyan-400 font-mono">SEC::RECOVERY</p>
          <h1 className="mt-2 text-3xl font-bold text-white">Forgot password</h1>
          <p className="mt-2 text-sm text-slate-400">
            Enter your account email address to receive a secure password reset token.
          </p>
        </div>

        {error && <p role="alert" className="rounded-lg border border-rose-800 bg-rose-950/40 p-3 text-sm text-rose-200">{error}</p>}

        {result ? (
          <div className="space-y-4">
            <div role="status" className="rounded-lg border border-emerald-700 bg-emerald-950/40 p-4 text-sm text-emerald-200 space-y-2">
              <p className="font-semibold">Request Processed</p>
              <p>{result.message}</p>
              {result.resetToken && (
                <div className="mt-3 rounded border border-cyan-500/40 bg-slate-950 p-3 font-mono text-xs text-cyan-300 break-all">
                  <p className="text-slate-400 mb-1">Reset Token (valid 15 min):</p>
                  {result.resetToken}
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => navigate(result.resetToken ? `/reset-password?token=${encodeURIComponent(result.resetToken)}` : '/reset-password')}
              className="w-full rounded-lg bg-cyan-500 px-4 py-2.5 font-bold text-slate-950 hover:bg-cyan-400 transition shadow-matrix"
            >
              Continue to Reset Password
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            <label className="block text-sm font-medium text-slate-300">
              Email Address
              <input
                required
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="ava@cyber.local"
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950/80 px-3.5 py-2.5 text-slate-100 outline-none focus:border-cyan-400"
              />
            </label>
            <button
              disabled={submitting}
              className="w-full rounded-lg bg-cyan-500 px-4 py-2.5 font-bold text-slate-950 transition hover:bg-cyan-400 disabled:opacity-60 shadow-matrix"
            >
              {submitting ? 'Generating reset token…' : 'Send Reset Instructions'}
            </button>
          </form>
        )}

        <p className="text-center text-sm text-slate-400">
          Remembered your password?{' '}
          <Link to="/login" className="font-semibold text-cyan-400 hover:underline">
            Back to Sign In
          </Link>
        </p>
      </div>
    </main>
  );
}
