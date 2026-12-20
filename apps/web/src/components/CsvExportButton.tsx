'use client';

import { Download } from 'lucide-react';

export function CsvExportButton({ rows }: { rows: { label: string; count: number; totalRupees: string }[] }) {
  function handleDownload() {
    const header = 'Category,Orders,Total (INR)\n';
    const body = rows.map((r) => `"${r.label}",${r.count},${r.totalRupees}`).join('\n');
    const blob = new Blob([header + body], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `aranya-daily-collection-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <button
      type="button"
      onClick={handleDownload}
      className="px-3.5 py-2 rounded-lg border border-[#ECEEF5] bg-white hover:bg-stone-50 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
    >
      <Download className="w-3.5 h-3.5" />
      Export CSV
    </button>
  );
}
