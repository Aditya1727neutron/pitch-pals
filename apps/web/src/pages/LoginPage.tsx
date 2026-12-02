import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, EyeOff, ArrowRight, UserCheck, Building2, AlertCircle } from 'lucide-react';
import { apiFetch, User } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import { PublicNavbar } from '../components/PublicLayout';

const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
  rememberMe: z.boolean().default(true),
});

type LoginForm = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const { setUser } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [showPass, setShowPass] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [demoLoading, setDemoLoading] = useState<string | null>(null);

  const redirectTo = (location.state as { from?: { pathname: string } } | null)?.from?.pathname;

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    mode: 'onBlur',
    defaultValues: { email: '', password: '', rememberMe: true },
  });

  const routeAfterAuth = (user: User) => {
    if (!user.onboardingCompleted) {
      navigate('/onboarding', { replace: true });
      return;
    }
    if (redirectTo && !redirectTo.startsWith('/login')) {
      navigate(redirectTo, { replace: true });
      return;
    }
    navigate(user.role === 'VENUE_OWNER' ? '/venue' : '/app', { replace: true });
  };

  const onSubmit = async (values: LoginForm) => {
    setServerError(null);
    try {
      const data = await apiFetch<{ user: User }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify(values),
      });
      setUser(data.user);
      toast(`Welcome back, ${data.user.name.split(' ')[0]}!`);
      routeAfterAuth(data.user);
    } catch (err: any) {
      setServerError(err.message || 'Invalid email or password');
    }
  };

  const handleDemoLogin = async (role: 'PLAYER' | 'PLAYER_2' | 'VENUE_OWNER') => {
    setServerError(null);
    setDemoLoading(role);
    try {
      const data = await apiFetch<{ user: User }>('/api/auth/demo', {
        method: 'POST',
        body: JSON.stringify({ role }),
      });
      setUser(data.user);
      toast(`Signed in as ${data.user.name}`);
      routeAfterAuth(data.user);
    } catch (err: any) {
      setServerError(err.message || 'Demo login failed');
    } finally {
      setDemoLoading(null);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] pitch-grain flex flex-col">
      <PublicNavbar />
      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md space-y-6">
          <div className="space-y-1.5">
            <p className="text-xs font-bold uppercase tracking-widest text-[var(--lime-text)]">
              BACK ON THE PITCH
            </p>
            <h1 className="font-headline text-4xl text-[var(--text)]">SIGN IN TO PITCH PALS</h1>
            <p className="text-sm text-[var(--muted)]">
              Access your squads, open games, live chat, or venue portal.
            </p>
          </div>

          {/* 1-Click Demo Shortcuts */}
          <div className="pp-card p-4 space-y-3 border-[var(--lime)]/40">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-[var(--lime-text)]">
                INSTANT DEMO SHORTCUTS
              </span>
              <span className="text-[11px] text-[var(--muted)]">No signup needed</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => handleDemoLogin('PLAYER')}
                disabled={demoLoading !== null}
                className="pp-btn-primary text-xs py-2.5 px-3"
              >
                <UserCheck className="w-4 h-4 shrink-0" />
                {demoLoading === 'PLAYER' ? 'Signing in...' : 'Try as demo player'}
              </button>
              <button
                type="button"
                onClick={() => handleDemoLogin('VENUE_OWNER')}
                disabled={demoLoading !== null}
                className="pp-btn-secondary text-xs py-2.5 px-3"
              >
                <Building2 className="w-4 h-4 shrink-0" />
                {demoLoading === 'VENUE_OWNER' ? 'Signing in...' : 'Try as demo venue owner'}
              </button>
            </div>
            <div className="flex items-center justify-between text-[11px] text-[var(--muted)] pt-1 border-t border-[var(--line)]">
              <span>Testing 2-tab chat?</span>
              <button
                type="button"
                onClick={() => handleDemoLogin('PLAYER_2')}
                disabled={demoLoading !== null}
                className="text-[var(--lime-text)] font-bold hover:underline"
              >
                Sign in as Player 2 (Rohan S.)
              </button>
            </div>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="pp-card p-6 space-y-4" noValidate>
            {serverError && (
              <div
                role="alert"
                className="p-3 rounded-xl bg-[color-mix(in_srgb,var(--red)_14%,transparent)] border border-[var(--red)] text-xs text-[var(--red)] flex items-center gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{serverError}</span>
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="email" className="block text-xs font-bold uppercase text-[var(--muted)]">
                Email
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="aarav@demo.pitchpals.app"
                className="pp-input"
                {...register('email')}
              />
              {errors.email && <p className="text-xs text-[var(--red)]">{errors.email.message}</p>}
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="password" className="block text-xs font-bold uppercase text-[var(--muted)]">
                  Password
                </label>
                <Link to="/forgot-password" className="text-xs font-semibold text-[var(--lime-text)] hover:underline">
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <input
                  id="password"
                  type={showPass ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  className="pp-input pr-10"
                  {...register('password')}
                />
                <button
                  type="button"
                  onClick={() => setShowPass((s) => !s)}
                  aria-label={showPass ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--muted)] hover:text-[var(--text)]"
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errors.password && <p className="text-xs text-[var(--red)]">{errors.password.message}</p>}
            </div>

            <label className="flex items-center gap-2 text-xs text-[var(--muted)] cursor-pointer">
              <input type="checkbox" className="rounded accent-[var(--lime)]" {...register('rememberMe')} />
              <span>Remember me for 7 days</span>
            </label>

            <button type="submit" disabled={isSubmitting} className="pp-btn-primary w-full text-sm">
              {isSubmitting ? 'Signing in...' : 'Sign In'}
              <ArrowRight className="w-4 h-4" />
            </button>

            <p className="text-xs text-center text-[var(--muted)] pt-1">
              New to Pitch Pals?{' '}
              <Link to="/register" className="font-bold text-[var(--lime-text)] hover:underline">
                Create an account
              </Link>
            </p>
          </form>
        </div>
      </main>
    </div>
  );
}
