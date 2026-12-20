'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { signOut } from 'next-auth/react';
import { useEffect, useState } from 'react';
import {
  BarChart3,
  BedDouble,
  Bell,
  Building2,
  CalendarRange,
  ChefHat,
  Database,
  LayoutDashboard,
  LogOut,
  Moon,
  Package,
  Search,
  ShoppingBag,
  Sparkles,
  Sun,
  ToggleLeft,
  Users,
  UtensilsCrossed,
  Wallet,
} from 'lucide-react';
import type { Role } from '@aranya/db';

type NavLink = {
  href: string;
  label: string;
  group: 'MENU' | 'HOTEL PMS' | 'RESTAURANT POS' | 'FINANCIAL & OPS';
  icon: React.ComponentType<{ className?: string }>;
};

const ERP_NAV: NavLink[] = [
  { href: '/', label: 'Dashboard', group: 'MENU', icon: LayoutDashboard },
  { href: '/reports', label: 'Sales & Reports', group: 'MENU', icon: BarChart3 },
  { href: '/core/modules', label: 'Module Registry', group: 'MENU', icon: ToggleLeft },
  { href: '/core/master-data', label: 'Settings & Edit Data', group: 'MENU', icon: Database },

  { href: '/hospitality/rooms', label: 'Rooms & Status', group: 'HOTEL PMS', icon: BedDouble },
  { href: '/hospitality/reservations', label: 'Reservations', group: 'HOTEL PMS', icon: CalendarRange },
  { href: '/hospitality/banquets', label: 'Banquets', group: 'HOTEL PMS', icon: Building2 },
  { href: '/hospitality/housekeeping', label: 'Housekeeping', group: 'HOTEL PMS', icon: Sparkles },

  { href: '/hospitality/pos', label: 'Restaurant POS', group: 'RESTAURANT POS', icon: UtensilsCrossed },
  { href: '/hospitality/kds', label: 'Kitchen Display', group: 'RESTAURANT POS', icon: ChefHat },
  { href: '/hospitality/fb-costing', label: 'F&B Costing', group: 'RESTAURANT POS', icon: Sparkles },

  { href: '/accounting', label: 'Accounting & GL', group: 'FINANCIAL & OPS', icon: Wallet },
  { href: '/inventory', label: 'Inventory', group: 'FINANCIAL & OPS', icon: Package },
  { href: '/purchasing', label: 'Purchasing', group: 'FINANCIAL & OPS', icon: ShoppingBag },
  { href: '/crm', label: 'Guests & CRM', group: 'FINANCIAL & OPS', icon: Users },
  { href: '/hr', label: 'HR & Shifts', group: 'FINANCIAL & OPS', icon: Users },
];

export function ErpShell({
  user,
  branchName,
  logoUrl,
  enabledModules,
  children,
}: {
  user: { name: string; email: string; role: Role };
  branchName: string;
  logoUrl?: string | null;
  enabledModules: string[];
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [dark, setDark] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState('');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((o) => !o);
      } else if (e.key === 'Escape') {
        setCmdOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  function toggleTheme() {
    setDark((d) => {
      const next = !d;
      document.documentElement.classList.toggle('dark', next);
      return next;
    });
  }

  const filteredCmd = ERP_NAV.filter((n) => n.label.toLowerCase().includes(cmdQuery.toLowerCase()));
  const groups: NavLink['group'][] = ['MENU', 'HOTEL PMS', 'RESTAURANT POS', 'FINANCIAL & OPS'];
  const initials = user.name
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-[#F5F6FA] dark:bg-[#0F1117]">
      <aside className="w-full md:w-60 bg-white dark:bg-[#161922] border-b md:border-b-0 md:border-r border-[#ECEEF5] dark:border-[#242836] flex flex-col p-4 shrink-0">
        <div className="flex items-center gap-2.5 px-2 pb-5 mb-2">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#4F58F8] to-[#3942E2] text-white flex items-center justify-center shadow-sm overflow-hidden">
            {logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={logoUrl} alt="Hotel Logo" className="w-full h-full object-cover" />
            ) : (
              <Building2 className="w-4 h-4" />
            )}
          </div>
          <div className="min-w-0">
            <div className="font-bold text-base tracking-tight text-[#151822] dark:text-white leading-tight">
              Serenity Villa
            </div>
            <div className="text-[11px] text-[#7A8194] truncate">{branchName}</div>
          </div>
        </div>

        <nav className="flex md:flex-col gap-1 overflow-x-auto flex-1">
          {groups.map((grp) => (
            <div key={grp} className="flex md:flex-col gap-0.5 md:mb-3">
              <div className="hidden md:block px-3 pt-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-[#9AA1B2]">
                {grp}
              </div>
              {ERP_NAV.filter((i) => i.group === grp).map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium transition whitespace-nowrap ${
                      active
                        ? 'bg-gradient-to-r from-[#4F58F8] to-[#3B44E5] text-white shadow-sm'
                        : 'text-[#5C6375] dark:text-[#A3AAB8] hover:bg-[#F2F4FA] dark:hover:bg-[#1F2330]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    {item.label}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="hidden md:block mt-4 p-4 rounded-2xl bg-[#151822] text-white space-y-2.5">
          <div className="text-xs font-bold">Hotel Serenity Villa</div>
          <p className="text-[11px] text-slate-400 leading-relaxed">
            {enabledModules.length} active modules · GSTIN synced
          </p>
          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={toggleTheme}
              className="flex-1 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-[11px] font-medium flex items-center justify-center gap-1 cursor-pointer"
            >
              {dark ? <Sun className="w-3 h-3" /> : <Moon className="w-3 h-3" />}
              {dark ? 'Light' : 'Dark'}
            </button>
            <button
              type="button"
              onClick={() => signOut({ callbackUrl: '/login' })}
              className="flex-1 py-1.5 rounded-lg bg-[#434CE6] hover:bg-[#363FD4] text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer"
            >
              <LogOut className="w-3 h-3" />
              Exit
            </button>
          </div>
        </div>
      </aside>

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="px-6 md:px-8 pt-6 pb-2 flex items-center justify-between gap-4">
          <div className="text-xs text-[#7A8194] font-medium">
            {new Date().toLocaleDateString('en-IN', {
              timeZone: 'Asia/Kolkata',
              weekday: 'long',
              day: 'numeric',
              month: 'long',
              year: 'numeric',
            })}
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              aria-label="Search commands"
              className="w-9 h-9 rounded-full bg-white dark:bg-[#161922] border border-[#ECEEF5] dark:border-[#242836] flex items-center justify-center text-[#5C6375] hover:text-[#151822] shadow-xs cursor-pointer"
            >
              <Search className="w-4 h-4" />
            </button>
            <Link
              href="/reports"
              aria-label="Notifications and Reports"
              className="w-9 h-9 rounded-full bg-white dark:bg-[#161922] border border-[#ECEEF5] dark:border-[#242836] flex items-center justify-center text-[#5C6375] hover:text-[#151822] shadow-xs"
            >
              <Bell className="w-4 h-4" />
            </Link>
            <div className="flex items-center gap-2.5 pl-2">
              <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#4F58F8] to-[#3942E2] text-white text-xs font-bold flex items-center justify-center">
                {initials}
              </div>
              <div className="hidden sm:block leading-tight">
                <div className="text-xs font-semibold text-[#151822] dark:text-white">{user.name}</div>
                <div className="text-[11px] text-[#7A8194]">{user.role.replace('_', ' ')}</div>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 px-6 md:px-8 pb-8 pt-2">{children}</main>

        <footer className="px-6 md:px-8 py-4 border-t border-[#ECEEF5] dark:border-[#242836] flex flex-wrap items-center justify-between gap-3 text-xs text-[#7A8194]">
          <span>
            Developed by <strong>MaxEco Energy &amp; Tech</strong> · Support: <strong>Tamal Roy (+91 9954493909)</strong>
          </span>
          <div className="flex items-center gap-2">
            <span>Powered by</span>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/footer-logo.png" alt="MaxEco Energy" className="h-10 w-auto object-contain rounded-lg bg-white px-2 py-1 shadow-xs" />
          </div>
        </footer>
      </div>

      {cmdOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/40 flex items-start justify-center pt-24 p-4"
          onClick={() => setCmdOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white dark:bg-[#161922] border border-[#ECEEF5] dark:border-[#242836] shadow-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2 px-4 py-3 border-b border-[#ECEEF5] dark:border-[#242836]">
              <Search className="w-4 h-4 text-[#7A8194]" />
              <input
                autoFocus
                placeholder="Jump to module or screen... (Esc to close)"
                value={cmdQuery}
                onChange={(e) => setCmdQuery(e.target.value)}
                className="w-full bg-transparent text-sm focus:outline-none"
              />
            </div>
            <div className="p-2 max-h-64 overflow-y-auto">
              {filteredCmd.map((item) => (
                <button
                  key={item.href}
                  type="button"
                  onClick={() => {
                    router.push(item.href);
                    setCmdOpen(false);
                    setCmdQuery('');
                  }}
                  className="w-full text-left px-3 py-2 rounded-xl text-sm hover:bg-[#434CE6]/10 flex items-center justify-between cursor-pointer"
                >
                  <span>{item.label}</span>
                  <span className="text-xs text-[#7A8194]">{item.group}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
