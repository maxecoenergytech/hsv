'use client';

import { useState } from 'react';
import { signIn } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Lock, Mail } from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();
  const [portal, setPortal] = useState<'hotel' | 'restaurant' | 'admin'>('hotel');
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
    router.push(
      portal === 'restaurant'
        ? '/hospitality/pos'
        : portal === 'admin'
          ? '/core/master-data'
          : '/'
    );
    router.refresh();
  }

  return (
    <div
      className="min-h-screen flex flex-col justify-between p-6 md:p-10 bg-cover bg-center relative"
      style={{ backgroundImage: "url('/hero-bg.jpg')" }}
    >
      <div className="absolute inset-0 bg-gradient-to-r from-[#0F1714]/75 via-[#151822]/45 to-[#0F1714]/75" />

      <div className="relative z-10 w-full flex flex-col md:flex-row items-start justify-between gap-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3.5">
          <div className="flex items-center gap-2.5 rounded-2xl bg-white/95 backdrop-blur-md px-3.5 py-2.5 shadow-lg border border-white/40">
            <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
              <defs>
                <linearGradient id="maxecoGradWeb" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#10B981" />
                  <stop offset="100%" stopColor="#1B4332" />
                </linearGradient>
              </defs>
              <rect width="40" height="40" rx="10" fill="url(#maxecoGradWeb)" />
              <path d="M12 27V13l8 8 8-8v14" fill="none" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
              <circle cx="20" cy="11" r="2.2" fill="#FBBF24" />
            </svg>
            <div className="leading-none">
              <div className="text-base font-extrabold tracking-tight text-[#151822]">
                Max<span className="text-[#10B981]">Eco</span>
              </div>
              <div className="text-[9px] font-bold uppercase tracking-widest text-[#6B726E] mt-0.5">
                Energy &amp; Tech
              </div>
            </div>
          </div>
          <div>
            <h1 className="text-xl sm:text-3xl font-bold tracking-tight text-white drop-shadow">
              Hotel Serenity Villa — Vasudha PMS
            </h1>
            <p className="text-xs text-emerald-100/90">
              Powered by MaxEco · Unified Hotel &amp; Restaurant ERP
            </p>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="w-full md:w-80 rounded-2xl border border-white/20 bg-white/95 backdrop-blur-md p-5 shadow-xl space-y-3 text-[#151822]"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold">Portal Sign In</h2>
            <span className="text-[11px] font-semibold text-[#1B4332]">Select Portal</span>
          </div>

          <select
            value={portal}
            onChange={(e) => {
              const next = e.target.value as 'hotel' | 'restaurant' | 'admin';
              setPortal(next);
              setEmail(next === 'restaurant' ? 'waiter@aranya.in' : 'owner@aranya.in');
            }}
            className="w-full px-3 py-2 rounded-xl border border-[#ECEEF5] bg-white text-sm font-semibold"
          >
            <option value="hotel">Hotel PMS (Rooms &amp; Front Desk)</option>
            <option value="restaurant">Restaurant POS (Tables &amp; KOT)</option>
            <option value="admin">Administrator (Settings &amp; Modules)</option>
          </select>

          <div className="relative">
            <Mail className="w-4 h-4 absolute left-3 top-2.5 text-[#7A8194]" aria-hidden="true" />
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#ECEEF5] text-sm"
            />
          </div>

          <div className="relative">
            <Lock className="w-4 h-4 absolute left-3 top-2.5 text-[#7A8194]" aria-hidden="true" />
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#ECEEF5] text-sm"
            />
          </div>

          {error && <p className="text-xs text-rose-600">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className={`w-full py-2.5 rounded-xl text-white font-semibold text-sm cursor-pointer disabled:opacity-60 ${
              portal === 'restaurant'
                ? 'bg-gradient-to-r from-[#4F58F8] to-[#3942E2]'
                : portal === 'admin'
                  ? 'bg-[#151822] hover:bg-black'
                  : 'bg-[#1B4332] hover:bg-[#143326]'
            }`}
          >
            {loading
              ? 'Signing in...'
              : `Sign In to ${
                  portal === 'restaurant'
                    ? 'Restaurant POS'
                    : portal === 'admin'
                      ? 'Administrator'
                      : 'Hotel PMS'
                }`}
          </button>
        </form>
      </div>

      <footer className="relative z-10 text-center text-xs text-white/90 drop-shadow pt-6">
        This package is developed by <strong>MaxEco Energy &amp; Tech</strong> · For any further support, contact{' '}
        <strong>Tamal Roy (+91 9954493909)</strong>
      </footer>
    </div>
  );
}
