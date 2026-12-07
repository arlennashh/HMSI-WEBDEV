"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Layers, CalendarDays, MessageSquarePlus, KeyRound } from "lucide-react";
import { isHrefHidden, useVisibility } from "@/components/VisibilityProvider";

const dockItems = [
  { label: "Beranda", href: "/", icon: Home, noPrefetch: false },
  { label: "Bidang", href: "/bidang", icon: Layers, noPrefetch: false },
  { label: "Proker", href: "/proker", icon: CalendarDays, noPrefetch: false },
  { label: "Aspirasi", href: "/aspirasi", icon: MessageSquarePlus, noPrefetch: false },
  {
    label: "Portal",
    href: "/portal",
    activePrefix: ["/login", "/portal"],
    icon: KeyRound,
    noPrefetch: true,
  },
];

export const MobileGlassDock = React.memo(function MobileGlassDock() {
  const pathname = usePathname();
  const { visibility } = useVisibility();

  const visibleItems = useMemo(
    () => dockItems.filter((item) => !isHrefHidden(item.href, visibility)),
    [visibility]
  );

  const isActive = (href: string, prefixes?: string[]) => {
    if (prefixes) return prefixes.some((p) => pathname.startsWith(p));
    if (href === "/") return pathname === "/";
    return pathname.startsWith(href);
  };

  return (
    <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 px-2.5 pb-2.5 safe-bottom pointer-events-none">
      <nav
        aria-label="Dock Navigasi Mobile"
        className="pointer-events-auto mx-auto flex max-w-md items-center justify-between gap-1 rounded-[26px] liquid-dock px-1.5 py-1.5"
      >
        {visibleItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href, item.activePrefix);
          return (
            <Link
              key={item.href}
              href={item.href}
              prefetch={item.noPrefetch ? false : undefined}
              className={`flex min-h-[44px] min-w-0 flex-1 flex-col items-center justify-center rounded-2xl px-1.5 py-1.5 transition-colors ${
                active ? "btn-purple-glass" : "text-slate-600 hover:text-violet-800"
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="mt-0.5 max-w-full truncate text-[10px] font-semibold leading-none">
                {item.label}
              </span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
});
