import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQuery } from '@tanstack/react-query';
import { Eye, EyeOff, ArrowRight, AlertCircle, User as UserIcon, Building2 } from 'lucide-react';
import { apiFetch, CityConfig, User } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import { PublicNavbar } from '../components/PublicLayout';

const registerSchema = z
  .object({
    name: z.string().trim().min(2, 'Full name must be at least 2 characters').max(80),
    email: z.string().trim().email('Enter a valid email address'),
    password: z
      .string()
      .min(8, 'Use at least 8 characters')
      .regex(/[A-Z]/, 'Include at least 1 uppercase letter')
      .regex(/[0-9]/, 'Include at least 1 number'),
    confirmPassword: z.string().min(1, 'Please confirm your password'),
    role: z.enum(['PLAYER', 'VENUE_OWNER']).default('PLAYER'),
    college: z.string().max(100).optional(),
    area: z.string().min(2, 'Select your neighbourhood'),
    terms: z.literal(true, { errorMap: () => ({ message: 'Accept the terms to continue' }) }),
  })
  .refine((d) => d.password === d.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  });

type RegisterForm = z.infer<typeof registerSchema>;

export default function RegisterPage() {
  const [searchParams] = useSearchParams();
  const initialRole = searchParams.get('role') === 'VENUE_OWNER' ? 'VENUE_OWNER' : 'PLAYER';
  const joinGameId = searchParams.get('join');

  const { setUser } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [showPass, setShowPass] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const { data: configData } = useQuery({
    queryKey: ['public-config'],
    queryFn: () => apiFetch<{ city: CityConfig }>('/api/public/config'),
  });

  const neighbourhoods = configData?.city?.neighbourhoods || [
    { name: 'Hauz Khas', lat: 28.5494, lng: 77.2001 },
    { name: 'Saket', lat: 28.5245, lng: 77.2066 },
  ];

  const {
    register,
    watch,
    setValue,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
    mode: 'onChange',
    defaultValues: {
      role: initialRole,
      area: 'Hauz Khas',
      terms: false as unknown as true,
    },
  });

  const role = watch('role');
  const password = watch('password') || '';

  const strength = useMemo(() => {
    let score = 0;
    if (password.length >= 8) score++;
    if (/[A-Z]/.test(password)) score++;
    if (/[0-9]/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password) || password.length >= 12) score++;
    return score;
  }, [password]);

  const strengthLabels = ['Weak', 'Fair', 'Good', 'Strong', 'Game-ready'];
  const strengthColors = ['var(--red)', 'var(--red)', 'var(--amber)', 'var(--lime)', 'var(--lime)'];

  const onSubmit = async (values: RegisterForm) => {
    setServerError(null);
    try {
      const data = await apiFetch<{ user: User }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          name: values.name,
          email: values.email,
          password: values.password,
          role: values.role,
          college: values.college,
          area: values.area,
        }),
      });
      setUser(data.user);
      toast('Account created! Let’s complete your quick setup.');
      navigate(joinGameId ? `/onboarding?join=${joinGameId}` : '/onboarding', { replace: true });
    } catch (err: any) {
      setServerError(err.message || 'Could not create account');
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] pitch-grain flex flex-col">
      <PublicNavbar />
      <main className="flex-1 flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-lg space-y-6">
          <div className="space-y-1.5">
            <p className="text-xs font-bold uppercase tracking-widest text-[var(--lime-text)]">
              JOIN THE SQUAD GRAPH
            </p>
            <h1 className="font-headline text-4xl text-[var(--text)]">CREATE YOUR ACCOUNT</h1>
            <p className="text-sm text-[var(--muted)]">
              {joinGameId
                ? 'Create an account in 30 seconds to claim your spot in that game.'
                : 'Set up your profile as a player or list your turf/court as a venue partner.'}
            </p>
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

            {/* Role Chooser */}
            <div className="space-y-1.5">
              <span className="block text-xs font-bold uppercase text-[var(--muted)]">I am signing up as</span>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { val: 'PLAYER' as const, label: 'Player', sub: 'Join games & squads', icon: UserIcon },
                  { val: 'VENUE_OWNER' as const, label: 'Venue Partner', sub: 'List turf or courts', icon: Building2 },
                ].map((opt) => {
                  const Icon = opt.icon;
                  const active = role === opt.val;
                  return (
                    <button
                      key={opt.val}
                      type="button"
                      onClick={() => setValue('role', opt.val)}
                      className={`p-3 rounded-xl border text-left transition-colors flex items-start gap-2.5 ${
                        active
                          ? 'bg-[var(--raised)] border-[var(--lime)]'
                          : 'border-[var(--line)] hover:border-[var(--muted)]'
                      }`}
                    >
                      <Icon className={`w-4 h-4 mt-0.5 ${active ? 'text-[var(--lime-text)]' : 'text-[var(--muted)]'}`} />
                      <div>
                        <p className="text-sm font-bold text-[var(--text)]">{opt.label}</p>
                        <p className="text-[11px] text-[var(--muted)]">{opt.sub}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="name" className="block text-xs font-bold uppercase text-[var(--muted)]">
                  Full Name
                </label>
                <input id="name" type="text" placeholder="e.g. Kabir Sharma" className="pp-input" {...register('name')} />
                {errors.name && <p className="text-xs text-[var(--red)]">{errors.name.message}</p>}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="email" className="block text-xs font-bold uppercase text-[var(--muted)]">
                  Email
                </label>
                <input
                  id="email"
                  type="email"
                  placeholder="kabir@iitd.ac.in"
                  className="pp-input"
                  {...register('email')}
                />
                {errors.email && <p className="text-xs text-[var(--red)]">{errors.email.message}</p>}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="area" className="block text-xs font-bold uppercase text-[var(--muted)]">
                  City Area ({configData?.city?.name || 'Delhi NCR'})
                </label>
                <select id="area" className="pp-input" {...register('area')}>
                  {neighbourhoods.map((n) => (
                    <option key={n.name} value={n.name}>
                      {n.name}
                    </option>
                  ))}
                </select>
                {errors.area && <p className="text-xs text-[var(--red)]">{errors.area.message}</p>}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="college" className="block text-xs font-bold uppercase text-[var(--muted)]">
                  College / Workplace (optional)
                </label>
                <input
                  id="college"
                  type="text"
                  placeholder="IIT Delhi / CyberHub"
                  className="pp-input"
                  {...register('college')}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="password" className="block text-xs font-bold uppercase text-[var(--muted)]">
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPass ? 'text' : 'password'}
                  placeholder="Min 8 chars, 1 uppercase, 1 number"
                  className="pp-input pr-10"
                  {...register('password')}
                />
                <button
                  type="button"
                  onClick={() => setShowPass((s) => !s)}
                  aria-label={showPass ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--muted)]"
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {password.length > 0 && (
                <div className="space-y-1 pt-1">
                  <div className="grid grid-cols-4 gap-1.5">
                    {[1, 2, 3, 4].map((bar) => (
                      <div
                        key={bar}
                        className="h-1.5 rounded-full transition-colors"
                        style={{
                          backgroundColor: strength >= bar ? strengthColors[strength] : 'var(--line)',
                        }}
                      />
                    ))}
                  </div>
                  <p className="text-[11px] text-[var(--muted)]">
                    Strength: <span className="font-semibold text-[var(--text)]">{strengthLabels[strength]}</span>
                  </p>
                </div>
              )}
              {errors.password && <p className="text-xs text-[var(--red)]">{errors.password.message}</p>}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="confirmPassword" className="block text-xs font-bold uppercase text-[var(--muted)]">
                Confirm Password
              </label>
              <input
                id="confirmPassword"
                type={showPass ? 'text' : 'password'}
                placeholder="Re-enter password"
                className="pp-input"
                {...register('confirmPassword')}
              />
              {errors.confirmPassword && (
                <p className="text-xs text-[var(--red)]">{errors.confirmPassword.message}</p>
              )}
            </div>

            <label className="flex items-start gap-2.5 text-xs text-[var(--muted)] cursor-pointer">
              <input type="checkbox" className="mt-0.5 accent-[var(--lime)]" {...register('terms')} />
              <span>
                I agree to Pitch Pals Fair-Play Guidelines and understand this prototype uses seeded
                demo data.
              </span>
            </label>
            {errors.terms && <p className="text-xs text-[var(--red)]">{errors.terms.message}</p>}

            <button type="submit" disabled={isSubmitting} className="pp-btn-primary w-full text-sm">
              {isSubmitting ? 'Creating account...' : 'Continue to Setup'}
              <ArrowRight className="w-4 h-4" />
            </button>

            <p className="text-xs text-center text-[var(--muted)]">
              Already have an account?{' '}
              <Link to="/login" className="font-bold text-[var(--lime-text)] hover:underline">
                Sign in
              </Link>
            </p>
          </form>
        </div>
      </main>
    </div>
  );
}
