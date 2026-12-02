import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { KeyRound } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { useToast } from '../components/Toast';
import { PublicNavbar } from '../components/PublicLayout';

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirm) {
      toast('Passwords do not match', 'error');
      return;
    }
    setLoading(true);
    try {
      await apiFetch('/api/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ token, password }),
      });
      toast('Password updated! Please sign in.');
      navigate('/login');
    } catch (err: any) {
      toast(err.message || 'Reset failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] pitch-grain flex flex-col">
      <PublicNavbar />
      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="pp-card max-w-md w-full p-6 space-y-4">
          <div className="w-10 h-10 rounded-xl bg-[var(--raised)] border border-[var(--line)] flex items-center justify-center text-[var(--lime-text)]">
            <KeyRound className="w-5 h-5" />
          </div>
          <h1 className="font-headline text-3xl text-[var(--text)]">SET NEW PASSWORD</h1>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1">
              <label className="text-xs font-bold uppercase text-[var(--muted)]">New Password</label>
              <input
                type="password"
                required
                placeholder="Min 8 chars, 1 uppercase, 1 number"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="pp-input"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold uppercase text-[var(--muted)]">Confirm Password</label>
              <input
                type="password"
                required
                placeholder="Re-enter password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                className="pp-input"
              />
            </div>
            <button type="submit" disabled={loading || !token} className="pp-btn-primary w-full text-sm">
              {loading ? 'Updating...' : 'Reset Password'}
            </button>
          </form>
          {!token && (
            <p className="text-xs text-[var(--red)]">
              Missing reset token. Request one on <Link to="/forgot-password" className="underline">Forgot Password</Link>.
            </p>
          )}
        </div>
      </main>
    </div>
  );
}
