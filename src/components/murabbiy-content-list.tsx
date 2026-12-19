"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Loader2, Pencil, Plus, Search, Trash2, X, type LucideIcon } from "lucide-react";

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
import type { MurabbiyContentRow, TextPair } from "@/lib/api-types";
import { apiErrorMessage } from "@/lib/api";
import { useBiLang, useT } from "@/lib/i18n";

const ALL = "all";
/** PF age groups (TEMPLATE_AGES / SEASON_AGES on the user site). */
export const PF_AGES = ["5–6", "7–8", "9–10", "11–12", "13–14", "15–17", "Pro"];

type Api<D> = {
  list: () => Promise<MurabbiyContentRow<D>[]>;
  update: (id: number, body: { isActive: boolean }) => Promise<unknown>;
  remove: (id: number) => Promise<void>;
};

/**
 * List page for the Murabbiy module's ready plans and season programmes: both tables are
 * "key + ages + PF object in data" with the same flags, so one list serves both.
 */
export function MurabbiyContentList<D extends { title: TextPair }>({
  queryKey,
  api,
  basePath,
  title,
  subtitle,
  newLabel,
  icon,
  summary,
  deleteWarning,
}: {
  queryKey: string;
  api: Api<D>;
  basePath: string;
  title: string;
  subtitle: string;
  newLabel: string;
  icon: LucideIcon;
  /** short description of what is inside (e.g. "8 mashq") */
  summary: (d: D) => string;
  deleteWarning: string;
}) {
  const { t } = useT();
  const bi = useBiLang();
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [age, setAge] = useState(ALL);
  const [status, setStatus] = useState(ALL);
  const [deleteTarget, setDeleteTarget] = useState<MurabbiyContentRow<D> | null>(null);

  const q = useQuery({ queryKey: [queryKey], queryFn: api.list });

  const rows = useMemo(() => {
    const s = search.trim().toLowerCase();
    return (q.data ?? []).filter(
      (r) =>
        (age === ALL || r.ages === age) &&
        (status === ALL || r.isActive === (status === "active")) &&
        (!s ||
          r.key.toLowerCase().includes(s) ||
          r.data.title?.uz?.toLowerCase().includes(s) ||
          r.data.title?.ru?.toLowerCase().includes(s)),
    );
  }, [q.data, search, age, status]);

  const done = (msg: string) => () => {
    toast.success(msg);
    qc.invalidateQueries({ queryKey: [queryKey] });
    setDeleteTarget(null);
  };
  const deleteMut = useMutation({
    mutationFn: (id: number) => api.remove(id),
    onSuccess: done(t("O'chirildi")),
    onError: (e) => toast.error(apiErrorMessage(e)),
  });
  const hideMut = useMutation({
    mutationFn: (id: number) => api.update(id, { isActive: false }),
    onSuccess: done(t("Yashirildi")),
    onError: (e) => toast.error(apiErrorMessage(e)),
  });

  const Icon = icon;
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold">{title}</h1>
          <p className="text-sm text-[var(--muted-foreground)]">{subtitle}</p>
        </div>
        <Button asChild>
          <Link href={`${basePath}/new`}>
            <Plus className="h-4 w-4" />
            {newLabel}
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
              aria-label={t("Tozalash")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--muted-foreground)]"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
        <Select value={age} onValueChange={setAge}>
          <SelectTrigger className="w-[140px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>{t("Barcha yoshlar")}</SelectItem>
            {PF_AGES.map((a) => (
              <SelectItem key={a} value={a}>
                {a}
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
      </div>

      <div className="rounded-xl border border-[var(--border)] bg-[var(--card)]">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("Kalit")}</TableHead>
              <TableHead>{t("Sarlavha")}</TableHead>
              <TableHead>{t("Yosh")}</TableHead>
              <TableHead className="hidden md:table-cell">{t("Tarkibi")}</TableHead>
              <TableHead>{t("Bepul")}</TableHead>
              <TableHead className="w-24 text-right">{t("Amallar")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {q.isLoading ? (
              Array.from({ length: 6 }).map((_, i) => (
                <TableRow key={i}>
                  {Array.from({ length: 6 }).map((__, j) => (
                    <TableCell key={j}>
                      <Skeleton className="h-5 w-full" />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : q.isError ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center text-[var(--destructive)]">
                  {apiErrorMessage(q.error)}
                </TableCell>
              </TableRow>
            ) : rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="py-10">
                  <EmptyState icon={Icon} title={t("Hech narsa topilmadi")} />
                </TableCell>
              </TableRow>
            ) : (
              rows.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="font-mono text-xs text-[var(--muted-foreground)]">
                    {r.key}
                  </TableCell>
                  <TableCell className="font-medium">
                    {bi.primary(r.data.title?.uz, r.data.title?.ru)}
                    {!r.isActive && (
                      <Badge variant="secondary" className="ml-2">
                        {t("Yashirin")}
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell>{r.ages}</TableCell>
                  <TableCell className="hidden md:table-cell text-[var(--muted-foreground)]">
                    {summary(r.data)}
                  </TableCell>
                  <TableCell>
                    {r.isFree ? (
                      <Badge variant="outline">{t("Bepul")}</Badge>
                    ) : (
                      <span className="text-xs text-[var(--muted-foreground)]">—</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center justify-end gap-1">
                      <Button asChild variant="ghost" size="icon">
                        <Link href={`${basePath}/${r.id}`} aria-label={t("Tahrirlash")}>
                          <Pencil className="h-4 w-4" />
                        </Link>
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setDeleteTarget(r)}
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
      {q.data && (
        <p className="text-xs text-[var(--muted-foreground)]">
          {rows.length} / {q.data.length}
        </p>
      )}

      <Dialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("O'chirishni tasdiqlang")}</DialogTitle>
            <DialogDescription>
              {deleteTarget && bi.primary(deleteTarget.data.title?.uz, deleteTarget.data.title?.ru)}
            </DialogDescription>
          </DialogHeader>
          <p className="text-sm text-[var(--muted-foreground)]">{deleteWarning}</p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>
              {t("Bekor qilish")}
            </Button>
            {deleteTarget?.isActive && (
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
