"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowDown, ArrowUp, Plus, Trash2, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  FormFooter,
  FormHeader,
  KEY_RE,
  MetaFields,
  NONE,
  PairInput,
  emptyPair,
  metaOf,
  trimPair,
  useContentEditor,
  type ContentMeta,
} from "@/components/murabbiy-content-form";
import {
  planTemplatesApi,
  seasonProgramsApi,
} from "@/features/murabbiy-content/murabbiy-content.api";
import type {
  PlanTemplateRow,
  SeasonProgramData,
  SeasonUnit,
  SeasonUnitKind,
  TextPair,
} from "@/lib/api-types";
import { useBiLang, useT } from "@/lib/i18n";

const BACK = "/season-programs";
const KINDS: { key: SeasonUnitKind; uz: string; ru: string }[] = [
  { key: "week", uz: "Hafta", ru: "Неделя" },
  { key: "block", uz: "Blok", ru: "Блок" },
  { key: "prep", uz: "Tayyorgarlik davri", ru: "Подготовительный период" },
  { key: "comp", uz: "Musobaqa davri", ru: "Соревновательный период" },
  { key: "trans", uz: "O'tish davri", ru: "Переходный период" },
  { key: "break", uz: "Tanaffus", ru: "Перерыв" },
];
const MONTHS = [
  ["Yanvar", "Январь"], ["Fevral", "Февраль"], ["Mart", "Март"], ["Aprel", "Апрель"],
  ["May", "Май"], ["Iyun", "Июнь"], ["Iyul", "Июль"], ["Avgust", "Август"],
  ["Sentabr", "Сентябрь"], ["Oktabr", "Октябрь"], ["Noyabr", "Ноябрь"], ["Dekabr", "Декабрь"],
];
/** rarely used PF keys, edited as JSON */
const ADVANCED = ["blockWeeks", "canRepeat", "months", "year"] as const;

type EdUnit = Omit<SeasonUnit, "focus"> & { focus: TextPair };
const newUnitId = () => `u${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;

export default function SeasonProgramFormPage() {
  const { id } = useParams<{ id: string }>();
  const { t } = useT();
  const bi = useBiLang();
  const ed = useContentEditor<SeasonProgramData>("season-programs", seasonProgramsApi, id, BACK);
  const plansQ = useQuery({ queryKey: ["plan-templates"], queryFn: planTemplatesApi.list });

  const [meta, setMeta] = useState<ContentMeta>(metaOf());
  const [source, setSource] = useState("");
  const [title, setTitle] = useState<TextPair>(emptyPair());
  const [summary, setSummary] = useState<TextPair>(emptyPair());
  const [perWeek, setPerWeek] = useState("");
  const [minutes, setMinutes] = useState("");
  const [startMonth, setStartMonth] = useState(8);
  const [rules, setRules] = useState<TextPair[]>([]);
  const [units, setUnits] = useState<EdUnit[]>([]);
  const [advanced, setAdvanced] = useState("{}");

  const row = ed.row;
  useEffect(() => {
    if (!row) return;
    const d = row.data;
    /* eslint-disable react-hooks/set-state-in-effect */
    setMeta(metaOf(row));
    setSource(d.source ?? "");
    setTitle(d.title ?? emptyPair());
    setSummary(d.summary ?? emptyPair());
    setPerWeek(d.perWeek ?? "");
    setMinutes(d.minutes ?? "");
    setStartMonth(d.startMonth ?? 8);
    setRules(d.rules ?? []);
    setUnits((d.units ?? []).map((u) => ({ ...u, focus: u.focus ?? emptyPair() })));
    const adv = Object.fromEntries(ADVANCED.filter((k) => d[k] !== undefined).map((k) => [k, d[k]]));
    setAdvanced(JSON.stringify(adv, null, 2));
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [row]);

  const plans = useMemo(() => plansQ.data ?? [], [plansQ.data]);
  const planByKey = useMemo(() => new Map(plans.map((p) => [p.key, p])), [plans]);

  const setUnit = (i: number, u: EdUnit) => setUnits(units.map((x, j) => (j === i ? u : x)));
  const moveUnit = (i: number, by: number) => {
    const next = [...units];
    [next[i], next[i + by]] = [next[i + by], next[i]];
    setUnits(next);
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const tt = trimPair(title);
    if (!KEY_RE.test(meta.key)) return toast.error(t("Kalit noto'g'ri"));
    if (!tt.uz || !tt.ru) return toast.error(t("Sarlavha UZ va RU da kerak"));
    if (!units.length) return toast.error(t("Kamida bitta bosqich qo'shing"));
    if (units.some((u) => !u.title.uz.trim() || !u.title.ru.trim()))
      return toast.error(t("Har bir bosqich nomi UZ va RU da kerak"));
    let adv: Record<string, unknown>;
    try {
      adv = JSON.parse(advanced || "{}");
      if (!adv || typeof adv !== "object" || Array.isArray(adv)) throw new Error();
    } catch {
      return toast.error(t("Kengaytirilgan maydonlar JSON obyekti bo'lishi kerak"));
    }
    const stray = Object.keys(adv).filter((k) => !(ADVANCED as readonly string[]).includes(k));
    if (stray.length) return toast.error(`${t("Noma'lum maydon")}: ${stray.join(", ")}`);
    const s = trimPair(summary);
    const base = { ...(row?.data ?? {}) } as Record<string, unknown>;
    for (const k of ADVANCED) delete base[k];
    const data = {
      ...base,
      ...adv,
      title: tt,
      summary: s.uz || s.ru ? s : undefined,
      source: source || undefined,
      perWeek: perWeek.trim() || undefined,
      minutes: minutes.trim() || undefined,
      startMonth,
      rules: rules.map(trimPair).filter((r) => r.uz || r.ru),
      units: units.map(({ focus, ...u }) => {
        const f = trimPair(focus);
        return {
          ...u,
          title: trimPair(u.title),
          ...(f.uz || f.ru ? { focus: f } : {}),
          ...(u.tpl?.length ? { tpl: u.tpl } : { tpl: undefined }),
        };
      }),
    } as SeasonProgramData;
    ed.save.mutate({ ...meta, data });
  };

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-5">
      <FormHeader back={BACK} title={ed.isNew ? t("Yangi dastur") : t("Dasturni tahrirlash")} />
      {ed.error || ed.notFound ? (
        <p className="text-sm text-[var(--destructive)]">{ed.error ?? t("Topilmadi")}</p>
      ) : !ed.ready ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <form onSubmit={onSubmit} className="flex flex-col gap-6">
          <MetaFields meta={meta} onMeta={setMeta} source={source} onSource={setSource} />
          <PairInput label={t("Sarlavha")} value={title} onChange={setTitle} required />
          <PairInput label={t("Qisqa tavsif")} value={summary} onChange={setSummary} textarea />
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="flex flex-col gap-1.5">
              <Label>{t("Haftada necha marta")}</Label>
              <Input value={perWeek} placeholder="3 + o'yin / 3 + игра" onChange={(e) => setPerWeek(e.target.value)} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>{t("Daqiqa")}</Label>
              <Input value={minutes} placeholder="75–90" onChange={(e) => setMinutes(e.target.value)} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>{t("Yil boshlanadigan oy")}</Label>
              <Select value={String(startMonth)} onValueChange={(v) => v && setStartMonth(Number(v))}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {MONTHS.map(([uz, ru], i) => (
                    <SelectItem key={i} value={String(i)}>
                      {bi.primary(uz, ru)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Rules */}
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <Label>
                {t("Kitob qoidalari")} ({rules.length})
              </Label>
              <Button type="button" variant="outline" size="sm" onClick={() => setRules([...rules, emptyPair()])}>
                <Plus className="h-4 w-4" />
                {t("Qo'shish")}
              </Button>
            </div>
            {rules.map((r, i) => (
              <div key={i} className="flex items-start gap-2">
                <div className="flex-1">
                  <PairInput
                    label={`${i + 1}`}
                    value={r}
                    onChange={(v) => setRules(rules.map((x, j) => (j === i ? v : x)))}
                    textarea
                  />
                </div>
                <Button type="button" variant="ghost" size="icon" className="mt-6" aria-label={t("O'chirish")} onClick={() => setRules(rules.filter((_, j) => j !== i))}>
                  <Trash2 className="h-4 w-4 text-[var(--destructive)]" />
                </Button>
              </div>
            ))}
          </div>

          {/* Units */}
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <Label>
                {t("Bosqichlar (haftalar, bloklar, davrlar)")} ({units.length})
              </Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setUnits([...units, { id: newUnitId(), kind: "week", title: emptyPair(), focus: emptyPair(), weeks: 1 }])}
              >
                <Plus className="h-4 w-4" />
                {t("Qo'shish")}
              </Button>
            </div>
            {units.map((u, i) => (
              <div key={u.id} className="flex flex-col gap-3 rounded-md border border-[var(--border)] p-3">
                <div className="flex flex-wrap items-end gap-3">
                  <span className="pb-2 text-sm font-semibold">{i + 1}.</span>
                  <div className="flex flex-col gap-1.5">
                    <Label>{t("Turi")}</Label>
                    <Select value={u.kind} onValueChange={(v) => v && setUnit(i, { ...u, kind: v as SeasonUnitKind })}>
                      <SelectTrigger className="w-[200px]">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {KINDS.map((k) => (
                          <SelectItem key={k.key} value={k.key}>
                            {bi.primary(k.uz, k.ru)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label>{t("Hafta soni")}</Label>
                    <Input
                      type="number"
                      min={0}
                      max={52}
                      className="w-24"
                      value={u.weeks}
                      onChange={(e) => setUnit(i, { ...u, weeks: Math.min(52, Math.max(0, Math.trunc(Number(e.target.value) || 0))) })}
                    />
                  </div>
                  <div className="ml-auto flex gap-1">
                    <Button type="button" variant="ghost" size="icon" disabled={i === 0} onClick={() => moveUnit(i, -1)} aria-label={t("Yuqoriga")}>
                      <ArrowUp className="h-4 w-4" />
                    </Button>
                    <Button type="button" variant="ghost" size="icon" disabled={i === units.length - 1} onClick={() => moveUnit(i, 1)} aria-label={t("Pastga")}>
                      <ArrowDown className="h-4 w-4" />
                    </Button>
                    <Button type="button" variant="ghost" size="icon" onClick={() => setUnits(units.filter((_, j) => j !== i))} aria-label={t("O'chirish")}>
                      <Trash2 className="h-4 w-4 text-[var(--destructive)]" />
                    </Button>
                  </div>
                </div>
                <PairInput label={t("Nomi")} value={u.title} onChange={(v) => setUnit(i, { ...u, title: v })} required />
                <PairInput label={t("Nimaga e'tibor")} value={u.focus} onChange={(v) => setUnit(i, { ...u, focus: v })} />
                <TplPicker
                  value={u.tpl ?? []}
                  onChange={(tpl) => setUnit(i, { ...u, tpl })}
                  plans={plans}
                  planByKey={planByKey}
                  ages={meta.ages}
                />
              </div>
            ))}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label>{t("Kengaytirilgan (JSON)")}</Label>
            <p className="text-xs text-[var(--muted-foreground)]">
              {t("Faqat shu kalitlar")}: {ADVANCED.join(", ")}
            </p>
            <Textarea rows={6} className="font-mono text-xs" value={advanced} onChange={(e) => setAdvanced(e.target.value)} />
          </div>

          <FormFooter back={BACK} isNew={ed.isNew} pending={ed.save.isPending} />
        </form>
      )}
    </div>
  );
}

/** Ready plans that are this exact week of the book (shown on the week in the coach's calendar). */
function TplPicker({
  value,
  onChange,
  plans,
  planByKey,
  ages,
}: {
  value: string[];
  onChange: (v: string[]) => void;
  plans: PlanTemplateRow[];
  planByKey: Map<string, PlanTemplateRow>;
  ages: string;
}) {
  const { t } = useT();
  const bi = useBiLang();
  const options = plans.filter((p) => p.ages === ages && !value.includes(p.key));
  return (
    <div className="flex flex-col gap-1.5">
      <Label>{t("Tayyor rejalar")}</Label>
      <div className="flex flex-wrap items-center gap-2">
        {value.map((k) => {
          const p = planByKey.get(k);
          return (
            <span key={k} className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] px-2.5 py-0.5 text-xs">
              <span className="font-mono">{k}</span>
              {p ? ` · ${bi.primary(p.data.title?.uz, p.data.title?.ru)}` : ` · ${t("topilmadi")}`}
              <button type="button" aria-label={t("O'chirish")} onClick={() => onChange(value.filter((x) => x !== k))}>
                <X className="h-3 w-3" />
              </button>
            </span>
          );
        })}
        <Select value={NONE} onValueChange={(v) => v !== NONE && onChange([...value, v])}>
          <SelectTrigger className="h-8 w-[240px] text-xs">
            <SelectValue placeholder={t("Reja qo'shish")} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={NONE}>{`+ ${t("Reja qo'shish")} (${ages})`}</SelectItem>
            {options.map((p) => (
              <SelectItem key={p.key} value={p.key}>
                {p.key} · {bi.primary(p.data.title?.uz, p.data.title?.ru)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
