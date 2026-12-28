import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { connection } from "next/server"
import { Suspense } from "react"

import { Badge } from "@/components/atoms/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/atoms/card"
import { getDb } from "@/db"
import { isLocale, type Locale } from "@/lib/i18n/config"
import { listBlogPosts } from "@/modules/content/server"

type Props = { params: Promise<{ locale: string }> }

export const metadata: Metadata = {
  title: "Blog",
}

function estimateReadingMinutes(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length
  return Math.max(1, Math.ceil(words / 180))
}

async function PostList({ locale }: { locale: Locale }) {
  await connection()
  const db = getDb()
  const posts = db ? await listBlogPosts(db, locale) : []

  if (posts.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        {locale === "en" ? "No article yet." : "Aucun article pour le moment."}
      </p>
    )
  }
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {posts.map((post) => {
        const minutes = estimateReadingMinutes(post.body)
        return (
          <Link className="group block" href={`/${locale}/blog/${post.slug}`} key={post.slug}>
            <Card className="h-full transition-colors group-hover:border-accent-ink">
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <CardDescription>{post.publishedAt}</CardDescription>
                  <Badge variant="secondary">
                    {minutes} min {locale === "en" ? "read" : "de lecture"}
                  </Badge>
                </div>
                <CardTitle className="text-lg">{post.title}</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">{post.summary}</CardContent>
            </Card>
          </Link>
        )
      })}
    </div>
  )
}

export default async function BlogIndexPage({ params }: Props) {
  const { locale } = await params
  if (!isLocale(locale)) {
    notFound()
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold tracking-tight">Blog</h1>
      <Suspense fallback={<p className="text-sm text-muted-foreground">…</p>}>
        <PostList locale={locale} />
      </Suspense>
    </div>
  )
}
