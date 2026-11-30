import React from "react";

interface MacWindowHeaderProps {
  title: string;
  rightSlot?: React.ReactNode;
  dark?: boolean;
}

export function MacWindowHeader({
  title,
  rightSlot,
  dark = false,
}: MacWindowHeaderProps) {
  return (
    <div
      className={`flex items-center justify-between gap-3 px-4 py-2.5 border-b ${
        dark
          ? "border-white/10 bg-white/5 text-white/80"
          : "border-white/70 bg-white/45 text-slate-500"
      }`}
    >
      <div className="flex items-center gap-1.5" aria-hidden="true">
        <span className="h-2.5 w-2.5 rounded-full bg-[#FF5F57] shadow-inner" />
        <span className="h-2.5 w-2.5 rounded-full bg-[#FEBC2E] shadow-inner" />
        <span className="h-2.5 w-2.5 rounded-full bg-[#28C840] shadow-inner" />
      </div>

      <div
        className={`rounded-full px-3 py-0.5 font-mono text-[11px] font-medium truncate ${
          dark
            ? "bg-white/10 text-violet-100/90 border border-white/10"
            : "bg-white/70 text-slate-600 border border-white/80 shadow-2xs"
        }`}
      >
        {title}
      </div>

      <div className="min-w-[44px] flex justify-end">{rightSlot}</div>
    </div>
  );
}
