import { describe, expect, it } from "vitest"

import { getBlogPostBySlug, listBlogPosts } from "@/content/blog"
import { generateProceduralDesigns } from "@/modules/studio/domain"
import { SURVEY_OCCASIONS } from "@/modules/survey/domain"

describe("contenu blog FR et EN", () => {
  it("contient au moins deux articles complets dans chaque langue", () => {
    const fr = listBlogPosts("fr")
    const en = listBlogPosts("en")
    expect(fr.length).toBeGreaterThanOrEqual(2)
    expect(en.length).toBe(fr.length)

    for (const post of fr) {
      const enPost = getBlogPostBySlug(post.slug, "en")
      expect(enPost).not.toBeNull()
      expect(enPost?.title.length).toBeGreaterThan(3)
      expect(enPost?.body.length).toBeGreaterThan(20)
    }
  })
})

describe("domaine étude et studio POD simulé", () => {
  it("expose les occasions d'achat de l'étude", () => {
    expect(SURVEY_OCCASIONS).toContain("cadeau")
    expect(SURVEY_OCCASIONS.length).toBeGreaterThanOrEqual(4)
  })

  it("génère des motifs POD procéduraux déterministes", () => {
    const first = generateProceduralDesigns("zambia")
    const second = generateProceduralDesigns("zambia")
    expect(first.length).toBeGreaterThanOrEqual(3)
    expect(first).toEqual(second)
  })

  it("change de motifs quand la graine change", () => {
    const shape = (seed: string) =>
      generateProceduralDesigns(seed).map((d) => [d.angle, d.stroke, d.gap])
    expect(shape("K3F9QA")).not.toEqual(shape("7HZ2MD"))
  })
})
