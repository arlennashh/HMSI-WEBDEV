"use client";

import React, { useEffect, useRef, useState } from "react";
import jsQR from "jsqr";
import { Camera, CameraOff, RefreshCw, Upload, ScanLine } from "lucide-react";

interface QrScannerBoxProps {
  onScan: (payload: string) => void;
  title?: string;
  helperText?: string;
}

export function QrScannerBox({
  onScan,
  title = "Scanner Barcode / QR",
  helperText = "Arahkan kamera ke Barcode yang berubah setiap 30 detik, atau unggah tangkapan layar QR.",
}: QrScannerBoxProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastScanRef = useRef<{ value: string; at: number }>({ value: "", at: 0 });

  const [scanning, setScanning] = useState(false);
  const [facingMode, setFacingMode] = useState<"environment" | "user">("environment");
  const [error, setError] = useState<string | null>(null);

  const stopCamera = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setScanning(false);
  };

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  const startCamera = async (mode: "environment" | "user" = facingMode) => {
    stopCamera();
    setError(null);

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setError(
        "Browser / WebView ini tidak mengizinkan akses kamera langsung. Gunakan tombol Unggah Gambar Barcode di bawah."
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: mode },
          width: { ideal: 720 },
          height: { ideal: 720 },
        },
        audio: false,
      });

      streamRef.current = stream;
      const video = videoRef.current;
      if (!video) return;

      video.srcObject = stream;
      video.setAttribute("playsinline", "true");
      await video.play();
      setScanning(true);

      let lastCheck = 0;
      const tick = (now: number) => {
        if (!videoRef.current || !canvasRef.current || !streamRef.current) return;

        if (now - lastCheck > 140 && videoRef.current.readyState === videoRef.current.HAVE_ENOUGH_DATA) {
          lastCheck = now;
          const v = videoRef.current;
          const c = canvasRef.current;
          c.width = v.videoWidth;
          c.height = v.videoHeight;
          const ctx = c.getContext("2d", { willReadFrequently: true });
          if (ctx) {
            ctx.drawImage(v, 0, 0, c.width, c.height);
            const imgData = ctx.getImageData(0, 0, c.width, c.height);
            const decoded = jsQR(imgData.data, imgData.width, imgData.height, {
              inversionAttempts: "dontInvert",
            });
            if (decoded?.data) {
              const nowTs = Date.now();
              if (
                decoded.data !== lastScanRef.current.value ||
                nowTs - lastScanRef.current.at > 2500
              ) {
                lastScanRef.current = { value: decoded.data, at: nowTs };
                stopCamera();
                onScan(decoded.data);
                return;
              }
            }
          }
        }
        rafRef.current = requestAnimationFrame(tick);
      };

      rafRef.current = requestAnimationFrame(tick);
    } catch {
      setError(
        "Izin kamera ditolak atau kamera tidak ditemukan. Izinkan kamera di browser/WebView atau unggah gambar Barcode."
      );
      stopCamera();
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);

    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const c = canvasRef.current || document.createElement("canvas");
      c.width = img.width;
      c.height = img.height;
      const ctx = c.getContext("2d", { willReadFrequently: true });
      if (ctx) {
        ctx.drawImage(img, 0, 0);
        const imgData = ctx.getImageData(0, 0, c.width, c.height);
        const decoded = jsQR(imgData.data, imgData.width, imgData.height);
        if (decoded?.data) {
          onScan(decoded.data);
        } else {
          setError("Barcode/QR tidak terbaca pada gambar. Pastikan gambar jelas dan tidak terpotong.");
        }
      }
      URL.revokeObjectURL(url);
    };
    img.onerror = () => {
      setError("Gagal memuat gambar.");
      URL.revokeObjectURL(url);
    };
    img.src = url;
    e.target.value = "";
  };

  return (
    <div className="liquid-glass-subtle rounded-2xl p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ScanLine className="h-4 w-4 text-violet-700" />
          <p className="text-xs font-bold text-slate-900">{title}</p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {!scanning ? (
            <button
              type="button"
              onClick={() => startCamera(facingMode)}
              className="btn-purple-glass inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold"
            >
              <Camera className="h-3.5 w-3.5" />
              Buka Kamera
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => {
                  const next = facingMode === "environment" ? "user" : "environment";
                  setFacingMode(next);
                  startCamera(next);
                }}
                className="liquid-glass inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold text-violet-800"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Balik Kamera
              </button>
              <button
                type="button"
                onClick={stopCamera}
                className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700"
              >
                <CameraOff className="h-3.5 w-3.5" />
                Tutup
              </button>
            </>
          )}

          <label className="liquid-glass inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-slate-700 hover:text-violet-800">
            <Upload className="h-3.5 w-3.5 text-violet-600" />
            Unggah QR
            <input
              type="file"
              accept="image/*"
              onChange={handleImageUpload}
              className="hidden"
            />
          </label>
        </div>
      </div>

      <p className="text-[11px] text-slate-500">{helperText}</p>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50/90 px-3 py-2 text-[11px] font-medium text-rose-700">
          {error}
        </div>
      )}

      {/* Camera Viewfinder */}
      <div
        className={`relative overflow-hidden rounded-2xl bg-slate-950 transition-all ${
          scanning ? "aspect-[4/3] max-h-72 w-full" : "h-0"
        }`}
      >
        <video
          ref={videoRef}
          muted
          playsInline
          className="h-full w-full object-cover"
        />
        {scanning && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="relative h-44 w-44 rounded-2xl border-2 border-violet-400 shadow-[0_0_0_9999px_rgba(15,10,35,0.45)]">
              <span className="absolute left-2 right-2 top-1/2 h-0.5 -translate-y-1/2 animate-pulse bg-fuchsia-400 shadow-[0_0_12px_#e879f9]" />
            </div>
          </div>
        )}
      </div>

      <canvas ref={canvasRef} className="hidden" />
    </div>
  );
}
