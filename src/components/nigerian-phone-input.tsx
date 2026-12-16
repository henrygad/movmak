"use client";

import { Phone } from "lucide-react";

export function NigerianPhoneInput({ id, value, onChange, disabled = false }: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}) {
  const localDigits = localPhoneDigits(value);
  return <div className="flex h-12 overflow-hidden rounded-xl border border-slate-300 bg-white shadow-sm transition focus-within:border-emerald-600 focus-within:ring-4 focus-within:ring-emerald-100">
    <span className="flex items-center gap-2 border-r border-slate-200 bg-slate-50 px-3 text-sm font-black text-slate-700"><Phone className="size-4 text-emerald-700" />+234</span>
    <input className="min-w-0 flex-1 bg-transparent px-3 text-base text-slate-950 outline-none placeholder:text-slate-400 disabled:cursor-not-allowed disabled:bg-slate-100" id={id} value={localDigits} onChange={(event) => { const next = localPhoneDigits(event.target.value); onChange(next ? `0${next}` : ""); }} inputMode="numeric" autoComplete="tel-national" placeholder="803 123 4567" disabled={disabled} />
  </div>;
}

function localPhoneDigits(value: string) {
  let digits = value.replace(/\D/g, "");
  if (digits.startsWith("234")) digits = digits.slice(3);
  if (digits.startsWith("0")) digits = digits.slice(1);
  return digits.slice(0, 10);
}
