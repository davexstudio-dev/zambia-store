"use client"

import { ArrowLeft01Icon, ArrowRight01Icon, Login01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { useCallback, useEffect, useState } from "react"

import { Badge } from "@/components/atoms/badge"
import { Button } from "@/components/atoms/button"
import { ActionButton, type ActionButtonStatus } from "@/components/molecules/action-button"
import { LoginModal } from "@/components/organisms/login-modal"
import { cn } from "@/lib/utils"

/**
 * Prototype UI — Cinq variantes de boutons ZAMBIA STORE,
 * commutables via ?variant=A à E sur /design-system.
 */

type VariantKey = "A" | "B" | "C" | "D" | "E"

const VARIANTS: readonly { key: VariantKey; name: string; axis: string }[] = [
  { key: "A", name: "Barre éditoriale", axis: "Ligne d'actions franche et contrastée" },
  { key: "B", name: "Console compacte", axis: "Grille 2×3 à cellules séparées" },
  { key: "C", name: "Pile mobile", axis: "Pleine largeur 48 px avec contexte inline" },
  { key: "D", name: "Cartes d'état", axis: "Cartes dédiées avec déclencheur interactif" },
  { key: "E", name: "Dock segmenté", axis: "Barre d'outils unifiée centrée sur la connexion" },
]

function useSimulatedCycle() {
  const [status, setStatus] = useState<ActionButtonStatus>("idle")

  function trigger(outcome: "success" | "error") {
    setStatus("loading")
    window.setTimeout(() => {
      setStatus(outcome)
      window.setTimeout(() => setStatus("idle"), 2200)
    }, 850)
  }

  return { status, setStatus, trigger }
}

function VariantA({ onOpenLogin }: { onOpenLogin: () => void }) {
  const cycle = useSimulatedCycle()
  return (
    <div className="space-y-4 border-y-2 border-foreground py-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-bold uppercase tracking-wider">Actions principales</p>
        <Badge variant="outline">Hover primaire : ombre offset noire</Badge>
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <Button className="min-h-11 px-6 text-sm font-bold">Ajouter au panier</Button>
        <Button className="min-h-11 px-5 text-sm" disabled>
          Indisponible
        </Button>
        <Button
          className="min-h-11 gap-2 px-5 text-sm font-semibold"
          onClick={onOpenLogin}
          variant="outline"
        >
          <HugeiconsIcon aria-hidden="true" className="size-4" icon={Login01Icon} strokeWidth={2} />
          <span>Se connecter</span>
        </Button>
        <ActionButton
          className="min-h-11 px-5 text-sm"
          idleLabel="Charger"
          loadingLabel="En cours…"
          onClick={() => cycle.trigger("success")}
          status="loading"
        />
        <ActionButton
          className="min-h-11 px-5 text-sm"
          idleLabel="Valider"
          onClick={() => setTimeout(() => cycle.setStatus("idle"), 0)}
          status="success"
          successLabel="Validé"
        />
        <ActionButton
          className="min-h-11 px-5 text-sm"
          errorLabel="Échec d'envoi"
          idleLabel="Envoyer"
          onClick={() => cycle.trigger("error")}
          status="error"
        />
      </div>
      <div className="flex flex-wrap items-center gap-3 border-t border-border pt-4">
        <span className="text-xs text-muted-foreground">Test interactif :</span>
        <ActionButton
          className="min-h-10"
          errorLabel="Erreur réseau"
          idleLabel="Simuler un succès"
          loadingLabel="Traitement…"
          onClick={() => cycle.trigger("success")}
          status={cycle.status}
          successLabel="Enregistré"
        />
        <Button
          className="min-h-10"
          onClick={() => cycle.trigger("error")}
          size="sm"
          type="button"
          variant="secondary"
        >
          Déclencher erreur
        </Button>
      </div>
    </div>
  )
}

function VariantB({ onOpenLogin }: { onOpenLogin: () => void }) {
  const loadingSim = useSimulatedCycle()
  const items: readonly { label: string; code: string; node: React.ReactNode }[] = [
    {
      label: "Primaire (hover offset)",
      code: "default",
      node: <Button className="min-h-11 w-full font-bold">Commander</Button>,
    },
    {
      label: "Désactivé",
      code: "disabled",
      node: (
        <Button className="min-h-11 w-full" disabled>
          Rupture de stock
        </Button>
      ),
    },
    {
      label: "Connexion + modal",
      code: "login",
      node: (
        <Button
          className="min-h-11 w-full gap-2 border-foreground"
          onClick={onOpenLogin}
          variant="outline"
        >
          <HugeiconsIcon aria-hidden="true" className="size-4" icon={Login01Icon} strokeWidth={2} />
          <span>Ouvrir le login</span>
        </Button>
      ),
    },
    {
      label: "Chargement",
      code: "loading",
      node: (
        <ActionButton
          className="min-h-11 w-full"
          idleLabel="Sauvegarder"
          loadingLabel="Enregistrement…"
          status="loading"
        />
      ),
    },
    {
      label: "Succès",
      code: "success",
      node: (
        <ActionButton
          className="min-h-11 w-full"
          idleLabel="Valider"
          status="success"
          successLabel="Commande confirmée"
        />
      ),
    },
    {
      label: "Erreur (shake)",
      code: "error",
      node: (
        <ActionButton
          className="min-h-11 w-full"
          errorLabel="Réessayer"
          idleLabel="Tester"
          onClick={() => loadingSim.trigger("error")}
          status={loadingSim.status === "idle" ? "error" : loadingSim.status}
        />
      ),
    },
  ]

  return (
    <div className="grid grid-cols-1 border border-border sm:grid-cols-2 lg:grid-cols-3">
      {items.map((item) => (
        <div
          className="flex flex-col justify-between gap-4 border-b border-r border-border bg-background p-5"
          key={item.code}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-foreground">{item.label}</span>
            <code className="bg-muted px-1.5 py-0.5 text-[11px] text-muted-foreground">
              {item.code}
            </code>
          </div>
          {item.node}
        </div>
      ))}
    </div>
  )
}

function VariantC({ onOpenLogin }: { onOpenLogin: () => void }) {
  const sim = useSimulatedCycle()
  const rows: readonly { title: string; hint: string; node: React.ReactNode }[] = [
    {
      title: "Bouton primaire",
      hint: "Coins carrés, bordure noire nette, ombre offset noire au survol.",
      node: <Button className="min-h-12 w-full text-sm font-bold">Ajouter au panier</Button>,
    },
    {
      title: "État désactivé",
      hint: "Action non disponible tant qu'une taille manque.",
      node: (
        <Button className="min-h-12 w-full text-sm" disabled>
          Choisir une taille
        </Button>
      ),
    },
    {
      title: "Connexion administrateur",
      hint: "Ouvre un modal animé avec validation et mot de passe affichable.",
      node: (
        <Button
          className="min-h-12 w-full gap-2 bg-foreground text-sm font-semibold text-background hover:bg-foreground/90"
          onClick={onOpenLogin}
        >
          <HugeiconsIcon aria-hidden="true" className="size-4" icon={Login01Icon} strokeWidth={2} />
          <span>Connexion administration</span>
        </Button>
      ),
    },
    {
      title: "Indicateur de chargement",
      hint: "Spinner linéaire continu, largeur stable sans décalage.",
      node: (
        <ActionButton
          className="min-h-12 w-full text-sm"
          idleLabel="Envoyer"
          loadingLabel="Vérification en cours…"
          status="loading"
        />
      ),
    },
    {
      title: "Succès animé",
      hint: "Cochage SVG tracé progressivement (stroke-draw).",
      node: (
        <ActionButton
          className="min-h-12 w-full text-sm"
          idleLabel="Confirmer"
          status="success"
          successLabel="Preuve enregistrée"
        />
      ),
    },
    {
      title: "Erreur animée",
      hint: "Secousse horizontale brève à 4 segments et retour fluide.",
      node: (
        <ActionButton
          className="min-h-12 w-full text-sm"
          errorLabel="Code invalide — réessayer"
          idleLabel="Rejouer la secousse"
          onClick={() => sim.trigger("error")}
          status={sim.status === "idle" ? "error" : sim.status}
        />
      ),
    },
  ]

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-5 border border-border bg-muted/20 p-5">
      {rows.map((row) => (
        <div className="space-y-1.5" key={row.title}>
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-sm font-semibold">{row.title}</span>
          </div>
          {row.node}
          <p className="text-xs text-muted-foreground">{row.hint}</p>
        </div>
      ))}
    </div>
  )
}

function VariantD({ onOpenLogin }: { onOpenLogin: () => void }) {
  const sim = useSimulatedCycle()
  const [checkKey, setCheckKey] = useState(0)

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <div className="flex flex-col justify-between gap-5 bg-foreground p-6 text-background">
        <div className="space-y-1">
          <p className="text-xs uppercase tracking-wider text-primary">Primaire & Connexion</p>
          <h3 className="text-lg font-bold">Surfaces à fort contraste</h3>
          <p className="text-sm text-background/80">
            Coins carrés, bordure noire nette, fond clair et ombre dure offset au survol.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button className="min-h-11 border-background px-5 font-bold hover:shadow-[4px_4px_0_0_var(--primary)]">
            Acheter maintenant
          </Button>
          <Button
            className="min-h-11 gap-2 border-background/40 bg-transparent text-background hover:bg-background hover:text-foreground"
            onClick={onOpenLogin}
            variant="outline"
          >
            <HugeiconsIcon
              aria-hidden="true"
              className="size-4"
              icon={Login01Icon}
              strokeWidth={2}
            />
            <span>Connexion</span>
          </Button>
          <Button className="min-h-11 bg-background/15 text-background" disabled>
            Désactivé
          </Button>
        </div>
      </div>

      <div className="flex flex-col justify-between gap-5 border-2 border-foreground bg-background p-6">
        <div className="space-y-1">
          <p className="text-xs uppercase tracking-wider text-muted-foreground">
            Machine à états animée
          </p>
          <h3 className="text-lg font-bold">Chargement, succès et erreur</h3>
          <p className="text-sm text-muted-foreground">
            Cliquez sur un déclencheur pour rejouer chaque transition en direct.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <ActionButton
            className="min-h-11 px-5"
            idleLabel="Lancer le flux"
            loadingLabel="Validation…"
            onClick={() => sim.trigger("success")}
            status={sim.status}
            successLabel="Confirmé"
          />
          <ActionButton
            className="min-h-11"
            errorLabel="Erreur détectée"
            idleLabel="Tester erreur"
            onClick={() => sim.trigger("error")}
            status="error"
          />
          <ActionButton
            className="min-h-11"
            idleLabel="Succès"
            key={checkKey}
            onClick={() => setCheckKey((k) => k + 1)}
            status="success"
            successLabel="Rejouer ✓"
          />
        </div>
      </div>
    </div>
  )
}

function VariantE({ onOpenLogin }: { onOpenLogin: () => void }) {
  const sim = useSimulatedCycle()

  return (
    <div className="flex flex-col items-center gap-6 bg-muted/40 px-4 py-10">
      <p className="text-center text-sm text-muted-foreground">
        Barre d&apos;outils unifiée réunissant tous les états dans un dock éditorial.
      </p>
      <div className="flex flex-wrap items-center justify-center gap-2 border-2 border-foreground bg-background p-2 shadow-[6px_6px_0_0_var(--foreground)]">
        <Button className="min-h-11 px-5 font-bold">Commander</Button>
        <Button className="min-h-11 px-4" disabled variant="secondary">
          Désactivé
        </Button>
        <Button
          className="min-h-11 gap-2 bg-foreground px-5 font-semibold text-background hover:bg-foreground/90"
          onClick={onOpenLogin}
        >
          <HugeiconsIcon aria-hidden="true" className="size-4" icon={Login01Icon} strokeWidth={2} />
          <span>Se connecter</span>
        </Button>
        <span aria-hidden="true" className="hidden h-7 w-px bg-border sm:block" />
        <ActionButton
          className="min-h-11"
          idleLabel="Charger"
          loadingLabel="Sync…"
          status="loading"
        />
        <ActionButton className="min-h-11" idleLabel="Valider" status="success" successLabel="OK" />
        <ActionButton
          className="min-h-11"
          errorLabel="Erreur"
          idleLabel="Alerte"
          onClick={() => sim.trigger("error")}
          status={sim.status === "idle" ? "error" : sim.status}
        />
      </div>
    </div>
  )
}

export function ButtonVariantsPrototype() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()
  const [loginOpen, setLoginOpen] = useState(false)

  const param = searchParams.get("variant")?.toUpperCase()
  const currentKey: VariantKey =
    param === "A" || param === "B" || param === "C" || param === "D" || param === "E" ? param : "B"
  const currentIndex = VARIANTS.findIndex((v) => v.key === currentKey)
  const current = VARIANTS[currentIndex] ?? VARIANTS[1] ?? VARIANTS[0]

  const selectVariant = useCallback(
    (nextKey: VariantKey) => {
      const next = new URLSearchParams(searchParams.toString())
      next.set("variant", nextKey)
      router.replace(`${pathname}?${next.toString()}`, { scroll: false })
    },
    [pathname, router, searchParams],
  )

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null
      if (
        target &&
        (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)
      ) {
        return
      }
      if (event.key === "ArrowRight") {
        const next = VARIANTS[(currentIndex + 1) % VARIANTS.length]
        if (next) selectVariant(next.key)
      } else if (event.key === "ArrowLeft") {
        const prev = VARIANTS[(currentIndex - 1 + VARIANTS.length) % VARIANTS.length]
        if (prev) selectVariant(prev.key)
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [currentIndex, selectVariant])

  return (
    <div className="w-full space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-sm font-bold">
            Variante {current.key} — {current.name}
            {current.key === "B" ? " (retenue)" : ""}
          </p>
          <p className="text-xs text-muted-foreground">{current.axis}</p>
        </div>
        <div className="flex flex-wrap gap-1" role="tablist" aria-label="Variantes de boutons">
          {VARIANTS.map((v) => (
            <Button
              aria-selected={v.key === currentKey}
              className={cn(
                "min-h-9 min-w-9 font-bold",
                v.key === currentKey && "bg-foreground text-primary hover:bg-foreground",
              )}
              key={v.key}
              onClick={() => selectVariant(v.key)}
              role="tab"
              size="sm"
              type="button"
              variant={v.key === currentKey ? "default" : "outline"}
            >
              {v.key}
            </Button>
          ))}
        </div>
      </div>

      {currentKey === "A" && <VariantA onOpenLogin={() => setLoginOpen(true)} />}
      {currentKey === "B" && <VariantB onOpenLogin={() => setLoginOpen(true)} />}
      {currentKey === "C" && <VariantC onOpenLogin={() => setLoginOpen(true)} />}
      {currentKey === "D" && <VariantD onOpenLogin={() => setLoginOpen(true)} />}
      {currentKey === "E" && <VariantE onOpenLogin={() => setLoginOpen(true)} />}

      <LoginModal
        demoMode
        description="Aperçu interactif du modal de connexion (aucune requête réseau envoyée)."
        onOpenChange={setLoginOpen}
        open={loginOpen}
        title="Connexion — Aperçu"
      />

      {/* Commutateur flottant (prototype ui-five-variants) */}
      <nav
        aria-label="Commutateur de variantes"
        className="fixed bottom-4 left-1/2 z-40 flex -translate-x-1/2 items-center gap-1 border-2 border-foreground bg-background px-1.5 py-1 shadow-[4px_4px_0_0_var(--foreground)]"
      >
        <Button
          aria-label="Variante précédente"
          className="min-h-9 min-w-9"
          onClick={() => {
            const prev = VARIANTS[(currentIndex - 1 + VARIANTS.length) % VARIANTS.length]
            if (prev) selectVariant(prev.key)
          }}
          size="icon-sm"
          type="button"
          variant="ghost"
        >
          <HugeiconsIcon
            aria-hidden="true"
            className="size-4"
            icon={ArrowLeft01Icon}
            strokeWidth={2}
          />
        </Button>
        <span className="px-2 text-xs font-bold whitespace-nowrap tabular-nums">
          {current.key} ({current.name})
        </span>
        <Button
          aria-label="Variante suivante"
          className="min-h-9 min-w-9"
          onClick={() => {
            const next = VARIANTS[(currentIndex + 1) % VARIANTS.length]
            if (next) selectVariant(next.key)
          }}
          size="icon-sm"
          type="button"
          variant="ghost"
        >
          <HugeiconsIcon
            aria-hidden="true"
            className="size-4"
            icon={ArrowRight01Icon}
            strokeWidth={2}
          />
        </Button>
      </nav>
    </div>
  )
}
