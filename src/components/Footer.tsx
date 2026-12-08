"use client";

import React from "react";
import Link from "next/link";
import { Mail, MapPin, ArrowUpRight, Clock } from "lucide-react";
import { HmsiLogo } from "@/components/Logo";
import { siteConfig } from "@/data/site";
import { isHrefHidden, useVisibility } from "@/components/VisibilityProvider";

const footerNav = {
  organisasi: [
    { label: "Tentang HMSI", href: "/tentang" },
    { label: "Bidang Kerja", href: "/bidang" },
    { label: "Program Kerja", href: "/proker" },
    { label: "Galeri Kegiatan", href: "/galeri" },
  ],
  layanan: [
    { label: "Berita & Artikel SI", href: "/berita" },
    { label: "Merchandise BEKRAF", href: "/merch" },
    { label: "Cek Sertifikat Resmi", href: "/sertifikat" },
    { label: "Kotak Aspirasi", href: "/aspirasi" },
    { label: "Login Pengurus", href: "/login" },
    { label: "Media Partner & MoU", href: "/kontak" },
  ],
};

export function Footer() {
  const { visibility } = useVisibility();
  const visibleOrg = footerNav.organisasi.filter(
    (item) => !isHrefHidden(item.href, visibility)
  );
  const visibleLayanan = footerNav.layanan.filter(
    (item) => !isHrefHidden(item.href, visibility)
  );

  return (
    <footer className="mt-8 px-4 pb-8 pt-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl rounded-3xl liquid-glass-strong px-6 py-12 sm:px-10">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-12">
          {/* Brand Column */}
          <div className="lg:col-span-5">
            <HmsiLogo className="h-10 w-10" showText />
            <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-600">
              {siteConfig.fullName} — {siteConfig.campus}. {siteConfig.description}
            </p>
            <div className="mt-5 inline-flex items-center gap-2 rounded-full liquid-glass-subtle px-3.5 py-1 text-xs font-mono font-medium text-violet-800">
              <span className="h-1.5 w-1.5 rounded-full bg-gradient-to-r from-violet-600 to-fuchsia-500" />
              {siteConfig.cabinet} · {siteConfig.period}
            </div>
          </div>

          {/* Navigation Columns */}
          {visibleOrg.length > 0 && (
            <div className="lg:col-span-2">
              <h3 className="text-xs font-mono font-semibold uppercase tracking-wider text-slate-900">
                Organisasi
              </h3>
              <ul className="mt-4 space-y-2.5">
                {visibleOrg.map((item) => (
                  <li key={item.href + item.label}>
                    <Link
                      href={item.href}
                      className="text-sm text-slate-600 transition-colors hover:text-violet-700"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="lg:col-span-2">
            <h3 className="text-xs font-mono font-semibold uppercase tracking-wider text-slate-900">
              Kanal & Layanan
            </h3>
            <ul className="mt-4 space-y-2.5">
              {visibleLayanan.map((item) => (
                <li key={item.href + item.label}>
                  <Link
                    href={item.href}
                    className="text-sm text-slate-600 transition-colors hover:text-violet-700"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact Column */}
          {!visibility.hideKontak && (
            <div className="lg:col-span-3">
              <h3 className="text-xs font-mono font-semibold uppercase tracking-wider text-slate-900">
                Sekretariat
              </h3>
              <ul className="mt-4 space-y-3 text-sm text-slate-600" data-allow-copy="true">
                <li className="flex items-start gap-2.5">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-violet-600" />
                  <span>{siteConfig.address}</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Mail className="h-4 w-4 shrink-0 text-violet-600" />
                  <a
                    href={`mailto:${siteConfig.email}`}
                    className="transition-colors hover:text-violet-700"
                  >
                    {siteConfig.email}
                  </a>
                </li>
                <li className="flex items-center gap-2.5">
                  <Clock className="h-4 w-4 shrink-0 text-violet-600" />
                  <span>{siteConfig.officeHours}</span>
                </li>
              </ul>
            </div>
          )}
        </div>

        {/* Bottom Bar */}
        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-violet-200/50 pt-6 sm:flex-row">
          <p className="text-xs text-slate-500">
            © {new Date().getFullYear()} {siteConfig.fullName} {siteConfig.shortCampus}.
          </p>
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-600">
            {[
              { label: "Instagram", href: siteConfig.socials.instagram },
              { label: "LinkedIn", href: siteConfig.socials.linkedin },
              { label: "GitHub", href: siteConfig.socials.github },
              { label: "YouTube", href: siteConfig.socials.youtube },
            ].map((soc) => (
              <a
                key={soc.label}
                href={soc.href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-full liquid-glass-subtle px-3 py-1 transition-colors hover:bg-white hover:text-violet-700"
              >
                {soc.label}
                <ArrowUpRight className="h-3 w-3" />
              </a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
