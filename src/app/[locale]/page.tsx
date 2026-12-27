import Link from "next/link"
import { notFound } from "next/navigation"

import { buttonVariants } from "@/components/atoms/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/atoms/card"
import { isLocale } from "@/lib/i18n/config"
import { getDictionary } from "@/lib/i18n/dictionaries"

export default async function LocaleHomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  if (!isLocale(locale)) {
    notFound()
  }
  const dict = getDictionary(locale)

  return (
    <div className="flex flex-col gap-10">
      <section className="flex flex-col gap-4 py-8 sm:py-16">
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">{dict.brand}</h1>
        <p className="max-w-2xl text-lg text-foreground">{dict.tagline}</p>
        <p className="max-w-2xl text-sm text-muted-foreground">{dict.heroLead}</p>
        <div className="flex flex-wrap gap-3">
          <Link
            className={buttonVariants({ className: "min-h-11 px-6" })}
            href={`/${locale}/catalogue`}
          >
            {dict.home.shop}
          </Link>
          <Link
            className={buttonVariants({ variant: "outline", className: "min-h-11" })}
            href={`/${locale}/blog`}
          >
            {dict.home.blog}
          </Link>
          <Link
            className={buttonVariants({ variant: "outline", className: "min-h-11" })}
            href={`/${locale}/studio`}
          >
            {dict.home.studio}
          </Link>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-2xl font-bold tracking-tight">{dict.home.howTitle}</h2>
        <ol className="grid gap-4 md:grid-cols-3">
          {dict.home.steps.map((step, index) => (
            <li key={step.title}>
              <Card className="h-full">
                <CardHeader>
                  <CardTitle className="text-base">
                    {index + 1}. {step.title}
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground">{step.body}</CardContent>
              </Card>
            </li>
          ))}
        </ol>
      </section>
    </div>
  )
}
