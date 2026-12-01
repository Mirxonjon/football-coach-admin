"use client";

import { useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { ArrowLeft, Loader2, Upload } from "lucide-react";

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
import type { DrillAnimation, DrillMediaType } from "@/lib/api-types";
import { apiErrorMessage } from "@/lib/api";
import { cn } from "@/lib/utils";
import { useBiLang, useT } from "@/lib/i18n";

const MEDIA_TYPES: DrillMediaType[] = ["ANIMATION", "VIDEO", "BOTH"];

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

  const drill = drillQ.data;
  const ready = isNew || drillQ.isSuccess;

  const [ageIds, setAgeIds] = useState<number[]>([]);
  const [ageError, setAgeError] = useState(false);
  const [animation, setAnimation] = useState<DrillAnimation | null>(null);
  const [uploadPct, setUploadPct] = useState<number | null>(null);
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
    if (drill) setAgeIds(drill.ageCategories?.map((a) => a.id) ?? []);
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
      videoUrl: showVideo ? values.videoUrl || null : null,
      thumbnailUrl: values.thumbnailUrl || null,
      ageCategoryIds: ageIds,
      animation: showAnimation ? animation : null,
    };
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

          {/* Animation editor */}
          {showAnimation && (
            <div className="flex flex-col gap-2">
              <Label>{t("Animatsiya")}</Label>
              <DrillAnimationEditor
                key={isNew ? "new" : `d${drillId}`}
                value={isNew ? null : (drill?.animation ?? null)}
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
