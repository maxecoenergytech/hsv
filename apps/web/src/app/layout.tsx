import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Hotel Serenity Villa — Hospitality & Business ERP',
  description: 'Multi-branch ERP for Indian hospitality, accounting, inventory, and operations.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen bg-[#F5F6FA] text-[#151822] antialiased dark:bg-[#0F1117] dark:text-[#F2F4F8] font-sans">
        {children}
      </body>
    </html>
  );
}
