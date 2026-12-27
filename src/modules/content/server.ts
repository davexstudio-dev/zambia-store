import "server-only"

import { and, asc, desc, eq } from "drizzle-orm"

import { type BlogPost, listBlogPosts as seedPosts } from "@/content/blog"
import { blogPosts } from "@/db/schema"
import type { Db } from "@/db/types"
import { LOCALES, type Locale } from "@/lib/i18n/config"

export async function listBlogPosts(db: Db, locale: Locale): Promise<BlogPost[]> {
  return db
    .select({
      slug: blogPosts.slug,
      title: blogPosts.title,
      summary: blogPosts.summary,
      body: blogPosts.body,
      publishedAt: blogPosts.publishedAt,
    })
    .from(blogPosts)
    .where(eq(blogPosts.locale, locale))
    .orderBy(desc(blogPosts.publishedAt), asc(blogPosts.slug))
}

export async function getBlogPost(db: Db, slug: string, locale: Locale): Promise<BlogPost | null> {
  const [row] = await db
    .select()
    .from(blogPosts)
    .where(and(eq(blogPosts.slug, slug), eq(blogPosts.locale, locale)))
  return row ?? null
}

/** Idempotent: inserts the articles shipped with the repository, never overwrites one. */
export async function seedBlog(db: Db): Promise<void> {
  const rows = LOCALES.flatMap((locale) => seedPosts(locale).map((post) => ({ ...post, locale })))
  await db.insert(blogPosts).values(rows).onConflictDoNothing()
}
