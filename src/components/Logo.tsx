import React from "react";
import { SmartImage } from "@/components/SmartImage";

interface LogoProps {
  className?: string;
  showText?: boolean;
}

export function HmsiLogo({ className = "h-10 w-10", showText = false }: LogoProps) {
  return (
    <div className="flex max-w-full min-w-0 items-center gap-2 sm:gap-3 select-none">
      <div
        className={`logo-surface relative shrink-0 overflow-hidden rounded-full bg-white/90 p-0.5 shadow-sm ring-1 ring-violet-200/80 ${className}`}
      >
        <SmartImage
          src="/images/logo-hmsi.png"
          alt="Logo Resmi Himpunan Mahasiswa Sistem Informasi USB YPKP Bandung"
          fill
          sizes="48px"
          priority
          className="object-contain p-0.5"
        />
      </div>

      {showText && (
        <div className="flex flex-col leading-tight min-w-0">
          <span className="text-sm sm:text-base font-extrabold tracking-tight text-slate-900 truncate">
            HMSI
          </span>
          <span className="text-[10px] sm:text-[11px] font-semibold tracking-wide text-violet-700 truncate">
            <span className="hidden min-[460px]:inline">
              Himpunan Mahasiswa Sistem Informasi
            </span>
            <span className="min-[460px]:hidden">USB YPKP Bandung</span>
          </span>
        </div>
      )}
    </div>
  );
}
