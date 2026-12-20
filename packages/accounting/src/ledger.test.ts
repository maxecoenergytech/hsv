import { describe, expect, it } from 'vitest';
import { validateBalancedLines } from './ledger';

describe('Double-Entry Accounting Invariant', () => {
  it('accepts balanced journal lines in integer paise', () => {
    const res = validateBalancedLines([
      { accountId: 'cash', debit: 112000, credit: 0 },
      { accountId: 'sales', debit: 0, credit: 100000 },
      { accountId: 'gst', debit: 0, credit: 12000 },
    ]);
    expect(res).toEqual({ totalDebit: 112000, totalCredit: 112000 });
  });

  it('rejects unbalanced journal entries', () => {
    expect(() =>
      validateBalancedLines([
        { accountId: 'cash', debit: 100000, credit: 0 },
        { accountId: 'sales', debit: 0, credit: 90000 },
      ])
    ).toThrow(/Unbalanced journal entry/);
  });

  it('rejects non-integer paise', () => {
    expect(() =>
      validateBalancedLines([
        { accountId: 'cash', debit: 100.5, credit: 0 },
        { accountId: 'sales', debit: 0, credit: 100.5 },
      ])
    ).toThrow(/non-negative integer paise/);
  });
});
