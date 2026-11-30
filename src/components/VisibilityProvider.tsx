"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import {
  DEFAULT_SITE_VISIBILITY,
  type SiteVisibilityConfig,
} from "@/data/visibility";

const FALLBACK_VISIBILITY: SiteVisibilityConfig = DEFAULT_SITE_VISIBILITY;

export function isHrefHidden(href: string, v: SiteVisibilityConfig): boolean {
  const path = href.split("?")[0];
  if (path === "/tentang") return v.hideTentang;
  if (path === "/bidang" || path === "/departemen") return v.hideBidang;
  if (path === "/proker") return v.hideProker;
  if (path === "/berita" || path.startsWith("/berita/")) return v.hideBerita;
  if (path === "/galeri") return v.hideGaleri;
  if (path === "/merch") return v.hideMerch;
  if (path === "/sertifikat") return v.hideSertifikat;
  if (path === "/aspirasi") return v.hideAspirasi;
  if (path === "/kontak") return v.hideKontak;
  return false;
}

interface VisibilityContextValue {
  visibility: SiteVisibilityConfig;
  refreshVisibility: () => Promise<void>;
  setVisibilityLocal: (next: SiteVisibilityConfig) => void;
}

const VisibilityContext = createContext<VisibilityContextValue>({
  visibility: FALLBACK_VISIBILITY,
  refreshVisibility: async () => {},
  setVisibilityLocal: () => {},
});

export function useVisibility() {
  return useContext(VisibilityContext);
}

export function VisibilityProvider({
  initialVisibility,
  children,
}: {
  initialVisibility: SiteVisibilityConfig;
  children: React.ReactNode;
}) {
  const [visibility, setVisibility] = useState<SiteVisibilityConfig>(
    initialVisibility ?? FALLBACK_VISIBILITY
  );

  const refreshVisibility = useCallback(async () => {
    try {
      const res = await fetch("/api/visibility", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as { visibility?: SiteVisibilityConfig };
      if (data?.visibility) {
        setVisibility(data.visibility);
      }
    } catch {
      // ignore network errors
    }
  }, []);

  useEffect(() => {
    const onCustomUpdate = (e: Event) => {
      const detail = (e as CustomEvent<SiteVisibilityConfig | undefined>).detail;
      if (detail) {
        setVisibility(detail);
      } else {
        void refreshVisibility();
      }
    };
    window.addEventListener("hmsi-visibility-change", onCustomUpdate);
    return () => {
      window.removeEventListener("hmsi-visibility-change", onCustomUpdate);
    };
  }, [refreshVisibility]);

  return (
    <VisibilityContext.Provider
      value={{
        visibility,
        refreshVisibility,
        setVisibilityLocal: setVisibility,
      }}
    >
      {children}
    </VisibilityContext.Provider>
  );
}
