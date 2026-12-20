'use client';

import { useState } from 'react';
import { signIn } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Building2, Lock, Mail } from 'lucide-react';

const DEMO_ROLES = [
  { label: 'Owner', email: 'owner@aranya.in' },
  { label: 'Manager', email: 'manager@aranya.in' },
  { label: 'Front Desk', email: 'frontdesk@aranya.in' },
  { label: 'Waiter', email: 'waiter@aranya.in' },
  { label: 'Kitchen', email: 'kitchen@aranya.in' },
  { label: 'Housekeeping', email: 'housekeeping@aranya.in' },
  { label: 'Accountant', email: 'accountant@aranya.in' },
];

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('owner@aranya.in');
  const [password, setPassword] = useState('password123');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    const res = await signIn('credentials', { email, password, redirect: false });
    setLoading(false);
    if (res?.error) {
      setError('Invalid email or password.');
      return;
    }
    router.push('/');
    router.refresh();
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-[#FAF8F5] dark:bg-[#111513]">
      <div className="w-full max-w-md rounded-2xl border border-[#E5E0D8] dark:border-[#262D29] bg-white dark:bg-[#181D1A] p-8 shadow-sm">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-11 h-11 rounded-xl bg-[#1B4332] text-white flex items-center justify-center">
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-serif text-2xl font-bold tracking-tight">Hotel Serenity Villa</h1>
            <p className="text-xs text-[#6B726E] dark:text-[#9CA39F]">Hospitality &amp; Business Platform</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="login-email" className="block text-xs font-semibold uppercase tracking-wider text-[#6B726E] mb-1.5">
              Work Email
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 absolute left-3 top-3 text-[#6B726E]" aria-hidden="true" />
              <input
                id="login-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-[#E5E0D8] dark:border-[#2C332F] bg-transparent text-sm focus:outline-none focus:ring-2 focus:ring-[#1B4332]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="login-password" className="block text-xs font-semibold uppercase tracking-wider text-[#6B726E] mb-1.5">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 absolute left-3 top-3 text-[#6B726E]" aria-hidden="true" />
              <input
                id="login-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-[#E5E0D8] dark:border-[#2C332F] bg-transparent text-sm focus:outline-none focus:ring-2 focus:ring-[#1B4332]"
              />
            </div>
          </div>

          {error && (
            <p className="text-sm text-rose-600 bg-rose-50 dark:bg-rose-950/40 px-3 py-2 rounded-lg">{error}</p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-lg bg-[#1B4332] hover:bg-[#143326] text-white font-semibold text-sm transition disabled:opacity-60 cursor-pointer"
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-[#E5E0D8] dark:border-[#262D29]">
          <p className="text-xs font-semibold text-[#6B726E] mb-2.5">Quick-fill Demo Role (password: password123)</p>
          <div className="flex flex-wrap gap-1.5">
            {DEMO_ROLES.map((r) => (
              <button
                key={r.email}
                type="button"
                onClick={() => {
                  setEmail(r.email);
                  setPassword('password123');
                }}
                className="px-2.5 py-1 rounded-md text-xs font-medium border border-[#E5E0D8] dark:border-[#2C332F] hover:bg-[#1B4332]/10 transition cursor-pointer"
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
