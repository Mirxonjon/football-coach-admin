"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const PAGE_SIZE_OPTIONS = [6, 12, 24, 48, 96];

/** The page number of a list: goes back to 1 whenever one of the filters (or the page size) changes. */
export function usePageOf(...filters: unknown[]) {
  const key = JSON.stringify(filters);
  const [page, setPage] = useState(1);
  const [seen, setSeen] = useState(key);
  if (seen !== key) {
    setSeen(key);
    setPage(1);
    return [1, setPage] as const;
  }
  return [page, setPage] as const;
}

export function Pagination({
  page,
  totalPages,
  total,
  limit,
  onChange,
  pageSize,
  onPageSizeChange,
  isFetching,
  className,
}: {
  page: number;
  totalPages: number;
  total: number;
  limit: number;
  onChange: (p: number) => void;
  pageSize?: number;
  onPageSizeChange?: (n: number) => void;
  isFetching?: boolean;
  className?: string;
}) {
  const { t } = useT();
  if (total <= 0) return null;

  const safeTotalPages = Math.max(totalPages, 1);
  const start = (page - 1) * limit + 1;
  const end = Math.min(page * limit, total);
  const pages = buildPageRange(page, safeTotalPages);

  return (
    <div
      className={cn(
        "flex flex-col items-center justify-between gap-3 border-t border-[var(--border)] pt-4 sm:flex-row",
        className
      )}
    >
      <div className="flex items-center gap-3 text-xs text-[var(--muted-foreground)]">
        <span>
          {start}–{end} / {total}
          {isFetching && (
            <Loader2 className="ml-2 inline h-3 w-3 animate-spin" />
          )}
        </span>
        {onPageSizeChange && (
          <div className="flex items-center gap-1.5">
            <span>{t("Sahifada")}:</span>
            <Select
              value={String(pageSize ?? limit)}
              onValueChange={(v) => onPageSizeChange(Number(v))}
            >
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
        )}
      </div>
      <div className="flex items-center gap-1">
        <Button
          variant="outline"
          size="icon"
          onClick={() => onChange(page - 1)}
          disabled={page <= 1}
          aria-label={t("Oldingi")}
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>
        {pages.map((p, i) =>
          p === "..." ? (
            <span
              key={`gap-${i}`}
              className="px-2 text-xs text-[var(--muted-foreground)]"
            >
              …
            </span>
          ) : (
            <Button
              key={p}
              variant={p === page ? "default" : "outline"}
              size="sm"
              className="min-w-9"
              onClick={() => onChange(p)}
            >
              {p}
            </Button>
          )
        )}
        <Button
          variant="outline"
          size="icon"
          onClick={() => onChange(page + 1)}
          disabled={page >= safeTotalPages}
          aria-label={t("Keyingi")}
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

function buildPageRange(current: number, total: number): (number | "...")[] {
  const pages: (number | "...")[] = [];
  const window = 1;
  for (let i = 1; i <= total; i++) {
    if (
      i === 1 ||
      i === total ||
      (i >= current - window && i <= current + window)
    ) {
      pages.push(i);
    } else if (pages[pages.length - 1] !== "...") {
      pages.push("...");
    }
  }
  return pages;
}
