"use client";

import React, { useMemo, useState } from "react";
import { SmartImage } from "@/components/SmartImage";
import Link from "next/link";
import { Search, Clock, ChevronRight } from "lucide-react";
import { newsArticles as fallbackArticles, type NewsArticle, type NewsCategory } from "@/data/news";
import { LiquidSegmentedControl } from "@/components/LiquidSegmentedControl";

const categoryOptions: readonly { value: "Semua" | NewsCategory; label: string }[] = [
  { value: "Semua", label: "Semua" },
  { value: "Kegiatan", label: "Kegiatan" },
  { value: "Prestasi", label: "Prestasi" },
  { value: "Teknologi & SI", label: "Teknologi & SI" },
  { value: "Pengumuman", label: "Pengumuman" },
];

interface NewsClientProps {
  initialArticles?: NewsArticle[];
}

export function NewsClient({ initialArticles }: NewsClientProps) {
  const newsArticles = initialArticles ?? fallbackArticles;
  const [category, setCategory] = useState<"Semua" | NewsCategory>("Semua");
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    return newsArticles.filter((article) => {
      const matchCat = category === "Semua" || article.category === category;
      const q = query.trim().toLowerCase();
      const matchQuery =
        !q ||
        article.title.toLowerCase().includes(q) ||
        article.excerpt.toLowerCase().includes(q) ||
        article.tags.some((t) => t.toLowerCase().includes(q));
      return matchCat && matchQuery;
    });
  }, [category, query, newsArticles]);

  return (
    <div>
      {/* Liquid Glass Filter & Search Bar */}
      <div className="liquid-glass-strong flex flex-col gap-3.5 rounded-2xl p-4 sm:flex-row sm:items-center sm:justify-between">
        <LiquidSegmentedControl
          options={categoryOptions}
          value={category}
          onChange={setCategory}
          ariaLabel="Filter Kategori Berita"
        />

        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-violet-500" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari artikel atau tag..."
            className="macos-input w-full rounded-full py-2 pl-9 pr-4 text-xs text-slate-800 placeholder:text-slate-400 sm:w-60"
          />
        </div>
      </div>

      {/* Articles Grid */}
      {filtered.length === 0 ? (
        <div className="mt-10 liquid-glass rounded-3xl p-12 text-center">
          <p className="text-sm text-slate-600">
            Artikel tidak ditemukan. Coba kata kunci atau kategori lain.
          </p>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((article) => (
            <Link
              key={article.slug}
              href={`/berita/${article.slug}`}
              className="group liquid-glass liquid-hover flex flex-col overflow-hidden rounded-3xl"
            >
              <div className="relative aspect-[16/10] overflow-hidden bg-violet-100/40">
                <SmartImage
                  src={article.image}
                  alt={article.title}
                  fill
                  sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                  className="object-cover transition-transform duration-300 group-hover:scale-105"
                />
              </div>

              <div className="flex flex-1 flex-col p-6">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="rounded-full bg-violet-600/12 px-2.5 py-0.5 font-mono font-semibold text-violet-800">
                    {article.category}
                  </span>
                  <span className="inline-flex items-center gap-1 text-slate-500">
                    <Clock className="h-3 w-3" />
                    {article.readTime}
                  </span>
                </div>

                <h2 className="mt-3 text-base font-bold leading-snug text-slate-900 group-hover:text-violet-800">
                  {article.title}
                </h2>
                <p className="mt-2.5 flex-1 text-sm leading-relaxed text-slate-600 line-clamp-3">
                  {article.excerpt}
                </p>

                <div className="mt-5 flex items-center justify-between border-t border-violet-200/45 pt-4 text-xs text-slate-500">
                  <span>{article.date}</span>
                  <span className="inline-flex items-center gap-1 font-semibold text-violet-700">
                    Baca
                    <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
