"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import {
  Eye,
  GraduationCap,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";

import { Pagination, usePageOf } from "@/components/ui/pagination";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  lessonsApi,
  type CreateLessonDto,
  type UpdateLessonDto,
} from "@/features/lessons/lessons.api";
import type { TrainingCategory, TrainingLesson } from "@/lib/api-types";
import { apiErrorMessage } from "@/lib/api";
import { formatDate } from "@/lib/utils";
import { TranslateButton } from "@/components/translate-button";
import { ageCategoriesApi } from "@/features/age-categories/age-categories.api";
import { useBiLang, useT } from "@/lib/i18n";

const ALL = "all" as const;
const PAGE_SIZE = 12;

const lessonSchema = z.object({
  trainingCategoryId: z.number().int().positive("Toifani tanlang"),
  titleUz: z.string().min(2, "Kamida 2 ta belgi"),
  titleRu: z.string().min(2, "Kamida 2 ta belgi"),
  isFree: z.boolean(),
});
type LessonFormValues = z.infer<typeof lessonSchema>;

export default function LessonsPage() {
  const { t } = useT();
  const bi = useBiLang();
  const qc = useQueryClient();
  const [filter, setFilter] = useState<string>(ALL);
  const [ageFilter, setAgeFilter] = useState<string>(ALL);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<TrainingLesson | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<TrainingLesson | null>(null);
  const [pageSize, setPageSize] = useState(PAGE_SIZE);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => clearTimeout(t);
  }, [search]);

  const filterId = filter === ALL ? undefined : Number(filter);
  const ageId = ageFilter === ALL ? undefined : Number(ageFilter);

  const [page, setPage] = usePageOf(filterId, ageId, debouncedSearch, pageSize);

  const categoriesQ = useQuery({
    queryKey: ["training-categories"],
    queryFn: lessonsApi.trainingCategories,
  });

  const ageCategoriesQ = useQuery({
    queryKey: ["age-categories"],
    queryFn: () => ageCategoriesApi.list(),
  });

  const lessonsQ = useQuery({
    queryKey: [
      "lessons",
      {
        trainingCategoryId: filterId ?? null,
        ageCategoryId: ageId ?? null,
        search: debouncedSearch,
        page,
        limit: pageSize,
      },
    ],
    queryFn: () =>
      lessonsApi.listPaginated({
        trainingCategoryId: filterId,
        ageCategoryId: ageId,
        search: debouncedSearch || undefined,
        page,
        limit: pageSize,
      }),
    placeholderData: (prev) => prev,
  });

  const lessons = lessonsQ.data?.data ?? [];
  const meta = lessonsQ.data?.meta ?? null;
  const totalPages = meta?.totalPages ?? 1;
  const total = meta?.total ?? lessons.length;

  const hasFilters =
    filterId !== undefined ||
    ageId !== undefined ||
    debouncedSearch.length > 0;

  const clearFilters = () => {
    setFilter(ALL);
    setAgeFilter(ALL);
    setSearch("");
  };

  const categoriesById = useMemo(() => {
    const map = new Map<number, TrainingCategory>();
    (categoriesQ.data ?? []).forEach((c) => map.set(c.id, c));
    return map;
  }, [categoriesQ.data]);

  const deleteMut = useMutation({
    mutationFn: (id: number) => lessonsApi.remove(id),
    onSuccess: () => {
      toast.success("Dars o'chirildi");
      qc.invalidateQueries({ queryKey: ["lessons"] });
      setDeleteTarget(null);
    },
    onError: (e) => toast.error(apiErrorMessage(e)),
  });

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">{t("Darslar")}</h1>
            <p className="text-sm text-[var(--muted-foreground)]">
              {t("Mashg'ulot darslarini boshqaring va kontent bloklarini tahrirlang")}
            </p>
          </div>
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" />
            {t("Yangi dars")}
          </Button>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted-foreground)]" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t("UZ yoki RU sarlavha bo'yicha izlash...")}
              className="pl-9 pr-9"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Tozalash"
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-[var(--muted-foreground)] hover:bg-[var(--muted)]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          <Select value={filter} onValueChange={setFilter}>
            <SelectTrigger className="sm:w-56">
              <SelectValue placeholder={t("Mashg'ulot toifasi")} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>{t("Barcha toifalar")}</SelectItem>
              {(categoriesQ.data ?? []).map((c) => (
                <SelectItem key={c.id} value={String(c.id)}>
                  {bi.primary(c.titleUz, c.titleRu)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={ageFilter} onValueChange={setAgeFilter}>
            <SelectTrigger className="sm:w-56">
              <SelectValue placeholder={t("Yosh toifasi")} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>{t("Barcha yoshlar")}</SelectItem>
              {(ageCategoriesQ.data ?? []).map((a) => (
                <SelectItem key={a.id} value={String(a.id)}>
                  {bi.primary(a.titleUz, a.titleRu)} ({a.minAge}–{a.maxAge})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {hasFilters && (
            <Button variant="ghost" size="sm" onClick={clearFilters}>
              {t("Tozalash")}
            </Button>
          )}
        </div>
      </div>

      <div className="rounded-xl border border-[var(--border)] bg-[var(--card)]">
        {lessonsQ.isLoading && !lessonsQ.data ? (
          <div className="p-4 space-y-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        ) : lessonsQ.isError ? (
          <div className="p-6 text-sm text-[var(--destructive)]">
            {apiErrorMessage(lessonsQ.error)}
          </div>
        ) : !lessons.length ? (
          <EmptyState
            icon={GraduationCap}
            title={t("Darslar topilmadi")}
            description={
              hasFilters
                ? t("Filtrlarga mos dars topilmadi. Filtrlarni tozalab ko'ring.")
                : t("Hali hech qanday dars yaratilmagan. Boshlash uchun yangi dars qo'shing.")
            }
            action={
              hasFilters ? (
                <Button variant="outline" onClick={clearFilters}>
                  {t("Filtrlarni tozalash")}
                </Button>
              ) : (
                <Button onClick={() => setCreateOpen(true)}>
                  <Plus className="h-4 w-4" />
                  {t("Yangi dars")}
                </Button>
              )
            }
            className="border-0 bg-transparent"
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-16">ID</TableHead>
                <TableHead>{t("Sarlavha (UZ)")}</TableHead>
                <TableHead>{t("Sarlavha (RU)")}</TableHead>
                <TableHead>{t("Toifa")}</TableHead>
                <TableHead>{t("Yaratilgan")}</TableHead>
                <TableHead className="text-right">{t("Amallar")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {lessons.map((l) => {
                const cat =
                  l.trainingCategory ??
                  categoriesById.get(l.trainingCategoryId);
                return (
                  <TableRow key={l.id}>
                    <TableCell className="font-mono text-xs text-[var(--muted-foreground)]">
                      #{l.id}
                    </TableCell>
                    <TableCell
                      className={
                        bi.locale === "uz"
                          ? "font-semibold text-[var(--foreground)]"
                          : "text-[var(--muted-foreground)]"
                      }
                    >
                      {l.titleUz}
                    </TableCell>
                    <TableCell
                      className={
                        bi.locale === "ru"
                          ? "font-semibold text-[var(--foreground)]"
                          : "text-[var(--muted-foreground)]"
                      }
                    >
                      {l.titleRu}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap items-center gap-1">
                        {cat ? (
                          <Badge variant="secondary">
                            {bi.primary(cat.titleUz, cat.titleRu)}
                          </Badge>
                        ) : (
                          <span className="text-xs text-[var(--muted-foreground)]">
                            —
                          </span>
                        )}
                        {l.isFree && (
                          <Badge className="bg-[oklch(0.72_0.19_145)] text-white">
                            {t("Bepul")}
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-xs text-[var(--muted-foreground)]">
                      {formatDate(l.createdAt)}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button asChild variant="ghost" size="icon">
                          <Link
                            href={`/lessons/${l.id}`}
                            aria-label={`Darsni ochish #${l.id}`}
                          >
                            <Eye className="h-4 w-4" />
                          </Link>
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setEditTarget(l)}
                          aria-label={`Darsni tahrirlash #${l.id}`}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setDeleteTarget(l)}
                          aria-label={`Darsni o'chirish #${l.id}`}
                        >
                          <Trash2 className="h-4 w-4 text-[var(--destructive)]" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </div>

      {lessons.length > 0 && (
        <Pagination
          page={meta?.page ?? page}
          totalPages={totalPages}
          total={total}
          limit={meta?.limit ?? pageSize}
          onChange={(p) => setPage(p)}
          pageSize={pageSize}
          onPageSizeChange={setPageSize}
          isFetching={lessonsQ.isFetching}
        />
      )}

      <LessonFormDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        mode="create"
        categories={categoriesQ.data ?? []}
        defaultCategoryId={filterId}
      />

      <LessonFormDialog
        open={!!editTarget}
        onOpenChange={(v) => !v && setEditTarget(null)}
        mode="edit"
        categories={categoriesQ.data ?? []}
        lesson={editTarget ?? undefined}
      />

      <Dialog
        open={!!deleteTarget}
        onOpenChange={(v) => !v && setDeleteTarget(null)}
      >
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Darsni o&apos;chirish</DialogTitle>
            <DialogDescription>
              {deleteTarget
                ? `"${bi.primary(deleteTarget.titleUz, deleteTarget.titleRu)}" — ${t("Bu amalni bekor qilib bo'lmaydi.")}`
                : t("Bu amalni bekor qilib bo'lmaydi.")}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>
              Bekor qilish
            </Button>
            <Button
              variant="destructive"
              disabled={deleteMut.isPending}
              onClick={() =>
                deleteTarget && deleteMut.mutate(deleteTarget.id)
              }
            >
              {deleteMut.isPending && (
                <Loader2 className="h-4 w-4 animate-spin" />
              )}
              O&apos;chirish
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function LessonFormDialog({
  open,
  onOpenChange,
  mode,
  categories,
  lesson,
  defaultCategoryId,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  mode: "create" | "edit";
  categories: TrainingCategory[];
  lesson?: TrainingLesson;
  defaultCategoryId?: number;
}) {
  const bi = useBiLang();
  const qc = useQueryClient();

  const form = useForm<LessonFormValues>({
    resolver: zodResolver(lessonSchema),
    values:
      mode === "edit" && lesson
        ? {
            trainingCategoryId: lesson.trainingCategoryId,
            titleUz: lesson.titleUz,
            titleRu: lesson.titleRu,
            isFree: lesson.isFree ?? false,
          }
        : {
            trainingCategoryId: defaultCategoryId ?? 0,
            titleUz: "",
            titleRu: "",
            isFree: false,
          },
  });

  const createMut = useMutation({
    mutationFn: (body: CreateLessonDto) => lessonsApi.create(body),
    onSuccess: () => {
      toast.success("Dars yaratildi");
      qc.invalidateQueries({ queryKey: ["lessons"] });
      form.reset({
        trainingCategoryId: defaultCategoryId ?? 0,
        titleUz: "",
        titleRu: "",
        isFree: false,
      });
      onOpenChange(false);
    },
    onError: (e) => toast.error(apiErrorMessage(e)),
  });

  const updateMut = useMutation({
    mutationFn: (body: UpdateLessonDto) =>
      lessonsApi.update(lesson!.id, body),
    onSuccess: () => {
      toast.success("Dars yangilandi");
      qc.invalidateQueries({ queryKey: ["lessons"] });
      onOpenChange(false);
    },
    onError: (e) => toast.error(apiErrorMessage(e)),
  });

  const pending = createMut.isPending || updateMut.isPending;

  const onSubmit = form.handleSubmit((values) => {
    if (mode === "create") createMut.mutate(values);
    else updateMut.mutate(values);
  });

  const selectedCat = form.watch("trainingCategoryId");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {mode === "create" ? "Yangi dars" : "Darsni tahrirlash"}
          </DialogTitle>
          <DialogDescription>
            UZ va RU tilidagi sarlavhani va tegishli mashg&apos;ulot toifasini
            kiriting.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label>Mashg&apos;ulot toifasi</Label>
            <Select
              value={selectedCat ? String(selectedCat) : ""}
              onValueChange={(v) =>
                form.setValue("trainingCategoryId", Number(v), {
                  shouldValidate: true,
                })
              }
            >
              <SelectTrigger>
                <SelectValue placeholder="Toifani tanlang" />
              </SelectTrigger>
              <SelectContent>
                {categories.map((c) => (
                  <SelectItem key={c.id} value={String(c.id)}>
                    {bi.primary(c.titleUz, c.titleRu)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {form.formState.errors.trainingCategoryId && (
              <p className="text-xs text-[var(--destructive)]">
                {form.formState.errors.trainingCategoryId.message}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="titleUz">Sarlavha (UZ)</Label>
              <TranslateButton
                direction="ru-uz"
                source={form.watch("titleRu")}
                onTranslated={(uz) =>
                  form.setValue("titleUz", uz, { shouldDirty: true })
                }
              />
            </div>
            <Input id="titleUz" {...form.register("titleUz")} />
            {form.formState.errors.titleUz && (
              <p className="text-xs text-[var(--destructive)]">
                {form.formState.errors.titleUz.message}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="titleRu">Sarlavha (RU)</Label>
              <TranslateButton
                direction="uz-ru"
                source={form.watch("titleUz")}
                onTranslated={(ru) =>
                  form.setValue("titleRu", ru, { shouldDirty: true })
                }
              />
            </div>
            <Input id="titleRu" {...form.register("titleRu")} />
            {form.formState.errors.titleRu && (
              <p className="text-xs text-[var(--destructive)]">
                {form.formState.errors.titleRu.message}
              </p>
            )}
          </div>

          <div className="flex items-start justify-between gap-3 rounded-md border border-[var(--border)] bg-[var(--muted)]/40 p-3">
            <div className="flex flex-col">
              <Label htmlFor="isFree" className="cursor-pointer">
                Bepul dars
              </Label>
              <p className="text-xs text-[var(--muted-foreground)]">
                Yoqilganda dars obunasiz ham ko&apos;rsatiladi.
              </p>
            </div>
            <Switch
              id="isFree"
              checked={form.watch("isFree")}
              onCheckedChange={(v) =>
                form.setValue("isFree", v, { shouldDirty: true })
              }
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Bekor qilish
            </Button>
            <Button type="submit" disabled={pending}>
              {pending && <Loader2 className="h-4 w-4 animate-spin" />}
              {mode === "create" ? "Yaratish" : "Saqlash"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

