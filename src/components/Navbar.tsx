"use client";

import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Menu,
  X,
  MessageSquarePlus,
  KeyRound,
  ShieldCheck,
  LogOut,
  Moon,
  Sun,
  Search,
} from "lucide-react";
import { HmsiLogo } from "@/components/Logo";
import { useMacDialog } from "@/components/MacDialogProvider";
import { useTheme } from "@/components/ThemeProvider";
import { isHrefHidden, useVisibility } from "@/components/VisibilityProvider";
import { NotificationBell } from "@/components/NotificationBell";
import { SmartImage } from "@/components/SmartImage";

const ALL_NAV_ITEMS = [
  { label: "Beranda", href: "/" },
  { label: "Tentang", href: "/tentang" },
  { label: "Bidang", href: "/bidang" },
  { label: "Proker", href: "/proker" },
  { label: "Merch", href: "/merch" },
  { label: "Berita", href: "/berita" },
  { label: "Galeri", href: "/galeri" },
  { label: "Kontak", href: "/kontak" },
];

interface SessionBrief {
  nama: string;
  role: "superadmin" | "admin" | "user" | "calon_pengurus";
  avatarUrl?: string;
}

export function Navbar() {
  const pathname = usePathname();
  const { confirmAction, notify } = useMacDialog();
  const { dark, toggleDark } = useTheme();
  const { visibility } = useVisibility();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [user, setUser] = useState<SessionBrief | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);

  const visibleNavItems = useMemo(
    () => ALL_NAV_ITEMS.filter((item) => !isHrefHidden(item.href, visibility)),
    [visibility]
  );

  // Stationary Liquid Glass Lens indicator (tracks ONLY active route — zero hover re-render race!)
  const navTrackRef = useRef<HTMLElement | null>(null);
  const itemRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const [pillStyle, setPillStyle] = useState<{
    x: number;
    w: number;
    visible: boolean;
  }>({ x: 0, w: 0, visible: false });

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const activeIdx = visibleNavItems.findIndex((item) =>
    item.href === "/" ? pathname === "/" : pathname.startsWith(item.href)
  );

  const measurePill = useCallback((idx: number) => {
    const track = navTrackRef.current;
    const el = idx >= 0 ? itemRefs.current[idx] : null;
    if (!track || !el) {
      setPillStyle((prev) => ({ ...prev, visible: false }));
      return;
    }
    setPillStyle({
      x: el.offsetLeft,
      w: el.offsetWidth,
      visible: true,
    });
  }, []);

  useLayoutEffect(() => {
    measurePill(activeIdx);
  }, [activeIdx, visibleNavItems.length, pathname, measurePill]);

  useEffect(() => {
    let rafId = 0;
    const onResize = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => measurePill(activeIdx));
    };
    window.addEventListener("resize", onResize, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", onResize);
    };
  }, [activeIdx, measurePill]);

  const syncAuth = useCallback(() => {
    fetch("/api/auth/me", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : { user: null }))
      .then((data) => {
        setUser(data?.user ?? null);
      })
      .catch(() => {
        setUser(null);
      });
  }, []);

  useEffect(() => {
    syncAuth();
    window.addEventListener("hmsi-auth-change", syncAuth);
    return () => {
      window.removeEventListener("hmsi-auth-change", syncAuth);
    };
  }, [syncAuth]);

  useEffect(() => {
    if (pathname.startsWith("/portal") && !user) {
      syncAuth();
    }
  }, [pathname, user, syncAuth]);

  const handleLogout = async () => {
    const ok = await confirmAction({
      title: "Keluar dari Akun HMSI?",
      message: "Kamu akan keluar dari sesi Portal Absensi & Pengurus di perangkat ini.",
      confirmLabel: "Ya, Logout",
      cancelLabel: "Batal",
      tone: "warning",
    });
    if (!ok) return;

    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST", cache: "no-store" });
      setUser(null);
      setMobileOpen(false);
      window.dispatchEvent(new Event("hmsi-auth-change"));
      notify({
        title: "Berhasil Logout",
        message: "Sesi akun pengurus kamu telah diakhiri dengan aman.",
        tone: "info",
      });
      window.location.replace("/login");
    } catch {
      setLoggingOut(false);
    }
  };

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname.startsWith(href);
  };

  return (
    <header className="pointer-events-none sticky top-0 z-50 navbar-header-wrap px-3 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="pointer-events-auto liquid-glass-nav flex min-h-[58px] sm:min-h-[64px] items-center justify-between gap-1.5 sm:gap-2.5 2xl:gap-4 rounded-2xl sm:rounded-3xl px-3 py-2 sm:px-4 2xl:px-6">
          <Link
            href="/"
            className="min-w-0 flex-1 xl:flex-none xl:shrink-0 rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-600"
          >
            <HmsiLogo className="h-8 w-8 sm:h-9 sm:w-9 2xl:h-10 2xl:w-10" showText compactOnDesktop />
          </Link>

          {/* Desktop Sliding Liquid Glass Nav (Zero hover state re-renders -> 1st-click instant) */}
          <nav
            ref={navTrackRef}
            className="relative hidden xl:flex min-w-0 max-w-full overflow-x-auto no-scrollbar items-center gap-0.5 2xl:gap-1 rounded-full macos-segmented p-1"
            aria-label="Navigasi Utama"
          >
            <span
              aria-hidden="true"
              className="liquid-lens pointer-events-none absolute bottom-1 top-1 left-0 rounded-full"
              style={{
                width: pillStyle.w,
                transform: `translate3d(${pillStyle.x}px, 0, 0)`,
                opacity: pillStyle.visible ? 1 : 0,
              }}
            />

            {visibleNavItems.map((item, idx) => {
              const active = idx === activeIdx;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  ref={(el) => {
                    itemRefs.current[idx] = el;
                  }}
                  className={`relative z-10 shrink-0 whitespace-nowrap rounded-full px-2 xl:px-2.5 2xl:px-3.5 py-1.5 text-[11.5px] xl:text-[12px] 2xl:text-[13px] font-semibold transition-colors duration-150 ${
                    active
                      ? "text-violet-900 dark-lens-active"
                      : "text-slate-700 hover:bg-white/60 hover:text-violet-900"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Desktop Right Actions */}
          <div className="hidden xl:flex items-center gap-1.5 2xl:gap-2 shrink-0">
            {user && <NotificationBell />}

            <button
              type="button"
              onClick={(e) => toggleDark(e)}
              aria-label="Ubah Tema Terang/Gelap"
              title={dark ? "Beralih ke Mode Terang" : "Beralih ke Mode Gelap"}
              className="liquid-glass-subtle flex h-8 w-8 2xl:h-9 2xl:w-9 shrink-0 items-center justify-center rounded-full text-slate-700 hover:text-violet-700 transition-colors"
            >
              {dark ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>

            {!visibility.hideAspirasi && (
              <Link
                href="/aspirasi"
                className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 2xl:px-3.5 py-1.5 2xl:py-2 text-[11.5px] 2xl:text-xs font-semibold transition-colors ${
                  isActive("/aspirasi")
                    ? "liquid-lens text-violet-900 dark-lens-active"
                    : "liquid-glass-subtle text-violet-900 hover:bg-white/80"
                }`}
              >
                <MessageSquarePlus className="h-3.5 w-3.5 text-violet-600" />
                Aspirasi
              </Link>
            )}

            {user ? (
              <>
                <Link
                  href="/portal"
                  prefetch={false}
                  title={`Portal Pengurus (${user.role})`}
                  className="btn-purple-glass inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 2xl:px-3.5 py-1.5 2xl:py-2 text-[11.5px] 2xl:text-xs font-semibold"
                >
                  {user.avatarUrl ? (
                    <SmartImage
                      src={user.avatarUrl}
                      alt={user.nama}
                      width={16}
                      height={16}
                      className="h-4 w-4 rounded-full object-cover ring-1 ring-white/70"
                    />
                  ) : (
                    <ShieldCheck className="h-3.5 w-3.5" />
                  )}
                  <span>Portal</span>
                  <span className="hidden 2xl:inline rounded-full bg-white/20 px-1.5 py-0.5 font-mono text-[10px] capitalize">
                    {user.role === "calon_pengurus" ? "Calon" : user.role}
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={loggingOut}
                  className="liquid-glass-subtle inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 2xl:px-3.5 py-1.5 2xl:py-2 text-[11.5px] 2xl:text-xs font-semibold text-rose-600 hover:bg-rose-50 hover:border-rose-200 transition-colors disabled:opacity-60"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Logout
                </button>
              </>
            ) : (
              <Link
                href="/login"
                prefetch={false}
                className="btn-purple-glass inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 2xl:px-4 py-1.5 2xl:py-2 text-[11.5px] 2xl:text-xs font-semibold"
              >
                <KeyRound className="h-3.5 w-3.5" />
                Login
              </Link>
            )}
          </div>

          {/* Mobile / Tablet Actions */}
          <div className="flex xl:hidden items-center gap-1.5 sm:gap-2 shrink-0">
            {user && <NotificationBell />}

            <button
              type="button"
              onClick={(e) => toggleDark(e)}
              aria-label="Ubah Tema Terang/Gelap"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full liquid-glass-subtle text-slate-700 transition-colors"
            >
              {dark ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>

            {user ? (
              <>
                <Link
                  href="/portal"
                  prefetch={false}
                  aria-label="Buka Portal"
                  className="btn-purple-glass inline-flex h-9 items-center gap-1 rounded-full px-3 sm:px-3.5 text-xs font-semibold whitespace-nowrap"
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Portal</span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={loggingOut}
                  aria-label="Logout"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full liquid-glass-subtle text-rose-600"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </>
            ) : (
              <Link
                href="/login"
                prefetch={false}
                className="btn-purple-glass inline-flex h-9 items-center gap-1 rounded-full px-3 sm:px-3.5 text-[11px] sm:text-xs font-semibold whitespace-nowrap"
              >
                <KeyRound className="h-3.5 w-3.5" />
                Login
              </Link>
            )}

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl liquid-glass-subtle text-slate-700 hover:text-violet-800"
              aria-label="Buka menu navigasi"
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile / Tablet Glass Drawer */}
        {mobileOpen && (
          <div className="pointer-events-auto xl:hidden mt-3 rounded-3xl liquid-glass-strong p-3.5 page-enter">
            <nav className="flex flex-col gap-1" aria-label="Navigasi Mobile">
              {visibleNavItems.map((item) => {
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`rounded-2xl px-4 py-2.5 text-sm font-semibold transition-colors ${
                      active
                        ? "liquid-lens text-violet-900 dark-lens-active"
                        : "text-slate-700 hover:bg-white/60"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}

              {!visibility.hideSertifikat && (
                <Link
                  href="/sertifikat"
                  onClick={() => setMobileOpen(false)}
                  className="mt-1 flex items-center justify-center rounded-2xl liquid-glass-subtle px-4 py-2.5 text-xs font-semibold text-violet-800"
                >
                  Cek Keaslian Sertifikat
                </Link>
              )}

              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  window.dispatchEvent(new Event("hmsi-open-spotlight"));
                }}
                className="mt-1 flex items-center gap-2 rounded-2xl liquid-glass-subtle px-4 py-2.5 text-xs font-semibold text-violet-800"
              >
                <Search className="h-4 w-4" />
                Pencarian Cepat
              </button>

              <div className={`mt-2 grid gap-2.5 ${visibility.hideAspirasi ? "grid-cols-1" : "grid-cols-2"}`}>
                {!visibility.hideAspirasi && (
                  <Link
                    href="/aspirasi"
                    onClick={() => setMobileOpen(false)}
                    className="liquid-glass-subtle inline-flex items-center justify-center gap-1.5 rounded-2xl px-3 py-2.5 text-xs font-semibold text-violet-900"
                  >
                    <MessageSquarePlus className="h-4 w-4 text-violet-600" />
                    Aspirasi
                  </Link>
                )}
                {user ? (
                  <button
                    type="button"
                    onClick={handleLogout}
                    disabled={loggingOut}
                    className="inline-flex items-center justify-center gap-1.5 rounded-2xl border border-rose-200 bg-rose-50/90 px-3 py-2.5 text-xs font-semibold text-rose-700"
                  >
                    <LogOut className="h-4 w-4" />
                    Logout
                  </button>
                ) : (
                  <Link
                    href="/login"
                    onClick={() => setMobileOpen(false)}
                    className="btn-purple-glass inline-flex items-center justify-center gap-1.5 rounded-2xl px-3 py-2.5 text-xs font-semibold"
                  >
                    <KeyRound className="h-4 w-4" />
                    Login
                  </Link>
                )}
              </div>
            </nav>
          </div>
        )}
      </div>
    </header>
  );
}
