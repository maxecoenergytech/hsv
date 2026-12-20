'use client';

import { useState } from 'react';
import { Upload } from 'lucide-react';

export function LogoUploader({
  currentLogo,
  onSave,
}: {
  currentLogo?: string | null;
  onSave: (formData: FormData) => Promise<void>;
}) {
  const [preview, setPreview] = useState<string>(currentLogo ?? '');
  const [saving, setSaving] = useState(false);

  function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setPreview(reader.result);
    };
    reader.readAsDataURL(file);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!preview) return;
    setSaving(true);
    const fd = new FormData();
    fd.set('logoUrl', preview);
    await onSave(fd);
    setSaving(false);
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-xl border border-[#E5E0D8] dark:border-[#262D29] bg-white dark:bg-[#181D1A] p-6 flex flex-wrap items-center justify-between gap-4"
    >
      <div className="flex items-center gap-4">
        <div className="w-16 h-16 rounded-xl border border-[#E5E0D8] bg-[#FAF8F5] flex items-center justify-center overflow-hidden shrink-0">
          {preview ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={preview} alt="Hotel Logo" className="w-full h-full object-contain" />
          ) : (
            <Upload className="w-5 h-5 text-[#7A8194]" />
          )}
        </div>
        <div>
          <h2 className="font-serif text-lg font-bold">Hotel Logo</h2>
          <p className="text-xs text-[#6B726E]">Upload a PNG, JPG, or SVG logo to display in the sidebar and invoices.</p>
          <input
            type="file"
            accept="image/*"
            onChange={handleFile}
            className="mt-2 text-xs file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-[#1B4332]/10 file:text-[#1B4332] cursor-pointer"
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={!preview || saving}
        className="px-4 py-2 rounded-lg bg-[#1B4332] text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
      >
        {saving ? 'Saving...' : 'Save Logo'}
      </button>
    </form>
  );
}
