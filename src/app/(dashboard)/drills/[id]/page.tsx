"use client";

import { useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { ArrowLeft, ExternalLink, Loader2, Plus, Trash2, Upload } from "lucide-react";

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
import { Skeleton } from "@/components/ui/skeleton";
import { TranslateButton } from "@/components/translate-button";
import { DrillAnimationEditor } from "@/components/drill-animation-editor";
import {
  drillsApi,
  type CreateDrillDto,
} from "@/features/drills/drills.api";
import { ageCategoriesApi } from "@/features/age-categories/age-categories.api";
import { uploadAsset } from "@/features/uploads/upload.api";
import { bilimApi } from "@/features/bilim/bilim.api";
import { NONE, withCurrent } from "@/components/murabbiy-content-form";
import {
  MAX_BENEFIT_SKILLS,
  MAX_POINTS,
  PF_DIAGRAMS,
  PF_SKILLS,
} from "@/features/drills/drills.pf";
import type {
  DrillAnimation,
  DrillBenefit,
  DrillDiagram,
  DrillMediaType,
  TextPair,
} from "@/lib/api-types";
import { apiErrorMessage } from "@/lib/api";
import { cn } from "@/lib/utils";
import { useBiLang, useT } from "@/lib/i18n";

const MEDIA_TYPES: DrillMediaType[] = ["ANIMATION", "VIDEO", "BOTH"];
const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "").replace(/\/$/, "");

const schema = z.object({
  titleUz: z.string().min(2, "Kamida 2 ta belgi"),
  titleRu: z.string().min(2, "Kamida 2 ta belgi"),
  descriptionUz: z.string().optional(),
  descriptionRu: z.string().optional(),
  developsUz: z.string().optional(),
  developsRu: z.string().optional(),
  tipsUz: z.string().optional(),
  tipsRu: z.string().optional(),
  doseUz: z.string().optional(),
  doseRu: z.string().optional(),
  mediaType: z.enum(["ANIMATION", "VIDEO", "BOTH"]),
  isFree: z.boolean(),
  videoUrl: z.string().url("URL noto'g'ri").optional().or(z.literal("")),
  thumbnailUrl: z.string().url("URL noto'g'ri").optional().or(z.literal("")),
});
type FormValues = z.infer<typeof schema>;

export default function DrillFormPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const qc = useQueryClient();
  const { t } = useT();
  const bi = useBiLang();
  const tr = (uz: string, ru: string) => bi.primary(uz, ru);

  const isNew = params.id === "new";
  const drillId = Number(params.id);
  const valid = isNew || (Number.isFinite(drillId) && drillId > 0);

  const drillQ = useQuery({
    queryKey: ["drill", drillId],
    queryFn: () => drillsApi.byId(drillId),
    enabled: !isNew && valid,
  });
  const agesQ = useQuery({
    queryKey: ["age-categories"],
    queryFn: () => ageCategoriesApi.list(),
  });

  const sourcesQ = useQuery({
    queryKey: ["bilim"],
    queryFn: () => bilimApi.all(),
  });

  const drill = drillQ.data;
  // drawn on the user site's PF tactics board: this editor can't read that format, so it is left untouched
  const pfAnimation =
    !!drill?.animation && (drill.animation as { format?: string }).format === "pf";
  const ready = isNew || drillQ.isSuccess;

  const [ageIds, setAgeIds] = useState<number[]>([]);
  const [ageError, setAgeError] = useState(false);
  // undefined = not edited: the stored animation is left as it is
  const [animation, setAnimation] = useState<DrillAnimation | undefined>(undefined);
  const [uploadPct, setUploadPct] = useState<number | null>(null);
  const [diagram, setDiagram] = useState<DrillDiagram | null>(null);
  const [bookKey, setBookKey] = useState<string | null>(null);
  const [points, setPoints] = useState<TextPair[]>([]);
  const [benefit, setBenefit] = useState<DrillBenefit | null>(null);
  const [isActive, setIsActive] = useState(true);
  const fileRef = useRef<HTMLInputElement>(null);

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    values:
      !isNew && drill
        ? {
            titleUz: drill.titleUz,
            titleRu: drill.titleRu,
            descriptionUz: drill.descriptionUz ?? "",
            descriptionRu: drill.descriptionRu ?? "",
            developsUz: drill.developsUz ?? "",
            developsRu: drill.developsRu ?? "",
            tipsUz: drill.tipsUz ?? "",
            tipsRu: drill.tipsRu ?? "",
            doseUz: drill.doseUz ?? "",
            doseRu: drill.doseRu ?? "",
            mediaType: drill.mediaType,
            isFree: drill.isFree ?? false,
            videoUrl: drill.videoUrl ?? "",
            thumbnailUrl: drill.thumbnailUrl ?? "",
          }
        : {
            titleUz: "",
            titleRu: "",
            descriptionUz: "",
            descriptionRu: "",
            developsUz: "",
            developsRu: "",
            tipsUz: "",
            tipsRu: "",
            doseUz: "",
            doseRu: "",
            mediaType: "ANIMATION",
            isFree: false,
            videoUrl: "",
            thumbnailUrl: "",
          },
  });

  useEffect(() => {
    if (!drill) return;
    setAgeIds(drill.ageCategories?.map((a) => a.id) ?? []);
    setDiagram(drill.diagram ?? null);
    setBookKey(drill.bookKey ?? null);
    setPoints(drill.points ?? []);
    setBenefit(drill.benefit ?? null);
    setIsActive(drill.isActive !== false);
  }, [drill]);

  const mediaType = form.watch("mediaType");
  const showAnimation = mediaType === "ANIMATION" || mediaType === "BOTH";
  const showVideo = mediaType === "VIDEO" || mediaType === "BOTH";

  const saveMut = useMutation({
    mutationFn: (body: CreateDrillDto) =>
      isNew ? drillsApi.create(body) : drillsApi.update(drillId, body),
    onSuccess: () => {
      toast.success(isNew ? t("Mashq yaratildi") : t("Saqlandi"));
      qc.invalidateQueries({ queryKey: ["drills"] });
      if (!isNew) qc.invalidateQueries({ queryKey: ["drill", drillId] });
      router.push("/drills");
    },
    onError: (e) => toast.error(apiErrorMessage(e)),
  });

  const onSubmit = form.handleSubmit((values) => {
    if (ageIds.length === 0) {
      setAgeError(true);
      return;
    }
    const payload: CreateDrillDto = {
      ...values,
      descriptionUz: values.descriptionUz || null,
      descriptionRu: values.descriptionRu || null,
      developsUz: values.developsUz || null,
      developsRu: values.developsRu || null,
      tipsUz: values.tipsUz || null,
      tipsRu: values.tipsRu || null,
      doseUz: values.doseUz || null,
      doseRu: values.doseRu || null,
      // hidden by the media type, not deleted: it is back when the type is switched back
      videoUrl: values.videoUrl || null,
      thumbnailUrl: values.thumbnailUrl || null,
      ageCategoryIds: ageIds,
      diagram,
      bookKey,
      points: points
        .map((p) => ({ uz: p.uz.trim(), ru: p.ru.trim() }))
        .filter((p) => p.uz || p.ru),
      benefit: benefit && benefit[0].length ? [benefit[0], benefit[1].trim(), benefit[2].trim()] : null,
      isActive,
    };
    // a PF board animation survives a media-type switch: it cannot be redrawn here
    if (!pfAnimation && animation !== undefined) payload.animation = animation;
    saveMut.mutate(payload);
  });

  const toggleAge = (id: number) => {
    setAgeError(false);
    setAgeIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const handleFile = async (file: File) => {
    try {
      const res = await uploadAsset(file, "videos", setUploadPct);
      form.setValue("videoUrl", res.url, { shouldValidate: true });
      toast.success(t("Yuklandi"));
    } catch (e) {
      toast.error(apiErrorMessage(e));
    } finally {
      setUploadPct(null);
    }
  };

  const err = form.formState.errors;

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-5">
      <div className="flex items-center gap-3">
        <Button asChild variant="ghost" size="icon">
          <Link href="/drills" aria-label={t("Ortga")}>
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <h1 className="text-xl font-semibold">
          {isNew ? t("Yangi mashq") : t("Mashqni tahrirlash")}
        </h1>
      </div>

      {!ready ? (
        <div className="flex flex-col gap-3">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      ) : (
        <form onSubmit={onSubmit} className="flex flex-col gap-6">
          {/* Title */}
          <div className="grid gap-4 sm:grid-cols-2">
            <BiField label={t("Sarlavha") + " (UZ)"} error={err.titleUz?.message}>
              <Input {...form.register("titleUz")} />
            </BiField>
            <BiField
              label={t("Sarlavha") + " (RU)"}
              error={err.titleRu?.message}
              translate={
                <TranslateButton
                  direction="uz-ru"
                  source={form.watch("titleUz")}
                  onTranslated={(v) => form.setValue("titleRu", v, { shouldDirty: true })}
                />
              }
            >
              <Input {...form.register("titleRu")} />
            </BiField>
          </div>

          {/* Media type + free */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label>{t("Media turi")}</Label>
              <Select
                value={mediaType}
                onValueChange={(v) =>
                  form.setValue("mediaType", v as DrillMediaType, { shouldValidate: true })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {MEDIA_TYPES.map((m) => (
                    <SelectItem key={m} value={m}>
                      {m === "ANIMATION"
                        ? t("Animatsiya")
                        : m === "VIDEO"
                          ? "Video"
                          : "Video + Animatsiya"}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center gap-3 pt-6">
              <Switch id="isActive" checked={isActive} onCheckedChange={setIsActive} />
              <Label htmlFor="isActive">{t("Faol (murabbiylarga ko'rinadi)")}</Label>
            </div>
            <div className="flex items-center gap-3 pt-6">
              <Switch
                id="isFree"
                checked={form.watch("isFree")}
                onCheckedChange={(v) => form.setValue("isFree", v, { shouldDirty: true })}
              />
              <Label htmlFor="isFree">{t("Bepul mashq")}</Label>
            </div>
          </div>

          {/* Age categories */}
          <div className="flex flex-col gap-1.5">
            <Label>{t("Yosh toifalari")}</Label>
            <div
              className={cn(
                "flex flex-wrap gap-2 rounded-md border p-3",
                ageError ? "border-[var(--destructive)]" : "border-[var(--border)]",
              )}
            >
              {(agesQ.data ?? []).map((a) => (
                <button
                  type="button"
                  key={a.id}
                  onClick={() => toggleAge(a.id)}
                  className={cn(
                    "rounded-full border px-3 py-1 text-xs transition-colors",
                    ageIds.includes(a.id)
                      ? "border-[var(--primary)] bg-[var(--primary)]/10 text-[var(--primary)]"
                      : "border-[var(--border)] text-[var(--muted-foreground)]",
                  )}
                >
                  {a.minAge}–{a.maxAge}
                </button>
              ))}
              {(agesQ.data ?? []).length === 0 && (
                <span className="text-xs text-[var(--muted-foreground)]">
                  {t("Yosh toifalari yo'q")}
                </span>
              )}
            </div>
            {ageError && (
              <p className="text-xs text-[var(--destructive)]">
                {t("Kamida bitta yosh toifasi")}
              </p>
            )}
          </div>

          {/* PF fields */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label>{t("Chizma turi")}</Label>
              <Select
                value={diagram ?? NONE}
                onValueChange={(v) => v && setDiagram(v === NONE ? null : (v as DrillDiagram))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>—</SelectItem>
                  {PF_DIAGRAMS.map((d) => (
                    <SelectItem key={d.key} value={d.key}>
                      {tr(d.uz, d.ru)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>{t("Manba kitob")}</Label>
              <Select
                value={bookKey ?? NONE}
                onValueChange={(v) => v && setBookKey(v === NONE ? null : v)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>—</SelectItem>
                  {withCurrent(sourcesQ.data?.sources, bookKey).map((src) => (
                    <SelectItem key={src.key} value={src.key}>
                      {src.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Animation editor */}
          {showAnimation && pfAnimation && (
            <div className="flex flex-col gap-2 rounded-md border border-[var(--border)] p-4">
              <Label>{t("Animatsiya")}</Label>
              <p className="text-sm text-[var(--muted-foreground)]">
                {t("Bu animatsiya Pro Football formatida — saytdagi taktik doskada chizilgan. Bu yerda o'zgartirilmaydi va saqlashda tegilmaydi.")}
              </p>
              {SITE_URL && (
                <Button asChild variant="outline" className="self-start">
                  <a href={`${SITE_URL}/drills/${drillId}`} target="_blank" rel="noopener noreferrer">
                    <ExternalLink className="h-4 w-4" />
                    {t("Saytda ko'rish")}
                  </a>
                </Button>
              )}
            </div>
          )}
          {showAnimation && !pfAnimation && (
            <div className="flex flex-col gap-2">
              <Label>{t("Animatsiya")}</Label>
              <DrillAnimationEditor
                key={isNew ? "new" : `d${drillId}`}
                value={animation ?? (isNew ? null : (drill?.animation ?? null))}
                onChange={setAnimation}
                t={tr}
              />
            </div>
          )}

          {/* Video */}
          {showVideo && (
            <div className="flex flex-col gap-1.5">
              <Label>{t("Video")}</Label>
              <div className="flex gap-2">
                <Input
                  placeholder="https://... yoki YouTube"
                  {...form.register("videoUrl")}
                />
                <input
                  ref={fileRef}
                  type="file"
                  accept="video/*"
                  className="hidden"
                  onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => fileRef.current?.click()}
                  disabled={uploadPct !== null}
                >
                  {uploadPct !== null ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      {uploadPct}%
                    </>
                  ) : (
                    <>
                      <Upload className="h-4 w-4" />
                      {t("Yuklash")}
                    </>
                  )}
                </Button>
              </div>
              {err.videoUrl && (
                <p className="text-xs text-[var(--destructive)]">{err.videoUrl.message}</p>
              )}
            </div>
          )}

          {/* Content sections */}
          <BiPair
            form={form}
            label={t("Nima uchun foydali")}
            uz="descriptionUz"
            ru="descriptionRu"
            t={t}
            textarea
          />
          <BiPair form={form} label={t("Rivojlantiradi")} uz="developsUz" ru="developsRu" t={t} />
          <BiPair form={form} label={t("Me'yori")} uz="doseUz" ru="doseRu" t={t} />
          <BiPair form={form} label={t("Maslahatlar")} uz="tipsUz" ru="tipsRu" t={t} textarea />

          <PointsEditor points={points} onChange={setPoints} t={t} />
          <BenefitEditor benefit={benefit} onChange={setBenefit} t={t} tr={tr} />

          {/* Thumbnail */}
          <div className="flex flex-col gap-1.5">
            <Label>{t("Muqova rasmi URL")}</Label>
            <Input placeholder="https://..." {...form.register("thumbnailUrl")} />
          </div>

          <div className="flex justify-end gap-2 border-t border-[var(--border)] pt-4">
            <Button asChild variant="outline">
              <Link href="/drills">{t("Bekor qilish")}</Link>
            </Button>
            <Button type="submit" disabled={saveMut.isPending}>
              {saveMut.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              {isNew ? t("Yaratish") : t("Saqlash")}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}

function BiField({
  label,
  error,
  translate,
  children,
}: {
  label: string;
  error?: string;
  translate?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <Label>{label}</Label>
        {translate}
      </div>
      {children}
      {error && <p className="text-xs text-[var(--destructive)]">{error}</p>}
    </div>
  );
}

function BiPair({
  form,
  label,
  uz,
  ru,
  t,
  textarea,
}: {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  form: any;
  label: string;
  uz: string;
  ru: string;
  t: (k: string) => string;
  textarea?: boolean;
}) {
  const Field = textarea ? Textarea : Input;
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="flex flex-col gap-1.5">
        <Label>{label} (UZ)</Label>
        <Field rows={textarea ? 4 : undefined} {...form.register(uz)} />
      </div>
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-2">
          <Label>{label} (RU)</Label>
          <TranslateButton
            direction="uz-ru"
            source={form.watch(uz)}
            onTranslated={(v: string) => form.setValue(ru, v, { shouldDirty: true })}
          />
        </div>
        <Field rows={textarea ? 4 : undefined} {...form.register(ru)} />
      </div>
    </div>
  );
}

/** Coaching points: UZ/RU lines (PF "Murabbiy uchun"). */
function PointsEditor({
  points,
  onChange,
  t,
}: {
  points: TextPair[];
  onChange: (p: TextPair[]) => void;
  t: (k: string) => string;
}) {
  const set = (i: number, p: TextPair) => onChange(points.map((x, j) => (j === i ? p : x)));
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <Label>
          {t("Murabbiy uchun maslahatlar")} ({points.length}/{MAX_POINTS})
        </Label>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={points.length >= MAX_POINTS}
          onClick={() => onChange([...points, { uz: "", ru: "" }])}
        >
          <Plus className="h-4 w-4" />
          {t("Qo'shish")}
        </Button>
      </div>
      {points.map((p, i) => (
        <div key={i} className="grid items-start gap-2 sm:grid-cols-[1fr_1fr_auto]">
          <Input value={p.uz} placeholder="UZ" onChange={(e) => set(i, { ...p, uz: e.target.value })} />
          <div className="flex gap-1">
            <Input value={p.ru} placeholder="RU" onChange={(e) => set(i, { ...p, ru: e.target.value })} />
            <TranslateButton direction="uz-ru" source={p.uz} onTranslated={(v: string) => set(i, { ...p, ru: v })} />
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={t("O'chirish")}
            onClick={() => onChange(points.filter((_, j) => j !== i))}
          >
            <Trash2 className="h-4 w-4 text-[var(--destructive)]" />
          </Button>
        </div>
      ))}
    </div>
  );
}

/** "Nimani rivojlantiradi": skill chips + why (UZ/RU), one per drill. */
function BenefitEditor({
  benefit,
  onChange,
  t,
  tr,
}: {
  benefit: DrillBenefit | null;
  onChange: (b: DrillBenefit | null) => void;
  t: (k: string) => string;
  tr: (uz: string, ru: string) => string;
}) {
  if (!benefit)
    return (
      <div className="flex items-center justify-between">
        <Label>{t("Nimani rivojlantiradi")}</Label>
        <Button type="button" variant="outline" size="sm" onClick={() => onChange([[], "", ""])}>
          <Plus className="h-4 w-4" />
          {t("Qo'shish")}
        </Button>
      </div>
    );
  const [keys, uz, ru] = benefit;
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <Label>
          {t("Nimani rivojlantiradi")} ({keys.length}/{MAX_BENEFIT_SKILLS})
        </Label>
        <Button type="button" variant="ghost" size="sm" onClick={() => onChange(null)}>
          <Trash2 className="h-4 w-4 text-[var(--destructive)]" />
          {t("O'chirish")}
        </Button>
      </div>
      <div className="flex flex-col gap-2 rounded-md border border-[var(--border)] p-3">
        <div className="flex flex-wrap gap-1.5">
          {Object.entries(PF_SKILLS).map(([k, [lu, lr]]) => {
            const on = keys.includes(k);
            return (
              <button
                type="button"
                key={k}
                aria-pressed={on}
                disabled={!on && keys.length >= MAX_BENEFIT_SKILLS}
                onClick={() => onChange([on ? keys.filter((x) => x !== k) : [...keys, k], uz, ru])}
                className={cn(
                  "rounded-full border px-2.5 py-0.5 text-xs transition-colors disabled:opacity-40",
                  on
                    ? "border-[var(--primary)] bg-[var(--primary)]/10 text-[var(--primary)]"
                    : "border-[var(--border)] text-[var(--muted-foreground)]",
                )}
              >
                {tr(lu, lr)}
              </button>
            );
          })}
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          <Textarea rows={2} value={uz} placeholder="UZ" onChange={(e) => onChange([keys, e.target.value, ru])} />
          <div className="flex flex-col gap-1">
            <Textarea rows={2} value={ru} placeholder="RU" onChange={(e) => onChange([keys, uz, e.target.value])} />
            <TranslateButton direction="uz-ru" source={uz} onTranslated={(v: string) => onChange([keys, uz, v])} />
          </div>
        </div>
      </div>
    </div>
  );
}
