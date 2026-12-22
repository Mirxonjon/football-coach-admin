"use client";

import { useEffect, useRef, useState } from "react";
import { Play, Pause, RotateCcw, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { AnimFieldItem, DrillAnimation } from "@/lib/api-types";

const W = 200;
const H = 110;
const STEP_MS = 950;
const COLOR_A = "#1f6b4a";
const COLOR_B = "#c0392b";

type Tool =
  | "move"
  | "playerA"
  | "playerB"
  | "ball"
  | "cone"
  | "minigoal"
  | "hurdle"
  | "ladder"
  | "delete";

type EdActor = {
  id: string;
  kind: "player" | "ball";
  color: string;
  num?: number;
  frames: [number, number][];
};
type EdField = {
  id: string;
  type: "cone" | "minigoal" | "hurdle" | "ladder";
  x: number;
  y: number;
  /** as it was stored, so its color, size etc. are not lost */
  src?: AnimFieldItem;
};
const EDITABLE = ["cone", "minigoal", "hurdle", "ladder"];
type DragTarget = { kind: "actor" | "field"; id: string } | null;

const clamp = (v: number, min: number, max: number) =>
  Math.max(min, Math.min(max, v));
const lerp = (a: number, b: number, f: number) => a + (b - a) * f;

function parseInitial(value?: DrillAnimation | null) {
  const steps = Math.max(
    1,
    value?.steps ??
      Math.max(1, ...((value?.actors ?? []).map((a) => a.path?.length ?? 1) as number[]), 1),
  );
  const actors: EdActor[] = (value?.actors ?? []).map((a, i) => {
    const path = (a.path?.length ? a.path : [[W / 2, H / 2]]) as [number, number][];
    const frames: [number, number][] = [];
    for (let k = 0; k < steps; k++) frames.push(path[Math.min(k, path.length - 1)]);
    return {
      id: a.id || `a${i}`,
      kind: a.kind === "ball" ? "ball" : "player",
      color: a.color || COLOR_A,
      num: a.num,
      frames,
    };
  });
  const field: EdField[] = (value?.field ?? [])
    .filter((f) => EDITABLE.includes(f.type))
    .map((f, i) => ({
      id: `f${i}`,
      type: f.type as EdField["type"],
      x: f.x ?? W / 2,
      y: f.y ?? H / 2,
      src: f,
    }));
  // goals, lines, text and marks: shown and kept, but not editable here
  const fixed = (value?.field ?? []).filter((f) => !EDITABLE.includes(f.type));
  return { actors, field, fixed, steps };
}

const TOOLBTN =
  "rounded-md border px-2.5 py-1 text-xs transition-colors cursor-pointer";

export function DrillAnimationEditor({
  value,
  onChange,
  t,
}: {
  value?: DrillAnimation | null;
  onChange: (data: DrillAnimation) => void;
  t: (uz: string, ru: string) => string;
}) {
  const [actors, setActors] = useState<EdActor[]>(() => parseInitial(value).actors);
  const [field, setField] = useState<EdField[]>(() => parseInitial(value).field);
  const [fixed, setFixed] = useState<AnimFieldItem[]>(() => parseInitial(value).fixed);
  const [stepCount, setStepCount] = useState(() => parseInitial(value).steps);
  const [step, setStep] = useState(0);
  const [tool, setTool] = useState<Tool>("move");
  const [playing, setPlaying] = useState(false);
  const [playT, setPlayT] = useState(0);

  const svgRef = useRef<SVGSVGElement | null>(null);
  const dragRef = useRef<DragTarget>(null);
  const idRef = useRef(1000);
  const nextId = (p: string) => `${p}${idRef.current++}`;

  // Emit the canonical animation only after the admin edits the diagram: emitting the parsed copy on
  // mount would replace the stored animation with this editor's reduced form (goals, lines, text lost).
  const initialRef = useRef<{ actors: EdActor[]; field: EdField[]; fixed: AnimFieldItem[]; steps: number } | null>(null);
  if (initialRef.current === null) initialRef.current = { actors, field, fixed, steps: stepCount };
  useEffect(() => {
    const init = initialRef.current!;
    if (actors === init.actors && field === init.field && fixed === init.fixed && stepCount === init.steps) return;
    onChange({
      ...value,
      width: W,
      height: H,
      steps: stepCount,
      speed: value?.speed ?? 0.8,
      field: [...fixed, ...field.map((f) => ({ ...f.src, type: f.type, x: f.x, y: f.y }))],
      actors: actors.map((a) => ({
        id: a.id,
        kind: a.kind,
        color: a.color,
        num: a.num,
        path: a.frames,
      })),
      ball: actors.filter((a) => a.kind === "ball").map((a) => a.id),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [actors, field, fixed, stepCount]);

  useEffect(() => {
    if (!playing || stepCount <= 1) return;
    const max = stepCount - 1;
    let raf = 0;
    let last: number | null = null;
    let acc = playT;
    const loop = (ts: number) => {
      if (last == null) last = ts;
      acc += (ts - last) / STEP_MS;
      last = ts;
      if (acc >= max) {
        setPlayT(max);
        setPlaying(false);
        return;
      }
      setPlayT(acc);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, stepCount]);

  const toPitch = (clientX: number, clientY: number): [number, number] => {
    const svg = svgRef.current;
    if (!svg) return [0, 0];
    const rect = svg.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * W;
    const y = ((clientY - rect.top) / rect.height) * H;
    return [clamp(x, 2, W - 2), clamp(y, 2, H - 2)];
  };

  const teamCount = (color: string) =>
    actors.filter((a) => a.kind === "player" && a.color === color).length;

  const addActor = (kind: "player" | "ball", color: string, x: number, y: number) =>
    setActors((prev) => [
      ...prev,
      {
        id: nextId(kind === "ball" ? "b" : "p"),
        kind,
        color,
        num: kind === "player" ? teamCount(color) + 1 : undefined,
        frames: Array.from({ length: stepCount }, () => [x, y] as [number, number]),
      },
    ]);

  const addField = (type: EdField["type"], x: number, y: number) =>
    setField((prev) => [...prev, { id: nextId("f"), type, x, y }]);

  const onPitchPointerDown = (e: React.PointerEvent) => {
    if (playing) return;
    const [x, y] = toPitch(e.clientX, e.clientY);
    if (tool === "playerA") return addActor("player", COLOR_A, x, y);
    if (tool === "playerB") return addActor("player", COLOR_B, x, y);
    if (tool === "ball") return addActor("ball", "#fff", x, y);
    if (tool === "cone" || tool === "minigoal" || tool === "hurdle" || tool === "ladder")
      return addField(tool, x, y);
  };

  const startDrag = (e: React.PointerEvent, target: DragTarget) => {
    e.stopPropagation();
    if (playing) return;
    if (tool === "delete") {
      if (target?.kind === "actor")
        setActors((prev) => prev.filter((a) => a.id !== target.id));
      else if (target?.kind === "field")
        setField((prev) => prev.filter((f) => f.id !== target!.id));
      return;
    }
    dragRef.current = target;
    svgRef.current?.setPointerCapture(e.pointerId);
  };

  const onSvgPointerMove = (e: React.PointerEvent) => {
    const drag = dragRef.current;
    if (!drag) return;
    const [x, y] = toPitch(e.clientX, e.clientY);
    if (drag.kind === "actor") {
      setActors((prev) =>
        prev.map((a) => {
          if (a.id !== drag.id) return a;
          const frames = a.frames.slice();
          frames[step] = [x, y];
          return { ...a, frames };
        }),
      );
    } else {
      setField((prev) => prev.map((f) => (f.id === drag.id ? { ...f, x, y } : f)));
    }
  };

  const onSvgPointerUp = (e: React.PointerEvent) => {
    if (dragRef.current) {
      dragRef.current = null;
      try {
        svgRef.current?.releasePointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }
    }
  };

  const addStep = () => {
    setActors((prev) =>
      prev.map((a) => ({ ...a, frames: [...a.frames, a.frames[a.frames.length - 1]] })),
    );
    setStepCount((c) => c + 1);
    setStep(stepCount);
    setPlaying(false);
  };

  const deleteStep = () => {
    if (stepCount <= 1) return;
    setActors((prev) =>
      prev.map((a) => ({ ...a, frames: a.frames.filter((_, i) => i !== step) })),
    );
    setStepCount((c) => c - 1);
    setStep((cur) => Math.max(0, Math.min(cur, stepCount - 2)));
  };

  const clearAll = () => {
    setActors([]);
    setField([]);
    setFixed([]);
    setStepCount(1);
    setStep(0);
    setPlaying(false);
  };

  const togglePlay = () => {
    if (stepCount <= 1) return;
    if (playT >= stepCount - 1) setPlayT(0);
    setPlaying((p) => !p);
  };

  const displayPos = (a: EdActor): [number, number] => {
    if (playing || playT > 0) {
      const i = Math.floor(playT);
      const f = playT - i;
      const p0 = a.frames[Math.min(i, a.frames.length - 1)];
      const p1 = a.frames[Math.min(i + 1, a.frames.length - 1)];
      return [lerp(p0[0], p1[0], f), lerp(p0[1], p1[1], f)];
    }
    return a.frames[Math.min(step, a.frames.length - 1)];
  };

  const boxH = Math.min(40, H * 0.5);
  const boxY = (H - boxH) / 2;

  const tools: { key: Tool; label: string; danger?: boolean }[] = [
    { key: "move", label: t("Surish", "Двигать") },
    { key: "playerA", label: t("O'yinchi A", "Игрок A") },
    { key: "playerB", label: t("O'yinchi B", "Игрок B") },
    { key: "ball", label: t("To'p", "Мяч") },
    { key: "cone", label: t("Konus", "Конус") },
    { key: "minigoal", label: t("Darvoza", "Ворота") },
    { key: "hurdle", label: t("To'siq", "Барьер") },
    { key: "ladder", label: t("Narvon", "Лестница") },
    { key: "delete", label: t("O'chirish", "Удалить"), danger: true },
  ];

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-1.5">
        {tools.map((tl) => (
          <button
            key={tl.key}
            type="button"
            onClick={() => setTool(tl.key)}
            className={cn(
              TOOLBTN,
              tool === tl.key
                ? tl.danger
                  ? "border-[var(--destructive)] bg-[var(--destructive)] text-white"
                  : "border-[var(--primary)] bg-[var(--primary)] text-white"
                : "border-[var(--border)] bg-[var(--background)] text-[var(--muted-foreground)] hover:border-[var(--primary)]",
            )}
          >
            {tl.label}
          </button>
        ))}
        <button
          type="button"
          onClick={clearAll}
          className={cn(
            TOOLBTN,
            "border-[var(--border)] bg-[var(--background)] text-[var(--muted-foreground)]",
          )}
        >
          {t("Tozalash", "Очистить")}
        </button>
      </div>

      <div
        className="w-full overflow-hidden rounded-xl"
        style={{ aspectRatio: `${W} / ${H}`, touchAction: "none" }}
      >
        <svg
          ref={svgRef}
          viewBox={`0 0 ${W} ${H}`}
          className="block h-full w-full"
          style={{ touchAction: "none" }}
          onPointerMove={onSvgPointerMove}
          onPointerUp={onSvgPointerUp}
          onPointerLeave={onSvgPointerUp}
        >
          <defs>
            <marker id="dae-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
              <path d="M0,0 L10,5 L0,10 z" fill="#f5c542" />
            </marker>
          </defs>

          <g onPointerDown={onPitchPointerDown}>
            <rect x="1" y="1" width={W - 2} height={H - 2} rx="3" fill="#2e8b57" stroke="rgba(255,255,255,0.85)" strokeWidth={0.8} />
            <line x1={W / 2} y1="1" x2={W / 2} y2={H - 1} stroke="rgba(255,255,255,0.7)" strokeWidth={0.6} />
            <circle cx={W / 2} cy={H / 2} r={Math.min(W, H) * 0.12} fill="none" stroke="rgba(255,255,255,0.7)" strokeWidth={0.6} />
            <rect x="1" y={boxY} width={W * 0.11} height={boxH} fill="none" stroke="rgba(255,255,255,0.7)" strokeWidth={0.6} />
            <rect x={W - 1 - W * 0.11} y={boxY} width={W * 0.11} height={boxH} fill="none" stroke="rgba(255,255,255,0.7)" strokeWidth={0.6} />
          </g>

          {fixed.map((f, i) => {
            const c = f.color ?? "#fff";
            const x = f.x ?? 0;
            const y = f.y ?? 0;
            return (
              <g key={`x${i}`} style={{ pointerEvents: "none" }}>
                {f.x2 != null && f.y2 != null ? (
                  <line x1={x} y1={y} x2={f.x2} y2={f.y2} stroke={c} strokeWidth={0.8} />
                ) : f.type === "text" ? (
                  <text x={x} y={y} fontSize={f.size ?? 5} fill={c} textAnchor="middle">{f.text}</text>
                ) : f.type === "goal" ? (
                  <rect x={x - 2} y={y - 8} width={4} height={16} fill="none" stroke={c} strokeWidth={0.8} />
                ) : (
                  <circle cx={x} cy={y} r={1.5} fill={c} />
                )}
              </g>
            );
          })}

          {field.map((f) => (
            <g key={f.id} onPointerDown={(e) => startDrag(e, { kind: "field", id: f.id })} style={{ cursor: "grab" }}>
              <FieldGlyph item={f} />
            </g>
          ))}

          {!playing &&
            actors.map((a) =>
              a.frames.length > 1 ? (
                <polyline
                  key={`p-${a.id}`}
                  points={a.frames.map((p) => p.join(",")).join(" ")}
                  fill="none"
                  stroke={a.kind === "ball" ? "#f5c542" : "rgba(255,255,255,0.85)"}
                  strokeWidth={0.9}
                  strokeDasharray={a.kind === "ball" ? "1.5 1.5" : "2.5 2"}
                  markerEnd="url(#dae-arrow)"
                />
              ) : null,
            )}

          {actors.map((a) => {
            const [x, y] = displayPos(a);
            if (a.kind === "ball")
              return (
                <g key={a.id} style={{ cursor: "grab" }} onPointerDown={(e) => startDrag(e, { kind: "actor", id: a.id })}>
                  <BallGlyph x={x} y={y} r={2.6} />
                  {/* invisible hit area so the detailed ball stays easy to grab */}
                  <circle cx={x} cy={y} r={3.6} fill="transparent" />
                </g>
              );
            return (
              <g key={a.id} onPointerDown={(e) => startDrag(e, { kind: "actor", id: a.id })} style={{ cursor: "grab" }}>
                <circle cx={x} cy={y} r={4.4} fill={a.color} stroke="#fff" strokeWidth={0.7} />
                {a.num != null && (
                  <text x={x} y={y} dy="1.5" fontSize={4} fontWeight={700} fill="#fff" textAnchor="middle" style={{ pointerEvents: "none" }}>
                    {a.num}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={togglePlay} disabled={stepCount <= 1} className={cn(TOOLBTN, "border-[var(--border)] disabled:opacity-40")}>
          {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
        </button>
        <button
          type="button"
          onClick={() => {
            setPlaying(false);
            setPlayT(0);
            setStep((v) => Math.max(0, v - 1));
          }}
          disabled={step === 0}
          className={cn(TOOLBTN, "border-[var(--border)] disabled:opacity-40")}
        >
          ‹
        </button>
        <span className="text-xs text-[var(--muted-foreground)]">
          {t("Qadam", "Шаг")} {step + 1}/{stepCount}
        </span>
        <button
          type="button"
          onClick={() => {
            setPlaying(false);
            setPlayT(0);
            setStep((v) => Math.min(stepCount - 1, v + 1));
          }}
          disabled={step >= stepCount - 1}
          className={cn(TOOLBTN, "border-[var(--border)] disabled:opacity-40")}
        >
          ›
        </button>
        <button type="button" onClick={addStep} className={cn(TOOLBTN, "border-[var(--primary)] bg-[var(--primary)] font-medium text-white")}>
          + {t("Qadam", "Шаг")}
        </button>
        <button type="button" onClick={deleteStep} disabled={stepCount <= 1} className={cn(TOOLBTN, "border-[var(--border)] disabled:opacity-40")}>
          <Trash2 className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => {
            setPlaying(false);
            setPlayT(0);
            setStep(0);
          }}
          className={cn(TOOLBTN, "border-[var(--border)]")}
          title={t("Boshiga", "В начало")}
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>
      </div>

      <p className="text-xs text-[var(--muted-foreground)]">
        {t(
          "Asbobni tanlang va maydonga bosib qo'ying. «Surish» bilan torting. Harakat uchun «+ Qadam» bosib, o'yinchini yangi joyga suring.",
          "Выберите инструмент и нажмите на поле. «Двигать» — перетаскивайте. Для движения «+ Шаг» и переместите игрока.",
        )}
      </p>
    </div>
  );
}

// Equipment artwork ported from the Pro Football source (BookPitch.tsx) so the
// admin editor matches the user-web tactic board 1:1.
function FieldGlyph({ item }: { item: EdField }) {
  const { x, y, type } = item;
  if (type === "cone")
    return (
      <g transform={`translate(${x} ${y})`}>
        <ellipse cx={0.4} cy={2.3} rx={3.3} ry={1} fill="rgba(0,0,0,.25)" />
        <path d="M-3.1 2.4H3.1L2.6 1.5H-2.6Z" fill="#F28A30" stroke="rgba(0,0,0,.35)" strokeWidth={0.3} />
        <path d="M-2.3 1.6L-0.45 -3.4H0.45L2.3 1.6Z" fill="#F28A30" stroke="rgba(0,0,0,.35)" strokeWidth={0.3} />
        <path d="M-1.45 -0.7L-0.95 -2H0.95L1.45 -0.7Z" fill="#fff" opacity={0.92} />
        <path d="M0.2 -3.3L2.1 1.5H1Z" fill="rgba(0,0,0,.14)" />
      </g>
    );
  if (type === "minigoal")
    return (
      <g>
        <defs>
          <pattern id="pfnet-adm" width="1.6" height="1.6" patternUnits="userSpaceOnUse">
            <rect width="1.6" height="1.6" fill="rgba(255,255,255,.25)" />
            <path d="M0 0L1.6 1.6M1.6 0L0 1.6" stroke="rgba(255,255,255,.55)" strokeWidth={0.25} />
          </pattern>
        </defs>
        <rect x={x - 3.9} y={y - 0.9} width={9} height={3} fill="rgba(0,0,0,.22)" />
        <rect x={x - 4.5} y={y - 1.5} width={9} height={3} fill="url(#pfnet-adm)" stroke="#fff" strokeOpacity={0.85} strokeWidth={0.45} />
        <path d={`M${x - 4.5} ${y - 1.5}H${x + 4.5}`} stroke="#E3463B" strokeWidth={1.1} strokeLinecap="round" />
      </g>
    );
  if (type === "hurdle")
    return <path d={`M${x - 4} ${y}H${x + 4}`} stroke="#F6D83A" strokeWidth={1.8} strokeLinecap="round" />;
  // ladder: two rails with rungs every 4 units
  const rungs = Array.from({ length: 5 }, (_, j) => {
    const rx = x - 8 + 4 * j;
    return <line key={j} x1={rx} y1={y - 3} x2={rx} y2={y + 3} />;
  });
  return (
    <g stroke="#F6D83A" strokeWidth={0.8}>
      {rungs}
      <line x1={x - 8} y1={y - 3} x2={x + 8} y2={y - 3} />
      <line x1={x - 8} y1={y + 3} x2={x + 8} y2={y + 3} />
    </g>
  );
}

/** PF football: panels, seams, shade ring and highlight (BookPitch soccerBall). */
function BallGlyph({ x, y, r = 2.6 }: { x: number; y: number; r?: number }) {
  const P = (a: number, d: number): string => {
    const t = (a * Math.PI) / 180;
    return (x + Math.cos(t) * d).toFixed(2) + " " + (y + Math.sin(t) * d).toFixed(2);
  };
  const centre = Array.from({ length: 5 }, (_, i) => P(-90 + i * 72, r * 0.33));
  const patches = Array.from({ length: 5 }, (_, i) => {
    const a = -54 + i * 72;
    return `M${P(a - 11, r * 0.74)}L${P(a - 19, r)}A${r} ${r} 0 0 1 ${P(a + 19, r)}L${P(a + 11, r * 0.74)}Z`;
  });
  const seams = Array.from({ length: 5 }, (_, i) => `M${P(-90 + i * 72, r * 0.33)}L${P(-90 + i * 72, r * 0.7)}`);
  return (
    <g>
      <ellipse cx={x + r * 0.25} cy={y + r * 0.95} rx={r * 0.95} ry={r * 0.32} fill="rgba(0,0,0,.28)" />
      <circle cx={x} cy={y} r={r} fill="#FCFCFC" />
      <path d={seams.join("")} stroke="#9AA3A0" strokeWidth={r * 0.07} fill="none" />
      <path d={"M" + centre.join("L") + "Z"} fill="#1B1F1D" />
      <path d={patches.join("")} fill="#1B1F1D" />
      <circle cx={x} cy={y} r={r} fill="none" stroke="#3A423E" strokeWidth={r * 0.07} />
      <ellipse cx={x - r * 0.38} cy={y - r * 0.42} rx={r * 0.26} ry={r * 0.16} fill="rgba(255,255,255,.85)" transform={`rotate(-35 ${(x - r * 0.38).toFixed(2)} ${(y - r * 0.42).toFixed(2)})`} />
    </g>
  );
}
