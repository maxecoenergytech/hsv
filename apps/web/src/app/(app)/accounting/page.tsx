import { auth } from '@/auth';
import { getTrialBalance } from '@aranya/accounting';
import { prisma } from '@aranya/db';

function formatINR(paise: number) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(paise / 100);
}

export default async function AccountingPage() {
  const session = await auth();
  const user = session?.user as any;

  const [trialBalance, journals] = await Promise.all([
    getTrialBalance(user.branchId),
    prisma.journalEntry.findMany({
      where: { branchId: user.branchId },
      take: 10,
      orderBy: { createdAt: 'desc' },
      include: { lines: { include: { account: true } } },
    }),
  ]);

  return (
    <div className="space-y-6 max-w-6xl">
      <div>
        <h1 className="font-serif text-3xl font-bold tracking-tight">Accounting &amp; General Ledger</h1>
        <p className="text-sm text-[#6B726E] mt-1">
          Double-entry Chart of Accounts, Trial Balance, and automated Outbox postings.
        </p>
      </div>

      <div className="rounded-xl border border-[#E5E0D8] dark:border-[#262D29] bg-white dark:bg-[#181D1A] p-6">
        <h2 className="font-serif text-lg font-bold mb-4">Trial Balance</h2>
        {trialBalance.length === 0 ? (
          <p className="text-sm text-[#6B726E]">No accounts configured for this branch yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#E5E0D8] text-left text-xs uppercase text-[#6B726E]">
                  <th className="py-2 pr-4">Code</th>
                  <th className="py-2 pr-4">Account</th>
                  <th className="py-2 pr-4">Type</th>
                  <th className="py-2 pr-4 text-right">Debit</th>
                  <th className="py-2 text-right">Credit</th>
                </tr>
              </thead>
              <tbody>
                {trialBalance.map((acc) => (
                  <tr key={acc.id} className="border-b border-[#E5E0D8]/60 last:border-none">
                    <td className="py-2.5 pr-4 font-mono text-xs">{acc.code}</td>
                    <td className="py-2.5 pr-4 font-medium">{acc.name}</td>
                    <td className="py-2.5 pr-4 text-xs text-[#6B726E]">{acc.type}</td>
                    <td className="py-2.5 pr-4 text-right font-mono">{formatINR(acc.debit)}</td>
                    <td className="py-2.5 text-right font-mono">{formatINR(acc.credit)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="rounded-xl border border-[#E5E0D8] dark:border-[#262D29] bg-white dark:bg-[#181D1A] p-6">
        <h2 className="font-serif text-lg font-bold mb-4">Recent Journal Vouchers</h2>
        {journals.length === 0 ? (
          <p className="text-sm text-[#6B726E]">No journal entries posted yet.</p>
        ) : (
          <div className="space-y-3">
            {journals.map((j) => (
              <div key={j.id} className="p-3 rounded-lg border border-[#E5E0D8]/70 text-sm">
                <div className="flex justify-between font-semibold">
                  <span>
                    {j.entryNo} — {j.memo}
                  </span>
                  <span className="text-xs text-[#6B726E]">{j.source ?? 'MANUAL'}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
