"use client";

import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, Plus, Search, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Drill } from "@/lib/api-types";
import { useBiLang, useT } from "@/lib/i18n";

/**
 * Ordered list of drill keys (Drill.sourceId) with search-to-add. Ready plans point to drills by
 * that key, so a key that no longer matches an active drill is shown as is and can be removed.
 */
export function DrillKeyPicker({
  label,
  value,
  onChange,
  drills,
}: {
  label: string;
  value: string[];
  onChange: (keys: string[]) => void;
  drills: Drill[];
}) {
  const { t } = useT();
  const bi = useBiLang();
  const [q, setQ] = useState("");
  const byKey = useMemo(
    () => new Map(drills.filter((d) => d.sourceId).map((d) => [d.sourceId as string, d])),
    [drills],
  );
  const hits = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return [];
    return drills
      .filter(
        (d) =>
          d.sourceId &&
          !value.includes(d.sourceId) &&
          (d.sourceId.toLowerCase().includes(s) ||
            d.titleUz.toLowerCase().includes(s) ||
            d.titleRu.toLowerCase().includes(s)),
      )
      .slice(0, 12);
  }, [q, drills, value]);

  const move = (i: number, by: number) => {
    const next = [...value];
    [next[i], next[i + by]] = [next[i + by], next[i]];
    onChange(next);
  };

  return (
    <div className="flex flex-col gap-2 rounded-md border border-[var(--border)] p-3">
      <div className="text-sm font-medium">
        {label} <span className="text-[var(--muted-foreground)]">({value.length})</span>
      </div>
      {value.map((k, i) => {
        const d = byKey.get(k);
        return (
          <div key={`${k}-${i}`} className="flex items-center gap-2 text-sm">
            <span className="w-16 shrink-0 font-mono text-xs text-[var(--muted-foreground)]">{k}</span>
            <span className={d ? "flex-1" : "flex-1 text-[var(--destructive)]"}>
              {d ? bi.primary(d.titleUz, d.titleRu) : t("Mashq topilmadi yoki yashirin")}
            </span>
            <Button type="button" variant="ghost" size="icon" disabled={i === 0} onClick={() => move(i, -1)} aria-label={t("Yuqoriga")}>
              <ArrowUp className="h-4 w-4" />
            </Button>
            <Button type="button" variant="ghost" size="icon" disabled={i === value.length - 1} onClick={() => move(i, 1)} aria-label={t("Pastga")}>
              <ArrowDown className="h-4 w-4" />
            </Button>
            <Button type="button" variant="ghost" size="icon" onClick={() => onChange(value.filter((_, j) => j !== i))} aria-label={t("O'chirish")}>
              <X className="h-4 w-4 text-[var(--destructive)]" />
            </Button>
          </div>
        );
      })}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted-foreground)]" />
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t("Mashq qidirish (nom yoki kalit)")}
          className="pl-9"
        />
      </div>
      {hits.length > 0 && (
        <div className="flex flex-col rounded-md border border-[var(--border)]">
          {hits.map((d) => (
            <button
              type="button"
              key={d.id}
              onClick={() => {
                onChange([...value, d.sourceId as string]);
                setQ("");
              }}
              className="flex items-center gap-2 px-3 py-1.5 text-left text-sm hover:bg-[var(--muted)]"
            >
              <Plus className="h-3.5 w-3.5 shrink-0" />
              <span className="w-16 shrink-0 font-mono text-xs text-[var(--muted-foreground)]">{d.sourceId}</span>
              <span className="flex-1">{bi.primary(d.titleUz, d.titleRu)}</span>
              {d.ageLabel && <span className="text-xs text-[var(--muted-foreground)]">{d.ageLabel}</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
