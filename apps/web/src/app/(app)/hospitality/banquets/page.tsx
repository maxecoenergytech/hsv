import { revalidatePath } from 'next/cache';
import { auth } from '@/auth';
import { prisma } from '@aranya/db';

function formatINR(paise: number) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(paise / 100);
}

async function bookBanquetAction(formData: FormData) {
  'use server';
  const session = await auth();
  const user = session?.user as any;

  const payload = {
    hall: String(formData.get('hall')),
    eventName: String(formData.get('eventName')),
    eventDate: String(formData.get('eventDate')),
    pax: Number(formData.get('pax') || 50),
    packagePaise: Math.round(Number(formData.get('packageRupees') || 0) * 100),
  };

  await prisma.outboxEvent.create({
    data: {
      branchId: user.branchId,
      eventType: 'banquet.booked',
      payload: JSON.stringify(payload),
      status: 'PROCESSED',
    },
  });

  revalidatePath('/hospitality/banquets');
}

export default async function BanquetsPage() {
  const session = await auth();
  const user = session?.user as any;

  const events = await prisma.outboxEvent.findMany({
    where: { branchId: user.branchId, eventType: 'banquet.booked' },
    orderBy: { createdAt: 'desc' },
  });

  const today = new Date().toISOString().slice(0, 10);

  return (
    <div className="space-y-6 max-w-6xl">
      <div>
        <h1 className="font-serif text-3xl font-bold tracking-tight">Banquet &amp; Conference</h1>
        <p className="text-sm text-[#6B726E] mt-1">Manage hall bookings, corporate conferences, and event packages.</p>
      </div>

      <form
        action={bookBanquetAction}
        className="rounded-xl border border-[#E5E0D8] dark:border-[#262D29] bg-white dark:bg-[#181D1A] p-5 grid grid-cols-1 md:grid-cols-6 gap-3 items-end"
      >
        <div>
          <label className="block text-xs font-semibold text-[#6B726E] mb-1">Hall</label>
          <select name="hall" className="w-full px-3 py-2 rounded-lg border border-[#E5E0D8] text-sm bg-transparent">
            <option value="Darbar Ballroom (200 pax)">Darbar Ballroom</option>
            <option value="Kaveri Boardroom (30 pax)">Kaveri Boardroom</option>
            <option value="Courtyard Lawn (350 pax)">Courtyard Lawn</option>
          </select>
        </div>
        <div className="md:col-span-2">
          <label className="block text-xs font-semibold text-[#6B726E] mb-1">Event Name</label>
          <input name="eventName" required placeholder="e.g., Annual Tech Summit" className="w-full px-3 py-2 rounded-lg border border-[#E5E0D8] text-sm bg-transparent" />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#6B726E] mb-1">Date</label>
          <input type="date" name="eventDate" defaultValue={today} className="w-full px-3 py-2 rounded-lg border border-[#E5E0D8] text-sm bg-transparent" />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#6B726E] mb-1">Package (₹)</label>
          <input type="number" name="packageRupees" defaultValue={75000} className="w-full px-3 py-2 rounded-lg border border-[#E5E0D8] text-sm bg-transparent" />
        </div>
        <button type="submit" className="px-4 py-2 rounded-lg bg-[#1B4332] text-white text-sm font-semibold cursor-pointer">
          Book Hall
        </button>
      </form>

      <div className="rounded-xl border border-[#E5E0D8] dark:border-[#262D29] bg-white dark:bg-[#181D1A] p-6">
        {events.length === 0 ? (
          <p className="text-sm text-[#6B726E]">No banquet or conference bookings yet.</p>
        ) : (
          <div className="space-y-2 text-sm">
            {events.map((ev) => {
              const p = JSON.parse(ev.payload) as {
                hall: string;
                eventName: string;
                eventDate: string;
                packagePaise: number;
              };
              return (
                <div key={ev.id} className="flex justify-between py-2.5 border-b border-[#E5E0D8]/60 last:border-none">
                  <div>
                    <strong>{p.eventName}</strong> · {p.hall} ({p.eventDate})
                  </div>
                  <span className="font-mono font-semibold">{formatINR(p.packagePaise)}</span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
