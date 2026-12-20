import { prisma } from '@aranya/db';

export type JournalLineInput = {
  accountId: string;
  debit: number; // integer paise
  credit: number; // integer paise
};

export function validateBalancedLines(lines: JournalLineInput[]): { totalDebit: number; totalCredit: number } {
  if (lines.length < 2) {
    throw new Error('Journal entry must have at least 2 lines.');
  }
  let totalDebit = 0;
  let totalCredit = 0;
  for (const l of lines) {
    if (!Number.isInteger(l.debit) || !Number.isInteger(l.credit) || l.debit < 0 || l.credit < 0) {
      throw new Error('Debit and credit must be non-negative integer paise.');
    }
    totalDebit += l.debit;
    totalCredit += l.credit;
  }
  if (totalDebit === 0 || totalDebit !== totalCredit) {
    throw new Error(`Unbalanced journal entry: debit=${totalDebit}, credit=${totalCredit}`);
  }
  return { totalDebit, totalCredit };
}

export async function postJournalEntry(params: {
  branchId: string;
  entryNo: string;
  memo: string;
  source?: string;
  sourceId?: string;
  lines: JournalLineInput[];
}) {
  validateBalancedLines(params.lines);

  return prisma.journalEntry.create({
    data: {
      branchId: params.branchId,
      entryNo: params.entryNo,
      memo: params.memo,
      source: params.source,
      sourceId: params.sourceId,
      lines: {
        create: params.lines.map((l) => ({
          accountId: l.accountId,
          debit: l.debit,
          credit: l.credit,
        })),
      },
    },
    include: { lines: true },
  });
}

export async function getTrialBalance(branchId: string) {
  const accounts = await prisma.account.findMany({
    where: { branchId },
    include: { lines: true },
    orderBy: { code: 'asc' },
  });

  return accounts.map((acc) => {
    const debit = acc.lines.reduce((s, l) => s + l.debit, 0);
    const credit = acc.lines.reduce((s, l) => s + l.credit, 0);
    return {
      id: acc.id,
      code: acc.code,
      name: acc.name,
      type: acc.type,
      debit,
      credit,
      net: debit - credit,
    };
  });
}
