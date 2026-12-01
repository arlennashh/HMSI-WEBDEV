"use client";

import { useEffect, useRef } from "react";
import { useMacDialog } from "@/components/MacDialogProvider";

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
  if (target.isContentEditable) return true;
  return Boolean(target.closest("input, textarea, select, [contenteditable='true']"));
}

/**
 * Client-side content & inspect deterrent:
 * - Blocks right-click, text/media copy, cut, and image/video drag outside form inputs.
 * - Blocks common DevTools & View-Source shortcuts (F12, Ctrl/Cmd+Shift+I/J/C, Ctrl/Cmd+U/S).
 * - Preserves full copy/paste & editing inside form inputs so users & admins can work normally.
 */
export function ContentProtectionGuard() {
  const { notify } = useMacDialog();
  const lastWarnAtRef = useRef(0);

  useEffect(() => {
    const warnOnce = (message: string) => {
      const now = Date.now();
      if (now - lastWarnAtRef.current < 3500) return;
      lastWarnAtRef.current = now;
      notify({
        title: "Konten Dilindungi",
        message,
        tone: "info",
      });
    };

    const onContextMenu = (e: MouseEvent) => {
      if (isEditableElement(e.target)) return;
      e.preventDefault();
      warnOnce("Klik kanan dinonaktifkan untuk melindungi konten resmi HMSI.");
    };

    const onCopyOrCut = (e: ClipboardEvent) => {
      if (isEditableElement(e.target)) return;
      e.preventDefault();
      warnOnce("Menyalin konten langsung dari halaman ini dinonaktifkan.");
    };

    const onDragStart = (e: DragEvent) => {
      if (isEditableElement(e.target)) return;
      e.preventDefault();
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      const mod = e.ctrlKey || e.metaKey;

      // F12
      if (e.key === "F12") {
        e.preventDefault();
        warnOnce("Akses Developer Tools / Inspect dinonaktifkan pada halaman ini.");
        return;
      }

      // Ctrl/Cmd + Shift + I / J / C (DevTools)
      if (mod && e.shiftKey && (key === "i" || key === "j" || key === "c")) {
        e.preventDefault();
        warnOnce("Akses Developer Tools / Inspect dinonaktifkan pada halaman ini.");
        return;
      }

      // Mac Option + Cmd + I / J / C / U
      if (e.metaKey && e.altKey && (key === "i" || key === "j" || key === "c" || key === "u")) {
        e.preventDefault();
        warnOnce("Akses Developer Tools / Inspect dinonaktifkan pada halaman ini.");
        return;
      }

      // Ctrl/Cmd + U (View Source) or Ctrl/Cmd + S (Save Page)
      if (mod && (key === "u" || key === "s")) {
        e.preventDefault();
        warnOnce("Melihat kode sumber atau menyimpan halaman dinonaktifkan.");
        return;
      }

      // Ctrl/Cmd + C / X / A outside form fields
      if (mod && (key === "c" || key === "x" || key === "a") && !isEditableElement(e.target)) {
        e.preventDefault();
        if (key === "c" || key === "x") {
          warnOnce("Menyalin konten langsung dari halaman ini dinonaktifkan.");
        }
      }
    };

    document.addEventListener("contextmenu", onContextMenu);
    document.addEventListener("copy", onCopyOrCut);
    document.addEventListener("cut", onCopyOrCut);
    document.addEventListener("dragstart", onDragStart);
    document.addEventListener("keydown", onKeyDown, true);

    return () => {
      document.removeEventListener("contextmenu", onContextMenu);
      document.removeEventListener("copy", onCopyOrCut);
      document.removeEventListener("cut", onCopyOrCut);
      document.removeEventListener("dragstart", onDragStart);
      document.removeEventListener("keydown", onKeyDown, true);
    };
  }, [notify]);

  return null;
}
