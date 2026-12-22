"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, History } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { navItems } from "@/components/shell/sidebar-nav";
import { auditApi } from "@/features/audit/audit.api";
import { apiErrorMessage } from "@/lib/api";
import type { AuditLogRow } from "@/lib/api-types";
import { useT } from "@/lib/i18n";
import { formatDateTime } from "@/lib/utils";

const LIMIT = 50;
/** Sections whose API name differs from the page address. */
const PAGE_OF: Record<string, string> = { wallet: "subscriptions" };

function describe(row: AuditLogRow) {
  const parts = row.route.replace(/^\/(admin\/)?/, "").split("/");
  // "/admin/:type(...)": the section is the first part of the target
  const section = parts[0].startsWith(":") ? (row.target?.split("/")[0] ?? "") : parts[0];
  const href = `/${PAGE_OF[section] ?? section}`;
  const action =
    section === "notifications"
      ? "Yubordi"
      : row.method === "DELETE"
        ? "O'chirdi"
        : row.method === "POST"
          ? "Qo'shdi"
          : "O'zgartirdi";
  return { section: navItems.find((n) => n.href === href)?.label ?? section, action };
}

export default function AuditPage() {
  const { t } = useT();
  const [page, setPage] = useState(1);
  const q = useQuery({
    queryKey: ["audit", page],
    queryFn: () => auditApi.list(page, LIMIT),
    placeholderData: (prev) => prev,
    staleTime: 0,
  });
  const rows = q.data?.data ?? [];
  const totalPages = q.data?.meta?.totalPages ?? 1;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{t("Amallar jurnali")}</h1>
        <p className="text-sm text-[var(--muted-foreground)]">
          {t("Adminlar panelda nimani o'zgartirgani. Kiritilgan qiymatlar saqlanmaydi, faqat maydon nomlari.")}
        </p>
      </div>

      <Card>
        <CardContent className="p-0">
          {q.isLoading ? (
            <div className="space-y-2 p-6">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </div>
          ) : q.isError || !rows.length ? (
            <div className="p-6">
              <EmptyState
                icon={History}
                title={q.isError ? t("Yuklab bo'lmadi") : t("Hozircha yozuv yo'q")}
                description={
                  q.isError ? apiErrorMessage(q.error) : t("Admin biror narsani o'zgartirsa, shu yerda ko'rinadi.")
                }
              />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("Vaqt")}</TableHead>
                  <TableHead>{t("Admin")}</TableHead>
                  <TableHead>{t("Amal")}</TableHead>
                  <TableHead>{t("Bo'lim")}</TableHead>
                  <TableHead>{t("Yozuv")}</TableHead>
                  <TableHead>{t("Maydonlar")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((r) => {
                  const d = describe(r);
                  const name = [r.user?.firstName, r.user?.lastName].filter(Boolean).join(" ");
                  return (
                    <TableRow key={r.id}>
                      <TableCell className="whitespace-nowrap">{formatDateTime(r.createdAt)}</TableCell>
                      <TableCell>
                        <div className="font-medium">{name || r.user?.email || r.user?.phone || "—"}</div>
                        {name && (
                          <div className="text-xs text-[var(--muted-foreground)]">{r.user?.email ?? r.user?.phone}</div>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge variant={r.method === "DELETE" ? "destructive" : "secondary"}>{t(d.action)}</Badge>
                      </TableCell>
                      <TableCell>
                        <div>{t(d.section)}</div>
                        <div className="font-mono text-xs text-[var(--muted-foreground)]">{r.route}</div>
                      </TableCell>
                      <TableCell className="max-w-56 break-all font-mono text-xs">{r.target ?? "—"}</TableCell>
                      <TableCell className="max-w-72 text-xs text-[var(--muted-foreground)]">
                        {r.fields.join(", ") || "—"}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {totalPages > 1 && (
        <div className="flex items-center justify-end gap-3 text-sm">
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>
            <ChevronLeft className="h-4 w-4" />
            {t("Oldingi")}
          </Button>
          <span>
            {page} / {totalPages}
          </span>
          <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>
            {t("Keyingi")}
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      )}
    </div>
  );
}
