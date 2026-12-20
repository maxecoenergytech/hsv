'use client';

import { useState } from 'react';
import { signIn } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { BedDouble, Lock, Mail, UtensilsCrossed } from 'lucide-react';

const HOTEL_ROLES = [
  { label: 'Owner', email: 'owner@aranya.in' },
  { label: 'Manager', email: 'manager@aranya.in' },
  { label: 'Front Desk', email: 'frontdesk@aranya.in' },
  { label: 'Housekeeping', email: 'housekeeping@aranya.in' },
  { label: 'Accountant', email: 'accountant@aranya.in' },
];

const RESTAURANT_ROLES = [
  { label: 'Owner', email: 'owner@aranya.in' },
  { label: 'Manager', email: 'manager@aranya.in' },
  { label: 'Waiter', email: 'waiter@aranya.in' },
  { label: 'Kitchen', email: 'kitchen@aranya.in' },
];

function PortalLoginCard({
  title,
  subtitle,
  accentClass,
  icon,
  roles,
  defaultEmail,
  redirectPath,
}: {
  title: string;
  subtitle: string;
  accentClass: string;
  icon: React.ReactNode;
  roles: { label: string; email: string }[];
  defaultEmail: string;
  redirectPath: string;
}) {
  const router = useRouter();
  const [email, setEmail] = useState(defaultEmail);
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
    router.push(redirectPath);
    router.refresh();
  }

  return (
    <div className="rounded-2xl border border-[#ECEEF5] dark:border-[#242836] bg-white dark:bg-[#161922] p-7 shadow-sm flex flex-col justify-between">
      <div>
        <div className="flex items-center gap-3 mb-5">
          <div className={`w-11 h-11 rounded-xl text-white flex items-center justify-center ${accentClass}`}>
            {icon}
          </div>
          <div>
            <h2 className="text-xl font-bold tracking-tight">{title}</h2>
            <p className="text-xs text-[#7A8194]">{subtitle}</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#7A8194] mb-1.5">
              Work Email
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 absolute left-3 top-3 text-[#7A8194]" aria-hidden="true" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-[#ECEEF5] dark:border-[#242836] bg-transparent text-sm focus:outline-none focus:ring-2 focus:ring-[#434CE6]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#7A8194] mb-1.5">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 absolute left-3 top-3 text-[#7A8194]" aria-hidden="true" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-[#ECEEF5] dark:border-[#242836] bg-transparent text-sm focus:outline-none focus:ring-2 focus:ring-[#434CE6]"
              />
            </div>
          </div>

          {error && (
            <p className="text-sm text-rose-600 bg-rose-50 dark:bg-rose-950/40 px-3 py-2 rounded-lg">{error}</p>
          )}

          <button
            type="submit"
            disabled={loading}
            className={`w-full py-2.5 rounded-xl text-white font-semibold text-sm transition disabled:opacity-60 cursor-pointer ${accentClass}`}
          >
            {loading ? 'Signing in...' : `Sign In to ${title}`}
          </button>
        </form>
      </div>

      <div className="mt-6 pt-4 border-t border-[#ECEEF5] dark:border-[#242836]">
        <p className="text-xs font-semibold text-[#7A8194] mb-2">Quick-fill Role (password123)</p>
        <div className="flex flex-wrap gap-1.5">
          {roles.map((r) => (
            <button
              key={r.email}
              type="button"
              onClick={() => {
                setEmail(r.email);
                setPassword('password123');
              }}
              className="px-2.5 py-1 rounded-lg text-xs font-medium border border-[#ECEEF5] dark:border-[#242836] hover:bg-stone-100 dark:hover:bg-stone-800 transition cursor-pointer"
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center p-6 bg-cover bg-center relative"
      style={{ backgroundImage: "url('/hero-bg.jpg')" }}
    >
      <div className="absolute inset-0 bg-gradient-to-br from-[#0F1714]/80 via-[#151822]/70 to-[#1B4332]/80 backdrop-blur-[2px]" />
      <div className="relative z-10 w-full flex flex-col items-center">
      <div className="flex flex-col items-center text-center gap-3 mb-8">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/company-logo.png"
          alt="MaxEco"
          className="h-20 w-auto object-contain rounded-xl bg-white p-2 shadow-lg"
        />
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white drop-shadow">
            Hotel Serenity Villa — Vasudha PMS
          </h1>
          <p className="text-xs text-emerald-100/90">Powered by MaxEco · Modern Hotel PMS &amp; Restaurant POS Login</p>
        </div>
      </div>

      <div className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-2 gap-6">
        <PortalLoginCard
          title="Hotel PMS"
          subtitle="Rooms, Reservations, Guest Folio & Housekeeping"
          accentClass="bg-[#1B4332] hover:bg-[#143326]"
          icon={<BedDouble className="w-5 h-5" />}
          roles={HOTEL_ROLES}
          defaultEmail="owner@aranya.in"
          redirectPath="/"
        />
        <PortalLoginCard
          title="Restaurant POS"
          subtitle="Table Map, Dine-In / Delivery, KOT & Kitchen Display"
          accentClass="bg-gradient-to-r from-[#4F58F8] to-[#3942E2] hover:opacity-95"
          icon={<UtensilsCrossed className="w-5 h-5" />}
          roles={RESTAURANT_ROLES}
          defaultEmail="waiter@aranya.in"
          redirectPath="/hospitality/pos"
        />
      </div>

      <footer className="mt-8 text-center text-xs text-white/90 drop-shadow">
        This package is developed by <strong>MaxEco Energy &amp; Tech</strong> · For any further support, contact{' '}
        <strong>Tamal Roy (+91 9954493909)</strong>
      </footer>
      </div>
    </div>
  );
}
