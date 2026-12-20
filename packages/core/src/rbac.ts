import type { Role } from '@aranya/db';

export type ModuleKey =
  | 'core'
  | 'hospitality'
  | 'accounting'
  | 'inventory'
  | 'purchasing'
  | 'hr'
  | 'crm'
  | 'reports';

export type Action = 'read' | 'create' | 'update' | 'delete' | 'approve';

const PERMISSIONS: Record<Role, Partial<Record<ModuleKey, Action[]>>> = {
  OWNER: {
    core: ['read', 'create', 'update', 'delete', 'approve'],
    hospitality: ['read', 'create', 'update', 'delete', 'approve'],
    accounting: ['read', 'create', 'update', 'delete', 'approve'],
    inventory: ['read', 'create', 'update', 'delete', 'approve'],
    purchasing: ['read', 'create', 'update', 'delete', 'approve'],
    hr: ['read', 'create', 'update', 'delete', 'approve'],
    crm: ['read', 'create', 'update', 'delete', 'approve'],
    reports: ['read'],
  },
  MANAGER: {
    core: ['read', 'update'],
    hospitality: ['read', 'create', 'update', 'delete', 'approve'],
    accounting: ['read', 'create', 'approve'],
    inventory: ['read', 'create', 'update'],
    purchasing: ['read', 'create', 'approve'],
    hr: ['read', 'create', 'update'],
    crm: ['read', 'create', 'update'],
    reports: ['read'],
  },
  FRONT_DESK: {
    hospitality: ['read', 'create', 'update'],
    crm: ['read', 'create', 'update'],
  },
  WAITER: {
    hospitality: ['read', 'create', 'update'],
  },
  KITCHEN: {
    hospitality: ['read', 'update'],
    inventory: ['read'],
  },
  HOUSEKEEPING: {
    hospitality: ['read', 'update'],
  },
  ACCOUNTANT: {
    accounting: ['read', 'create', 'update', 'approve'],
    purchasing: ['read'],
    reports: ['read'],
  },
};

export function hasPermission(role: Role, module: ModuleKey, action: Action): boolean {
  const allowed = PERMISSIONS[role]?.[module] ?? [];
  return allowed.includes(action);
}

export function requirePermission(role: Role, module: ModuleKey, action: Action): void {
  if (!hasPermission(role, module, action)) {
    throw new Error(`Forbidden: role ${role} cannot ${action} on ${module}`);
  }
}
