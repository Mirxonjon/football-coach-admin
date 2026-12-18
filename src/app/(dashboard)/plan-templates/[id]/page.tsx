"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { DrillKeyPicker } from "@/components/drill-key-picker";
import {
  FormFooter,
  FormHeader,
  KEY_RE,
  MetaFields,
  PairInput,
  emptyPair,
  metaOf,
  trimPair,
  useContentEditor,
  type ContentMeta,
} from "@/components/murabbiy-content-form";
import { drillsApi } from "@/features/drills/drills.api";
import { planTemplatesApi } from "@/features/murabbiy-content/murabbiy-content.api";
import type { PlanPhases, PlanTemplateData, TextPair } from "@/lib/api-types";
import { useT } from "@/lib/i18n";

const BACK = "/plan-templates";

export default function PlanTemplateFormPage() {
  const { id } = useParams<{ id: string }>();
  const { t } = useT();
  const ed = useContentEditor<PlanTemplateData>("plan-templates", planTemplatesApi, id, BACK);
  const drillsQ = useQuery({ queryKey: ["drills", "brief"], queryFn: () => drillsApi.brief() });

  const [meta, setMeta] = useState<ContentMeta>(metaOf());
  const [title, setTitle] = useState<TextPair>(emptyPair());
  const [focus, setFocus] = useState<TextPair>(emptyPair());
  const [group, setGroup] = useState("");
  const [source, setSource] = useState("");
  const [phases, setPhases] = useState<PlanPhases>({ warm: [], main: [], cool: [] });

  const row = ed.row;
  useEffect(() => {
    if (!row) return;
    /* eslint-disable react-hooks/set-state-in-effect */
    setMeta(metaOf(row));
    setTitle(row.data.title ?? emptyPair());
    setFocus(row.data.focus ?? emptyPair());
    setGroup(row.data.group ?? "");
    setSource(row.data.source ?? "");
    const ph = row.data.phases;
    setPhases({ warm: ph?.warm ?? [], main: ph?.main ?? [], cool: ph?.cool ?? [] });
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [row]);

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const tt = trimPair(title);
    if (!KEY_RE.test(meta.key)) return toast.error(t("Kalit noto'g'ri"));
    if (!tt.uz || !tt.ru) return toast.error(t("Sarlavha UZ va RU da kerak"));
    if (!phases.warm.length && !phases.main.length && !phases.cool.length)
      return toast.error(t("Kamida bitta mashq qo'shing"));
    const f = trimPair(focus);
    // keep keys the form doesn't edit (stored PF object is the source of truth)
    const data: PlanTemplateData = {
      ...(row?.data ?? {}),
      title: tt,
      ...(f.uz || f.ru ? { focus: f } : { focus: undefined }),
      group: group.trim() || undefined,
      source: source || undefined,
      phases,
    };
    ed.save.mutate({ ...meta, data });
  };

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-5">
      <FormHeader back={BACK} title={ed.isNew ? t("Yangi reja") : t("Rejani tahrirlash")} />
      {ed.error || ed.notFound ? (
        <p className="text-sm text-[var(--destructive)]">{ed.error ?? t("Topilmadi")}</p>
      ) : !ed.ready ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <form onSubmit={onSubmit} className="flex flex-col gap-6">
          <MetaFields meta={meta} onMeta={setMeta} source={source} onSource={setSource} />
          <div className="flex flex-col gap-1.5 sm:w-1/3">
            <Label>{t("Guruh")}</Label>
            <Input value={group} placeholder="U6" onChange={(e) => setGroup(e.target.value)} />
          </div>
          <PairInput label={t("Sarlavha")} value={title} onChange={setTitle} required />
          <PairInput label={t("Maqsad (fokus)")} value={focus} onChange={setFocus} textarea />
          {(["warm", "main", "cool"] as const).map((k) => (
            <DrillKeyPicker
              key={k}
              label={t(k === "warm" ? "Badan qizdirish" : k === "main" ? "Asosiy qism" : "Yakuniy qism")}
              value={phases[k]}
              onChange={(v) => setPhases({ ...phases, [k]: v })}
              drills={drillsQ.data ?? []}
            />
          ))}
          <FormFooter back={BACK} isNew={ed.isNew} pending={ed.save.isPending} />
        </form>
      )}
    </div>
  );
}
