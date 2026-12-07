import React from "react";

interface PageHeroProps {
  eyebrow: string;
  title: string;
  highlight?: string;
  description: string;
}

export function PageHero({
  eyebrow,
  title,
  highlight,
  description,
}: PageHeroProps) {
  return (
    <section className="mx-auto max-w-7xl px-3.5 pt-6 sm:px-6 sm:pt-8 lg:px-8">
      <div className="liquid-glass-strong relative overflow-hidden rounded-3xl px-5 py-8 sm:px-10 sm:py-14">
        <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-violet-400/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-fuchsia-300/20 blur-3xl" />

        <div className="relative max-w-3xl">
          <span className="inline-flex items-center gap-2 rounded-full liquid-glass-subtle px-3 py-1 font-mono text-[10px] sm:text-[11px] font-semibold uppercase tracking-widest text-violet-800">
            <span className="h-1.5 w-1.5 rounded-full bg-gradient-to-r from-violet-600 to-fuchsia-500" />
            {eyebrow}
          </span>
          <h1 className="mt-3.5 text-2xl font-extrabold tracking-tight text-slate-900 sm:mt-4 sm:text-4xl leading-tight">
            {title}{" "}
            {highlight && (
              <span className="text-gradient-purple">{highlight}</span>
            )}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:mt-4 sm:text-lg">
            {description}
          </p>
        </div>
      </div>
    </section>
  );
}
