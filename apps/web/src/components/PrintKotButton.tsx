'use client';

import { Printer } from 'lucide-react';

export function PrintKotButton({
  orderNumber,
  type,
  tableName,
  items,
}: {
  orderNumber: string;
  type: string;
  tableName?: string;
  items: { name: string; quantity: number }[];
}) {
  function handlePrint() {
    const win = window.open('', '_blank', 'width=360,height=520');
    if (!win) return;
    win.document.write(`
      <html><head><title>${orderNumber}</title>
      <style>body{font-family:monospace;padding:16px;font-size:13px;}h2{margin:0 0 8px;}hr{border:none;border-top:1px dashed #333;margin:8px 0;}</style>
      </head><body>
      <h2>ARANYA KITCHEN KOT</h2>
      <div><strong>${orderNumber}</strong> · ${type} ${tableName ? `(${tableName})` : ''}</div>
      <div>${new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}</div>
      <hr/>
      ${items.map((i) => `<div>${i.quantity}x ${i.name}</div>`).join('')}
      <hr/>
      <script>window.print();</script>
      </body></html>
    `);
    win.document.close();
  }

  return (
    <button
      type="button"
      onClick={handlePrint}
      className="px-2.5 py-1 rounded border border-[#E5E0D8] text-xs font-medium inline-flex items-center gap-1 hover:bg-stone-100 cursor-pointer"
    >
      <Printer className="w-3 h-3" />
      KOT
    </button>
  );
}
