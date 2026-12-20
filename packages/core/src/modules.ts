import { prisma } from '@aranya/db';
import type { ModuleKey } from './rbac';

export const MODULE_REGISTRY: {
  key: Exclude<ModuleKey, 'core'>;
  name: string;
  description: string;
  group: 'Operations' | 'Finance & Supply' | 'People & Insights';
}[] = [
  {
    key: 'hospitality',
    name: 'Hospitality (PMS + POS)',
    description: 'Front office, tape chart, guest folio, GST invoicing, restaurant POS & KDS.',
    group: 'Operations',
  },
  {
    key: 'accounting',
    name: 'Accounting',
    description: 'Chart of accounts, double-entry GL, GST ledgers, trial balance & P&L.',
    group: 'Finance & Supply',
  },
  {
    key: 'inventory',
    name: 'Inventory',
    description: 'Warehouses, kitchen stores, stock ledger, transfers & reorder alerts.',
    group: 'Finance & Supply',
  },
  {
    key: 'purchasing',
    name: 'Purchasing',
    description: 'Suppliers, purchase orders, goods receipt & purchase invoices.',
    group: 'Finance & Supply',
  },
  {
    key: 'hr',
    name: 'HR (Light)',
    description: 'Employees, departments, attendance, shifts & payroll export.',
    group: 'People & Insights',
  },
  {
    key: 'crm',
    name: 'CRM (Light)',
    description: 'Guest & customer directory, loyalty points & feedback.',
    group: 'People & Insights',
  },
  {
    key: 'reports',
    name: 'Reports',
    description: 'Shared reporting engine with date filters, CSV & PDF export.',
    group: 'People & Insights',
  },
];

export async function getEnabledModules(companyId: string): Promise<Set<string>> {
  const rows = await prisma.moduleToggle.findMany({
    where: { companyId, enabled: true },
    select: { moduleKey: true },
  });
  return new Set(rows.map((r) => r.moduleKey));
}
