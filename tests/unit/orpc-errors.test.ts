import { describe, expect, it } from "vitest"

import { readBadRequestFieldMap, readBadRequestIssues } from "@/lib/orpc-errors"

describe("lecture des erreurs BAD_REQUEST oRPC", () => {
  it("extrait les champs fautifs d'un BAD_REQUEST issu de Zod", () => {
    const error = {
      code: "BAD_REQUEST",
      status: 400,
      data: {
        issues: [
          { path: ["email"], message: "E-mail invalide" },
          { path: ["address", "city"], message: "Ville requise" },
        ],
      },
    }

    expect(readBadRequestIssues(error)).toEqual([
      { path: "email", message: "E-mail invalide" },
      { path: "address.city", message: "Ville requise" },
    ])
    expect(readBadRequestFieldMap(error)).toEqual({
      email: "E-mail invalide",
      "address.city": "Ville requise",
    })
  })

  it("renvoie un résultat vide pour toute autre erreur", () => {
    expect(readBadRequestIssues({ code: "NOT_FOUND" })).toEqual([])
    expect(readBadRequestIssues(null)).toEqual([])
    expect(readBadRequestFieldMap(new Error("boom"))).toEqual({})
  })
})
