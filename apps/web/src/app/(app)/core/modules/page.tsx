import { revalidatePath } from 'next/cache';
import { auth } from '@/auth';
import { prisma } from '@aranya/db';
import { MODULE_REGISTRY, logAudit, requirePermission } from '@aranya/core';

async function toggleModule(formData: FormData) {
  'use server';
  const session = await auth();
  const user = session?.user as any;
  requirePermission(user.role, 'core', 'update');

  const moduleKey = String(formData.get('moduleKey'));
  const nextEnabled = formData.get('enabled') === 'true';

  await prisma.moduleToggle.upsert({
    where: { companyId_moduleKey: { companyId: user.companyId, moduleKey } },
    update: { enabled: nextEnabled },
    create: { companyId: user.companyId, moduleKey, enabled: nextEnabled },
  });

  await logAudit({
    branchId: user.branchId,
    userId: user.id,
    module: 'core',
    action: 'TOGGLE_MODULE',
    entity: 'ModuleToggle',
    entityId: moduleKey,
    details: { enabled: nextEnabled },
  });

  revalidatePath('/core/modules');
  revalidatePath('/');
}

export default async function ModuleRegistryPage() {
  const session = await auth();
  const user = session?.user as any;
  const toggles = await prisma.moduleToggle.findMany({ where: { companyId: user.companyId } });
  const enabledMap = new Map(toggles.map((t) => [t.moduleKey, t.enabled]));

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="font-serif text-3xl font-bold tracking-tight">Module Registry</h1>
        <p className="text-sm text-[#6B726E] mt-1">Enable or disable ERP modules for your company.</p>
      </div>

      <div className="space-y-3">
        {MODULE_REGISTRY.map((mod) => {
          const enabled = enabledMap.get(mod.key) ?? false;
          return (
            <form
              key={mod.key}
              action={toggleModule}
              className="rounded-xl border border-[#E5E0D8] dark:border-[#262D29] bg-white dark:bg-[#181D1A] p-5 flex items-center justify-between gap-4"
            >
              <input type="hidden" name="moduleKey" value={mod.key} />
              <input type="hidden" name="enabled" value={String(!enabled)} />
              <div>
                <div className="font-semibold text-base">{mod.name}</div>
                <div className="text-xs text-[#6B726E] mt-0.5">{mod.description}</div>
              </div>
              <button
                type="submit"
                className={`px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer transition ${
                  enabled
                    ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                    : 'bg-stone-200 text-stone-700 hover:bg-stone-300'
                }`}
              >
                {enabled ? 'Enabled (Click to Disable)' : 'Disabled (Click to Enable)'}
              </button>
            </form>
          );
        })}
      </div>
    </div>
  );
}
