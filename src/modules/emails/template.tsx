import { Body, Container, Head, Heading, Html, Link, Preview, render, Text } from "react-email"

import type { Locale } from "@/lib/i18n/config"
import { EMAIL_COPY, type EmailTemplateInput, type RenderedEmail } from "./domain"

type LayoutProps = {
  locale: Locale
  title: string
  reference: string
  body: string
  reason?: string
  url: string
}

/** Single mobile-friendly column. No tracking pixel, no tracking code of the order. */
function TransactionalEmail({ locale, title, reference, body, reason, url }: LayoutProps) {
  return (
    <Html lang={locale}>
      <Head />
      <Preview>{title}</Preview>
      <Body
        style={{
          fontFamily: "system-ui, sans-serif",
          color: "#090909",
          backgroundColor: "#ffffff",
          margin: 0,
          padding: "16px",
        }}
      >
        <Container style={{ maxWidth: "560px", border: "1px solid #e4e4e0", padding: "24px" }}>
          <Heading as="h1" style={{ fontSize: "18px", margin: "0 0 12px 0" }}>
            ZAMBIA STORE
          </Heading>
          <Text style={{ fontSize: "15px", fontWeight: 600 }}>
            {title} ({reference})
          </Text>
          <Text style={{ fontSize: "15px", lineHeight: "1.5" }}>{body}</Text>
          {reason ? <Text style={{ fontSize: "14px", color: "#b3261e" }}>{reason}</Text> : null}
          <Link href={url} style={{ color: "#090909", fontWeight: 600 }}>
            {url}
          </Link>
        </Container>
      </Body>
    </Html>
  )
}

/** Renders subject, HTML and plain text. No secret is accepted by this function. */
export async function renderEmailTemplate(input: EmailTemplateInput): Promise<RenderedEmail> {
  const copy = EMAIL_COPY[input.event][input.locale]
  const reference = [input.orderNumber, input.savNumber].filter(Boolean).join(" / ")
  const element = (
    <TransactionalEmail
      locale={input.locale}
      title={copy.subject}
      reference={reference}
      body={copy.body}
      reason={input.reason}
      url={input.trackingUrl}
    />
  )
  return {
    subject: `${copy.subject} — ${reference}`,
    html: await render(element),
    text: await render(element, { plainText: true }),
  }
}
