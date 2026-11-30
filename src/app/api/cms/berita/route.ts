import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { readDb, writeDb } from "@/lib/db";
import type { NewsArticle, NewsCategory } from "@/data/news";

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .slice(0, 80);
}

export async function GET() {
  const db = await readDb();
  if (db.siteVisibility?.hideBerita) {
    const user = await getCurrentUser();
    if (!user || user.role === "calon_pengurus") {
      return NextResponse.json({ news: [], hidden: true });
    }
  }
  return NextResponse.json({ news: db.news });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "superadmin") {
    return NextResponse.json(
      { error: "Hanya Superadmin yang dapat menambahkan postingan berita." },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const title = String(body?.title || "").trim();
    const excerpt = String(body?.excerpt || "").trim();
    if (!title || !excerpt) {
      return NextResponse.json(
        { error: "Judul dan ringkasan berita wajib diisi." },
        { status: 400 }
      );
    }

    const db = await readDb();
    let baseSlug = slugify(title) || `berita-${Date.now()}`;
    if (db.news.some((n) => n.slug === baseSlug)) {
      baseSlug = `${baseSlug}-${Date.now().toString().slice(-4)}`;
    }

    const rawContent = String(body?.content || excerpt);
    const paragraphs = rawContent
      .split(/\n\s*\n/)
      .map((p) => p.trim())
      .filter(Boolean);

    const rawTags = String(body?.tags || "HMSI, USB YPKP");
    const tags = rawTags
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    const article: NewsArticle = {
      slug: baseSlug,
      title,
      category: (body?.category || "Kegiatan") as NewsCategory,
      date:
        String(body?.date || "").trim() ||
        new Intl.DateTimeFormat("id-ID", {
          day: "numeric",
          month: "long",
          year: "numeric",
        }).format(new Date()),
      readTime: String(body?.readTime || "3 menit baca").trim(),
      author: String(body?.author || user.nama).trim(),
      image: String(body?.image || "/images/hero-hmsi.jpg").trim(),
      excerpt,
      tags: tags.length > 0 ? tags : ["HMSI"],
      content: paragraphs.length > 0 ? paragraphs : [excerpt],
    };

    db.news.unshift(article);
    await writeDb(db);
    return NextResponse.json({ ok: true, article }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Gagal menyimpan berita." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "superadmin") {
    return NextResponse.json(
      { error: "Hanya Superadmin yang dapat mengedit postingan berita." },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const slug = String(body?.slug || "").trim();
    const db = await readDb();
    const idx = db.news.findIndex((n) => n.slug === slug);
    if (idx === -1) {
      return NextResponse.json({ error: "Berita tidak ditemukan." }, { status: 404 });
    }

    const current = db.news[idx];
    const paragraphs =
      typeof body.content === "string"
        ? body.content
            .split(/\n\s*\n/)
            .map((p: string) => p.trim())
            .filter(Boolean)
        : current.content;
    const tags =
      typeof body.tags === "string"
        ? body.tags
            .split(",")
            .map((t: string) => t.trim())
            .filter(Boolean)
        : current.tags;

    db.news[idx] = {
      ...current,
      title: body.title ? String(body.title).trim() : current.title,
      category: (body.category || current.category) as NewsCategory,
      date: body.date ? String(body.date).trim() : current.date,
      readTime: body.readTime ? String(body.readTime).trim() : current.readTime,
      author: body.author ? String(body.author).trim() : current.author,
      image: body.image ? String(body.image).trim() : current.image,
      excerpt: body.excerpt ? String(body.excerpt).trim() : current.excerpt,
      tags: tags.length > 0 ? tags : current.tags,
      content: paragraphs.length > 0 ? paragraphs : current.content,
    };

    await writeDb(db);
    return NextResponse.json({ ok: true, article: db.news[idx] });
  } catch {
    return NextResponse.json({ error: "Gagal memperbarui berita." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "superadmin") {
    return NextResponse.json(
      { error: "Hanya Superadmin yang dapat menghapus berita." },
      { status: 403 }
    );
  }

  const { searchParams } = new URL(request.url);
  const slug = searchParams.get("slug");
  if (!slug) {
    return NextResponse.json({ error: "Slug berita wajib disertakan." }, { status: 400 });
  }

  const db = await readDb();
  db.news = db.news.filter((n) => n.slug !== slug);
  await writeDb(db);
  return NextResponse.json({ ok: true });
}
