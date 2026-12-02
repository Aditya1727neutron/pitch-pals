import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Mail, ArrowRight } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { useToast } from '../components/Toast';
import { PublicNavbar } from '../components/PublicLayout';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [demoLink, setDemoLink] = useState<string | null>(null);
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await apiFetch<{ message: string; demoResetLink: string | null }>(
        '/api/auth/forgot-password',
        { method: 'POST', body: JSON.stringify({ email }) }
      );
      setDemoLink(res.demoResetLink);
      toast('Reset link generated!', 'info', res.demoResetLink || res.message);
    } catch (err: any) {
      toast(err.message || 'Could not process request', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] pitch-grain flex flex-col">
      <PublicNavbar />
      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md space-y-5">
          <Link to="/login" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--muted)] hover:text-[var(--text)]">
            <ArrowLeft className="w-4 h-4" /> Back to Sign In
          </Link>
          <div className="pp-card p-6 space-y-4">
            <div className="w-10 h-10 rounded-xl bg-[var(--raised)] border border-[var(--line)] flex items-center justify-center text-[var(--lime-text)]">
              <Mail className="w-5 h-5" />
            </div>
            <h1 className="font-headline text-3xl text-[var(--text)]">FORGOT PASSWORD</h1>
            <p className="text-sm text-[var(--muted)]">
              Enter your registered email. In this local prototype, the reset link appears directly
              below and in the API server console.
            </p>
            <form onSubmit={handleSubmit} className="space-y-4">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="pp-input"
              />
              <button type="submit" disabled={loading} className="pp-btn-primary w-full text-sm">
                {loading ? 'Generating link...' : 'Send Reset Link'}
              </button>
            </form>
            {demoLink && (
              <div className="p-3.5 rounded-xl bg-[var(--raised)] border border-[var(--lime)] space-y-2 text-xs">
                <p className="font-bold text-[var(--lime-text)]">DEMO RESET LINK READY:</p>
                <Link to={demoLink} className="inline-flex items-center gap-1 font-bold text-[var(--text)] underline break-all">
                  Open Reset Password Page <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                </Link>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
