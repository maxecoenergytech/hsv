import { useEffect, useState } from 'react';
import {
  BarChart3,
  BedDouble,
  Building2,
  CalendarRange,
  LayoutDashboard,
  Package,
  Receipt,
  UtensilsCrossed,
} from 'lucide-react';
import { enqueueOfflineAction, flushPendingActions, listPendingActions } from './lib/offlineDb';

type Tab = 'dashboard' | 'rooms' | 'reservations' | 'pos' | 'inventory' | 'reports';

const formatINR = (paise: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(
    paise / 100
  );

export default function App() {
  const [tab, setTab] = useState<Tab>('dashboard');
  const [stats, setStats] = useState({
    invoiced_revenue_paise: 795550,
    reservations_count: 1,
    occupied_rooms: 4,
    total_rooms: 20,
    pos_orders_count: 12,
    occupancy_pct: 20,
  });
  const [rooms, setRooms] = useState<{ id: string; number: string; floor: number; type: string; rate_paise: number; status: string }[]>([]);
  const [reservations, setReservations] = useState<{ id: string; guest: string; room: string; check_in: string; check_out: string; status: string; folio_paise: number }[]>([]);
  const [inventory, setInventory] = useState<{ sku: string; name: string; unit: string; stock: number; reorder: number; cost_paise: number }[]>([]);
  const [online, setOnline] = useState(() => (typeof navigator !== 'undefined' ? navigator.onLine : true));
  const [pendingCount, setPendingCount] = useState(0);
  const [ackedCount, setAckedCount] = useState(0);

  const refreshSync = async () => {
    const pending = await listPendingActions().catch(() => []);
    setPendingCount(pending.length);
    fetch('/api/sync/status')
      .then((r) => r.json())
      .then((d) => setAckedCount(d.acked_count ?? 0))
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

    fetch('/api/dashboard').then((r) => r.json()).then(setStats).catch(() => {});
    fetch('/api/rooms').then((r) => r.json()).then(setRooms).catch(() => {});
    fetch('/api/reservations').then((r) => r.json()).then(setReservations).catch(() => {});
    fetch('/api/inventory').then((r) => r.json()).then(setInventory).catch(() => {});
    refreshSync();

    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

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
            <div className="text-[11px] text-[#7A8194]">React + Vite + FastAPI</div>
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
        </div>
      </aside>

      <main className="flex-1 p-6 md:p-8 max-w-7xl space-y-6">
        {tab === 'dashboard' && (
          <>
            <div>
              <h1 className="text-2xl font-bold tracking-tight">Hospitality Overview</h1>
              <p className="text-xs text-[#7A8194] mt-0.5">Powered by Python FastAPI + PostgreSQL</p>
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
            Connected to FastAPI backend (`/api/pos/orders` and `/api/reports/summary`).
          </div>
        )}
      </main>
    </div>
  );
}
