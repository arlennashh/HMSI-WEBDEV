"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CheckCircle2, Eraser, PenTool, X } from "lucide-react";
import { MacWindowHeader } from "@/components/MacWindowHeader";

interface SignaturePadModalProps {
  open: boolean;
  sessionTitle: string;
  participantName: string;
  participantNpm: string;
  busy?: boolean;
  onCancel: () => void;
  onConfirm: (signatureDataUrl: string) => void;
}

const EXPORT_W = 360;
const EXPORT_H = 140;
const MIN_STROKE_DISTANCE = 32;

export function SignaturePadModal({
  open,
  sessionTitle,
  participantName,
  participantNpm,
  busy = false,
  onCancel,
  onConfirm,
}: SignaturePadModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const lastPtRef = useRef<{ x: number; y: number } | null>(null);
  const strokeDistRef = useRef(0);

  const [mounted, setMounted] = useState(false);
  const [hasInk, setHasInk] = useState(false);
  const [localErr, setLocalErr] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const initCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(280, Math.round(rect.width));
    const h = Math.max(150, Math.round(rect.height));
    canvas.width = w * dpr;
    canvas.height = h * dpr;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = "#1e1b4b";

    strokeDistRef.current = 0;
    lastPtRef.current = null;
    drawingRef.current = false;
    setHasInk(false);
    setLocalErr(null);
  }, []);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const raf = window.requestAnimationFrame(() => {
      initCanvas();
    });

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busy) onCancel();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.cancelAnimationFrame(raf);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, busy, onCancel, initCanvas]);

  const getPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (busy) return;
    e.preventDefault();
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    canvas.setPointerCapture?.(e.pointerId);
    const pt = getPoint(e);
    drawingRef.current = true;
    lastPtRef.current = pt;
    setLocalErr(null);

    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
    ctx.lineTo(pt.x + 0.1, pt.y + 0.1);
    ctx.stroke();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || busy) return;
    e.preventDefault();
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    const last = lastPtRef.current;
    if (!canvas || !ctx || !last) return;

    const pt = getPoint(e);
    const dx = pt.x - last.x;
    const dy = pt.y - last.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 0.8) return;

    const midX = (last.x + pt.x) / 2;
    const midY = (last.y + pt.y) / 2;

    ctx.beginPath();
    ctx.moveTo(last.x, last.y);
    ctx.quadraticCurveTo(last.x, last.y, midX, midY);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();

    strokeDistRef.current += dist;
    lastPtRef.current = pt;
    if (strokeDistRef.current >= MIN_STROKE_DISTANCE && !hasInk) {
      setHasInk(true);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    lastPtRef.current = null;
    try {
      canvasRef.current?.releasePointerCapture?.(e.pointerId);
    } catch {
      // ignore
    }
    if (strokeDistRef.current >= MIN_STROKE_DISTANCE) {
      setHasInk(true);
    }
  };

  const handleConfirm = () => {
    const srcCanvas = canvasRef.current;
    if (!srcCanvas || strokeDistRef.current < MIN_STROKE_DISTANCE) {
      setLocalErr("Mohon goreskan tanda tangan asli Anda terlebih dahulu (bukan sekadar titik).");
      return;
    }

    // Export normalized compact transparent PNG (~3-5 KB) for fast DB & Excel embedding
    const out = document.createElement("canvas");
    out.width = EXPORT_W;
    out.height = EXPORT_H;
    const octx = out.getContext("2d");
    if (!octx) return;

    octx.clearRect(0, 0, EXPORT_W, EXPORT_H);
    octx.drawImage(srcCanvas, 0, 0, EXPORT_W, EXPORT_H);
    const dataUrl = out.toDataURL("image/png");
    onConfirm(dataUrl);
  };

  if (!mounted || !open) return null;

  return createPortal(
    <div
      data-lenis-prevent
      className="fixed inset-0 z-[98] flex items-center justify-center bg-violet-950/65 p-4 sm:p-6 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label="Tanda Tangan Digital Presensi"
    >
      <div
        className="liquid-glass-strong flex max-h-[min(90dvh,680px)] w-full max-w-lg flex-col overflow-hidden rounded-3xl shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="shrink-0">
          <MacWindowHeader
            title="Tanda Tangan Digital Presensi"
            rightSlot={
              <button
                type="button"
                disabled={busy}
                onClick={onCancel}
                aria-label="Tutup jendela tanda tangan"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white/85 text-slate-700 hover:bg-violet-700 hover:text-white transition-colors disabled:opacity-50"
              >
                <X className="h-4 w-4" />
              </button>
            }
          />
        </div>

        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 to-purple-800 text-white shadow-sm">
              <PenTool className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-slate-900 line-clamp-2">
                {sessionTitle}
              </p>
              <p className="mt-0.5 font-mono text-[11px] text-violet-700">
                {participantName} {participantNpm && participantNpm !== "-" ? `· NPM ${participantNpm}` : ""}
              </p>
            </div>
          </div>

          <p className="text-xs leading-relaxed text-slate-600">
            Sesi kegiatan ini mewajibkan <strong>tanda tangan langsung di layar</strong> (jari/stylus di HP atau mouse/trackpad di laptop). Tanda tangan ini akan disertakan pada dokumen rekap daftar hadir resmi HMSI.
          </p>

          {/* Signature Pad Surface (Always crisp white paper surface so ink is unmistakable in Light & Dark Mode) */}
          <div className="relative overflow-hidden rounded-2xl border-2 border-dashed border-violet-300 bg-white qr-surface shadow-inner">
            {!hasInk && (
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-4 text-center">
                <p className="text-xs font-semibold text-slate-400">
                  Goreskan tanda tangan Anda di area putih ini
                </p>
              </div>
            )}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute bottom-7 left-6 right-6 border-b border-slate-200"
            />
            <canvas
              ref={canvasRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              style={{ touchAction: "none" }}
              className="block h-44 w-full cursor-crosshair select-none"
            />
          </div>

          {localErr && (
            <p className="rounded-xl border border-rose-200 bg-rose-50/95 px-3.5 py-2 text-xs font-medium text-rose-700">
              {localErr}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <button
              type="button"
              disabled={busy}
              onClick={initCanvas}
              className="liquid-glass-subtle inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-white disabled:opacity-50"
            >
              <Eraser className="h-3.5 w-3.5 text-rose-600" />
              Ulangi / Bersihkan
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={onCancel}
                className="liquid-glass-subtle min-h-[40px] rounded-full px-4 py-2 text-xs font-semibold text-slate-600 disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={busy || !hasInk}
                onClick={handleConfirm}
                className="btn-purple-glass inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-5 py-2 text-xs font-semibold disabled:opacity-50"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                {busy ? "Menyimpan..." : "Simpan TTD & Absen"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
