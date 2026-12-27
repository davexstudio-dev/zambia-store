import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { connection } from "next/server"
import { Suspense } from "react"

import { getDb } from "@/db"
import { isLocale } from "@/lib/i18n/config"
import { getBlogPost } from "@/modules/content/server"

type Props = { params: Promise<{ locale: string; slug: string }> }

export const metadata: Metadata = {
  title: "Article",
}

async function Article({ params }: Props) {
  const { locale, slug } = await params
  if (!isLocale(locale)) {
    notFound()
  }
  await connection()
  const db = getDb()
  const post = db ? await getBlogPost(db, slug, locale) : null
  if (!post) {
    notFound()
  }

  return (
    <article className="mx-auto max-w-prose space-y-4">
      <Link
        className="inline-flex min-h-11 items-center text-sm underline underline-offset-4"
        href={`/${locale}/blog`}
      >
        ← {locale === "en" ? "Back to blog" : "Retour au blog"}
      </Link>
      <h1 className="text-3xl font-bold tracking-tight">{post.title}</h1>
      <p className="text-sm text-muted-foreground">{post.publishedAt}</p>
      <p className="text-base leading-relaxed">{post.body}</p>
    </article>
  )
}

export default function BlogPostPage({ params }: Props) {
  return (
    <Suspense fallback={<p className="text-sm text-muted-foreground">…</p>}>
      <Article params={params} />
    </Suspense>
  )
}
