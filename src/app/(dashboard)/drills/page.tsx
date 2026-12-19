"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  ChevronLeft,
  ChevronRight,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
  Activity,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import {
  drillsApi,
  type DrillListParams,
} from "@/features/drills/drills.api";
import { ageCategoriesApi } from "@/features/age-categories/age-categories.api";
import type { Drill, DrillMediaType } from "@/lib/api-types";
import { apiErrorMessage } from "@/lib/api";
import { formatDate } from "@/lib/utils";
import { useBiLang, useT } from "@/lib/i18n";

const PAGE_SIZE = 12;
const PAGE_SIZE_OPTIONS = [6, 12, 24, 48, 96];
const ALL = "all";

export default function DrillsPage() {
  const { t } = useT();
  const bi = useBiLang();
  const qc = useQueryClient();

  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [mediaType, setMediaType] = useState<string>(ALL);
  const [ageFilter, setAgeFilter] = useState<string>(ALL);
  const [status, setStatus] = useState<string>(ALL);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZE);
  const [deleteTarget, setDeleteTarget] = useState<Drill | null>(null);

  useEffect(() => {
    const h = setTimeout(() => setDebounced(search), 300);
    return () => clearTimeout(h);
  }, [search]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPage(1);
  }, [debounced, mediaType, ageFilter, status, pageSize]);

  const params: DrillListParams = {
    search: debounced || undefined,
    page,
    limit: pageSize,
    mediaType: mediaType !== ALL ? (mediaType as DrillMediaType) : undefined,
    ageCategoryId: ageFilter !== ALL ? Number(ageFilter) : undefined,
    isActive: status === ALL ? undefined : status === "active",
    sortBy: "sortOrder",
    sortOrder: "asc",
  };

  const drillsQ = useQuery({
    queryKey: ["drills", params],
    queryFn: () => drillsApi.listPaginated(params),
    placeholderData: (prev) => prev,
  });
  const agesQ = useQuery({
    queryKey: ["age-categories"],
    queryFn: () => ageCategoriesApi.list(),
  });

  const deleteMut = useMutation({
    mutationFn: (id: number) => drillsApi.remove(id),
    onSuccess: () => {
      toast.success(t("O'chirildi"));
      qc.invalidateQueries({ queryKey: ["drills"] });
      setDeleteTarget(null);
    },
    onError: (e) => toast.error(apiErrorMessage(e)),
  });
  // hiding keeps coaches' plans and favourites that point to the drill intact
  const hideMut = useMutation({
    mutationFn: (id: number) => drillsApi.update(id, { isActive: false }),
    onSuccess: () => {
      toast.success(t("Yashirildi"));
      qc.invalidateQueries({ queryKey: ["drills"] });
      setDeleteTarget(null);
    },
    onError: (e) => toast.error(apiErrorMessage(e)),
  });

  const drills = drillsQ.data?.data ?? [];
  const meta = drillsQ.data?.meta;
  const hasFilters = !!debounced || mediaType !== ALL || ageFilter !== ALL || status !== ALL;

  const mediaBadge = (m: DrillMediaType) =>
    m === "VIDEO" ? "Video" : m === "BOTH" ? "Video+Anim" : "Animatsiya";

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold">{t("Mashqlar")}</h1>
          <p className="text-sm text-[var(--muted-foreground)]">
            {t("Animatsiya va videoli mashqlar")}
          </p>
        </div>
        <Button asChild>
          <Link href="/drills/new">
            <Plus className="h-4 w-4" />
            {t("Yangi mashq")}
          </Link>
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[220px] flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted-foreground)]" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t("Qidirish")}
            className="pl-9"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--muted-foreground)]"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
        <Select value={mediaType} onValueChange={setMediaType}>
          <SelectTrigger className="w-[160px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>{t("Barcha turlar")}</SelectItem>
            <SelectItem value="ANIMATION">{t("Animatsiya")}</SelectItem>
            <SelectItem value="VIDEO">Video</SelectItem>
            <SelectItem value="BOTH">Video+Anim</SelectItem>
          </SelectContent>
        </Select>
        <Select value={ageFilter} onValueChange={setAgeFilter}>
          <SelectTrigger className="w-[160px]">
            <SelectValue placeholder={t("Yosh toifasi")} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>{t("Barcha yoshlar")}</SelectItem>
            {(agesQ.data ?? []).map((a) => (
              <SelectItem key={a.id} value={String(a.id)}>
                {a.minAge}–{a.maxAge}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger className="w-[140px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>{t("Barcha holatlar")}</SelectItem>
            <SelectItem value="active">{t("Faol")}</SelectItem>
            <SelectItem value="hidden">{t("Yashirin")}</SelectItem>
          </SelectContent>
        </Select>
        {hasFilters && (
          <Button
            variant="ghost"
            onClick={() => {
              setSearch("");
              setMediaType(ALL);
              setAgeFilter(ALL);
              setStatus(ALL);
            }}
          >
            {t("Tozalash")}
          </Button>
        )}
      </div>

      <div className="rounded-xl border border-[var(--border)] bg-[var(--card)]">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-14">ID</TableHead>
              <TableHead>{t("Sarlavha")} (UZ)</TableHead>
              <TableHead className="hidden md:table-cell">
                {t("Sarlavha")} (RU)
              </TableHead>
              <TableHead>{t("Turi")}</TableHead>
              <TableHead>{t("Bepul")}</TableHead>
              <TableHead className="hidden lg:table-cell">
                {t("Yaratilgan")}
              </TableHead>
              <TableHead className="w-24 text-right">{t("Amallar")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {drillsQ.isLoading ? (
              Array.from({ length: 6 }).map((_, i) => (
                <TableRow key={i}>
                  {Array.from({ length: 7 }).map((__, j) => (
                    <TableCell key={j}>
                      <Skeleton className="h-5 w-full" />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : drillsQ.isError ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center text-[var(--destructive)]">
                  {apiErrorMessage(drillsQ.error)}
                </TableCell>
              </TableRow>
            ) : drills.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="py-10">
                  <EmptyState
                    icon={Activity}
                    title={t("Mashq topilmadi")}
                    description={t("Yangi mashq qo'shing")}
                    action={
                      <Button asChild>
                        <Link href="/drills/new">
                          <Plus className="h-4 w-4" />
                          {t("Yangi mashq")}
                        </Link>
                      </Button>
                    }
                  />
                </TableCell>
              </TableRow>
            ) : (
              drills.map((d) => (
                <TableRow key={d.id}>
                  <TableCell className="text-[var(--muted-foreground)]">{d.id}</TableCell>
                  <TableCell className="font-medium">
                    {d.titleUz}
                    {d.isActive === false && (
                      <Badge variant="secondary" className="ml-2">{t("Yashirin")}</Badge>
                    )}
                    {d.sourceId && (
                      <div className="text-xs font-normal text-[var(--muted-foreground)]">{d.sourceId}</div>
                    )}
                  </TableCell>
                  <TableCell className="hidden md:table-cell text-[var(--muted-foreground)]">
                    {d.titleRu}
                  </TableCell>
                  <TableCell>
                    <Badge variant={d.mediaType === "VIDEO" ? "secondary" : "default"}>
                      {mediaBadge(d.mediaType)}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {d.isFree ? (
                      <Badge variant="outline">{t("Bepul")}</Badge>
                    ) : (
                      <span className="text-xs text-[var(--muted-foreground)]">—</span>
                    )}
                  </TableCell>
                  <TableCell className="hidden lg:table-cell text-[var(--muted-foreground)]">
                    {formatDate(d.createdAt)}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center justify-end gap-1">
                      <Button asChild variant="ghost" size="icon">
                        <Link href={`/drills/${d.id}`} aria-label={t("Tahrirlash")}>
                          <Pencil className="h-4 w-4" />
                        </Link>
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setDeleteTarget(d)}
                        aria-label={t("O'chirish")}
                      >
                        <Trash2 className="h-4 w-4 text-[var(--destructive)]" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {meta && meta.total > 0 && (
        <div className="flex flex-col items-center justify-between gap-3 border-t border-[var(--border)] pt-4 sm:flex-row">
          <div className="flex items-center gap-3 text-xs text-[var(--muted-foreground)]">
            <span>
              {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, meta.total)} /{" "}
              {meta.total}
              {drillsQ.isFetching && (
                <Loader2 className="ml-2 inline h-3 w-3 animate-spin" />
              )}
            </span>
            <div className="flex items-center gap-1.5">
              <span>{t("Sahifada")}:</span>
              <Select value={String(pageSize)} onValueChange={(v) => setPageSize(Number(v))}>
                <SelectTrigger className="h-7 w-[72px] text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PAGE_SIZE_OPTIONS.map((n) => (
                    <SelectItem key={n} value={String(n)} className="text-xs">
                      {n}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="icon"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="px-2 text-xs text-[var(--muted-foreground)]">
              {page} / {Math.max(meta.totalPages, 1)}
            </span>
            <Button
              variant="outline"
              size="icon"
              onClick={() => setPage((p) => p + 1)}
              disabled={page >= Math.max(meta.totalPages, 1)}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      <Dialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("O'chirishni tasdiqlang")}</DialogTitle>
            <DialogDescription>
              {deleteTarget?.titleUz}
            </DialogDescription>
          </DialogHeader>
          <p className="text-sm text-[var(--muted-foreground)]">
            {t("Murabbiylarning rejalari va sevimlilarida bu mashq bo'lishi mumkin. O'chirish o'rniga yashirish tavsiya etiladi: mashq murabbiylarga ko'rinmaydi, lekin rejalar buzilmaydi.")}
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>
              {t("Bekor qilish")}
            </Button>
            {deleteTarget?.isActive !== false && (
              <Button
                disabled={hideMut.isPending}
                onClick={() => deleteTarget && hideMut.mutate(deleteTarget.id)}
              >
                {hideMut.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                {t("Yashirish")}
              </Button>
            )}
            <Button
              variant="destructive"
              disabled={deleteMut.isPending}
              onClick={() => deleteTarget && deleteMut.mutate(deleteTarget.id)}
            >
              {deleteMut.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              {t("O'chirish")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
