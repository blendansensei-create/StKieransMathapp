import React, { useCallback, useEffect, useRef } from "react";
import { Eraser, PenTool, Trash2, Undo2 } from "lucide-react";

export interface InkPoint {
  /** Normalized 0..1 relative to canvas width */
  x: number;
  /** Normalized 0..1 relative to canvas height */
  y: number;
}

export interface InkStroke {
  id: string;
  color: string;
  /** Stroke width in CSS pixels (at reference size) */
  width: number;
  isEraser: boolean;
  points: InkPoint[];
}

export const BOARD_PEN_COLOURS = [
  { name: "Black", hex: "#0F172A" },
  { name: "Blue", hex: "#1D4ED8" },
  { name: "Red", hex: "#DC2626" },
  { name: "Green", hex: "#047857" },
] as const;

interface WhiteboardInkOverlayProps {
  active: boolean;
  strokes: InkStroke[];
  penColor: string;
  isEraser: boolean;
  penSize?: number;
  onAddStroke: (stroke: InkStroke) => void;
}

/**
 * Transparent, touch- and stylus-friendly HTML5 Canvas drawing overlay.
 * Uses Pointer Events with setPointerCapture and touch-action: none so it works
 * cleanly on Promethean interactive whiteboards, iPads, styluses, and mice.
 * Stores strokes in normalized coordinates so toggling Full Screen preserves drawings cleanly.
 */
export default function WhiteboardInkOverlay({
  active,
  strokes,
  penColor,
  isEraser,
  penSize = 4.5,
  onAddStroke,
}: WhiteboardInkOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const activeStrokeRef = useRef<InkStroke | null>(null);
  const pointerIdRef = useRef<number | null>(null);

  const drawSingleStroke = useCallback(
    (
      ctx: CanvasRenderingContext2D,
      stroke: InkStroke,
      cssWidth: number,
      cssHeight: number
    ) => {
      if (stroke.points.length === 0) return;
      ctx.save();
      ctx.globalCompositeOperation = stroke.isEraser
        ? "destination-out"
        : "source-over";
      ctx.strokeStyle = stroke.color;
      ctx.fillStyle = stroke.color;
      ctx.lineWidth = stroke.isEraser ? 28 : stroke.width;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      const pts = stroke.points.map((p) => ({
        x: p.x * cssWidth,
        y: p.y * cssHeight,
      }));

      if (pts.length === 1) {
        ctx.beginPath();
        ctx.arc(
          pts[0].x,
          pts[0].y,
          (stroke.isEraser ? 28 : stroke.width) / 2,
          0,
          Math.PI * 2
        );
        ctx.fill();
        ctx.restore();
        return;
      }

      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length - 1; i++) {
        const midX = (pts[i].x + pts[i + 1].x) / 2;
        const midY = (pts[i].y + pts[i + 1].y) / 2;
        ctx.quadraticCurveTo(pts[i].x, pts[i].y, midX, midY);
      }
      const last = pts[pts.length - 1];
      ctx.lineTo(last.x, last.y);
      ctx.stroke();
      ctx.restore();
    },
    []
  );

  const renderAllStrokes = useCallback(
    (extraStroke?: InkStroke | null) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      const dpr = window.devicePixelRatio || 1;
      const targetW = Math.round(rect.width * dpr);
      const targetH = Math.round(rect.height * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, rect.width, rect.height);

      for (const stroke of strokes) {
        drawSingleStroke(ctx, stroke, rect.width, rect.height);
      }
      if (extraStroke) {
        drawSingleStroke(ctx, extraStroke, rect.width, rect.height);
      }
      ctx.restore();
    },
    [strokes, drawSingleStroke]
  );

  // Redraw whenever stroke list changes
  useEffect(() => {
    renderAllStrokes(activeStrokeRef.current);
  }, [renderAllStrokes]);

  // Keep canvas crisp on resize or Full Screen transition
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const observer = new ResizeObserver(() => {
      renderAllStrokes(activeStrokeRef.current);
    });
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [renderAllStrokes]);

  function toNormalizedPoint(e: React.PointerEvent<HTMLCanvasElement>): InkPoint {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const x = rect.width > 0 ? (e.clientX - rect.left) / rect.width : 0;
    const y = rect.height > 0 ? (e.clientY - rect.top) / rect.height : 0;
    return {
      x: Math.max(0, Math.min(1, x)),
      y: Math.max(0, Math.min(1, y)),
    };
  }

  function handlePointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!active) return;
    if (e.button !== 0 && e.pointerType === "mouse") return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    pointerIdRef.current = e.pointerId;

    const pt = toNormalizedPoint(e);
    const stroke: InkStroke = {
      id: `ink-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      color: penColor,
      width: penSize,
      isEraser,
      points: [pt],
    };
    activeStrokeRef.current = stroke;
    renderAllStrokes(stroke);
  }

  function handlePointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!active || !activeStrokeRef.current || pointerIdRef.current !== e.pointerId) {
      return;
    }
    e.preventDefault();
    const pt = toNormalizedPoint(e);
    const pts = activeStrokeRef.current.points;
    const prev = pts[pts.length - 1];
    // Skip microscopic jitter to keep strokes crisp and light
    if (prev && Math.hypot(pt.x - prev.x, pt.y - prev.y) < 0.0012) {
      return;
    }
    pts.push(pt);
    renderAllStrokes(activeStrokeRef.current);
  }

  function finishStroke(e: React.PointerEvent<HTMLCanvasElement>) {
    if (pointerIdRef.current !== e.pointerId) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    const finished = activeStrokeRef.current;
    activeStrokeRef.current = null;
    pointerIdRef.current = null;
    if (finished && finished.points.length > 0) {
      onAddStroke(finished);
    }
  }

  return (
    <canvas
      ref={canvasRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={finishStroke}
      onPointerCancel={finishStroke}
      aria-label="Whiteboard drawing canvas"
      className={`absolute inset-0 w-full h-full rounded-[inherit] z-20 ${
        active
          ? isEraser
            ? "pointer-events-auto touch-none cursor-cell"
            : "pointer-events-auto touch-none cursor-crosshair"
          : "pointer-events-none"
      }`}
    />
  );
}

interface WhiteboardPenBarProps {
  penColor: string;
  isEraser: boolean;
  canUndo: boolean;
  hasInk: boolean;
  autoClearOnNext: boolean;
  onSelectColor: (hex: string) => void;
  onToggleEraser: () => void;
  onUndo: () => void;
  onClearInk: () => void;
  onToggleAutoClear: () => void;
  onStopWriting?: () => void;
  compact?: boolean;
}

/**
 * Compact floating pen bar for modelling directly over the centred question stage.
 */
export function WhiteboardPenBar({
  penColor,
  isEraser,
  canUndo,
  hasInk,
  autoClearOnNext,
  onSelectColor,
  onToggleEraser,
  onUndo,
  onClearInk,
  onToggleAutoClear,
  onStopWriting,
  compact = false,
}: WhiteboardPenBarProps) {
  return (
    <div
      role="toolbar"
      aria-label="Whiteboard pen tools"
      className={`inline-flex flex-wrap items-center gap-2 bg-white/95 backdrop-blur-xs border-2 border-slate-900/15 shadow-lg rounded-2xl ${
        compact ? "px-3 py-2" : "px-3.5 py-2.5"
      }`}
    >
      <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#0F766E] pr-1 whitespace-nowrap">
        <PenTool className="w-3.5 h-3.5" />
        Drawing On
      </span>

      <div className="h-5 w-px bg-slate-200" aria-hidden="true" />

      {/* 4 High-Contrast Board Pen Colours */}
      <div className="flex items-center gap-1.5">
        {BOARD_PEN_COLOURS.map((col) => {
          const selected = !isEraser && penColor === col.hex;
          return (
            <button
              key={col.name}
              type="button"
              onClick={() => onSelectColor(col.hex)}
              title={`${col.name} pen`}
              aria-label={`${col.name} pen`}
              aria-pressed={selected}
              className={`w-8 h-8 rounded-full border-[3px] transition-transform flex items-center justify-center ${
                selected
                  ? "scale-110 border-amber-400 ring-2 ring-[#1E293B]"
                  : "border-white shadow-xs hover:scale-105"
              }`}
              style={{ backgroundColor: col.hex }}
            />
          );
        })}
      </div>

      <div className="h-5 w-px bg-slate-200" aria-hidden="true" />

      {/* Eraser Toggle */}
      <button
        type="button"
        onClick={onToggleEraser}
        aria-pressed={isEraser}
        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border-2 text-xs font-extrabold transition-colors whitespace-nowrap ${
          isEraser
            ? "bg-[#1E293B] text-white border-[#1E293B]"
            : "bg-slate-50 text-[#1E293B] border-slate-200 hover:bg-slate-100"
        }`}
      >
        <Eraser className="w-3.5 h-3.5" />
        Eraser
      </button>

      {/* Undo */}
      <button
        type="button"
        disabled={!canUndo}
        onClick={onUndo}
        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border-2 border-slate-200 bg-white text-xs font-extrabold text-[#1E293B] hover:bg-slate-50 disabled:opacity-40 transition-colors whitespace-nowrap"
        title="Undo last stroke"
      >
        <Undo2 className="w-3.5 h-3.5" />
        Undo
      </button>

      {/* Clear Ink */}
      <button
        type="button"
        disabled={!hasInk}
        onClick={onClearInk}
        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border-2 border-rose-200 bg-rose-50 text-xs font-extrabold text-rose-800 hover:bg-rose-100 disabled:opacity-40 transition-colors whitespace-nowrap"
        title="Clear all whiteboard ink"
      >
        <Trash2 className="w-3.5 h-3.5" />
        Clear Ink
      </button>

      {/* Keep / Auto-Clear Ink on Next Question Toggle */}
      <button
        type="button"
        onClick={onToggleAutoClear}
        aria-pressed={autoClearOnNext}
        className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-[11px] font-bold transition-colors whitespace-nowrap ${
          autoClearOnNext
            ? "bg-amber-50 border-amber-300 text-[#92400E]"
            : "bg-sky-50 border-sky-300 text-sky-900"
        }`}
        title={
          autoClearOnNext
            ? "Ink clears automatically when moving to Prev/Next question"
            : "Ink stays on board when moving to Prev/Next question"
        }
      >
        {autoClearOnNext ? "Auto-Clear: On" : "Keep Ink on Next"}
      </button>

      {onStopWriting && (
        <button
          type="button"
          onClick={onStopWriting}
          className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-extrabold text-slate-700 transition-colors whitespace-nowrap"
        >
          Done
        </button>
      )}
    </div>
  );
}
