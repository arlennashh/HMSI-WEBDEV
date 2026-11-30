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
    <section className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8">
      <div className="liquid-glass-strong relative overflow-hidden rounded-3xl px-6 py-10 sm:px-10 sm:py-14">
        <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-violet-400/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-fuchsia-300/20 blur-3xl" />

        <div className="relative max-w-3xl">
          <span className="inline-flex items-center gap-2 rounded-full liquid-glass-subtle px-3.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-widest text-violet-800">
            <span className="h-1.5 w-1.5 rounded-full bg-gradient-to-r from-violet-600 to-fuchsia-500" />
            {eyebrow}
          </span>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
            {title}{" "}
            {highlight && (
              <span className="text-gradient-purple">{highlight}</span>
            )}
          </h1>
          <p className="mt-4 text-base leading-relaxed text-slate-600 sm:text-lg">
            {description}
          </p>
        </div>
      </div>
    </section>
  );
}
