import { revalidatePath } from 'next/cache';
import { auth } from '@/auth';
import { prisma } from '@aranya/db';
import { requirePermission } from '@aranya/core';

async function addGuestAction(formData: FormData) {
  'use server';
  const session = await auth();
  const user = session?.user as any;
  requirePermission(user.role, 'crm', 'create');

  await prisma.party.create({
    data: {
      companyId: user.companyId,
      type: 'CUSTOMER',
      name: String(formData.get('name')).trim(),
      phone: String(formData.get('phone') || '').trim() || null,
      email: String(formData.get('email') || '').trim() || null,
      stateCode: String(formData.get('stateCode') || '29').trim(),
    },
  });
  revalidatePath('/crm');
  revalidatePath('/hospitality/reservations');
}

async function updateGuestAction(formData: FormData) {
  'use server';
  const session = await auth();
  const user = session?.user as any;
  requirePermission(user.role, 'crm', 'update');

  const id = String(formData.get('id'));
  await prisma.party.update({
    where: { id },
    data: {
      name: String(formData.get('name')).trim(),
      phone: String(formData.get('phone') || '').trim() || null,
      email: String(formData.get('email') || '').trim() || null,
      stateCode: String(formData.get('stateCode') || '29').trim(),
    },
  });
  revalidatePath('/crm');
}

async function deleteGuestAction(formData: FormData) {
  'use server';
  const session = await auth();
  const user = session?.user as any;
  requirePermission(user.role, 'crm', 'delete');

  const id = String(formData.get('id'));
  await prisma.party.delete({ where: { id } });
  revalidatePath('/crm');
  revalidatePath('/hospitality/reservations');
}

export default async function CrmPage() {
  const session = await auth();
  const user = session?.user as any;

  const guests = await prisma.party.findMany({
    where: { companyId: user.companyId, type: { in: ['CUSTOMER', 'BOTH'] } },
    orderBy: { createdAt: 'desc' },
  });

  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h1 className="font-serif text-3xl font-bold tracking-tight">CRM &amp; Guest Directory</h1>
        <p className="text-sm text-[#6B726E] mt-1">Add or edit guest profiles, phone numbers, emails, and GST state codes.</p>
      </div>

      <form
        action={addGuestAction}
        className="rounded-xl border border-[#E5E0D8] dark:border-[#262D29] bg-white dark:bg-[#181D1A] p-5 grid grid-cols-1 sm:grid-cols-5 gap-3 items-end"
      >
        <div>
          <label className="block text-xs font-semibold text-[#6B726E] mb-1">Guest Name</label>
          <input name="name" required placeholder="Full name" className="w-full px-3 py-2 rounded-lg border border-[#E5E0D8] text-sm bg-transparent" />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#6B726E] mb-1">Phone</label>
          <input name="phone" placeholder="+91 98..." className="w-full px-3 py-2 rounded-lg border border-[#E5E0D8] text-sm bg-transparent" />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#6B726E] mb-1">Email</label>
          <input name="email" type="email" placeholder="guest@example.in" className="w-full px-3 py-2 rounded-lg border border-[#E5E0D8] text-sm bg-transparent" />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#6B726E] mb-1">State Code</label>
          <input name="stateCode" defaultValue="29" className="w-full px-3 py-2 rounded-lg border border-[#E5E0D8] text-sm bg-transparent font-mono" />
        </div>
        <button type="submit" className="px-4 py-2 rounded-lg bg-[#1B4332] text-white text-sm font-semibold cursor-pointer">
          Add Guest
        </button>
      </form>

      <div className="rounded-xl border border-[#E5E0D8] dark:border-[#262D29] bg-white dark:bg-[#181D1A] p-6 space-y-3">
        <h2 className="font-serif text-lg font-bold">Edit or Delete Existing Guests</h2>
        {guests.map((g) => (
          <div key={g.id} className="flex flex-wrap items-center gap-2 py-2 border-b border-[#E5E0D8]/60 last:border-none text-sm">
            <form
              action={updateGuestAction}
              className="flex-1 grid grid-cols-1 sm:grid-cols-5 gap-2 items-center"
            >
              <input type="hidden" name="id" value={g.id} />
              <input name="name" defaultValue={g.name} required className="px-2.5 py-1.5 rounded border border-[#E5E0D8] bg-transparent" />
              <input name="phone" defaultValue={g.phone ?? ''} className="px-2.5 py-1.5 rounded border border-[#E5E0D8] bg-transparent" />
              <input name="email" defaultValue={g.email ?? ''} className="px-2.5 py-1.5 rounded border border-[#E5E0D8] bg-transparent" />
              <input name="stateCode" defaultValue={g.stateCode ?? '29'} className="px-2.5 py-1.5 rounded border border-[#E5E0D8] bg-transparent font-mono" />
              <button type="submit" className="px-3 py-1.5 rounded bg-[#1B4332] text-white text-xs font-semibold cursor-pointer">
                Update
              </button>
            </form>
            <form action={deleteGuestAction}>
              <input type="hidden" name="id" value={g.id} />
              <button type="submit" className="px-3 py-1.5 rounded border border-rose-200 text-rose-600 text-xs font-semibold hover:bg-rose-50 cursor-pointer">
                Delete
              </button>
            </form>
          </div>
        ))}
      </div>
    </div>
  );
}
