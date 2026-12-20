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
  Printer,
  Receipt,
  Settings,
  UtensilsCrossed,
} from 'lucide-react';
import { enqueueOfflineAction, flushPendingActions, listPendingActions } from './lib/offlineDb';

type Tab = 'dashboard' | 'rooms' | 'reservations' | 'pos' | 'inventory' | 'reports' | 'settings';

type RoomItem = { id: string; number: string; floor: number; type: string; rate_paise: number; status: string };
type FolioExtra = { description: string; amount_paise: number; gst_paise: number };
type ReservationItem = {
  id: string;
  guest: string;
  room: string;
  check_in: string;
  check_out: string;
  status: string;
  folio_paise: number;
  extras?: FolioExtra[];
  invoice_no?: string;
};

const todayISO = () => new Date().toISOString().slice(0, 10);
const addDaysISO = (days: number) => new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);

const DEMO_ROOMS: RoomItem[] = [
  { id: 'r101', number: '101', floor: 1, type: 'Standard', rate_paise: 350000, status: 'OCCUPIED' },
  { id: 'r102', number: '102', floor: 1, type: 'Standard', rate_paise: 350000, status: 'AVAILABLE' },
  { id: 'r201', number: '201', floor: 2, type: 'Deluxe', rate_paise: 520000, status: 'OCCUPIED' },
  { id: 'r301', number: '301', floor: 3, type: 'Heritage Suite', rate_paise: 850000, status: 'AVAILABLE' },
  { id: 'r401', number: '401', floor: 4, type: 'Royal Villa', rate_paise: 1450000, status: 'DIRTY' },
];

const DEMO_RESERVATIONS: ReservationItem[] = [
  { id: 'RES-BLR-1000', guest: 'Aarav Kulkarni', room: '102', check_in: todayISO(), check_out: addDaysISO(2), status: 'CONFIRMED', folio_paise: 784000, extras: [] },
  { id: 'RES-BLR-1001', guest: 'Meera Nair', room: '201', check_in: addDaysISO(-1), check_out: addDaysISO(2), status: 'CHECKED_IN', folio_paise: 1164800, extras: [{ description: 'Laundry Service', amount_paise: 50000, gst_paise: 6000 }] },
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
  const [user, setUser] = useState<{ email: string; role: string } | null>(() => {
    try {
      const saved = localStorage.getItem('vasudha_pms_user');
      return saved ? (JSON.parse(saved) as { email: string; role: string }) : null;
    } catch {
      return null;
    }
  });
  const [selectedPortal, setSelectedPortal] = useState<'hotel' | 'pos' | 'admin'>('hotel');
  const [loginEmail, setLoginEmail] = useState('owner@aranya.in');
  const [loginPass, setLoginPass] = useState('password123');
  const [loginError, setLoginError] = useState('');

  const [tab, setTab] = useState<Tab>(() => {
    try {
      const saved = localStorage.getItem('vasudha_pms_tab');
      return (saved as Tab) || 'dashboard';
    } catch {
      return 'dashboard';
    }
  });

  const [rooms, setRooms] = useState<RoomItem[]>(() => {
    try {
      const saved = localStorage.getItem('vasudha_pms_rooms');
      return saved ? (JSON.parse(saved) as RoomItem[]) : DEMO_ROOMS;
    } catch {
      return DEMO_ROOMS;
    }
  });

  const [reservations, setReservations] = useState<ReservationItem[]>(() => {
    try {
      const saved = localStorage.getItem('vasudha_pms_res');
      return saved ? (JSON.parse(saved) as ReservationItem[]) : DEMO_RESERVATIONS;
    } catch {
      return DEMO_RESERVATIONS;
    }
  });

  const [property, setProperty] = useState(() => {
    try {
      const saved = localStorage.getItem('vasudha_pms_property');
      return saved
        ? (JSON.parse(saved) as { name: string; address: string; phone: string; gstin: string })
        : {
            name: 'Hotel Serenity Villa',
            address: '14 MG Road, Indiranagar, Bengaluru 560038',
            phone: '+91 80 4123 8900',
            gstin: '29AABCA1234D1Z5',
          };
    } catch {
      return {
        name: 'Hotel Serenity Villa',
        address: '14 MG Road, Indiranagar, Bengaluru 560038',
        phone: '+91 80 4123 8900',
        gstin: '29AABCA1234D1Z5',
      };
    }
  });

  const [inventory] = useState(DEMO_INVENTORY);
  const [online, setOnline] = useState(() => (typeof navigator !== 'undefined' ? navigator.onLine : true));
  const [pendingCount, setPendingCount] = useState(0);
  const [ackedCount, setAckedCount] = useState(0);

  // Interactive form states
  const [newRoomNo, setNewRoomNo] = useState('');
  const [newRoomType, setNewRoomType] = useState('Deluxe');
  const [newGuestName, setNewGuestName] = useState('');
  const [newBookRoom, setNewBookRoom] = useState('102');
  const [selectedResId, setSelectedResId] = useState<string | null>(null);
  const [extraDesc, setExtraDesc] = useState('Laundry Service');
  const [extraAmt, setExtraAmt] = useState('500');
  const [posItem, setPosItem] = useState('Paneer Tikka — ₹320');
  const [posType, setPosType] = useState('DINE_IN');
  const [kots, setKots] = useState<{ kot: string; type: string; item: string; total_paise: number }[]>([
    { kot: 'KOT-401', type: 'DINE_IN', item: 'Paneer Tikka', total_paise: 33600 },
  ]);

  useEffect(() => {
    localStorage.setItem('vasudha_pms_rooms', JSON.stringify(rooms));
  }, [rooms]);

  useEffect(() => {
    localStorage.setItem('vasudha_pms_res', JSON.stringify(reservations));
  }, [reservations]);

  useEffect(() => {
    localStorage.setItem('vasudha_pms_property', JSON.stringify(property));
  }, [property]);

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
    refreshSync();
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const handlePortalLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    if (!loginEmail.includes('@') || loginPass.length < 4) {
      setLoginError('Please enter a valid work email and password.');
      return;
    }
    const role = loginEmail.split('@')[0].toUpperCase();
    const nextUser = { email: loginEmail, role };
    const nextTab: Tab = selectedPortal === 'pos' ? 'pos' : selectedPortal === 'admin' ? 'reports' : 'dashboard';
    localStorage.setItem('vasudha_pms_user', JSON.stringify(nextUser));
    localStorage.setItem('vasudha_pms_tab', nextTab);
    setUser(nextUser);
    setTab(nextTab);
  };

  const handlePrintGstInvoice = (res: ReservationItem) => {
    const extrasTotal = (res.extras ?? []).reduce((s, e) => s + e.amount_paise + e.gst_paise, 0);
    const grand = res.folio_paise + extrasTotal;
    const gst = Math.round(grand * 0.12);
    const invNo = res.invoice_no ?? `INV-BLR-${res.id.slice(-4)}`;
    const win = window.open('', '_blank', 'width=700,height=800');
    if (!win) return;
    win.document.write(`
      <html><head><title>${invNo}</title>
      <style>body{font-family:system-ui,sans-serif;padding:28px;font-size:13px;}table{width:100%;border-collapse:collapse;margin:16px 0;}th,td{border-bottom:1px solid #ddd;padding:8px 4px;text-align:left;}th:last-child,td:last-child{text-align:right;}</style>
      </head><body>
      <h2>Hotel Serenity Villa — GST Tax Invoice</h2>
      <div>Invoice: <strong>${invNo}</strong> | Booking: ${res.id} | Guest: ${res.guest} | Room: ${res.room}</div>
      <div>GSTIN: 29AABCA1234D1Z5 · SAC: 996311</div>
      <table>
        <thead><tr><th>Description</th><th>Amount</th></tr></thead>
        <tbody>
          <tr><td>Room Charges (${res.check_in} to ${res.check_out})</td><td>${formatINR(res.folio_paise)}</td></tr>
          ${(res.extras ?? []).map((ex) => `<tr><td>${ex.description} (+12% GST)</td><td>${formatINR(ex.amount_paise + ex.gst_paise)}</td></tr>`).join('')}
        </tbody>
      </table>
      <div><strong>CGST + SGST (incl.):</strong> ${formatINR(gst)}</div>
      <h3>Grand Total: ${formatINR(grand)}</h3>
      <script>window.print();</script>
      </body></html>
    `);
    win.document.close();
  };

  if (!user) {
    return (
      <div
        className="min-h-screen flex flex-col justify-between p-6 md:p-10 bg-cover bg-center relative text-[#151822]"
        style={{ backgroundImage: `url('${import.meta.env.BASE_URL}hero-bg.jpg')` }}
      >
        <div className="absolute inset-0 bg-gradient-to-r from-[#0F1714]/75 via-[#151822]/45 to-[#0F1714]/75" />

        <div className="relative z-10 w-full flex items-center gap-3.5">
          <img
            src={`${import.meta.env.BASE_URL}company-logo.jpg`}
            alt="MaxEco"
            className="h-14 w-auto object-contain rounded-2xl bg-white p-1.5 shadow-lg border border-white/40"
          />
          <div>
            <div className="text-[clamp(1.1rem,2vw,1.5rem)] font-bold tracking-tight text-white drop-shadow leading-tight">
              Vasudha PMS
            </div>
            <p className="text-[clamp(0.7rem,1vw,0.85rem)] text-emerald-100/90">
              Powered by MaxEco · Unified Hotel &amp; Restaurant ERP
            </p>
          </div>
        </div>

        <div className="relative z-10 w-full flex flex-col items-center justify-center my-auto py-6">
          <h1 className="text-[clamp(1.5rem,3.5vw,2.5rem)] font-bold tracking-tight text-white drop-shadow mb-4 text-center">
            Hotel Serenity Villa
          </h1>

          <form
            onSubmit={handlePortalLogin}
            className="w-full max-w-sm rounded-2xl border border-white/20 bg-white/95 backdrop-blur-md p-6 shadow-xl space-y-3.5"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#151822]">Portal Sign In</h2>
            </div>

            <div className="relative">
              <Mail className="w-4 h-4 absolute left-3 top-2.5 text-[#7A8194]" />
              <input
                type="email"
                placeholder="Username / Email"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                required
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#ECEEF5] text-sm"
              />
            </div>

            <div className="relative">
              <Lock className="w-4 h-4 absolute left-3 top-2.5 text-[#7A8194]" />
              <input
                type="password"
                placeholder="Password"
                value={loginPass}
                onChange={(e) => setLoginPass(e.target.value)}
                required
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#ECEEF5] text-sm"
              />
            </div>

            <select
              value={selectedPortal}
              onChange={(e) => {
                const next = e.target.value as 'hotel' | 'pos' | 'admin';
                setSelectedPortal(next);
                setLoginEmail(next === 'pos' ? 'waiter@aranya.in' : 'owner@aranya.in');
              }}
              className="w-full px-3 py-2 rounded-xl border border-[#ECEEF5] bg-white text-sm font-semibold text-[#151822]"
            >
              <option value="hotel">Hotel PMS</option>
              <option value="pos">Restaurant POS</option>
              <option value="admin">Administrator</option>
            </select>

            {loginError && <p className="text-xs text-rose-600">{loginError}</p>}

            <button
              type="submit"
              className={`w-full py-2.5 rounded-xl text-white font-semibold text-sm cursor-pointer ${
                selectedPortal === 'pos'
                  ? 'bg-gradient-to-r from-[#4F58F8] to-[#3942E2]'
                  : selectedPortal === 'admin'
                    ? 'bg-[#151822] hover:bg-black'
                    : 'bg-[#1B4332] hover:bg-[#143326]'
              }`}
            >
              Sign In to{' '}
              {selectedPortal === 'pos'
                ? 'Restaurant POS'
                : selectedPortal === 'admin'
                  ? 'Administrator'
                  : 'Hotel PMS'}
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

  const occupiedCount = rooms.filter((r) => r.status === 'OCCUPIED').length;
  const occPct = rooms.length ? Math.round((occupiedCount / rooms.length) * 100) : 0;
  const tapeDays = Array.from({ length: 7 }, (_, i) => addDaysISO(i));
  const activeRes = reservations.find((r) => r.id === selectedResId) ?? null;

  const nav: { id: Tab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'rooms', label: 'Rooms', icon: BedDouble },
    { id: 'reservations', label: 'Reservations & Tape', icon: CalendarRange },
    { id: 'pos', label: 'Restaurant POS', icon: UtensilsCrossed },
    { id: 'inventory', label: 'Inventory', icon: Package },
    { id: 'reports', label: 'Reports', icon: BarChart3 },
    { id: 'settings', label: 'Settings & Edit Data', icon: Settings },
  ];

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-[#F5F6FA] text-[#151822]">
      <aside className="w-full md:w-60 bg-white border-b md:border-b-0 md:border-r border-[#ECEEF5] p-4 flex flex-col shrink-0">
        <div className="flex items-center gap-2.5 px-2 pb-5">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#4F58F8] to-[#3942E2] text-white flex items-center justify-center">
            <Building2 className="w-4 h-4" />
          </div>
          <div>
            <div className="font-bold text-sm">{property.name}</div>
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
                onClick={() => {
                  setTab(item.id);
                  localStorage.setItem('vasudha_pms_tab', item.id);
                }}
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
            <span className={`w-2 h-2 rounded-full ${online ? 'bg-emerald-400' : 'bg-amber-400'}`} />
          </div>
          <div className="text-slate-400">
            IndexedDB Pending: {pendingCount} · ACKed: {ackedCount}
          </div>
          <button
            type="button"
            onClick={() => {
              localStorage.removeItem('vasudha_pms_user');
              localStorage.removeItem('vasudha_pms_tab');
              setUser(null);
            }}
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
                <div className="text-2xl font-bold mt-1">
                  {formatINR(reservations.reduce((s, r) => s + r.folio_paise, 0))}
                </div>
              </div>
              <div className="rounded-2xl bg-white border border-[#ECEEF5] p-5">
                <div className="text-xs text-[#7A8194]">Reservations</div>
                <div className="text-2xl font-bold mt-2">{reservations.length}</div>
              </div>
              <div className="rounded-2xl bg-white border border-[#ECEEF5] p-5">
                <div className="text-xs text-[#7A8194]">Rooms Occupied</div>
                <div className="text-2xl font-bold mt-2">
                  {occupiedCount} / {rooms.length} ({occPct}%)
                </div>
              </div>
              <div className="rounded-2xl bg-white border border-[#ECEEF5] p-5">
                <div className="text-xs text-[#7A8194]">POS Orders</div>
                <div className="text-2xl font-bold mt-2">{kots.length}</div>
              </div>
            </div>
          </>
        )}

        {tab === 'rooms' && (
          <div className="space-y-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newRoomNo.trim()) return;
                const rate = newRoomType === 'Standard' ? 350000 : newRoomType === 'Deluxe' ? 520000 : 850000;
                setRooms((prev) => [
                  ...prev,
                  { id: `r-${Date.now()}`, number: newRoomNo.trim(), floor: 1, type: newRoomType, rate_paise: rate, status: 'AVAILABLE' },
                ]);
                setNewRoomNo('');
              }}
              className="rounded-2xl bg-white border border-[#ECEEF5] p-4 flex flex-wrap gap-2 items-center"
            >
              <input
                value={newRoomNo}
                onChange={(e) => setNewRoomNo(e.target.value)}
                placeholder="Room # (e.g. 501)"
                className="px-3 py-2 rounded-xl border border-[#ECEEF5] text-sm"
              />
              <select
                value={newRoomType}
                onChange={(e) => setNewRoomType(e.target.value)}
                className="px-3 py-2 rounded-xl border border-[#ECEEF5] text-sm"
              >
                <option value="Standard">Standard</option>
                <option value="Deluxe">Deluxe</option>
                <option value="Heritage Suite">Heritage Suite</option>
              </select>
              <button type="submit" className="px-4 py-2 rounded-xl bg-[#1B4332] text-white text-xs font-semibold cursor-pointer">
                Add Room
              </button>
            </form>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
              {rooms.map((r) => (
                <div key={r.id} className="rounded-2xl bg-white border border-[#ECEEF5] p-4 space-y-2">
                  <div className="flex justify-between items-start">
                    <div>
                      <div className="font-bold">Room {r.number}</div>
                      <div className="text-xs text-[#7A8194]">
                        {r.type} · {formatINR(r.rate_paise)}/night
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setRooms((prev) => prev.filter((x) => x.id !== r.id))}
                      className="text-xs text-rose-600 hover:underline cursor-pointer"
                    >
                      Delete
                    </button>
                  </div>
                  <select
                    value={r.status}
                    onChange={(e) =>
                      setRooms((prev) => prev.map((x) => (x.id === r.id ? { ...x, status: e.target.value } : x)))
                    }
                    className="w-full px-2 py-1.5 rounded-lg border border-[#ECEEF5] text-xs font-semibold"
                  >
                    <option value="AVAILABLE">AVAILABLE</option>
                    <option value="OCCUPIED">OCCUPIED</option>
                    <option value="DIRTY">DIRTY</option>
                    <option value="CLEANING">CLEANING</option>
                  </select>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'reservations' && (
          <div className="space-y-5">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newGuestName.trim()) return;
                const res: ReservationItem = {
                  id: `RES-BLR-${1000 + reservations.length}`,
                  guest: newGuestName.trim(),
                  room: newBookRoom,
                  check_in: todayISO(),
                  check_out: addDaysISO(2),
                  status: 'CONFIRMED',
                  folio_paise: 784000,
                  extras: [],
                };
                setReservations((prev) => [res, ...prev]);
                setNewGuestName('');
              }}
              className="rounded-2xl bg-white border border-[#ECEEF5] p-4 flex flex-wrap gap-2 items-center"
            >
              <input
                value={newGuestName}
                onChange={(e) => setNewGuestName(e.target.value)}
                placeholder="Guest Full Name"
                className="px-3 py-2 rounded-xl border border-[#ECEEF5] text-sm flex-1 min-w-44"
              />
              <select
                value={newBookRoom}
                onChange={(e) => setNewBookRoom(e.target.value)}
                className="px-3 py-2 rounded-xl border border-[#ECEEF5] text-sm"
              >
                {rooms.map((r) => (
                  <option key={r.id} value={r.number}>
                    Room {r.number} ({r.type})
                  </option>
                ))}
              </select>
              <button type="submit" className="px-4 py-2 rounded-xl bg-[#1B4332] text-white text-xs font-semibold cursor-pointer">
                New Booking
              </button>
            </form>

            {/* 7-Day Tape Chart */}
            <div className="rounded-2xl bg-white border border-[#ECEEF5] p-5 overflow-x-auto">
              <h2 className="font-bold text-sm mb-3">7-Day Room Tape Chart</h2>
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-[#ECEEF5] text-[#7A8194]">
                    <th className="py-2 pr-3 text-left">Room</th>
                    {tapeDays.map((d) => (
                      <th key={d} className="py-2 px-2 text-center font-mono">
                        {d.slice(5)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rooms.map((r) => (
                    <tr key={r.id} className="border-b border-[#ECEEF5]/60 last:border-none">
                      <td className="py-2 pr-3 font-semibold">Room {r.number}</td>
                      {tapeDays.map((d) => {
                        const booked = reservations.find(
                          (res) => res.room === r.number && res.check_in <= d && res.check_out > d
                        );
                        return (
                          <td key={d} className="py-1 px-1 text-center">
                            <span
                              className={`block py-1 rounded text-[10px] font-semibold ${
                                booked ? 'bg-[#1B4332] text-white' : 'bg-emerald-50 text-emerald-700'
                              }`}
                            >
                              {booked ? booked.id.slice(-4) : 'Open'}
                            </span>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Reservations List + Folio Drawer */}
            <div className="rounded-2xl bg-white border border-[#ECEEF5] p-6 space-y-3">
              <h2 className="font-bold text-base">Reservations &amp; Guest Folios</h2>
              {reservations.map((res) => (
                <div key={res.id} className="flex flex-wrap items-center justify-between gap-2 py-2 border-b border-[#ECEEF5] last:border-none text-sm">
                  <span>
                    <strong>{res.id}</strong> · {res.guest} (Room {res.room}) · <span className="text-xs text-[#7A8194]">{res.status}</span>
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-semibold">{formatINR(res.folio_paise)}</span>
                    <button
                      type="button"
                      onClick={() => setSelectedResId(res.id)}
                      className="px-3 py-1 rounded-lg bg-[#434CE6] text-white text-xs font-semibold cursor-pointer"
                    >
                      Open Folio / GST Invoice
                    </button>
                    <button
                      type="button"
                      onClick={() => setReservations((prev) => prev.filter((x) => x.id !== res.id))}
                      className="px-2.5 py-1 rounded-lg border border-rose-200 text-rose-600 text-xs font-semibold hover:bg-rose-50 cursor-pointer"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {activeRes && (
              <div className="rounded-2xl bg-white border-2 border-[#434CE6] p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-bold text-base">
                    Folio · {activeRes.id} ({activeRes.guest})
                  </h3>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => handlePrintGstInvoice(activeRes)}
                      className="px-3 py-1.5 rounded-lg bg-[#151822] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      Print GST Invoice
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedResId(null)}
                      className="px-3 py-1.5 rounded-lg border text-xs cursor-pointer"
                    >
                      Close
                    </button>
                  </div>
                </div>

                <div className="space-y-1 text-sm">
                  <div className="flex justify-between">
                    <span>Room {activeRes.room} Stay</span>
                    <span className="font-mono">{formatINR(activeRes.folio_paise)}</span>
                  </div>
                  {(activeRes.extras ?? []).map((ex, i) => (
                    <div key={i} className="flex justify-between text-xs text-[#5C6375]">
                      <span>{ex.description} (+12% GST)</span>
                      <span className="font-mono">{formatINR(ex.amount_paise + ex.gst_paise)}</span>
                    </div>
                  ))}
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const amt = Math.round(Number(extraAmt || 0) * 100);
                    const gst = Math.round(amt * 0.12);
                    setReservations((prev) =>
                      prev.map((r) =>
                        r.id === activeRes.id
                          ? { ...r, extras: [...(r.extras ?? []), { description: extraDesc, amount_paise: amt, gst_paise: gst }] }
                          : r
                      )
                    );
                  }}
                  className="flex flex-wrap gap-2 items-center pt-2 border-t border-[#ECEEF5]"
                >
                  <input
                    value={extraDesc}
                    onChange={(e) => setExtraDesc(e.target.value)}
                    placeholder="Extra (Laundry / Minibar)"
                    className="px-3 py-1.5 rounded-lg border border-[#ECEEF5] text-xs flex-1"
                  />
                  <input
                    type="number"
                    value={extraAmt}
                    onChange={(e) => setExtraAmt(e.target.value)}
                    className="w-24 px-2 py-1.5 rounded-lg border border-[#ECEEF5] text-xs"
                  />
                  <button type="submit" className="px-3 py-1.5 rounded-lg bg-[#1B4332] text-white text-xs font-semibold cursor-pointer">
                    Add Extra
                  </button>
                </form>
              </div>
            )}
          </div>
        )}

        {tab === 'pos' && (
          <div className="space-y-4">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const kot = `KOT-${401 + kots.length}`;
                setKots((prev) => [{ kot, type: posType, item: posItem, total_paise: 33600 }, ...prev]);
                await enqueueOfflineAction({ entity_type: 'bill', entity_id: kot, version: 1, payload: { posItem, posType } });
                if (online) await flushPendingActions().catch(() => {});
                await refreshSync();
              }}
              className="rounded-2xl bg-white border border-[#ECEEF5] p-4 flex flex-wrap gap-2 items-center"
            >
              <select value={posType} onChange={(e) => setPosType(e.target.value)} className="px-3 py-2 rounded-xl border border-[#ECEEF5] text-sm">
                <option value="DINE_IN">DINE_IN</option>
                <option value="TAKEAWAY">TAKEAWAY</option>
                <option value="DELIVERY">DELIVERY</option>
                <option value="ROOM_SERVICE">ROOM_SERVICE</option>
              </select>
              <select value={posItem} onChange={(e) => setPosItem(e.target.value)} className="px-3 py-2 rounded-xl border border-[#ECEEF5] text-sm flex-1">
                <option value="Paneer Tikka — ₹320">Paneer Tikka — ₹320</option>
                <option value="Butter Chicken — ₹460">Butter Chicken — ₹460</option>
                <option value="Hyderabadi Chicken Biryani — ₹440">Hyderabadi Chicken Biryani — ₹440</option>
                <option value="Filter Coffee — ₹110">Filter Coffee — ₹110</option>
              </select>
              <button type="submit" className="px-4 py-2 rounded-xl bg-[#434CE6] text-white text-xs font-semibold cursor-pointer">
                Send KOT
              </button>
            </form>

            <div className="rounded-2xl bg-white border border-[#ECEEF5] p-6 space-y-2 text-sm">
              <h2 className="font-bold text-base mb-2">Recent KOTs</h2>
              {kots.map((k) => (
                <div key={k.kot} className="flex justify-between items-center py-2 border-b border-[#ECEEF5] last:border-none">
                  <span>
                    <strong className="font-mono">{k.kot}</strong> · {k.type} · {k.item}
                  </span>
                  <div className="flex items-center gap-3">
                    <span className="font-mono font-semibold">{formatINR(k.total_paise)}</span>
                    <button
                      type="button"
                      onClick={() => setKots((prev) => prev.filter((x) => x.kot !== k.kot))}
                      className="text-xs text-rose-600 hover:underline cursor-pointer"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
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

        {tab === 'reports' && (
          <div className="rounded-2xl bg-white border border-[#ECEEF5] p-6 text-sm space-y-2">
            <h2 className="font-bold text-base">Daily Sales &amp; GST Summary</h2>
            <p className="text-[#5C6375]">
              Total Reservations: <strong>{reservations.length}</strong> · POS KOTs: <strong>{kots.length}</strong> · Room Occupancy: <strong>{occPct}%</strong>
            </p>
          </div>
        )}

        {tab === 'settings' && (
          <div className="space-y-5">
            <div className="rounded-2xl bg-white border border-[#ECEEF5] p-6 space-y-4">
              <h2 className="font-bold text-base">Edit Hotel &amp; Tax Details</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                <div>
                  <label className="block text-xs font-semibold text-[#7A8194] mb-1">Hotel Name</label>
                  <input
                    value={property.name}
                    onChange={(e) => setProperty({ ...property, name: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#ECEEF5]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#7A8194] mb-1">GSTIN</label>
                  <input
                    value={property.gstin}
                    onChange={(e) => setProperty({ ...property, gstin: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#ECEEF5] font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#7A8194] mb-1">Phone</label>
                  <input
                    value={property.phone}
                    onChange={(e) => setProperty({ ...property, phone: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#ECEEF5]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#7A8194] mb-1">Address</label>
                  <input
                    value={property.address}
                    onChange={(e) => setProperty({ ...property, address: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#ECEEF5]"
                  />
                </div>
              </div>
              <p className="text-xs text-emerald-700 font-medium">
                Changes save automatically to your browser and apply to the sidebar and GST invoices.
              </p>
            </div>

            <div className="rounded-2xl bg-white border border-[#ECEEF5] p-6 space-y-3">
              <h2 className="font-bold text-base">Edit Room Rates (₹ / Night)</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {rooms.map((r) => (
                  <div key={r.id} className="flex items-center justify-between p-3 rounded-xl border border-[#ECEEF5] text-xs">
                    <span className="font-semibold">
                      Room {r.number} ({r.type})
                    </span>
                    <input
                      type="number"
                      value={r.rate_paise / 100}
                      onChange={(e) => {
                        const paise = Math.max(0, Math.round(Number(e.target.value || 0) * 100));
                        setRooms((prev) => prev.map((x) => (x.id === r.id ? { ...x, rate_paise: paise } : x)));
                      }}
                      className="w-24 px-2 py-1 rounded-lg border border-[#ECEEF5] font-mono text-right"
                    />
                  </div>
                ))}
              </div>
            </div>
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
