export type PendingAction = {
  transaction_id: string;
  entity_type: string;
  entity_id: string;
  version: number;
  payload: Record<string, unknown>;
  retry_count: number;
  status: 'PENDING' | 'ACKED';
  created_at: string;
};

const DB_NAME = 'aranya_offline_db';
const STORE_PENDING = 'pending_actions';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_PENDING)) {
        db.createObjectStore(STORE_PENDING, { keyPath: 'transaction_id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function enqueueOfflineAction(params: {
  entity_type: string;
  entity_id: string;
  version?: number;
  payload: Record<string, unknown>;
}): Promise<PendingAction> {
  const db = await openDb();
  const action: PendingAction = {
    transaction_id: crypto.randomUUID(),
    entity_type: params.entity_type,
    entity_id: params.entity_id,
    version: params.version ?? 1,
    payload: params.payload,
    retry_count: 0,
    status: 'PENDING',
    created_at: new Date().toISOString(),
  };
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_PENDING, 'readwrite');
    tx.objectStore(STORE_PENDING).put(action);
    tx.oncomplete = () => resolve(action);
    tx.onerror = () => reject(tx.error);
  });
}

export async function listPendingActions(): Promise<PendingAction[]> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_PENDING, 'readonly');
    const req = tx.objectStore(STORE_PENDING).getAll();
    req.onsuccess = () => {
      const all = (req.result as PendingAction[]).filter((a) => a.status === 'PENDING');
      resolve(all);
    };
    req.onerror = () => reject(req.error);
  });
}

export async function flushPendingActions(): Promise<{ acked: number; remaining: number }> {
  const pending = await listPendingActions();
  if (pending.length === 0) return { acked: 0, remaining: 0 };

  const res = await fetch('/api/sync/push', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(
      pending.map((p) => ({
        transaction_id: p.transaction_id,
        entity_type: p.entity_type,
        entity_id: p.entity_id,
        version: p.version,
        payload: p.payload,
      }))
    ),
  });

  if (!res.ok) {
    throw new Error('Sync push failed');
  }

  const data = (await res.json()) as { acks: { transaction_id: string; ack: boolean }[] };
  const ackedIds = new Set(data.acks.filter((a) => a.ack).map((a) => a.transaction_id));

  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_PENDING, 'readwrite');
    const store = tx.objectStore(STORE_PENDING);
    for (const p of pending) {
      if (ackedIds.has(p.transaction_id)) {
        store.delete(p.transaction_id);
      } else {
        store.put({ ...p, retry_count: p.retry_count + 1 });
      }
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });

  const remaining = (await listPendingActions()).length;
  return { acked: ackedIds.size, remaining };
}
