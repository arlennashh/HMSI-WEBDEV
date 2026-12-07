import type { MetadataRoute } from "next";
import { DEFAULT_SITE_VISIBILITY, readDb } from "@/lib/db";
import { getSiteUrl } from "@/lib/siteUrl";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = getSiteUrl();
  const now = new Date();

  let db;
  try {
    db = await readDb();
  } catch {
    db = null;
  }

  const vis = db?.siteVisibility ?? DEFAULT_SITE_VISIBILITY;

  const staticRoutes: {
    path: string;
    hidden: boolean;
    changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"];
    priority: number;
  }[] = [
    { path: "/", hidden: false, changeFrequency: "daily", priority: 1.0 },
    { path: "/tentang", hidden: vis.hideTentang, changeFrequency: "monthly", priority: 0.8 },
    { path: "/bidang", hidden: vis.hideBidang, changeFrequency: "monthly", priority: 0.8 },
    { path: "/proker", hidden: vis.hideProker, changeFrequency: "weekly", priority: 0.9 },
    { path: "/merch", hidden: vis.hideMerch, changeFrequency: "weekly", priority: 0.7 },
    { path: "/berita", hidden: vis.hideBerita, changeFrequency: "daily", priority: 0.9 },
    { path: "/galeri", hidden: vis.hideGaleri, changeFrequency: "weekly", priority: 0.7 },
    { path: "/aspirasi", hidden: vis.hideAspirasi, changeFrequency: "weekly", priority: 0.7 },
    { path: "/sertifikat", hidden: vis.hideSertifikat, changeFrequency: "monthly", priority: 0.6 },
    { path: "/kontak", hidden: vis.hideKontak, changeFrequency: "monthly", priority: 0.6 },
  ];

  const entries: MetadataRoute.Sitemap = staticRoutes
    .filter((r) => !r.hidden)
    .map((r) => ({
      url: `${baseUrl}${r.path === "/" ? "" : r.path}`,
      lastModified: now,
      changeFrequency: r.changeFrequency,
      priority: r.priority,
    }));

  if (!vis.hideBerita && Array.isArray(db?.news)) {
    for (const article of db.news) {
      if (!article.slug) continue;
      entries.push({
        url: `${baseUrl}/berita/${encodeURIComponent(article.slug)}`,
        lastModified: now,
        changeFrequency: "weekly",
        priority: 0.75,
      });
    }
  }

  return entries;
}
