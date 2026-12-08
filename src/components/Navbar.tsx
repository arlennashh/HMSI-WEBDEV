"use client";

import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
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
  ChevronDown,
  ShoppingBag,
  Images,
  Award,
  Mail,
  LayoutGrid,
} from "lucide-react";
import { HmsiLogo } from "@/components/Logo";
import { useMacDialog } from "@/components/MacDialogProvider";
import { useTheme } from "@/components/ThemeProvider";
import { isHrefHidden, useVisibility } from "@/components/VisibilityProvider";
import { NotificationBell } from "@/components/NotificationBell";
import { SmartImage } from "@/components/SmartImage";

const PRIMARY_NAV_ITEMS = [
  { label: "Beranda", href: "/" },
  { label: "Tentang", href: "/tentang" },
  { label: "Bidang", href: "/bidang" },
  { label: "Proker", href: "/proker" },
  { label: "Berita", href: "/berita" },
];

const MORE_NAV_ITEMS = [
  {
    label: "Merchandise",
    desc: "Etalase PDH & kemeja BEKRAF",
    href: "/merch",
    icon: ShoppingBag,
  },
  {
    label: "Galeri",
    desc: "Dokumentasi foto kegiatan HMSI",
    href: "/galeri",
    icon: Images,
  },
  {
    label: "Cek Sertifikat",
    desc: "Verifikasi keaslian sertifikat resmi",
    href: "/sertifikat",
    icon: Award,
  },
  {
    label: "Kotak Aspirasi",
    desc: "Sampaikan saran & lacak tiket",
    href: "/aspirasi",
    icon: MessageSquarePlus,
  },
  {
    label: "Kontak & MoU",
    desc: "Sekretariat & pengajuan kerja sama",
    href: "/kontak",
    icon: Mail,
  },
];

const ALL_MOBILE_NAV_ITEMS = [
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
  const [moreOpen, setMoreOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [user, setUser] = useState<SessionBrief | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);

  const moreMenuRef = useRef<HTMLDivElement | null>(null);
  const accountMenuRef = useRef<HTMLDivElement | null>(null);

  const visiblePrimaryItems = useMemo(
    () => PRIMARY_NAV_ITEMS.filter((item) => !isHrefHidden(item.href, visibility)),
    [visibility]
  );

  const visibleMoreItems = useMemo(
    () => MORE_NAV_ITEMS.filter((item) => !isHrefHidden(item.href, visibility)),
    [visibility]
  );

  const visibleMobileItems = useMemo(
    () => ALL_MOBILE_NAV_ITEMS.filter((item) => !isHrefHidden(item.href, visibility)),
    [visibility]
  );

  // Stationary Liquid Glass Lens indicator for primary nav items
  const navTrackRef = useRef<HTMLElement | null>(null);
  const itemRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const [pillStyle, setPillStyle] = useState<{
    x: number;
    w: number;
    visible: boolean;
  }>({ x: 0, w: 0, visible: false });

  useEffect(() => {
    setMobileOpen(false);
    setMoreOpen(false);
    setAccountOpen(false);
  }, [pathname]);

  // Close popovers on outside click or Escape key
  useEffect(() => {
    if (!moreOpen && !accountOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (moreOpen && moreMenuRef.current && !moreMenuRef.current.contains(target)) {
        setMoreOpen(false);
      }
      if (accountOpen && accountMenuRef.current && !accountMenuRef.current.contains(target)) {
        setAccountOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMoreOpen(false);
        setAccountOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [moreOpen, accountOpen]);

  const activeIdx = visiblePrimaryItems.findIndex((item) =>
    item.href === "/" ? pathname === "/" : pathname.startsWith(item.href)
  );

  const isMoreActive = visibleMoreItems.some((item) => pathname.startsWith(item.href));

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
  }, [activeIdx, visiblePrimaryItems.length, pathname, measurePill]);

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
    setAccountOpen(false);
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

  const firstName = user?.nama ? user.nama.trim().split(/\s+/)[0] : "Akun";

  return (
    <header className="pointer-events-none sticky top-0 z-50 navbar-header-wrap px-3 pt-2.5 sm:px-6 sm:pt-3.5 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="pointer-events-auto liquid-glass-nav flex lg:grid lg:grid-cols-[1fr_auto_1fr] min-h-[58px] sm:min-h-[64px] items-center justify-between gap-2 sm:gap-3 rounded-2xl sm:rounded-3xl px-3 py-2 sm:px-5">
          {/* Left: Brand Logo */}
          <Link
            href="/"
            className="min-w-0 flex-1 lg:flex-none lg:justify-self-start rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-600"
          >
            <HmsiLogo className="h-8 w-8 sm:h-9 sm:w-9" showText compactOnDesktop />
          </Link>

          {/* Center: Perfectly Centered Desktop Navigation Pill + "Lainnya" Dropdown */}
          <div className="hidden lg:flex items-center justify-self-center gap-1.5">
            <nav
              ref={navTrackRef}
              className="relative flex items-center gap-0.5 rounded-full macos-segmented p-1"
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

              {visiblePrimaryItems.map((item, idx) => {
                const active = idx === activeIdx;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    ref={(el) => {
                      itemRefs.current[idx] = el;
                    }}
                    className={`relative z-10 whitespace-nowrap rounded-full px-3 xl:px-3.5 py-1.5 text-xs xl:text-[13px] font-semibold transition-colors duration-150 ${
                      active
                        ? "text-violet-900 dark-lens-active"
                        : "text-slate-700 hover:bg-white/60 hover:text-violet-900"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}

              {/* "Lainnya" Dropdown Trigger inside center nav */}
              {visibleMoreItems.length > 0 && (
                <div ref={moreMenuRef} className="relative">
                  <button
                    type="button"
                    onClick={() => {
                      setMoreOpen((prev) => !prev);
                      setAccountOpen(false);
                    }}
                    aria-expanded={moreOpen}
                    aria-haspopup="menu"
                    className={`relative z-10 inline-flex items-center gap-1 whitespace-nowrap rounded-full px-3 xl:px-3.5 py-1.5 text-xs xl:text-[13px] font-semibold transition-colors duration-150 ${
                      isMoreActive || moreOpen
                        ? "liquid-lens text-violet-900 dark-lens-active"
                        : "text-slate-700 hover:bg-white/60 hover:text-violet-900"
                    }`}
                  >
                    <LayoutGrid className="h-3.5 w-3.5 opacity-80" />
                    <span>Menu</span>
                    <ChevronDown
                      className={`h-3.5 w-3.5 transition-transform duration-200 ${
                        moreOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>

                  <AnimatePresence>
                    {moreOpen && (
                      <motion.div
                        role="menu"
                        initial={{ opacity: 0, y: 8, scale: 0.96 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 6, scale: 0.96 }}
                        transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                        className="absolute left-1/2 top-full z-[65] mt-3 w-72 -translate-x-1/2 rounded-3xl liquid-glass-strong p-2 shadow-2xl"
                      >
                        <div className="px-3 py-1.5 text-[10px] font-mono font-semibold uppercase tracking-wider text-slate-500">
                          Kanal &amp; Layanan HMSI
                        </div>
                        <div className="mt-0.5 flex flex-col gap-1">
                          {visibleMoreItems.map((item) => {
                            const Icon = item.icon;
                            const active = isActive(item.href);
                            return (
                              <Link
                                key={item.href}
                                href={item.href}
                                role="menuitem"
                                onClick={() => setMoreOpen(false)}
                                className={`flex items-center gap-3 rounded-2xl px-3 py-2.5 transition-colors ${
                                  active
                                    ? "liquid-lens text-violet-900 dark-lens-active"
                                    : "hover:bg-white/65 text-slate-800"
                                }`}
                              >
                                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-violet-600/12 text-violet-700">
                                  <Icon className="h-4 w-4" />
                                </span>
                                <span className="min-w-0">
                                  <span className="block text-xs font-bold leading-tight">
                                    {item.label}
                                  </span>
                                  <span className="block truncate text-[11px] text-slate-500">
                                    {item.desc}
                                  </span>
                                </span>
                              </Link>
                            );
                          })}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )}
            </nav>
          </div>

          {/* Right: Compact Desktop Actions (Search + Notif + Theme + Account Dropdown / Login) */}
          <div className="hidden lg:flex items-center justify-self-end gap-2 shrink-0">
            <button
              type="button"
              onClick={() => window.dispatchEvent(new Event("hmsi-open-spotlight"))}
              aria-label="Pencarian Cepat (Ctrl+K)"
              title="Pencarian Cepat (Ctrl+K)"
              className="liquid-glass-subtle flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-slate-700 hover:text-violet-700 transition-colors"
            >
              <Search className="h-4 w-4" />
            </button>

            {user && <NotificationBell />}

            <button
              type="button"
              onClick={(e) => toggleDark(e)}
              aria-label="Ubah Tema Terang/Gelap"
              title={dark ? "Beralih ke Mode Terang" : "Beralih ke Mode Gelap"}
              className="liquid-glass-subtle flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-slate-700 hover:text-violet-700 transition-colors"
            >
              {dark ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>

            {user ? (
              <div ref={accountMenuRef} className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setAccountOpen((prev) => !prev);
                    setMoreOpen(false);
                  }}
                  aria-expanded={accountOpen}
                  aria-haspopup="menu"
                  className="btn-purple-glass inline-flex h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded-full pl-2 pr-3 text-xs font-semibold"
                >
                  {user.avatarUrl ? (
                    <SmartImage
                      src={user.avatarUrl}
                      alt={user.nama}
                      width={22}
                      height={22}
                      className="h-5 w-5 rounded-full object-cover ring-1 ring-white/80"
                    />
                  ) : (
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white/20">
                      <ShieldCheck className="h-3.5 w-3.5" />
                    </span>
                  )}
                  <span className="max-w-[96px] truncate">{firstName}</span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 opacity-85 transition-transform duration-200 ${
                      accountOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                <AnimatePresence>
                  {accountOpen && (
                    <motion.div
                      role="menu"
                      initial={{ opacity: 0, y: 8, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 6, scale: 0.96 }}
                      transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                      className="absolute right-0 top-full z-[65] mt-3 w-64 rounded-3xl liquid-glass-strong p-2.5 shadow-2xl"
                    >
                      <div className="rounded-2xl bg-violet-600/10 px-3 py-2.5">
                        <p className="truncate text-xs font-bold text-slate-900">
                          {user.nama}
                        </p>
                        <p className="mt-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-violet-700">
                          {user.role === "calon_pengurus" ? "Calon Pengurus" : user.role}
                        </p>
                      </div>

                      <div className="mt-2 flex flex-col gap-1">
                        <Link
                          href="/portal"
                          prefetch={false}
                          role="menuitem"
                          onClick={() => setAccountOpen(false)}
                          className="flex items-center gap-2.5 rounded-2xl px-3 py-2.5 text-xs font-semibold text-slate-800 hover:bg-white/65 transition-colors"
                        >
                          <ShieldCheck className="h-4 w-4 text-violet-600" />
                          Buka Portal Pengurus
                        </Link>

                        {!visibility.hideAspirasi && (
                          <Link
                            href="/aspirasi"
                            role="menuitem"
                            onClick={() => setAccountOpen(false)}
                            className="flex items-center gap-2.5 rounded-2xl px-3 py-2.5 text-xs font-semibold text-slate-800 hover:bg-white/65 transition-colors"
                          >
                            <MessageSquarePlus className="h-4 w-4 text-violet-600" />
                            Kotak Aspirasi
                          </Link>
                        )}

                        <div className="my-1 border-t border-violet-200/50" />

                        <button
                          type="button"
                          role="menuitem"
                          onClick={handleLogout}
                          disabled={loggingOut}
                          className="flex w-full items-center gap-2.5 rounded-2xl px-3 py-2.5 text-left text-xs font-semibold text-rose-600 hover:bg-rose-50 transition-colors disabled:opacity-60"
                        >
                          <LogOut className="h-4 w-4" />
                          {loggingOut ? "Keluar..." : "Logout"}
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <Link
                href="/login"
                prefetch={false}
                className="btn-purple-glass inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-4 text-xs font-semibold"
              >
                <KeyRound className="h-3.5 w-3.5" />
                Login
              </Link>
            )}
          </div>

          {/* Mobile / Tablet Actions */}
          <div className="flex lg:hidden items-center gap-1.5 sm:gap-2 shrink-0">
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
        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ opacity: 0, y: -8, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.98 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="pointer-events-auto lg:hidden mt-3 rounded-3xl liquid-glass-strong p-3.5"
            >
              <nav className="flex flex-col gap-1" aria-label="Navigasi Mobile">
                {visibleMobileItems.map((item) => {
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

                <div
                  className={`mt-2 grid gap-2.5 ${
                    visibility.hideAspirasi ? "grid-cols-1" : "grid-cols-2"
                  }`}
                >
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
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
}
