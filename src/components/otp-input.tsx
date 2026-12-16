"use client";

import { useRef } from "react";

const otpLength = 6;

export function OtpInput({ value, onChange, disabled = false, id = "otp" }: {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  id?: string;
}) {
  const inputs = useRef<Array<HTMLInputElement | null>>([]);
  const digits = Array.from({ length: otpLength }, (_, index) => value[index] ?? "");

  function replaceDigit(requestedIndex: number, raw: string) {
    const index = Math.min(requestedIndex, value.length);
    const incoming = raw.replace(/\D/g, "");
    if (!incoming) {
      const next = digits.slice(); next[index] = ""; onChange(next.join("")); return;
    }
    const next = digits.slice();
    incoming.slice(0, otpLength - index).split("").forEach((digit, offset) => { next[index + offset] = digit; });
    onChange(next.join(""));
    inputs.current[Math.min(index + incoming.length, otpLength - 1)]?.focus();
  }

  return <div className="grid grid-cols-6 gap-2 sm:gap-2.5" role="group" aria-label="Six-digit verification code">
    {digits.map((digit, index) => <input
      aria-label={`Verification code digit ${index + 1}`}
      autoComplete={index === 0 ? "one-time-code" : "off"}
      autoFocus={index === 0}
      className="h-12 min-w-0 rounded-xl border border-slate-300 bg-white text-center text-xl font-black text-slate-950 shadow-sm outline-none transition focus:border-emerald-600 focus:ring-4 focus:ring-emerald-100 disabled:cursor-not-allowed disabled:bg-slate-100 sm:h-14 sm:text-2xl"
      disabled={disabled}
      id={`${id}-${index + 1}`}
      inputMode="numeric"
      key={index}
      maxLength={1}
      onChange={(event) => replaceDigit(index, event.target.value)}
      onFocus={(event) => { if (index > value.length) inputs.current[value.length]?.focus(); else event.currentTarget.select(); }}
      onKeyDown={(event) => {
        if (event.key === "Backspace" && !digit && index > 0) { event.preventDefault(); const next = digits.slice(); next[index - 1] = ""; onChange(next.join("")); inputs.current[index - 1]?.focus(); }
        if (event.key === "ArrowLeft" && index > 0) inputs.current[index - 1]?.focus();
        if (event.key === "ArrowRight" && index < otpLength - 1) inputs.current[index + 1]?.focus();
      }}
      onPaste={(event) => { event.preventDefault(); replaceDigit(index, event.clipboardData.getData("text")); }}
      ref={(element) => { inputs.current[index] = element; }}
      type="text"
      value={digit}
    />)}
  </div>;
}
