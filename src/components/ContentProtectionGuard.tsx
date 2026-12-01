"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useMacDialog } from "@/components/MacDialogProvider";

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
  if (target.isContentEditable) return true;
  return Boolean(
    target.closest("input, textarea, select, [contenteditable='true']")
  );
}

/**
 * Client-side content & inspect deterrent:
 * - Unlocked automatically for logged-in Superadmin so developers/maintainers can inspect & debug freely.
 * - Active for all other visitors and roles (public, calon_pengurus, user, admin).
 */
export function ContentProtectionGuard() {
  const { notify } = useMacDialog();
  const lastWarnAtRef = useRef(0);
  const [isSuperadmin, setIsSuperadmin] = useState(false);

  const syncRole = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      const json = res.ok ? await res.json() : { user: null };
      setIsSuperadmin(json?.user?.role === "superadmin");
    } catch {
      setIsSuperadmin(false);
    }
  }, []);

  useEffect(() => {
    syncRole();
    window.addEventListener("hmsi-auth-change", syncRole);
    return () => {
      window.removeEventListener("hmsi-auth-change", syncRole);
    };
  }, [syncRole]);

  useEffect(() => {
    const root = document.documentElement;
    if (isSuperadmin) {
      root.classList.add("superadmin-unlocked");
      return () => {
        root.classList.remove("superadmin-unlocked");
      };
    }

    root.classList.remove("superadmin-unlocked");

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

      if (e.key === "F12") {
        e.preventDefault();
        warnOnce("Akses Developer Tools / Inspect hanya untuk Superadmin.");
        return;
      }

      if (mod && e.shiftKey && (key === "i" || key === "j" || key === "c")) {
        e.preventDefault();
        warnOnce("Akses Developer Tools / Inspect hanya untuk Superadmin.");
        return;
      }

      if (
        e.metaKey &&
        e.altKey &&
        (key === "i" || key === "j" || key === "c" || key === "u")
      ) {
        e.preventDefault();
        warnOnce("Akses Developer Tools / Inspect hanya untuk Superadmin.");
        return;
      }

      if (mod && (key === "u" || key === "s")) {
        e.preventDefault();
        warnOnce("Melihat kode sumber atau menyimpan halaman dinonaktifkan.");
        return;
      }

      if (
        mod &&
        (key === "c" || key === "x" || key === "a") &&
        !isEditableElement(e.target)
      ) {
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
  }, [isSuperadmin, notify]);

  return null;
}
