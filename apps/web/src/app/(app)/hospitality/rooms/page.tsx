import { revalidatePath } from 'next/cache';
import { auth } from '@/auth';
import { prisma, type RoomStatus } from '@aranya/db';
import { hasPermission, logAudit, requirePermission } from '@aranya/core';

function formatINR(paise: number) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(paise / 100);
}

async function addRoomAction(formData: FormData) {
  'use server';
  const session = await auth();
  const user = session?.user as any;
  requirePermission(user.role, 'hospitality', 'create');

  const number = String(formData.get('number')).trim();
  const floor = Math.max(1, Number(formData.get('floor') || 1));
  const roomTypeId = String(formData.get('roomTypeId'));

  const created = await prisma.room.create({
    data: { branchId: user.branchId, number, floor, roomTypeId, status: 'AVAILABLE' },
  });

  await logAudit({
    branchId: user.branchId,
    userId: user.id,
    module: 'hospitality',
    action: 'CREATE_ROOM',
    entity: 'Room',
    entityId: created.id,
    details: { number, floor },
  });

  revalidatePath('/hospitality/rooms');
}

async function updateRoomAction(formData: FormData) {
  'use server';
  const session = await auth();
  const user = session?.user as any;
  requirePermission(user.role, 'hospitality', 'update');

  const roomId = String(formData.get('roomId'));
  const status = String(formData.get('status')) as RoomStatus;
  const roomTypeId = String(formData.get('roomTypeId') || '') || undefined;

  await prisma.room.update({
    where: { id: roomId },
    data: { status, ...(roomTypeId ? { roomTypeId } : {}) },
  });

  revalidatePath('/hospitality/rooms');
}

async function deleteRoomAction(formData: FormData) {
  'use server';
  const session = await auth();
  const user = session?.user as any;
  requirePermission(user.role, 'hospitality', 'delete');

  const roomId = String(formData.get('roomId'));
  await prisma.room.delete({ where: { id: roomId } });

  await logAudit({
    branchId: user.branchId,
    userId: user.id,
    module: 'hospitality',
    action: 'DELETE_ROOM',
    entity: 'Room',
    entityId: roomId,
  });

  revalidatePath('/hospitality/rooms');
}

async function updateRoomTypeRate(formData: FormData) {
  'use server';
  const session = await auth();
  const user = session?.user as any;
  requirePermission(user.role, 'hospitality', 'update');

  const roomTypeId = String(formData.get('roomTypeId'));
  const baseRate = Math.round(Number(formData.get('baseRateRupees')) * 100);
  const weekendRate = Math.round(Number(formData.get('weekendRateRupees')) * 100);
  const capacity = Math.max(1, Number(formData.get('capacity') || 2));

  await prisma.roomType.update({
    where: { id: roomTypeId },
    data: { baseRate, weekendRate, capacity },
  });
  revalidatePath('/hospitality/rooms');
}

export default async function RoomsPage() {
  const session = await auth();
  const user = session?.user as any;
  const canDelete = hasPermission(user.role, 'hospitality', 'delete');
  const canCreate = hasPermission(user.role, 'hospitality', 'create');

  const [rooms, roomTypes] = await Promise.all([
    prisma.room.findMany({
      where: { branchId: user.branchId },
      include: { roomType: true, _count: { select: { reservations: true } } },
      orderBy: { number: 'asc' },
    }),
    prisma.roomType.findMany({ where: { companyId: user.companyId }, orderBy: { baseRate: 'asc' } }),
  ]);

  return (
    <div className="space-y-6 max-w-6xl">
      <div>
        <h1 className="font-serif text-3xl font-bold tracking-tight">Rooms &amp; Tariff Rates</h1>
        <p className="text-sm text-[#6B726E] mt-1">
          Add, edit, or delete rooms, update category rates, and manage live room status.
        </p>
      </div>

      {canCreate && (
        <form
          action={addRoomAction}
          className="rounded-xl border border-[#E5E0D8] dark:border-[#262D29] bg-white dark:bg-[#181D1A] p-5 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
        >
          <div>
            <label className="block text-xs font-semibold text-[#6B726E] mb-1">Room Number</label>
            <input name="number" required placeholder="e.g. 501" className="w-full px-3 py-2 rounded-lg border border-[#E5E0D8] text-sm bg-transparent" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#6B726E] mb-1">Floor</label>
            <input name="floor" type="number" defaultValue={1} min={1} className="w-full px-3 py-2 rounded-lg border border-[#E5E0D8] text-sm bg-transparent" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#6B726E] mb-1">Room Type</label>
            <select name="roomTypeId" className="w-full px-3 py-2 rounded-lg border border-[#E5E0D8] text-sm bg-transparent">
              {roomTypes.map((rt) => (
                <option key={rt.id} value={rt.id}>
                  {rt.name}
                </option>
              ))}
            </select>
          </div>
          <button type="submit" className="px-4 py-2 rounded-lg bg-[#1B4332] text-white text-sm font-semibold cursor-pointer">
            Add Room
          </button>
        </form>
      )}

      <div className="rounded-xl border border-[#E5E0D8] dark:border-[#262D29] bg-white dark:bg-[#181D1A] p-5 space-y-3">
        <h2 className="font-serif text-base font-bold">Edit Room Types &amp; Tariff Rates (₹)</h2>
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
          {roomTypes.map((rt) => (
            <form
              key={rt.id}
              action={updateRoomTypeRate}
              className="p-3 rounded-lg border border-[#E5E0D8]/80 flex flex-wrap items-center justify-between gap-2 text-xs"
            >
              <input type="hidden" name="roomTypeId" value={rt.id} />
              <span className="font-bold text-sm min-w-28">{rt.name}</span>
              <div className="flex flex-wrap items-center gap-1.5">
                <label className="text-[#6B726E]">Base</label>
                <input
                  type="number"
                  name="baseRateRupees"
                  defaultValue={rt.baseRate / 100}
                  className="w-20 px-2 py-1 rounded border border-[#E5E0D8] bg-transparent font-mono"
                />
                <label className="text-[#6B726E]">Wknd</label>
                <input
                  type="number"
                  name="weekendRateRupees"
                  defaultValue={rt.weekendRate / 100}
                  className="w-20 px-2 py-1 rounded border border-[#E5E0D8] bg-transparent font-mono"
                />
                <input
                  type="number"
                  name="capacity"
                  defaultValue={rt.capacity}
                  min={1}
                  title="Capacity"
                  className="w-12 px-1.5 py-1 rounded border border-[#E5E0D8] bg-transparent font-mono"
                />
                <button type="submit" className="px-2.5 py-1 rounded bg-[#1B4332] text-white font-semibold cursor-pointer">
                  Save
                </button>
              </div>
            </form>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
        {rooms.map((room) => (
          <div
            key={room.id}
            className="rounded-xl border border-[#E5E0D8] dark:border-[#262D29] bg-white dark:bg-[#181D1A] p-4 shadow-sm flex flex-col justify-between gap-3"
          >
            <div className="flex items-start justify-between">
              <div>
                <div className="font-serif text-xl font-bold">Room {room.number}</div>
                <div className="text-xs text-[#6B726E]">
                  Floor {room.floor} · {room.roomType.name}
                </div>
              </div>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#1B4332]/10 text-[#1B4332] dark:bg-emerald-900/40 dark:text-emerald-300">
                {room.status}
              </span>
            </div>

            <div className="space-y-2 pt-2 border-t border-[#E5E0D8]/60">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span>{formatINR(room.roomType.baseRate)}/night</span>
                {canDelete && room._count.reservations === 0 && (
                  <form action={deleteRoomAction}>
                    <input type="hidden" name="roomId" value={room.id} />
                    <button
                      type="submit"
                      className="text-rose-600 hover:underline text-xs font-semibold cursor-pointer"
                    >
                      Delete
                    </button>
                  </form>
                )}
              </div>

              <form action={updateRoomAction} className="flex flex-wrap items-center gap-1">
                <input type="hidden" name="roomId" value={room.id} />
                <select
                  name="roomTypeId"
                  defaultValue={room.roomTypeId}
                  className="text-xs border border-[#E5E0D8] rounded px-1.5 py-1 bg-transparent flex-1 min-w-0"
                >
                  {roomTypes.map((rt) => (
                    <option key={rt.id} value={rt.id}>
                      {rt.name}
                    </option>
                  ))}
                </select>
                <select
                  name="status"
                  defaultValue={room.status}
                  className="text-xs border border-[#E5E0D8] rounded px-1.5 py-1 bg-transparent"
                >
                  <option value="AVAILABLE">AVAILABLE</option>
                  <option value="OCCUPIED">OCCUPIED</option>
                  <option value="DIRTY">DIRTY</option>
                  <option value="CLEANING">CLEANING</option>
                  <option value="OUT_OF_ORDER">OUT_OF_ORDER</option>
                </select>
                <button type="submit" className="text-xs px-2 py-1 rounded bg-[#1B4332] text-white cursor-pointer">
                  Save
                </button>
              </form>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
