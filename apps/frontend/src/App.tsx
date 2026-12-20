import { useEffect, useState } from 'react';
import {
  BarChart3,
  BedDouble,
  Building2,
  CalendarRange,
  LayoutDashboard,
  Lock,
  LogOut,
  Mail,
  Package,
  Receipt,
  UtensilsCrossed,
} from 'lucide-react';
import { enqueueOfflineAction, flushPendingActions, listPendingActions } from './lib/offlineDb';

type Tab = 'dashboard' | 'rooms' | 'reservations' | 'pos' | 'inventory' | 'reports';

const DEMO_ROOMS = [
  { id: 'r101', number: '101', floor: 1, type: 'Standard', rate_paise: 350000, status: 'OCCUPIED' },
  { id: 'r102', number: '102', floor: 1, type: 'Standard', rate_paise: 350000, status: 'AVAILABLE' },
  { id: 'r201', number: '201', floor: 2, type: 'Deluxe', rate_paise: 520000, status: 'OCCUPIED' },
  { id: 'r301', number: '301', floor: 3, type: 'Heritage Suite', rate_paise: 850000, status: 'AVAILABLE' },
  { id: 'r401', number: '401', floor: 4, type: 'Royal Villa', rate_paise: 1450000, status: 'DIRTY' },
];

const DEMO_RESERVATIONS = [
  { id: 'RES-BLR-1000', guest: 'Aarav Kulkarni', room: '102', check_in: '2026-12-20', check_out: '2026-12-22', status: 'CONFIRMED', folio_paise: 784000 },
  { id: 'RES-BLR-1001', guest: 'Meera Nair', room: '201', check_in: '2026-12-19', check_out: '2026-12-21', status: 'CHECKED_IN', folio_paise: 1164800 },
];

const DEMO_INVENTORY = [
  { sku: 'ING-PAN-01', name: 'Fresh Paneer', unit: 'kg', stock: 14.5, reorder: 5, cost_paise: 38000 },
  { sku: 'ING-RIC-02', name: 'Basmati Rice', unit: 'kg', stock: 42.0, reorder: 15, cost_paise: 11000 },
  { sku: 'ING-COF-03', name: 'Filter Coffee Powder', unit: 'kg', stock: 3.2, reorder: 5, cost_paise: 65000 },
];

const formatINR = (paise: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(
    paise / 100
  );

export default function App() {
  const [user, setUser] = useState<{ email: string; role: string } | null>(null);
  const [hotelEmail, setHotelEmail] = useState('owner@aranya.in');
  const [hotelPass, setHotelPass] = useState('password123');
  const [posEmail, setPosEmail] = useState('waiter@aranya.in');
  const [posPass, setPosPass] = useState('password123');
  const [loginError, setLoginError] = useState('');

  const [tab, setTab] = useState<Tab>('dashboard');
  const [stats, setStats] = useState({
    invoiced_revenue_paise: 795550,
    reservations_count: DEMO_RESERVATIONS.length,
    occupied_rooms: 4,
    total_rooms: 20,
    pos_orders_count: 12,
    occupancy_pct: 20,
  });
  const [rooms, setRooms] = useState(DEMO_ROOMS);
  const [reservations, setReservations] = useState(DEMO_RESERVATIONS);
  const [inventory, setInventory] = useState(DEMO_INVENTORY);
  const [online, setOnline] = useState(() => (typeof navigator !== 'undefined' ? navigator.onLine : true));
  const [pendingCount, setPendingCount] = useState(0);
  const [ackedCount, setAckedCount] = useState(0);

  const refreshSync = async () => {
    const pending = await listPendingActions().catch(() => []);
    setPendingCount(pending.length);
    fetch('/api/sync/status')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && setAckedCount(d.acked_count ?? 0))
      .catch(() => {});
  };

  useEffect(() => {
    const onOnline = () => {
      setOnline(true);
      flushPendingActions().then(refreshSync).catch(() => {});
    };
    const onOffline = () => setOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);

    fetch('/api/dashboard').then((r) => (r.ok ? r.json() : null)).then((d) => d && setStats(d)).catch(() => {});
    fetch('/api/rooms').then((r) => (r.ok ? r.json() : null)).then((d) => d && setRooms(d)).catch(() => {});
    fetch('/api/reservations').then((r) => (r.ok ? r.json() : null)).then((d) => d && setReservations(d)).catch(() => {});
    fetch('/api/inventory').then((r) => (r.ok ? r.json() : null)).then((d) => d && setInventory(d)).catch(() => {});
    refreshSync();

    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const handlePortalLogin = async (portal: 'hotel' | 'pos', e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    const email = portal === 'hotel' ? hotelEmail : posEmail;
    const password = portal === 'hotel' ? hotelPass : posPass;
    if (!email.includes('@') || password.length < 4) {
      setLoginError('Please enter a valid work email and password.');
      return;
    }
    const role = email.split('@')[0].toUpperCase();
    setUser({ email, role });
    setTab(portal === 'pos' ? 'pos' : 'dashboard');
  };

  const handleQueueSampleBill = async () => {
    await enqueueOfflineAction({
      entity_type: 'bill',
      entity_id: `BILL-${Date.now()}`,
      version: 1,
      payload: { room: '102', total_paise: 35000 },
    });
    if (online) {
      await flushPendingActions().catch(() => {});
    }
    await refreshSync();
  };

  if (!user) {
    return (
      <div
        className="min-h-screen flex flex-col items-center justify-center p-6 bg-cover bg-center relative text-[#151822]"
        style={{ backgroundImage: `url('${import.meta.env.BASE_URL}hero-bg.jpg')` }}
      >
        <div className="absolute inset-0 bg-gradient-to-br from-[#0F1714]/80 via-[#151822]/70 to-[#1B4332]/80 backdrop-blur-[2px]" />
        <div className="relative z-10 w-full flex flex-col items-center">
        <div className="flex flex-col items-center text-center gap-3 mb-8">
          <img
            src={`${import.meta.env.BASE_URL}company-logo.png`}
            alt="MaxEco"
            className="h-20 w-auto object-contain rounded-xl bg-white p-2 shadow-lg"
          />
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white drop-shadow">
              Hotel Serenity Villa — Vasudha PMS
            </h1>
            <p className="text-xs text-emerald-100/90">Powered by MaxEco · Choose your portal below to sign in</p>
          </div>
        </div>

        {loginError && (
          <p className="mb-4 text-sm text-rose-600 bg-rose-50 px-4 py-2 rounded-xl">{loginError}</p>
        )}

        <div className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Hotel PMS Login */}
          <form
            onSubmit={(e) => handlePortalLogin('hotel', e)}
            className="rounded-2xl border border-[#ECEEF5] bg-white p-7 shadow-sm space-y-4"
          >
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-xl bg-[#1B4332] text-white flex items-center justify-center">
                <BedDouble className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold">Hotel PMS</h2>
                <p className="text-xs text-[#7A8194]">Rooms, Reservations &amp; Front Desk</p>
              </div>
            </div>
            <div className="relative">
              <Mail className="w-4 h-4 absolute left-3 top-3 text-[#7A8194]" />
              <input
                type="email"
                value={hotelEmail}
                onChange={(e) => setHotelEmail(e.target.value)}
                required
                className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-[#ECEEF5] text-sm"
              />
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 absolute left-3 top-3 text-[#7A8194]" />
              <input
                type="password"
                value={hotelPass}
                onChange={(e) => setHotelPass(e.target.value)}
                required
                className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-[#ECEEF5] text-sm"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[#1B4332] hover:bg-[#143326] text-white font-semibold text-sm cursor-pointer"
            >
              Sign In to Hotel PMS
            </button>
          </form>

          {/* Restaurant POS Login */}
          <form
            onSubmit={(e) => handlePortalLogin('pos', e)}
            className="rounded-2xl border border-[#ECEEF5] bg-white p-7 shadow-sm space-y-4"
          >
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-r from-[#4F58F8] to-[#3942E2] text-white flex items-center justify-center">
                <UtensilsCrossed className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold">Restaurant POS</h2>
                <p className="text-xs text-[#7A8194]">Tables, Dine-In / Delivery &amp; KOT</p>
              </div>
            </div>
            <div className="relative">
              <Mail className="w-4 h-4 absolute left-3 top-3 text-[#7A8194]" />
              <input
                type="email"
                value={posEmail}
                onChange={(e) => setPosEmail(e.target.value)}
                required
                className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-[#ECEEF5] text-sm"
              />
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 absolute left-3 top-3 text-[#7A8194]" />
              <input
                type="password"
                value={posPass}
                onChange={(e) => setPosPass(e.target.value)}
                required
                className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-[#ECEEF5] text-sm"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#4F58F8] to-[#3942E2] text-white font-semibold text-sm cursor-pointer"
            >
              Sign In to Restaurant POS
            </button>
          </form>
        </div>

        <footer className="mt-8 text-center text-xs text-white/90 drop-shadow">
          This package is developed by <strong>MaxEco Energy &amp; Tech</strong> · For any further support, contact{' '}
          <strong>Tamal Roy (+91 9954493909)</strong>
        </footer>
        </div>
      </div>
    );
  }

  const nav: { id: Tab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'rooms', label: 'Rooms', icon: BedDouble },
    { id: 'reservations', label: 'Reservations', icon: CalendarRange },
    { id: 'pos', label: 'Restaurant POS', icon: UtensilsCrossed },
    { id: 'inventory', label: 'Inventory', icon: Package },
    { id: 'reports', label: 'Reports', icon: BarChart3 },
  ];

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-[#F5F6FA] text-[#151822]">
      <aside className="w-full md:w-60 bg-white border-b md:border-b-0 md:border-r border-[#ECEEF5] p-4 flex flex-col shrink-0">
        <div className="flex items-center gap-2.5 px-2 pb-5">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#4F58F8] to-[#3942E2] text-white flex items-center justify-center">
            <Building2 className="w-4 h-4" />
          </div>
          <div>
            <div className="font-bold text-sm">Hotel Serenity Villa</div>
            <div className="text-[11px] text-[#7A8194]">Vasudha PMS ({user.role})</div>
          </div>
        </div>

        <nav className="flex md:flex-col gap-1 overflow-x-auto flex-1">
          {nav.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-gradient-to-r from-[#4F58F8] to-[#3B44E5] text-white shadow-sm'
                    : 'text-[#5C6375] hover:bg-[#F2F4FA]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="hidden md:block mt-4 p-3 rounded-xl bg-[#151822] text-white text-[11px] space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-semibold">
              {online ? 'Online · PWA Synced' : 'Offline · IndexedDB Active'}
            </span>
            <span
              className={`w-2 h-2 rounded-full ${
                online ? 'bg-emerald-400' : 'bg-amber-400'
              }`}
            />
          </div>
          <div className="text-slate-400">
            IndexedDB Pending: {pendingCount} · ACKed: {ackedCount}
          </div>
          <button
            type="button"
            onClick={handleQueueSampleBill}
            className="w-full py-1.5 rounded-lg bg-[#434CE6] hover:bg-[#363FD4] text-white font-semibold cursor-pointer"
          >
            Test Idempotent Bill Sync
          </button>
          <button
            type="button"
            onClick={() => setUser(null)}
            className="w-full py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-white font-semibold flex items-center justify-center gap-1 cursor-pointer"
          >
            <LogOut className="w-3 h-3" />
            Sign Out
          </button>
        </div>
      </aside>

      <main className="flex-1 p-6 md:p-8 max-w-7xl space-y-6">
        {tab === 'dashboard' && (
          <>
            <div>
              <h1 className="text-2xl font-bold tracking-tight">Hospitality Overview</h1>
              <p className="text-xs text-[#7A8194] mt-0.5">Vasudha PMS · Hotel Serenity Villa</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="rounded-2xl bg-gradient-to-br from-[#4F58F8] to-[#3942E2] text-white p-5 shadow-md">
                <Receipt className="w-5 h-5 mb-3 opacity-90" />
                <div className="text-xs text-indigo-100">Invoiced Revenue</div>
                <div className="text-2xl font-bold mt-1">{formatINR(stats.invoiced_revenue_paise)}</div>
              </div>
              <div className="rounded-2xl bg-white border border-[#ECEEF5] p-5">
                <div className="text-xs text-[#7A8194]">Reservations</div>
                <div className="text-2xl font-bold mt-2">{stats.reservations_count}</div>
              </div>
              <div className="rounded-2xl bg-white border border-[#ECEEF5] p-5">
                <div className="text-xs text-[#7A8194]">Rooms Occupied</div>
                <div className="text-2xl font-bold mt-2">
                  {stats.occupied_rooms} / {stats.total_rooms} ({stats.occupancy_pct}%)
                </div>
              </div>
              <div className="rounded-2xl bg-white border border-[#ECEEF5] p-5">
                <div className="text-xs text-[#7A8194]">POS Orders</div>
                <div className="text-2xl font-bold mt-2">{stats.pos_orders_count}</div>
              </div>
            </div>
          </>
        )}

        {tab === 'rooms' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
            {rooms.map((r) => (
              <div key={r.id} className="rounded-2xl bg-white border border-[#ECEEF5] p-4">
                <div className="font-bold">Room {r.number}</div>
                <div className="text-xs text-[#7A8194]">
                  {r.type} · {formatINR(r.rate_paise)}/night
                </div>
                <span className="inline-block mt-2 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#EEF0FF] text-[#434CE6]">
                  {r.status}
                </span>
              </div>
            ))}
          </div>
        )}

        {tab === 'reservations' && (
          <div className="rounded-2xl bg-white border border-[#ECEEF5] p-6 space-y-2">
            <h2 className="font-bold text-base mb-3">Reservations</h2>
            {reservations.map((res) => (
              <div key={res.id} className="flex justify-between py-2 border-b border-[#ECEEF5] last:border-none text-sm">
                <span>
                  <strong>{res.id}</strong> · {res.guest} (Room {res.room})
                </span>
                <span className="font-mono font-semibold">{formatINR(res.folio_paise)}</span>
              </div>
            ))}
          </div>
        )}

        {tab === 'inventory' && (
          <div className="rounded-2xl bg-white border border-[#ECEEF5] p-6 space-y-2">
            <h2 className="font-bold text-base mb-3">Inventory &amp; Kitchen Stores</h2>
            {inventory.map((i) => (
              <div key={i.sku} className="flex justify-between py-2 border-b border-[#ECEEF5] last:border-none text-sm">
                <span>
                  {i.name} ({i.sku})
                </span>
                <span className="font-semibold">
                  {i.stock} {i.unit}
                </span>
              </div>
            ))}
          </div>
        )}

        {(tab === 'pos' || tab === 'reports') && (
          <div className="rounded-2xl bg-white border border-[#ECEEF5] p-6 text-sm text-[#5C6375]">
            {tab === 'pos'
              ? 'Restaurant POS ready (Dine-In, Takeaway, Delivery & Room Service). Offline actions queue in IndexedDB.'
              : 'Daily Sales & GST Collection Reports ready.'}
          </div>
        )}

        <footer className="pt-6 border-t border-[#ECEEF5] flex flex-wrap items-center justify-between gap-3 text-xs text-[#7A8194]">
          <span>
            Developed by <strong>MaxEco Energy &amp; Tech</strong> · Support: <strong>Tamal Roy (+91 9954493909)</strong>
          </span>
          <div className="flex items-center gap-2">
            <span>Powered by</span>
            <img
              src={`${import.meta.env.BASE_URL}footer-logo.png`}
              alt="MaxEco Energy"
              className="h-10 w-auto object-contain rounded-lg bg-white px-2 py-1 shadow-xs"
            />
          </div>
        </footer>
      </main>
    </div>
  );
}
