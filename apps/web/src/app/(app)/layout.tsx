import { redirect } from 'next/navigation';
import { auth } from '@/auth';
import { prisma } from '@aranya/db';
import { getEnabledModules } from '@aranya/core';
import { ErpShell } from '@/components/ErpShell';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session?.user) {
    redirect('/login');
  }

  const user = session.user as any;
  const [company, branch, enabledSet] = await Promise.all([
    prisma.company.findUnique({ where: { id: user.companyId }, select: { logoUrl: true } }),
    prisma.branch.findUnique({ where: { id: user.branchId } }),
    getEnabledModules(user.companyId),
  ]);

  return (
    <ErpShell
      user={{ name: user.name, email: user.email, role: user.role }}
      branchName={branch?.name ?? 'Default Branch'}
      logoUrl={company?.logoUrl}
      enabledModules={Array.from(enabledSet)}
    >
      {children}
    </ErpShell>
  );
}
