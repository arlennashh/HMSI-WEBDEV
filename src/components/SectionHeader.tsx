import React from "react";

interface SectionHeaderProps {
  eyebrow: string;
  title: string;
  description?: string;
  align?: "left" | "center";
}

export function SectionHeader({
  eyebrow,
  title,
  description,
  align = "left",
}: SectionHeaderProps) {
  return (
    <div className={align === "center" ? "mx-auto max-w-2xl text-center" : "max-w-2xl"}>
      <div
        className={`inline-flex items-center gap-2 rounded-full liquid-glass-subtle px-3 py-1 font-mono text-[10px] sm:text-[11px] font-semibold uppercase tracking-widest text-violet-800 ${
          align === "center" ? "justify-center" : ""
        }`}
      >
        <span className="h-1.5 w-1.5 rounded-full bg-gradient-to-r from-violet-600 to-fuchsia-500" />
        {eyebrow}
      </div>
      <h2 className="mt-3 text-xl font-extrabold tracking-tight text-slate-900 sm:mt-3.5 sm:text-3xl leading-snug">
        {title}
      </h2>
      {description && (
        <p className="mt-2.5 text-sm leading-relaxed text-slate-600 sm:mt-3 sm:text-base">
          {description}
        </p>
      )}
    </div>
  );
}
