'use client';

import { Printer } from 'lucide-react';

export function PrintGstInvoiceButton({
  invoiceNumber,
  bookingCode,
  roomNumber,
  items,
  subtotalPaise,
  gstPaise,
  grandTotalPaise,
}: {
  invoiceNumber: string;
  bookingCode: string;
  roomNumber: string;
  items: { description: string; amount: number; gstAmount: number }[];
  subtotalPaise: number;
  gstPaise: number;
  grandTotalPaise: number;
}) {
  const fmt = (p: number) =>
    new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(p / 100);

  function handlePrint() {
    const win = window.open('', '_blank', 'width=720,height=840');
    if (!win) return;
    const cgst = Math.round(gstPaise / 2);
    const sgst = gstPaise - cgst;
    win.document.write(`
      <html><head><title>${invoiceNumber}</title>
      <style>
        body{font-family:system-ui,sans-serif;padding:32px;color:#151822;font-size:13px;}
        h1{margin:0;font-size:20px;}
        .muted{color:#6B726E;font-size:12px;}
        table{width:100%;border-collapse:collapse;margin:20px 0;}
        th,td{border-bottom:1px solid #E5E0D8;padding:8px 4px;text-align:left;}
        th:last-child,td:last-child{text-align:right;}
        .totals{width:280px;margin-left:auto;space-y:4px;}
        .row{display:flex;justify-content:space-between;padding:4px 0;}
        .grand{font-weight:700;font-size:15px;border-top:2px solid #151822;padding-top:8px;margin-top:4px;}
      </style></head><body>
      <h1>Hotel Serenity Villa — Tax Invoice</h1>
      <div class="muted">GSTIN: 29AABCA1234D1Z5 · SAC: 996311 / 996331 · Bengaluru, Karnataka</div>
      <hr style="margin:16px 0;border:none;border-top:1px solid #E5E0D8;"/>
      <div><strong>Invoice #:</strong> ${invoiceNumber} &nbsp;|&nbsp; <strong>Booking:</strong> ${bookingCode} &nbsp;|&nbsp; <strong>Room:</strong> ${roomNumber}</div>
      <div class="muted">Issued: ${new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}</div>
      <table>
        <thead><tr><th>Description</th><th>Taxable</th><th>GST</th><th>Total</th></tr></thead>
        <tbody>
          ${items
            .map(
              (i) =>
                `<tr><td>${i.description}</td><td>${fmt(i.amount)}</td><td>${fmt(i.gstAmount)}</td><td>${fmt(
                  i.amount + i.gstAmount
                )}</td></tr>`
            )
            .join('')}
        </tbody>
      </table>
      <div class="totals">
        <div class="row"><span>Taxable Subtotal</span><span>${fmt(subtotalPaise)}</span></div>
        <div class="row"><span>CGST</span><span>${fmt(cgst)}</span></div>
        <div class="row"><span>SGST</span><span>${fmt(sgst)}</span></div>
        <div class="row grand"><span>Grand Total (INR)</span><span>${fmt(grandTotalPaise)}</span></div>
      </div>
      <script>window.print();</script>
      </body></html>
    `);
    win.document.close();
  }

  return (
    <button
      type="button"
      onClick={handlePrint}
      className="px-3.5 py-2 rounded-lg bg-[#151822] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
    >
      <Printer className="w-3.5 h-3.5" />
      Print GST Invoice
    </button>
  );
}
