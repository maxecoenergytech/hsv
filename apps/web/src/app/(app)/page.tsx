import { auth } from '@/auth';
import { prisma } from '@aranya/db';
import { BedDouble, ClipboardList, Receipt, UtensilsCrossed } from 'lucide-react';

function formatINR(paise: number) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(paise / 100);
}

const MONTHLY_HABITS = [
  { month: 'Jan', rooms: 52, pos: 72 },
  { month: 'Feb', rooms: 88, pos: 64 },
  { month: 'Mar', rooms: 40, pos: 32 },
  { month: 'Apr', rooms: 92, pos: 78 },
  { month: 'May', rooms: 56, pos: 28 },
  { month: 'Jun', rooms: 68, pos: 54 },
  { month: 'Jul', rooms: 62, pos: 34 },
];

export default async function WorkspaceHomePage() {
  const session = await auth();
  const user = session?.user as any;

  const [branches, rooms, reservations, invoices, posOrders] = await Promise.all([
    prisma.branch.findMany({ where: { companyId: user.companyId } }),
    prisma.room.findMany({ where: { branchId: user.branchId }, include: { roomType: true } }),
    prisma.reservation.findMany({ where: { branchId: user.branchId } }),
    prisma.invoice.findMany({ where: { branchId: user.branchId } }),
    prisma.posOrder.findMany({ where: { branchId: user.branchId } }),
  ]);

  const totalRevenuePaise = invoices.reduce((s, i) => s + i.grandTotal, 0);
  const occupiedRooms = rooms.filter((r) => r.status === 'OCCUPIED').length;
  const availableRooms = rooms.filter((r) => r.status === 'AVAILABLE').length;
  const occupancyPct = rooms.length > 0 ? Math.round((occupiedRooms / rooms.length) * 100) : 0;

  return (
    <div className="space-y-6 max-w-7xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#151822] dark:text-white">
          Hospitality Overview
        </h1>
        <p className="text-xs text-[#7A8194] mt-0.5">
          Real-time property performance, room occupancy, and restaurant sales
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Left 2/3: 2x2 KPIs + Bar Chart */}
        <div className="lg:col-span-2 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Hero Blue Card */}
            <div className="rounded-2xl bg-gradient-to-br from-[#4F58F8] to-[#3942E2] text-white p-5 shadow-md flex flex-col justify-between gap-4">
              <div className="flex items-center justify-between">
                <div className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center">
                  <Receipt className="w-4 h-4" />
                </div>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#22C55E] text-white">
                  +12.4%
                </span>
              </div>
              <div>
                <div className="text-xs text-indigo-100 font-medium">Invoiced Revenue</div>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className="text-2xl font-bold tracking-tight">
                    {formatINR(totalRevenuePaise)}
                  </span>
                  <span className="text-[11px] text-indigo-100/80">GST inclusive</span>
                </div>
              </div>
            </div>

            {/* White Card 2 */}
            <div className="rounded-2xl bg-white dark:bg-[#161922] border border-[#ECEEF5] dark:border-[#242836] p-5 shadow-xs flex flex-col justify-between gap-4">
              <div className="flex items-center justify-between">
                <div className="w-9 h-9 rounded-full bg-[#F5F6FA] dark:bg-[#1F2330] flex items-center justify-center text-[#434CE6]">
                  <ClipboardList className="w-4 h-4" />
                </div>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#DCFCE7] text-[#15803D]">
                  +8.2%
                </span>
              </div>
              <div>
                <div className="text-xs text-[#7A8194] font-medium">Total Reservations</div>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className="text-2xl font-bold text-[#151822] dark:text-white">
                    {reservations.length}
                  </span>
                  <span className="text-[11px] text-[#7A8194]">Active &amp; completed</span>
                </div>
              </div>
            </div>

            {/* White Card 3 */}
            <div className="rounded-2xl bg-white dark:bg-[#161922] border border-[#ECEEF5] dark:border-[#242836] p-5 shadow-xs flex flex-col justify-between gap-4">
              <div className="flex items-center justify-between">
                <div className="w-9 h-9 rounded-full bg-[#F5F6FA] dark:bg-[#1F2330] flex items-center justify-center text-[#434CE6]">
                  <BedDouble className="w-4 h-4" />
                </div>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#FEE2E2] text-[#B91C1C]">
                  {occupancyPct}% Occ
                </span>
              </div>
              <div>
                <div className="text-xs text-[#7A8194] font-medium">Rooms Occupied</div>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className="text-2xl font-bold text-[#151822] dark:text-white">
                    {occupiedRooms} / {rooms.length}
                  </span>
                  <span className="text-[11px] text-[#7A8194]">{availableRooms} ready</span>
                </div>
              </div>
            </div>

            {/* White Card 4 */}
            <div className="rounded-2xl bg-white dark:bg-[#161922] border border-[#ECEEF5] dark:border-[#242836] p-5 shadow-xs flex flex-col justify-between gap-4">
              <div className="flex items-center justify-between">
                <div className="w-9 h-9 rounded-full bg-[#F5F6FA] dark:bg-[#1F2330] flex items-center justify-center text-[#434CE6]">
                  <UtensilsCrossed className="w-4 h-4" />
                </div>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#DCFCE7] text-[#15803D]">
                  +14.1%
                </span>
              </div>
              <div>
                <div className="text-xs text-[#7A8194] font-medium">Restaurant KOTs</div>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className="text-2xl font-bold text-[#151822] dark:text-white">
                    {posOrders.length}
                  </span>
                  <span className="text-[11px] text-[#7A8194]">Dine-in &amp; Room Service</span>
                </div>
              </div>
            </div>
          </div>

          {/* Dual Bar Chart Card */}
          <div className="rounded-2xl bg-white dark:bg-[#161922] border border-[#ECEEF5] dark:border-[#242836] p-6 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-bold text-[#151822] dark:text-white">Booking &amp; Dining Trends</h2>
                <p className="text-xs text-[#7A8194]">Monthly room nights vs restaurant covers</p>
              </div>
              <span className="px-3 py-1 rounded-full border border-[#ECEEF5] dark:border-[#242836] text-xs font-medium text-[#5C6375]">
                This year
              </span>
            </div>

            <div className="flex items-center gap-4 text-xs text-[#7A8194] mb-5">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#D8DCE8]" /> Room Stays
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#434CE6]" /> Restaurant Sales
              </span>
            </div>

            <div className="h-48 flex items-end justify-between gap-3 pt-4">
              {MONTHLY_HABITS.map((m) => (
                <div key={m.month} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                  <div className="flex items-end gap-1.5 h-36 w-full justify-center">
                    <div
                      className="w-3 sm:w-4 rounded-full bg-[#D8DCE8] dark:bg-[#2A3040]"
                      style={{ height: `${m.rooms}%` }}
                    />
                    <div
                      className="w-3 sm:w-4 rounded-full bg-gradient-to-t from-[#3942E2] to-[#5C65FA]"
                      style={{ height: `${m.pos}%` }}
                    />
                  </div>
                  <span className="text-[11px] text-[#7A8194]">{m.month}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right 1/3: Radial Mix + Branch Growth */}
        <div className="space-y-5">
          <div className="rounded-2xl bg-white dark:bg-[#161922] border border-[#ECEEF5] dark:border-[#242836] p-6 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-bold text-[#151822] dark:text-white">Property Mix</h2>
                <p className="text-xs text-[#7A8194]">Inventory &amp; room distribution</p>
              </div>
              <span className="px-2.5 py-1 rounded-full border border-[#ECEEF5] dark:border-[#242836] text-[11px] text-[#5C6375]">
                Today
              </span>
            </div>

            <div className="flex items-center gap-4 my-4">
              <svg viewBox="0 0 120 120" className="w-28 h-28 shrink-0">
                <circle cx="60" cy="60" r="50" fill="none" stroke="#ECEEF5" strokeWidth="8" />
                <circle
                  cx="60"
                  cy="60"
                  r="50"
                  fill="none"
                  stroke="#434CE6"
                  strokeWidth="8"
                  strokeDasharray="220 314"
                  strokeLinecap="round"
                  transform="rotate(-90 60 60)"
                />
                <circle cx="60" cy="60" r="38" fill="none" stroke="#ECEEF5" strokeWidth="8" />
                <circle
                  cx="60"
                  cy="60"
                  r="38"
                  fill="none"
                  stroke="#5C65FA"
                  strokeWidth="8"
                  strokeDasharray="150 240"
                  strokeLinecap="round"
                  transform="rotate(-90 60 60)"
                />
                <circle cx="60" cy="60" r="26" fill="none" stroke="#ECEEF5" strokeWidth="8" />
                <circle
                  cx="60"
                  cy="60"
                  r="26"
                  fill="none"
                  stroke="#EF4444"
                  strokeWidth="8"
                  strokeDasharray="75 164"
                  strokeLinecap="round"
                  transform="rotate(-90 60 60)"
                />
              </svg>
              <div>
                <div className="text-2xl font-bold text-[#151822] dark:text-white">{rooms.length}</div>
                <div className="text-xs text-[#7A8194]">Total Rooms</div>
                <span className="inline-block mt-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#DCFCE7] text-[#15803D]">
                  +5.3% ADR
                </span>
              </div>
            </div>

            <div className="space-y-2.5 pt-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[#5C6375] dark:text-[#A3AAB8]">Standard &amp; Deluxe</span>
                <span className="font-semibold">10 rooms</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#5C6375] dark:text-[#A3AAB8]">Heritage &amp; Villas</span>
                <span className="font-semibold">10 rooms</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#5C6375] dark:text-[#A3AAB8]">Restaurant Tables</span>
                <span className="font-semibold">8 tables</span>
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-white dark:bg-[#161922] border border-[#ECEEF5] dark:border-[#242836] p-6 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-bold text-[#151822] dark:text-white">Branch &amp; Channel Mix</h2>
                <p className="text-xs text-[#7A8194]">Active properties in India</p>
              </div>
              <span className="px-2.5 py-1 rounded-full border border-[#ECEEF5] dark:border-[#242836] text-[11px] text-[#5C6375]">
                Live
              </span>
            </div>

            <div className="space-y-3">
              {branches.map((b, idx) => (
                <div key={b.id} className="space-y-1">
                  <div className="flex justify-between text-xs font-medium">
                    <span>{b.name}</span>
                    <span className="text-[#7A8194] font-mono">{b.code}</span>
                  </div>
                  <div className="h-2 rounded-full bg-[#ECEEF5] dark:bg-[#242836] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#4F58F8] to-[#3942E2]"
                      style={{ width: idx === 0 ? '78%' : '46%' }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
