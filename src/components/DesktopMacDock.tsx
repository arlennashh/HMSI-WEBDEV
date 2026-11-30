"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home,
  Info,
  Layers,
  CalendarDays,
  Newspaper,
  Images,
  MessageSquarePlus,
  KeyRound,
  Search,
  ShoppingBag,
} from "lucide-react";
import { isHrefHidden, useVisibility } from "@/components/VisibilityProvider";

const desktopDockItems = [
  { label: "Beranda", href: "/", icon: Home },
  { label: "Tentang", href: "/tentang", icon: Info },
  { label: "5 Bidang", href: "/bidang", icon: Layers },
  { label: "Proker", href: "/proker", icon: CalendarDays },
  { label: "Merch BEKRAF", href: "/merch", icon: ShoppingBag },
  { label: "Berita", href: "/berita", icon: Newspaper },
  { label: "Galeri", href: "/galeri", icon: Images },
  { label: "Aspirasi", href: "/aspirasi", icon: MessageSquarePlus },
];

export const DesktopMacDock = React.memo(function DesktopMacDock() {
  const pathname = usePathname();
  const { visibility } = useVisibility();

  const visibleItems = useMemo(
    () => desktopDockItems.filter((item) => !isHrefHidden(item.href, visibility)),
    [visibility]
  );

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname.startsWith(href);
  };

  const openSpotlight = () => {
    window.dispatchEvent(new Event("hmsi-open-spotlight"));
  };

  const isPortalActive =
    pathname.startsWith("/portal") || pathname.startsWith("/login");

  return (
    <div className="hidden md:flex fixed bottom-3.5 left-1/2 z-40 -translate-x-1/2 pointer-events-none">
      <nav
        aria-label="Navigasi Cepat"
        className="pointer-events-auto liquid-dock flex items-end gap-1.5 rounded-[24px] px-3 py-2"
      >
        {visibleItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className="group relative flex flex-col items-center"
            >
              <span className="dock-tooltip pointer-events-none absolute -top-9 whitespace-nowrap rounded-full border border-violet-200/60 bg-white/95 px-2.5 py-0.5 text-[11px] font-semibold text-violet-950 opacity-0 shadow-md transition-opacity duration-150 group-hover:opacity-100">
                {item.label}
              </span>

              <div
                className={`flex h-10 w-10 items-center justify-center rounded-2xl transition-colors duration-150 ${
                  active
                    ? "btn-purple-glass shadow-md"
                    : "bg-white/75 text-slate-700 border border-white/90 hover:text-violet-800 hover:bg-white shadow-xs"
                }`}
              >
                <Icon className="h-4.5 w-4.5" />
              </div>
              <span
                className={`mt-1 h-1 w-1 rounded-full transition-opacity ${
                  active ? "bg-violet-500 opacity-100" : "opacity-0"
                }`}
              />
            </Link>
          );
        })}

        <div className="mx-1 mb-2 h-8 w-px bg-violet-300/60" aria-hidden="true" />

        <button
          type="button"
          onClick={openSpotlight}
          className="group relative flex flex-col items-center"
          aria-label="Buka Pencarian Cepat (Ctrl+K)"
        >
          <span className="dock-tooltip pointer-events-none absolute -top-9 whitespace-nowrap rounded-full border border-violet-200/60 bg-white/95 px-2.5 py-0.5 text-[11px] font-semibold text-violet-950 opacity-0 shadow-md transition-opacity duration-150 group-hover:opacity-100">
            Cari Cepat (Ctrl+K)
          </span>
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-white/90 bg-white/75 text-violet-700 shadow-xs transition-colors duration-150 group-hover:bg-white">
            <Search className="h-4.5 w-4.5" />
          </div>
          <span className="mt-1 h-1 w-1 rounded-full opacity-0" />
        </button>

        <Link
          href="/portal"
          prefetch={false}
          className="group relative flex flex-col items-center"
        >
          <span className="dock-tooltip pointer-events-none absolute -top-9 whitespace-nowrap rounded-full border border-violet-200/60 bg-white/95 px-2.5 py-0.5 text-[11px] font-semibold text-violet-950 opacity-0 shadow-md transition-opacity duration-150 group-hover:opacity-100">
            Portal & Login
          </span>
          <div
            className={`flex h-10 w-10 items-center justify-center rounded-2xl transition-colors duration-150 ${
              isPortalActive
                ? "btn-purple-glass shadow-md"
                : "dock-portal-idle shadow-xs"
            }`}
          >
            <KeyRound className="h-4.5 w-4.5" />
          </div>
          <span
            className={`mt-1 h-1 w-1 rounded-full transition-opacity ${
              isPortalActive ? "bg-violet-500 opacity-100" : "opacity-0"
            }`}
          />
        </Link>
      </nav>
    </div>
  );
});
