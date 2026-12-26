"use client";

import { useState } from "react";
import { Input } from "@/admin/ui/form";
import { normaliseHex } from "@/lib/theme/color";

/** A swatch to pick from and a box to type or paste a code into. */
export function ColorInput({ label, help, value, onChange }: { label: string; help?: string; value: string; onChange: (hex: string) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <div className="flex items-center gap-3">
      <input type="color" aria-label={label} value={value} onChange={(event) => onChange(event.target.value)} className="swatch size-9 shrink-0" />
      <span className="min-w-0 flex-1 leading-tight">
        <span className="block text-sm font-medium">{label}</span>
        {help && <span className="block text-xs text-dim">{help}</span>}
      </span>
      <Input
        aria-label={`${label}, as a hex code`}
        value={draft ?? value}
        onChange={(event) => {
          setDraft(event.target.value);
          const hex = normaliseHex(event.target.value);
          if (hex) onChange(hex);
        }}
        onBlur={() => setDraft(null)}
        spellCheck={false}
        maxLength={7}
        className="!w-24 shrink-0 font-mono !text-sm"
      />
    </div>
  );
}
