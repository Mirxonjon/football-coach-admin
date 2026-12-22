"use client";

/**
 * Bilim (coaching knowledge) admin: four tabs — Maslahatlar / Yosh bosqichlari /
 * Tamoyillar / Manbalar. Content is bilingual; list fields are edited with the
 * repeatable LocListEditor. Public site reads GET /bilim (active rows only).
 */

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { bilimApi, type PrincipleDto, type SourceDto, type StageDto, type TipDto } from "@/features/bilim/bilim.api";
import type {
  BilimPrincipleRow,
  BilimSourceRow,
  BilimStageRow,
  CoachingTipRow,
  Loc,
  StageData,
} from "@/lib/api-types";
import { apiErrorMessage } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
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
import { TranslateButton } from "@/components/translate-button";
import { Pencil, Plus, Trash2 } from "lucide-react";

const QK = ["bilim-admin"] as const;

const CATEGORIES = [
  { key: "method", label: "Uslubiyat" },
  { key: "game", label: "O'yin g'oyalari" },
  { key: "kids", label: "Bolalar bilan ishlash" },
  { key: "physical", label: "Jismoniy tayyorgarlik" },
  { key: "pro", label: "Professional: taktika" },
];
const catLabel = (k: string) => CATEGORIES.find((c) => c.key === k)?.label ?? k;

const emptyStageData = (): StageData => ({
  profile: [],
  focus: { technical: [], tactical: [], physical: [], mental: [] },
  formats: [],
  session: { uz: "", ru: "" },
  coachDo: [],
  coachAvoid: [],
  heading: { uz: "", ru: "" },
  sources: [],
});

// ─── Repeatable bilingual list editor ─────────────────────────────────────
function LocListEditor({
  label,
  value,
  onChange,
}: {
  label: string;
  value: Loc[];
  onChange: (next: Loc[]) => void;
}) {
  const patch = (i: number, k: "uz" | "ru", v: string) =>
    onChange(value.map((row, j) => (j === i ? { ...row, [k]: v } : row)));
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      {value.map((row, i) => (
        <div key={i} className="flex gap-2">
          <Input
            value={row.uz}
            placeholder="UZ"
            onChange={(e) => patch(i, "uz", e.target.value)}
          />
          <Input
            value={row.ru}
            placeholder="RU"
            onChange={(e) => patch(i, "ru", e.target.value)}
          />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => onChange(value.filter((_, j) => j !== i))}
          >
            <Trash2 className="h-4 w-4 text-destructive" />
          </Button>
        </div>
      ))}
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => onChange([...value, { uz: "", ru: "" }])}
      >
        <Plus className="mr-1 h-3.5 w-3.5" /> Qator qo&apos;shish
      </Button>
    </div>
  );
}

/** uz+ru pair with a translate helper. */
function LocField({
  label,
  value,
  onChange,
  textarea,
}: {
  label: string;
  value: Loc;
  onChange: (v: Loc) => void;
  textarea?: boolean;
}) {
  const C = textarea ? Textarea : Input;
  return (
    <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
      <div className="space-y-1">
        <Label>{label} (UZ)</Label>
        <C value={value.uz} onChange={(e: React.ChangeEvent<HTMLInputElement & HTMLTextAreaElement>) => onChange({ ...value, uz: e.target.value })} />
      </div>
      <div className="space-y-1">
        <div className="flex items-center justify-between">
          <Label>{label} (RU)</Label>
          <TranslateButton
            source={value.uz}
            onTranslated={(ruText) => onChange({ ...value, ru: ruText })}
          />
        </div>
        <C value={value.ru} onChange={(e: React.ChangeEvent<HTMLInputElement & HTMLTextAreaElement>) => onChange({ ...value, ru: e.target.value })} />
      </div>
    </div>
  );
}

const confirmDelete = () => window.confirm("O'chirilsinmi? Bu amalni bekor qilib bo'lmaydi.");

function SourcesPicker({
  all,
  value,
  onChange,
}: {
  all: BilimSourceRow[];
  value: string[];
  onChange: (next: string[]) => void;
}) {
  return (
    <div className="space-y-1">
      <Label>Manbalar</Label>
      <div className="flex max-h-36 flex-wrap gap-1.5 overflow-y-auto rounded-md border p-2">
        {all.map((srcRow) => {
          const on = value.includes(srcRow.key);
          return (
            <button
              key={srcRow.key}
              type="button"
              onClick={() =>
                onChange(on ? value.filter((k) => k !== srcRow.key) : [...value, srcRow.key])
              }
              className={`rounded-full border px-2.5 py-1 text-xs ${
                on
                  ? "border-primary bg-primary text-primary-foreground"
                  : "bg-background text-muted-foreground"
              }`}
              title={`${srcRow.title} — ${srcRow.author}`}
            >
              {srcRow.key}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ─── Page ──────────────────────────────────────────────────────────────────
type Tab = "tips" | "stages" | "principles" | "sources";

export default function BilimAdminPage() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: QK, queryFn: bilimApi.all });
  const [tab, setTab] = useState<Tab>("tips");

  const invalidate = () => qc.invalidateQueries({ queryKey: QK });
  const fail = (e: unknown) => toast.error(apiErrorMessage(e));

  // ── Tips state ─────────────────────────────────────────────────────────
  const [tipOpen, setTipOpen] = useState(false);
  const [tipId, setTipId] = useState<number | null>(null);
  const [tip, setTip] = useState<TipDto>({
    category: "method",
    titleUz: "",
    titleRu: "",
    bodyUz: "",
    bodyRu: "",
    cues: [],
    isActive: true,
  });
  const [tipFilter, setTipFilter] = useState("all");
  const [tipQ, setTipQ] = useState("");

  const saveTip = useMutation({
    mutationFn: () => (tipId ? bilimApi.updateTip(tipId, tip) : bilimApi.createTip(tip)),
    onSuccess: () => {
      toast.success("Saqlandi");
      setTipOpen(false);
      invalidate();
    },
    onError: fail,
  });
  const delTip = useMutation({
    mutationFn: (id: number) => bilimApi.deleteTip(id),
    onSuccess: () => {
      toast.success("O'chirildi");
      invalidate();
    },
    onError: fail,
  });

  const openTip = (row?: CoachingTipRow) => {
    setTipId(row?.id ?? null);
    setTip(
      row
        ? {
            category: row.category,
            sourceKey: row.sourceKey ?? undefined,
            titleUz: row.titleUz,
            titleRu: row.titleRu,
            bodyUz: row.bodyUz,
            bodyRu: row.bodyRu,
            cues: row.cues ?? [],
            sortOrder: row.sortOrder,
            isActive: row.isActive,
          }
        : { category: "method", titleUz: "", titleRu: "", bodyUz: "", bodyRu: "", cues: [], isActive: true }
    );
    setTipOpen(true);
  };

  // ── Stage state ────────────────────────────────────────────────────────
  const [stageOpen, setStageOpen] = useState(false);
  const [stageId, setStageId] = useState<number | null>(null);
  const [stage, setStage] = useState<StageDto>({
    ages: "",
    titleUz: "",
    titleRu: "",
    goalUz: "",
    goalRu: "",
    data: emptyStageData(),
    isActive: true,
  });
  const patchData = (p: Partial<StageData>) =>
    setStage((st) => ({ ...st, data: { ...st.data, ...p } }));

  const saveStage = useMutation({
    mutationFn: () => (stageId ? bilimApi.updateStage(stageId, stage) : bilimApi.createStage(stage)),
    onSuccess: () => {
      toast.success("Saqlandi");
      setStageOpen(false);
      invalidate();
    },
    onError: fail,
  });
  const delStage = useMutation({
    mutationFn: (id: number) => bilimApi.deleteStage(id),
    onSuccess: () => {
      toast.success("O'chirildi");
      invalidate();
    },
    onError: fail,
  });

  const openStage = (row?: BilimStageRow) => {
    setStageId(row?.id ?? null);
    setStage(
      row
        ? {
            ages: row.ages,
            titleUz: row.titleUz,
            titleRu: row.titleRu,
            goalUz: row.goalUz,
            goalRu: row.goalRu,
            data: { ...emptyStageData(), ...row.data, focus: { ...emptyStageData().focus, ...row.data?.focus } },
            sortOrder: row.sortOrder,
            isActive: row.isActive,
          }
        : { ages: "", titleUz: "", titleRu: "", goalUz: "", goalRu: "", data: emptyStageData(), isActive: true }
    );
    setStageOpen(true);
  };

  // ── Principle state ────────────────────────────────────────────────────
  const [prOpen, setPrOpen] = useState(false);
  const [prId, setPrId] = useState<number | null>(null);
  const [pr, setPr] = useState<PrincipleDto>({
    titleUz: "",
    titleRu: "",
    ideaUz: "",
    ideaRu: "",
    tips: [],
    sources: [],
    isActive: true,
  });

  const savePr = useMutation({
    mutationFn: () => (prId ? bilimApi.updatePrinciple(prId, pr) : bilimApi.createPrinciple(pr)),
    onSuccess: () => {
      toast.success("Saqlandi");
      setPrOpen(false);
      invalidate();
    },
    onError: fail,
  });
  const delPr = useMutation({
    mutationFn: (id: number) => bilimApi.deletePrinciple(id),
    onSuccess: () => {
      toast.success("O'chirildi");
      invalidate();
    },
    onError: fail,
  });

  const openPr = (row?: BilimPrincipleRow) => {
    setPrId(row?.id ?? null);
    setPr(
      row
        ? {
            titleUz: row.titleUz,
            titleRu: row.titleRu,
            ideaUz: row.ideaUz,
            ideaRu: row.ideaRu,
            tips: row.tips ?? [],
            sources: row.sources ?? [],
            sortOrder: row.sortOrder,
            isActive: row.isActive,
          }
        : { titleUz: "", titleRu: "", ideaUz: "", ideaRu: "", tips: [], sources: [], isActive: true }
    );
    setPrOpen(true);
  };

  // ── Source state ───────────────────────────────────────────────────────
  const [srcOpen, setSrcOpen] = useState(false);
  const [srcId, setSrcId] = useState<number | null>(null);
  const [src, setSrc] = useState<SourceDto>({ key: "", title: "", author: "" });

  const saveSrc = useMutation({
    mutationFn: () => (srcId ? bilimApi.updateSource(srcId, src) : bilimApi.createSource(src)),
    onSuccess: () => {
      toast.success("Saqlandi");
      setSrcOpen(false);
      invalidate();
    },
    onError: fail,
  });
  const delSrc = useMutation({
    mutationFn: (id: number) => bilimApi.deleteSource(id),
    onSuccess: () => {
      toast.success("O'chirildi");
      invalidate();
    },
    onError: fail,
  });

  const openSrc = (row?: BilimSourceRow) => {
    setSrcId(row?.id ?? null);
    setSrc(row ? { key: row.key, title: row.title, author: row.author, sortOrder: row.sortOrder } : { key: "", title: "", author: "" });
    setSrcOpen(true);
  };

  // ── Derived ────────────────────────────────────────────────────────────
  const tips = useMemo(() => {
    const list = data?.tips ?? [];
    const q = tipQ.trim().toLowerCase();
    return list.filter(
      (row) =>
        (tipFilter === "all" || row.category === tipFilter) &&
        (!q || row.titleUz.toLowerCase().includes(q) || row.titleRu.toLowerCase().includes(q))
    );
  }, [data, tipFilter, tipQ]);

  const sources = data?.sources ?? [];

  const TABS: { key: Tab; label: string; count: number }[] = [
    { key: "tips", label: "Maslahatlar", count: data?.tips.length ?? 0 },
    { key: "stages", label: "Yosh bosqichlari", count: data?.stages.length ?? 0 },
    { key: "principles", label: "Tamoyillar", count: data?.principles.length ?? 0 },
    { key: "sources", label: "Manbalar", count: sources.length },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Bilim</h1>
          <p className="text-sm text-muted-foreground">
            Murabbiylik bilimlari: maslahatlar, yosh bosqichlari, tamoyillar va manbalar.
          </p>
        </div>
        <Button
          onClick={() =>
            tab === "tips" ? openTip() : tab === "stages" ? openStage() : tab === "principles" ? openPr() : openSrc()
          }
        >
          <Plus className="mr-1 h-4 w-4" /> Qo&apos;shish
        </Button>
      </div>

      <div className="flex flex-wrap gap-1 rounded-lg border bg-muted/40 p-1">
        {TABS.map((tabDef) => (
          <button
            key={tabDef.key}
            type="button"
            onClick={() => setTab(tabDef.key)}
            className={`rounded-md px-4 py-2 text-sm font-medium ${
              tab === tabDef.key ? "bg-background shadow text-foreground" : "text-muted-foreground"
            }`}
          >
            {tabDef.label} <span className="text-xs opacity-60">{tabDef.count}</span>
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="space-y-2">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </div>
      ) : (
        <>
          {/* ── Tips tab ── */}
          {tab === "tips" && (
            <>
              <div className="flex flex-wrap gap-2">
                <Select value={tipFilter} onValueChange={setTipFilter}>
                  <SelectTrigger className="w-56">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Barcha kategoriyalar</SelectItem>
                    {CATEGORIES.map((c) => (
                      <SelectItem key={c.key} value={c.key}>
                        {c.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Input
                  className="w-64"
                  placeholder="Qidirish…"
                  value={tipQ}
                  onChange={(e) => setTipQ(e.target.value)}
                />
              </div>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Sarlavha</TableHead>
                    <TableHead>Kategoriya</TableHead>
                    <TableHead>Manba</TableHead>
                    <TableHead>Holat</TableHead>
                    <TableHead className="w-24" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {tips.map((row) => (
                    <TableRow key={row.id}>
                      <TableCell className="max-w-[340px] truncate font-medium">{row.titleUz}</TableCell>
                      <TableCell>
                        <Badge variant="secondary">{catLabel(row.category)}</Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground">{row.sourceKey ?? "—"}</TableCell>
                      <TableCell>
                        {row.isActive ? <Badge>Faol</Badge> : <Badge variant="outline">O&apos;chiq</Badge>}
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          <Button variant="ghost" size="icon" onClick={() => openTip(row)}>
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="icon" onClick={() => confirmDelete() && delTip.mutate(row.id)}>
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </>
          )}

          {/* ── Stages tab ── */}
          {tab === "stages" && (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Yosh</TableHead>
                  <TableHead>Sarlavha</TableHead>
                  <TableHead>Holat</TableHead>
                  <TableHead className="w-24" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {(data?.stages ?? []).map((row) => (
                  <TableRow key={row.id}>
                    <TableCell className="font-semibold">{row.ages}</TableCell>
                    <TableCell>{row.titleUz}</TableCell>
                    <TableCell>
                      {row.isActive ? <Badge>Faol</Badge> : <Badge variant="outline">O&apos;chiq</Badge>}
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        <Button variant="ghost" size="icon" onClick={() => openStage(row)}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => confirmDelete() && delStage.mutate(row.id)}>
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}

          {/* ── Principles tab ── */}
          {tab === "principles" && (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Sarlavha</TableHead>
                  <TableHead>Manbalar</TableHead>
                  <TableHead>Holat</TableHead>
                  <TableHead className="w-24" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {(data?.principles ?? []).map((row) => (
                  <TableRow key={row.id}>
                    <TableCell className="font-medium">{row.titleUz}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {(row.sources ?? []).join(", ") || "—"}
                    </TableCell>
                    <TableCell>
                      {row.isActive ? <Badge>Faol</Badge> : <Badge variant="outline">O&apos;chiq</Badge>}
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        <Button variant="ghost" size="icon" onClick={() => openPr(row)}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => confirmDelete() && delPr.mutate(row.id)}>
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}

          {/* ── Sources tab ── */}
          {tab === "sources" && (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Kalit</TableHead>
                  <TableHead>Nomi</TableHead>
                  <TableHead>Muallif</TableHead>
                  <TableHead className="w-24" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {sources.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell className="font-mono text-xs">{row.key}</TableCell>
                    <TableCell className="font-medium">{row.title}</TableCell>
                    <TableCell className="text-muted-foreground">{row.author}</TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        <Button variant="ghost" size="icon" onClick={() => openSrc(row)}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => confirmDelete() && delSrc.mutate(row.id)}>
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </>
      )}

      {/* ── Tip dialog ── */}
      <Dialog open={tipOpen} onOpenChange={setTipOpen}>
        <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{tipId ? "Maslahatni tahrirlash" : "Yangi maslahat"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <div className="space-y-1">
                <Label>Kategoriya</Label>
                <Select value={tip.category} onValueChange={(v) => setTip({ ...tip, category: v })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map((c) => (
                      <SelectItem key={c.key} value={c.key}>
                        {c.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Manba</Label>
                <Select
                  value={tip.sourceKey ?? "none"}
                  onValueChange={(v) => setTip({ ...tip, sourceKey: v === "none" ? null : v })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">—</SelectItem>
                    {sources.map((srcRow) => (
                      <SelectItem key={srcRow.key} value={srcRow.key}>
                        {srcRow.key} — {srcRow.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <LocField
              label="Sarlavha"
              value={{ uz: tip.titleUz, ru: tip.titleRu }}
              onChange={(v) => setTip({ ...tip, titleUz: v.uz, titleRu: v.ru })}
            />
            <LocField
              label="Matn"
              textarea
              value={{ uz: tip.bodyUz, ru: tip.bodyRu }}
              onChange={(v) => setTip({ ...tip, bodyUz: v.uz, bodyRu: v.ru })}
            />
            <LocListEditor
              label="Amaliy ko'rsatmalar (cues)"
              value={tip.cues ?? []}
              onChange={(cues) => setTip({ ...tip, cues })}
            />
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Switch
                  checked={tip.isActive ?? true}
                  onCheckedChange={(v) => setTip({ ...tip, isActive: v })}
                />
                <Label>Faol</Label>
              </div>
              <Button onClick={() => saveTip.mutate()} disabled={saveTip.isPending || !tip.titleUz}>
                {saveTip.isPending ? "Saqlanmoqda…" : "Saqlash"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* ── Stage dialog ── */}
      <Dialog open={stageOpen} onOpenChange={setStageOpen}>
        <DialogContent className="max-h-[85vh] max-w-3xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{stageId ? "Bosqichni tahrirlash" : "Yangi bosqich"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              <div className="space-y-1">
                <Label>Yosh (masalan 8–11)</Label>
                <Input value={stage.ages} onChange={(e) => setStage({ ...stage, ages: e.target.value })} />
              </div>
            </div>
            <LocField
              label="Sarlavha"
              value={{ uz: stage.titleUz, ru: stage.titleRu }}
              onChange={(v) => setStage({ ...stage, titleUz: v.uz, titleRu: v.ru })}
            />
            <LocField
              label="Maqsad"
              textarea
              value={{ uz: stage.goalUz, ru: stage.goalRu }}
              onChange={(v) => setStage({ ...stage, goalUz: v.uz, goalRu: v.ru })}
            />
            <LocListEditor
              label="Bu yoshdagi bola (profil)"
              value={stage.data.profile}
              onChange={(profile) => patchData({ profile })}
            />
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <LocListEditor
                label="Fokus: Texnika"
                value={stage.data.focus.technical}
                onChange={(technical) => patchData({ focus: { ...stage.data.focus, technical } })}
              />
              <LocListEditor
                label="Fokus: Taktika"
                value={stage.data.focus.tactical}
                onChange={(tactical) => patchData({ focus: { ...stage.data.focus, tactical } })}
              />
              <LocListEditor
                label="Fokus: Jismoniy"
                value={stage.data.focus.physical}
                onChange={(physical) => patchData({ focus: { ...stage.data.focus, physical } })}
              />
              <LocListEditor
                label="Fokus: Ruhiy"
                value={stage.data.focus.mental}
                onChange={(mental) => patchData({ focus: { ...stage.data.focus, mental } })}
              />
            </div>
            <LocListEditor
              label="O'yin formatlari"
              value={stage.data.formats}
              onChange={(formats) => patchData({ formats })}
            />
            <LocField
              label="Mashg'ulot tuzilishi"
              textarea
              value={stage.data.session}
              onChange={(session) => patchData({ session })}
            />
            <LocListEditor
              label="Murabbiy nima qilsin"
              value={stage.data.coachDo}
              onChange={(coachDo) => patchData({ coachDo })}
            />
            <LocListEditor
              label="Nimadan qochish kerak"
              value={stage.data.coachAvoid}
              onChange={(coachAvoid) => patchData({ coachAvoid })}
            />
            <LocField
              label="Bosh bilan zarba (xavfsizlik)"
              textarea
              value={stage.data.heading}
              onChange={(heading) => patchData({ heading })}
            />
            <SourcesPicker
              all={sources}
              value={stage.data.sources}
              onChange={(sourcesSel) => patchData({ sources: sourcesSel })}
            />
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Switch
                  checked={stage.isActive ?? true}
                  onCheckedChange={(v) => setStage({ ...stage, isActive: v })}
                />
                <Label>Faol</Label>
              </div>
              <Button
                onClick={() => saveStage.mutate()}
                disabled={saveStage.isPending || !stage.titleUz || !stage.ages}
              >
                {saveStage.isPending ? "Saqlanmoqda…" : "Saqlash"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* ── Principle dialog ── */}
      <Dialog open={prOpen} onOpenChange={setPrOpen}>
        <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{prId ? "Tamoyilni tahrirlash" : "Yangi tamoyil"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <LocField
              label="Sarlavha"
              value={{ uz: pr.titleUz, ru: pr.titleRu }}
              onChange={(v) => setPr({ ...pr, titleUz: v.uz, titleRu: v.ru })}
            />
            <LocField
              label="G'oya"
              textarea
              value={{ uz: pr.ideaUz, ru: pr.ideaRu }}
              onChange={(v) => setPr({ ...pr, ideaUz: v.uz, ideaRu: v.ru })}
            />
            <LocListEditor
              label="Amaliy maslahatlar"
              value={pr.tips ?? []}
              onChange={(tipsL) => setPr({ ...pr, tips: tipsL })}
            />
            <SourcesPicker
              all={sources}
              value={pr.sources ?? []}
              onChange={(sourcesSel) => setPr({ ...pr, sources: sourcesSel })}
            />
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Switch
                  checked={pr.isActive ?? true}
                  onCheckedChange={(v) => setPr({ ...pr, isActive: v })}
                />
                <Label>Faol</Label>
              </div>
              <Button onClick={() => savePr.mutate()} disabled={savePr.isPending || !pr.titleUz}>
                {savePr.isPending ? "Saqlanmoqda…" : "Saqlash"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* ── Source dialog ── */}
      <Dialog open={srcOpen} onOpenChange={setSrcOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{srcId ? "Manbani tahrirlash" : "Yangi manba"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1">
              <Label>Kalit (lotincha, masalan beale60)</Label>
              <Input value={src.key} onChange={(e) => setSrc({ ...src, key: e.target.value })} />
            </div>
            <div className="space-y-1">
              <Label>Nomi</Label>
              <Input value={src.title} onChange={(e) => setSrc({ ...src, title: e.target.value })} />
            </div>
            <div className="space-y-1">
              <Label>Muallif</Label>
              <Input value={src.author} onChange={(e) => setSrc({ ...src, author: e.target.value })} />
            </div>
            <div className="flex justify-end">
              <Button
                onClick={() => saveSrc.mutate()}
                disabled={saveSrc.isPending || !src.key || !src.title}
              >
                {saveSrc.isPending ? "Saqlanmoqda…" : "Saqlash"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
