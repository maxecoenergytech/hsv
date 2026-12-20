import { revalidatePath } from 'next/cache';
import { auth } from '@/auth';
import { prisma } from '@aranya/db';
import { emitOutboxEvent } from '@aranya/events';

async function closeShiftAction(formData: FormData) {
  'use server';
  const session = await auth();
  const user = session?.user as any;

  const shiftDate = new Date().toISOString().slice(0, 10);
  const hoursWorked = Number(formData.get('hoursWorked') || 8);

  await emitOutboxEvent(user.branchId, 'employee.shift.closed', {
    branchId: user.branchId,
    userId: user.id,
    shiftDate,
    hoursWorked,
  });

  revalidatePath('/hr');
}

export default async function HrPage() {
  const session = await auth();
  const user = session?.user as any;

  const shifts = await prisma.outboxEvent.findMany({
    where: { branchId: user.branchId, eventType: 'employee.shift.closed' },
    take: 10,
    orderBy: { createdAt: 'desc' },
  });

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-serif text-3xl font-bold tracking-tight">HR &amp; Shift Attendance</h1>
          <p className="text-sm text-[#6B726E] mt-1">Record staff shifts and emit `employee.shift.closed` events.</p>
        </div>
        <form action={closeShiftAction} className="flex items-center gap-2">
          <input type="number" name="hoursWorked" defaultValue={8} step="0.5" className="w-20 px-3 py-2 rounded-lg border border-[#E5E0D8] text-sm bg-transparent" />
          <button type="submit" className="px-4 py-2 rounded-lg bg-[#1B4332] text-white text-sm font-semibold cursor-pointer">
            Close My Shift
          </button>
        </form>
      </div>

      <div className="rounded-xl border border-[#E5E0D8] dark:border-[#262D29] bg-white dark:bg-[#181D1A] p-6">
        {shifts.length === 0 ? (
          <p className="text-sm text-[#6B726E]">No shifts logged yet.</p>
        ) : (
          <div className="space-y-2 text-sm">
            {shifts.map((s) => {
              const data = JSON.parse(s.payload) as { shiftDate: string; hoursWorked: number };
              return (
                <div key={s.id} className="flex justify-between py-2 border-b border-[#E5E0D8]/60 last:border-none">
                  <span>Date: {data.shiftDate}</span>
                  <span className="font-semibold">{data.hoursWorked} hrs</span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
