import React from "react";
import type { Metadata } from "next";
import { SmartImage } from "@/components/SmartImage";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Calendar, Clock, User } from "lucide-react";
import { readDb } from "@/lib/db";
import { siteConfig } from "@/data/site";
import { getSiteUrl } from "@/lib/siteUrl";
import { HiddenPageNotice } from "@/components/HiddenPageNotice";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const db = await readDb();
  if (db.siteVisibility?.hideBerita) {
    return { title: "Berita Disembunyikan", robots: { index: false, follow: false } };
  }
  const article = db.news.find((a) => a.slug === slug);
  if (!article) return { title: "Artikel Tidak Ditemukan" };
  return {
    title: article.title,
    description: article.excerpt,
    alternates: { canonical: `/berita/${article.slug}` },
    openGraph: {
      title: article.title,
      description: article.excerpt,
      url: `/berita/${article.slug}`,
      type: "article",
      images: article.image ? [{ url: article.image, alt: article.title }] : undefined,
    },
  };
}

export default async function BeritaDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const db = await readDb();
  if (db.siteVisibility?.hideBerita) {
    return (
      <HiddenPageNotice
        sectionName="Berita & Publikasi"
        message={db.siteVisibility.hiddenMessage}
      />
    );
  }
  const article = db.news.find((a) => a.slug === slug);

  if (!article) {
    notFound();
  }

  const related = db.news
    .filter((a) => a.slug !== article.slug)
    .slice(0, 3);

  const siteUrl = getSiteUrl();
  const articleJsonLd = {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: article.title,
    description: article.excerpt,
    image: article.image
      ? article.image.startsWith("http")
        ? article.image
        : `${siteUrl}${article.image}`
      : `${siteUrl}/hmsi-logo.png`,
    author: {
      "@type": "Person",
      name: article.author,
    },
    publisher: {
      "@type": "Organization",
      name: `${siteConfig.fullName} ${siteConfig.shortCampus}`,
      logo: {
        "@type": "ImageObject",
        url: `${siteUrl}/hmsi-logo.png`,
      },
    },
    mainEntityOfPage: `${siteUrl}/berita/${article.slug}`,
  };

  return (
    <article className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd) }}
      />
      <Link
        href="/berita"
        className="liquid-glass liquid-hover inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold text-violet-800"
      >
        <ArrowLeft className="h-4 w-4" />
        Kembali ke Daftar Berita
      </Link>

      <header className="mt-6 liquid-glass-strong rounded-3xl p-6 sm:p-8">
        <span className="inline-block rounded-full bg-violet-600/12 px-3 py-1 font-mono text-xs font-semibold text-violet-800">
          {article.category}
        </span>
        <h1 className="mt-4 text-3xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-4xl">
          {article.title}
        </h1>

        <div className="mt-5 flex flex-wrap items-center gap-4 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <User className="h-3.5 w-3.5 text-violet-600" />
            {article.author}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5 text-violet-600" />
            {article.date}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-violet-600" />
            {article.readTime}
          </span>
        </div>
      </header>

      <div className="mt-6 liquid-glass overflow-hidden rounded-3xl p-2">
        <div className="relative aspect-[16/9] w-full overflow-hidden rounded-2xl bg-violet-100/40">
          <SmartImage
            src={article.image}
            alt={article.title}
            fill
            priority
            sizes="(max-width: 768px) 100vw, 896px"
            className="object-cover"
          />
        </div>
      </div>

      <div className="mt-6 space-y-5 liquid-glass-strong rounded-3xl p-6 sm:p-10">
        <p className="text-base font-semibold leading-relaxed text-slate-800 sm:text-lg">
          {article.excerpt}
        </p>
        <hr className="border-violet-200/50" />
        {article.content.map((paragraph, index) => (
          <p key={index} className="text-base leading-relaxed text-slate-700">
            {paragraph}
          </p>
        ))}

        <div className="flex flex-wrap gap-2 pt-4">
          {article.tags.map((tag) => (
            <span
              key={tag}
              className="rounded-full liquid-glass-subtle px-3 py-1 font-mono text-xs font-medium text-violet-800"
            >
              #{tag}
            </span>
          ))}
        </div>
      </div>

      {/* Related Articles */}
      <section className="mt-12">
        <h2 className="text-lg font-bold text-slate-900">Bacaan Lainnya</h2>
        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
          {related.map((item) => (
            <Link
              key={item.slug}
              href={`/berita/${item.slug}`}
              className="group liquid-glass liquid-hover rounded-2xl p-4"
            >
              <span className="font-mono text-[11px] font-semibold text-violet-700">
                {item.category}
              </span>
              <h3 className="mt-2 text-sm font-bold leading-snug text-slate-900 group-hover:text-violet-800 line-clamp-2">
                {item.title}
              </h3>
              <p className="mt-2 text-xs text-slate-500">{item.date}</p>
            </Link>
          ))}
        </div>
      </section>
    </article>
  );
}
