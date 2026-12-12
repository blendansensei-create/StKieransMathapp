import React, { useEffect, useRef, useState } from "react";
import { Eraser, Grid3X3, Trash2 } from "lucide-react";

interface WhiteboardPadProps {
  compact?: boolean;
}

const PEN_COLOURS = [
  { name: "Black", hex: "#0F172A" },
  { name: "Blue", hex: "#1D4ED8" },
  { name: "Red", hex: "#DC2626" },
  { name: "Green", hex: "#047857" },
] as const;

export default function WhiteboardPad({ compact = false }: WhiteboardPadProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const drawingRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);

  const [penColor, setPenColor] = useState<string>(PEN_COLOURS[0].hex);
  const [isEraser, setIsEraser] = useState(false);
  const [penSize, setPenSize] = useState<number>(6);
  const [showGrid, setShowGrid] = useState<boolean>(true);

  // Resize canvas crisply while preserving existing drawing
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const resize = () => {
      const rect = container.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      const dpr = window.devicePixelRatio || 1;
      const snapshot = document.createElement("canvas");
      snapshot.width = canvas.width;
      snapshot.height = canvas.height;
      const snapCtx = snapshot.getContext("2d");
      if (snapCtx && canvas.width > 0 && canvas.height > 0) {
        snapCtx.drawImage(canvas, 0, 0);
      }

      canvas.width = Math.floor(rect.width * dpr);
      canvas.height = Math.floor(rect.height * dpr);
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.scale(dpr, dpr);
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        if (snapshot.width > 0 && snapshot.height > 0) {
          ctx.drawImage(
            snapshot,
            0,
            0,
            snapshot.width,
            snapshot.height,
            0,
            0,
            rect.width,
            rect.height
          );
        }
      }
    };

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  function getPoint(e: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  }

  function handlePointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    e.currentTarget.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    const pt = getPoint(e);
    lastPointRef.current = pt;

    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    ctx.save();
    ctx.globalCompositeOperation = isEraser ? "destination-out" : "source-over";
    ctx.fillStyle = penColor;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, (isEraser ? 24 : penSize) / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function handlePointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawingRef.current || !lastPointRef.current) return;
    const pt = getPoint(e);
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;

    ctx.save();
    ctx.globalCompositeOperation = isEraser ? "destination-out" : "source-over";
    ctx.strokeStyle = penColor;
    ctx.lineWidth = isEraser ? 26 : penSize;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(lastPointRef.current.x, lastPointRef.current.y);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
    ctx.restore();

    lastPointRef.current = pt;
  }

  function handlePointerUp(e: React.PointerEvent<HTMLCanvasElement>) {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    drawingRef.current = false;
    lastPointRef.current = null;
  }

  function clearBoard() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  }

  return (
    <div className="flex flex-col h-full bg-white border-2 border-slate-300 rounded-2xl overflow-hidden">
      {/* Whiteboard Toolbar */}
      <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 flex-wrap">
          {PEN_COLOURS.map((col) => {
            const active = !isEraser && penColor === col.hex;
            return (
              <button
                key={col.name}
                type="button"
                onClick={() => {
                  setPenColor(col.hex);
                  setIsEraser(false);
                }}
                className={`w-10 h-10 rounded-full border-4 transition-transform flex items-center justify-center ${
                  active ? "scale-110 border-amber-400 ring-2 ring-slate-900" : "border-white shadow-sm"
                }`}
                style={{ backgroundColor: col.hex }}
                title={`${col.name} Pen`}
                aria-label={`${col.name} pen`}
              />
            );
          })}

          <div className="h-6 w-px bg-slate-300 mx-1" />

          {/* Thickness Toggle */}
          <div className="flex items-center gap-1 bg-white border border-slate-300 rounded-lg p-1">
            {[4, 7, 11].map((sz, idx) => (
              <button
                key={sz}
                type="button"
                onClick={() => {
                  setPenSize(sz);
                  setIsEraser(false);
                }}
                className={`px-2 py-1 rounded text-xs font-bold ${
                  !isEraser && penSize === sz
                    ? "bg-slate-900 text-white"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                {idx === 0 ? "Fine" : idx === 1 ? "Med" : "Bold"}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setIsEraser((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-bold transition-colors ${
              isEraser
                ? "bg-slate-900 text-white border-slate-900"
                : "bg-white text-slate-700 border-slate-300 hover:bg-slate-100"
            }`}
          >
            <Eraser className="w-4 h-4" />
            Eraser
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowGrid((g) => !g)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-bold transition-colors ${
              showGrid
                ? "bg-teal-700 text-white border-teal-700"
                : "bg-white text-slate-700 border-slate-300 hover:bg-slate-100"
            }`}
          >
            <Grid3X3 className="w-4 h-4" />
            {showGrid ? "Grid On" : "Squared Grid"}
          </button>
          <button
            type="button"
            onClick={clearBoard}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-red-200 bg-red-50 text-red-800 text-xs font-bold hover:bg-red-100 transition-colors"
          >
            <Trash2 className="w-4 h-4" />
            Clear Board
          </button>
        </div>
      </div>

      {/* Drawing Canvas Surface */}
      <div
        ref={containerRef}
        className={`relative flex-1 w-full select-none touch-none ${
          compact ? "min-h-[420px]" : "min-h-[540px]"
        } ${showGrid ? "whiteboard-grid bg-[#FFFDF9]" : "bg-white"}`}
      >
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="absolute inset-0 w-full h-full cursor-crosshair"
        />
      </div>
    </div>
  );
}
