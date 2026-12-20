import { revalidatePath } from 'next/cache';
import { auth } from '@/auth';
import { prisma } from '@aranya/db';
import { logAudit, requirePermission } from '@aranya/core';
import { LogoUploader } from '@/components/LogoUploader';

async function updateLogoAction(formData: FormData) {
  'use server';
  const session = await auth();
  const user = session?.user as any;
  requirePermission(user.role, 'core', 'update');

  const logoUrl = String(formData.get('logoUrl') || '').trim() || null;
  await prisma.company.update({
    where: { id: user.companyId },
    data: { logoUrl },
  });

  revalidatePath('/core/master-data');
  revalidatePath('/');
}

async function updateCompanyAction(formData: FormData) {
  'use server';
  const session = await auth();
  const user = session?.user as any;
  requirePermission(user.role, 'core', 'update');

  const name = String(formData.get('name')).trim();
  const legalName = String(formData.get('legalName')).trim();
  const gstin = String(formData.get('gstin')).trim();
  const pan = String(formData.get('pan') || '').trim() || null;

  await prisma.company.update({
    where: { id: user.companyId },
    data: { name, legalName, gstin, pan },
  });

  await logAudit({
    branchId: user.branchId,
    userId: user.id,
    module: 'core',
    action: 'UPDATE_COMPANY',
    entity: 'Company',
    entityId: user.companyId,
    details: { name, gstin },
  });

  revalidatePath('/core/master-data');
  revalidatePath('/');
}

async function updateBranchAction(formData: FormData) {
  'use server';
  const session = await auth();
  const user = session?.user as any;
  requirePermission(user.role, 'core', 'update');

  const branchId = String(formData.get('branchId'));
  const name = String(formData.get('name')).trim();
  const address = String(formData.get('address')).trim();
  const phone = String(formData.get('phone') || '').trim() || null;
  const stateCode = String(formData.get('stateCode') || '29').trim();

  await prisma.branch.update({
    where: { id: branchId },
    data: { name, address, phone, stateCode },
  });

  await logAudit({
    branchId,
    userId: user.id,
    module: 'core',
    action: 'UPDATE_BRANCH',
    entity: 'Branch',
    entityId: branchId,
    details: { name, stateCode },
  });

  revalidatePath('/core/master-data');
}

async function updateTaxRuleAction(formData: FormData) {
  'use server';
  const session = await auth();
  const user = session?.user as any;
  requirePermission(user.role, 'core', 'update');

  const taxId = String(formData.get('taxId'));
  const rateBps = Math.round(Number(formData.get('ratePercent')) * 100);
  const hsnSac = String(formData.get('hsnSac') || '').trim() || null;

  await prisma.taxRule.update({
    where: { id: taxId },
    data: { rateBps, hsnSac },
  });

  revalidatePath('/core/master-data');
}

export default async function MasterDataPage() {
  const session = await auth();
  const user = session?.user as any;

  const [company, branch, taxRules, units, series] = await Promise.all([
    prisma.company.findUnique({ where: { id: user.companyId } }),
    prisma.branch.findUnique({ where: { id: user.branchId } }),
    prisma.taxRule.findMany({ where: { companyId: user.companyId } }),
    prisma.unit.findMany({ where: { companyId: user.companyId } }),
    prisma.documentSeries.findMany({ where: { branchId: user.branchId } }),
  ]);

  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h1 className="font-serif text-3xl font-bold tracking-tight">Property Details &amp; Master Data</h1>
        <p className="text-sm text-[#6B726E] mt-1">
          Edit hotel logo, name, address, GSTIN, tax rules, and view document numbering series.
        </p>
      </div>

      <LogoUploader currentLogo={company?.logoUrl} onSave={updateLogoAction} />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <form
          action={updateCompanyAction}
          className="rounded-xl border border-[#E5E0D8] dark:border-[#262D29] bg-white dark:bg-[#181D1A] p-6 space-y-3"
        >
          <h2 className="font-serif text-lg font-bold">Edit Hotel / Company Details</h2>
          <div>
            <label className="block text-xs font-semibold text-[#6B726E] mb-1">Hotel / Brand Name</label>
            <input name="name" defaultValue={company?.name} required className="w-full px-3 py-2 rounded-lg border border-[#E5E0D8] text-sm bg-transparent" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#6B726E] mb-1">Legal Entity Name</label>
            <input name="legalName" defaultValue={company?.legalName} required className="w-full px-3 py-2 rounded-lg border border-[#E5E0D8] text-sm bg-transparent" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#6B726E] mb-1">GSTIN</label>
              <input name="gstin" defaultValue={company?.gstin} required className="w-full px-3 py-2 rounded-lg border border-[#E5E0D8] text-sm bg-transparent font-mono" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#6B726E] mb-1">PAN</label>
              <input name="pan" defaultValue={company?.pan ?? ''} className="w-full px-3 py-2 rounded-lg border border-[#E5E0D8] text-sm bg-transparent font-mono" />
            </div>
          </div>
          <button type="submit" className="px-4 py-2 rounded-lg bg-[#1B4332] text-white text-xs font-semibold cursor-pointer">
            Save Hotel Details
          </button>
        </form>

        <form
          action={updateBranchAction}
          className="rounded-xl border border-[#E5E0D8] dark:border-[#262D29] bg-white dark:bg-[#181D1A] p-6 space-y-3"
        >
          <input type="hidden" name="branchId" value={branch?.id} />
          <h2 className="font-serif text-lg font-bold">Edit Active Branch ({branch?.code})</h2>
          <div>
            <label className="block text-xs font-semibold text-[#6B726E] mb-1">Branch Name</label>
            <input name="name" defaultValue={branch?.name} required className="w-full px-3 py-2 rounded-lg border border-[#E5E0D8] text-sm bg-transparent" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#6B726E] mb-1">Address</label>
            <input name="address" defaultValue={branch?.address} required className="w-full px-3 py-2 rounded-lg border border-[#E5E0D8] text-sm bg-transparent" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#6B726E] mb-1">Phone</label>
              <input name="phone" defaultValue={branch?.phone ?? ''} className="w-full px-3 py-2 rounded-lg border border-[#E5E0D8] text-sm bg-transparent" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#6B726E] mb-1">GST State Code</label>
              <input name="stateCode" defaultValue={branch?.stateCode ?? '29'} className="w-full px-3 py-2 rounded-lg border border-[#E5E0D8] text-sm bg-transparent font-mono" />
            </div>
          </div>
          <button type="submit" className="px-4 py-2 rounded-lg bg-[#1B4332] text-white text-xs font-semibold cursor-pointer">
            Save Branch Details
          </button>
        </form>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-xl border border-[#E5E0D8] dark:border-[#262D29] bg-white dark:bg-[#181D1A] p-6">
          <h2 className="font-serif text-lg font-bold mb-3">Edit GST Tax Rules</h2>
          <div className="space-y-2.5 text-sm">
            {taxRules.map((t) => (
              <form key={t.id} action={updateTaxRuleAction} className="flex items-center justify-between gap-2 py-1.5 border-b border-[#E5E0D8]/60 last:border-none">
                <input type="hidden" name="taxId" value={t.id} />
                <span className="truncate font-medium">{t.name}</span>
                <div className="flex items-center gap-1.5 shrink-0">
                  <input name="hsnSac" defaultValue={t.hsnSac ?? ''} placeholder="SAC" className="w-20 px-2 py-1 rounded border border-[#E5E0D8] text-xs font-mono bg-transparent" />
                  <input name="ratePercent" type="number" step="0.5" defaultValue={t.rateBps / 100} className="w-16 px-2 py-1 rounded border border-[#E5E0D8] text-xs font-mono bg-transparent" />
                  <button type="submit" className="px-2.5 py-1 rounded bg-[#1B4332] text-white text-xs font-semibold cursor-pointer">
                    Save
                  </button>
                </div>
              </form>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-[#E5E0D8] dark:border-[#262D29] bg-white dark:bg-[#181D1A] p-6">
          <h2 className="font-serif text-lg font-bold mb-3">Document Numbering Series</h2>
          <div className="space-y-2 text-sm">
            {series.map((s) => (
              <div key={s.id} className="flex justify-between py-2 border-b border-[#E5E0D8]/60 last:border-none">
                <span className="font-medium">{s.docType}</span>
                <span className="font-mono text-xs">
                  {s.prefix}
                  {s.nextSeq}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-[#E5E0D8] dark:border-[#262D29] bg-white dark:bg-[#181D1A] p-6">
        <h2 className="font-serif text-lg font-bold mb-3">Units of Measure</h2>
        <div className="flex flex-wrap gap-2">
          {units.map((u) => (
            <span
              key={u.id}
              className="px-3 py-1.5 rounded-lg border border-[#E5E0D8] dark:border-[#262D29] text-xs font-medium"
            >
              {u.name} ({u.code})
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
