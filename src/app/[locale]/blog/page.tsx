import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/atoms/card"
import { PublicTemplate } from "@/components/templates/public-template"
import { listBlogPosts } from "@/content/blog"
import { isLocale, LOCALES } from "@/lib/i18n/config"

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }))
}

export const metadata: Metadata = {
  title: "Blog — ZAMBIA STORE",
}

export default async function BlogIndexPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  if (!isLocale(locale)) {
    notFound()
  }
  const posts = listBlogPosts(locale)

  return (
    <PublicTemplate locale={locale}>
      <div className="space-y-6">
        <h1 className="text-3xl font-bold tracking-tight">Blog</h1>
        <div className="grid gap-4 md:grid-cols-2">
          {posts.map((post) => (
            <Link className="group block" href={`/${locale}/blog/${post.slug}`} key={post.slug}>
              <Card className="h-full transition-colors group-hover:border-accent-ink">
                <CardHeader>
                  <CardTitle className="text-lg">{post.title}</CardTitle>
                  <CardDescription>{post.publishedAt}</CardDescription>
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground">{post.summary}</CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </div>
    </PublicTemplate>
  )
}
