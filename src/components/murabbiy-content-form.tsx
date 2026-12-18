"use client";

import { useId } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowLeft, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { TranslateButton } from "@/components/translate-button";
import { PF_AGES } from "@/components/murabbiy-content-list";
import { bilimApi } from "@/features/bilim/bilim.api";
import type { MurabbiyContentDto } from "@/features/murabbiy-content/murabbiy-content.api";
import type { MurabbiyContentRow, TextPair } from "@/lib/api-types";
import { apiErrorMessage } from "@/lib/api";
import { useT } from "@/lib/i18n";

export const KEY_RE = /^[A-Za-z0-9_-]{1,40}$/;
export const emptyPair = (): TextPair => ({ uz: "", ru: "" });
export const trimPair = (p: TextPair): TextPair => ({ uz: p.uz.trim(), ru: p.ru.trim() });
export const NONE = "__none";

/**
 * Radix Select reports "" when its value is not among the items (e.g. while the list is still
 * loading), which would silently clear the field on save: keep the current key as an item.
 */
export function withCurrent(sources: { key: string; title: string }[] | undefined, key: string | null) {
  const list = sources ?? [];
  return key && !list.some((s) => s.key === key) ? [...list, { key, title: key }] : list;
}

/** Row flags + key/ages, edited next to the PF object. */
export type ContentMeta = { key: string; ages: string; isFree: boolean; isActive: boolean; sortOrder: number };

type Crud<D> = {
  list: () => Promise<MurabbiyContentRow<D>[]>;
  create: (b: MurabbiyContentDto<D>) => Promise<unknown>;
  update: (id: number, b: Partial<MurabbiyContentDto<D>>) => Promise<unknown>;
};

/** Load one row (from the admin list: there is no by-id route) and save it back. */
export function useContentEditor<D>(queryKey: string, api: Crud<D>, id: string, back: string) {
  const router = useRouter();
  const qc = useQueryClient();
  const { t } = useT();
  const isNew = id === "new";
  const rowId = Number(id);
  const q = useQuery({ queryKey: [queryKey], queryFn: api.list, enabled: !isNew });
  const row = isNew ? undefined : q.data?.find((r) => r.id === rowId);
  const save = useMutation({
    mutationFn: (body: MurabbiyContentDto<D>) => (isNew ? api.create(body) : api.update(rowId, body)),
    onSuccess: () => {
      toast.success(isNew ? t("Yaratildi") : t("Saqlandi"));
      qc.invalidateQueries({ queryKey: [queryKey] });
      router.push(back);
    },
    onError: (e) => toast.error(apiErrorMessage(e)),
  });
  return {
    isNew,
    row,
    ready: isNew || !!row,
    notFound: !isNew && q.isSuccess && !row,
    error: q.isError ? apiErrorMessage(q.error) : null,
    save,
  };
}

export const metaOf = (r?: MurabbiyContentRow<unknown>): ContentMeta => ({
  key: r?.key ?? "",
  ages: r?.ages ?? PF_AGES[0],
  isFree: r?.isFree ?? false,
  isActive: r?.isActive ?? true,
  sortOrder: r?.sortOrder ?? 0,
});

export function FormHeader({ back, title }: { back: string; title: string }) {
  const { t } = useT();
  return (
    <div className="flex items-center gap-3">
      <Button asChild variant="ghost" size="icon">
        <Link href={back} aria-label={t("Ortga")}>
          <ArrowLeft className="h-4 w-4" />
        </Link>
      </Button>
      <h1 className="text-xl font-semibold">{title}</h1>
    </div>
  );
}

export function FormFooter({ back, isNew, pending }: { back: string; isNew: boolean; pending: boolean }) {
  const { t } = useT();
  return (
    <div className="flex justify-end gap-2 border-t border-[var(--border)] pt-4">
      <Button asChild variant="outline">
        <Link href={back}>{t("Bekor qilish")}</Link>
      </Button>
      <Button type="submit" disabled={pending}>
        {pending && <Loader2 className="h-4 w-4 animate-spin" />}
        {isNew ? t("Yaratish") : t("Saqlash")}
      </Button>
    </div>
  );
}

/** UZ + RU inputs with the uz→ru translate button next to the Russian one. */
export function PairInput({
  label,
  value,
  onChange,
  textarea,
  required,
}: {
  label: string;
  value: TextPair;
  onChange: (v: TextPair) => void;
  textarea?: boolean;
  required?: boolean;
}) {
  const Field = textarea ? Textarea : Input;
  const id = useId();
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={`${id}uz`}>
          {label} (UZ){required && " *"}
        </Label>
        <Field id={`${id}uz`} rows={textarea ? 3 : undefined} value={value.uz} onChange={(e) => onChange({ ...value, uz: e.target.value })} />
      </div>
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-2">
          <Label htmlFor={`${id}ru`}>
            {label} (RU){required && " *"}
          </Label>
          <TranslateButton direction="uz-ru" source={value.uz} onTranslated={(v) => onChange({ ...value, ru: v })} />
        </div>
        <Field id={`${id}ru`} rows={textarea ? 3 : undefined} value={value.ru} onChange={(e) => onChange({ ...value, ru: e.target.value })} />
      </div>
    </div>
  );
}

/** Key, age group, source book and the row flags. */
export function MetaFields({
  meta,
  onMeta,
  source,
  onSource,
}: {
  meta: ContentMeta;
  onMeta: (m: ContentMeta) => void;
  source: string;
  onSource: (s: string) => void;
}) {
  const { t } = useT();
  const sourcesQ = useQuery({ queryKey: ["bilim"], queryFn: () => bilimApi.all() });
  const keyBad = !!meta.key && !KEY_RE.test(meta.key);
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="content-key">{t("Kalit")} *</Label>
          <Input
            id="content-key"
            value={meta.key}
            placeholder="u6w1"
            onChange={(e) => onMeta({ ...meta, key: e.target.value.trim() })}
          />
          {keyBad && <p className="text-xs text-[var(--destructive)]">{t("Faqat lotin harflari, raqam, - va _")}</p>}
        </div>
        <div className="flex flex-col gap-1.5">
          <Label>{t("Yosh")} *</Label>
          <Select value={meta.ages} onValueChange={(v) => v && onMeta({ ...meta, ages: v })}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PF_AGES.map((a) => (
                <SelectItem key={a} value={a}>
                  {a}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label>{t("Manba kitob")}</Label>
          <Select value={source || NONE} onValueChange={(v) => v && onSource(v === NONE ? "" : v)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NONE}>—</SelectItem>
              {withCurrent(sourcesQ.data?.sources, source).map((s) => (
                <SelectItem key={s.key} value={s.key}>
                  {s.title}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-6">
        <div className="flex items-center gap-3">
          <Switch id="isActive" checked={meta.isActive} onCheckedChange={(v) => onMeta({ ...meta, isActive: v })} />
          <Label htmlFor="isActive">{t("Faol (murabbiylarga ko'rinadi)")}</Label>
        </div>
        <div className="flex items-center gap-3">
          <Switch id="isFree" checked={meta.isFree} onCheckedChange={(v) => onMeta({ ...meta, isFree: v })} />
          <Label htmlFor="isFree">{t("Bepul")}</Label>
        </div>
        <div className="flex items-center gap-2">
          <Label htmlFor="sortOrder">{t("Tartib")}</Label>
          <Input
            id="sortOrder"
            type="number"
            className="w-24"
            value={meta.sortOrder}
            onChange={(e) => onMeta({ ...meta, sortOrder: Math.trunc(Number(e.target.value) || 0) })}
          />
        </div>
      </div>
    </>
  );
}
