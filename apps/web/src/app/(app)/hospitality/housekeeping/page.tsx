import { revalidatePath } from 'next/cache';
import { auth } from '@/auth';
import { prisma } from '@aranya/db';
import { requirePermission } from '@aranya/core';

async function markCleanAction(formData: FormData) {
  'use server';
  const session = await auth();
  const user = session?.user as any;
  requirePermission(user.role, 'hospitality', 'update');

  const roomId = String(formData.get('roomId'));
  await prisma.room.update({ where: { id: roomId }, data: { status: 'AVAILABLE' } });
  revalidatePath('/hospitality/housekeeping');
  revalidatePath('/hospitality/rooms');
}

export default async function HousekeepingPage() {
  const session = await auth();
  const user = session?.user as any;

  const dirtyRooms = await prisma.room.findMany({
    where: { branchId: user.branchId, status: { in: ['DIRTY', 'CLEANING'] } },
    include: { roomType: true },
    orderBy: { number: 'asc' },
  });

  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h1 className="font-serif text-3xl font-bold tracking-tight">Housekeeping Board</h1>
        <p className="text-sm text-[#6B726E] mt-1">Rooms awaiting cleaning and inspection.</p>
      </div>

      {dirtyRooms.length === 0 ? (
        <div className="rounded-xl border border-[#E5E0D8] bg-white dark:bg-[#181D1A] p-8 text-center text-sm text-[#6B726E]">
          All rooms are clean and ready for guests.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          {dirtyRooms.map((r) => (
            <div
              key={r.id}
              className="rounded-xl border border-[#E5E0D8] dark:border-[#262D29] bg-white dark:bg-[#181D1A] p-5 flex items-center justify-between"
            >
              <div>
                <div className="font-serif text-lg font-bold">Room {r.number}</div>
                <div className="text-xs text-[#6B726E]">
                  {r.roomType.name} · {r.status}
                </div>
              </div>
              <form action={markCleanAction}>
                <input type="hidden" name="roomId" value={r.id} />
                <button type="submit" className="px-3 py-1.5 rounded-lg bg-[#1B4332] text-white text-xs font-semibold cursor-pointer">
                  Mark Clean
                </button>
              </form>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
