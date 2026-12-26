import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"

import { PublicTemplate } from "@/components/templates/public-template"
import { getBlogPostBySlug, listBlogPosts } from "@/content/blog"
import { isLocale, LOCALES } from "@/lib/i18n/config"

export function generateStaticParams() {
  return LOCALES.flatMap((locale) =>
    listBlogPosts(locale).map((post) => ({ locale, slug: post.slug })),
  )
}

export const metadata: Metadata = {
  title: "Article — ZAMBIA STORE",
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>
}) {
  const { locale, slug } = await params
  if (!isLocale(locale)) {
    notFound()
  }
  const post = getBlogPostBySlug(slug, locale)
  if (!post) {
    notFound()
  }

  return (
    <PublicTemplate locale={locale}>
      <article className="mx-auto max-w-prose space-y-4">
        <Link className="text-sm underline underline-offset-4" href={`/${locale}/blog`}>
          ← {locale === "en" ? "Back to blog" : "Retour au blog"}
        </Link>
        <h1 className="text-3xl font-bold tracking-tight">{post.title}</h1>
        <p className="text-sm text-muted-foreground">{post.publishedAt}</p>
        <p className="text-base leading-relaxed">{post.body}</p>
      </article>
    </PublicTemplate>
  )
}
