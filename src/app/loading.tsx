import React from "react";

export default function GlobalLoading() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8" aria-busy="true" aria-label="Memuat halaman">
      <div className="liquid-glass-strong rounded-3xl p-6 sm:p-10 animate-pulse space-y-5">
        <div className="h-6 w-40 rounded-full bg-violet-200/70" />
        <div className="h-10 w-3/4 max-w-xl rounded-2xl bg-violet-200/60" />
        <div className="h-4 w-full max-w-2xl rounded-full bg-slate-200/70" />
        <div className="h-4 w-2/3 max-w-xl rounded-full bg-slate-200/60" />
      </div>

      <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3].map((n) => (
          <div
            key={n}
            className="liquid-glass rounded-3xl p-5 animate-pulse space-y-4"
          >
            <div className="aspect-[16/10] w-full rounded-2xl bg-violet-200/50" />
            <div className="h-4 w-24 rounded-full bg-violet-200/60" />
            <div className="h-5 w-4/5 rounded-xl bg-slate-200/70" />
            <div className="h-3.5 w-full rounded-full bg-slate-200/55" />
          </div>
        ))}
      </div>
    </div>
  );
}
