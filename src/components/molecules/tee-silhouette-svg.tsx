"use client"

import { cn } from "@/lib/utils"

export type TeeSilhouetteAngle = "front" | "back" | "side" | "detail"

export type TeeSilhouetteSvgProps = {
  hex: string
  styleId: string
  materialId?: string
  angle?: TeeSilhouetteAngle
  label?: string
  className?: string
  /** Affiche une grille de trame subtile sur le vêtement pour évoquer le grammage. */
  showTexture?: boolean
}

function getCutGeometry(styleId: string) {
  switch (styleId) {
    case "oversize":
      return {
        body: "M64 26 L16 60 L34 106 L56 90 L56 202 L164 202 L164 90 L186 106 L204 60 L156 26 Q110 52 64 26 Z",
        frontCollarOuter: "M76 28 Q110 66 144 28",
        frontCollarInner: "M82 32 Q110 58 138 32",
        backCollar: "M78 28 Q110 40 142 28",
        sleeveSeams: "M56 90 L64 26 M164 90 L156 26",
        hemLine: "M56 190 L164 190",
        isPolo: false,
      }
    case "polo":
      return {
        body: "M70 30 L30 60 L46 96 L64 84 L64 198 L156 198 L156 84 L174 96 L190 60 L150 30 Q110 46 70 30 Z",
        frontCollarOuter: "M74 28 L110 56 L146 28 L138 48 L110 60 L82 48 Z",
        frontCollarInner: "M104 54 L104 92 L116 92 L116 54",
        backCollar: "M76 28 Q110 38 144 28",
        sleeveSeams: "M64 84 L70 30 M156 84 L150 30",
        hemLine: "M64 186 L156 186",
        isPolo: true,
      }
    case "col_v":
      return {
        body: "M72 30 L32 60 L48 94 L66 82 L66 196 L154 196 L154 82 L172 94 L188 60 L148 30 Q110 44 72 30 Z",
        frontCollarOuter: "M82 30 L110 74 L138 30",
        frontCollarInner: "M86 30 L110 66 L134 30",
        backCollar: "M82 30 Q110 40 138 30",
        sleeveSeams: "M66 82 L72 30 M154 82 L148 30",
        hemLine: "M66 184 L154 184",
        isPolo: false,
      }
    default:
      return {
        body: "M72 30 L32 60 L48 94 L66 82 L66 196 L154 196 L154 82 L172 94 L188 60 L148 30 Q110 48 72 30 Z",
        frontCollarOuter: "M80 30 Q110 60 140 30",
        frontCollarInner: "M85 30 Q110 52 135 30",
        backCollar: "M80 30 Q110 41 140 30",
        sleeveSeams: "M66 82 L72 30 M154 82 L148 30",
        hemLine: "M66 184 L154 184",
        isPolo: false,
      }
  }
}

/** Profil : le corps vu de côté, la manche tombant de l'épaule. */
function getSideGeometry(styleId: string) {
  const wide = styleId === "oversize"
  return {
    body: wide
      ? "M86 30 Q110 22 130 34 Q150 100 146 202 L76 202 Q70 100 86 30 Z"
      : "M92 30 Q110 22 126 34 Q140 100 136 196 L86 196 Q82 100 92 30 Z",
    sleeve: wide
      ? "M92 40 Q112 30 130 44 L136 116 Q114 124 90 116 Z"
      : "M96 38 Q112 30 126 42 L130 96 Q112 104 94 96 Z",
    hemLine: wide ? "M77 190 L146 190" : "M86 184 L136 184",
    collar:
      styleId === "polo" ? "M94 30 L108 46 L126 32 L122 24 Z" : "M94 29 Q110 40 126 33",
  }
}

function weaveOpacityForMaterial(materialId?: string): number {
  if (!materialId) return 0.14
  if (materialId.includes("280")) return 0.24
  if (materialId.includes("240")) return 0.2
  if (materialId.includes("220") || materialId.includes("pique")) return 0.22
  if (materialId.includes("lin")) return 0.18
  return 0.12
}

/**
 * Silhouette 2D vectorielle enrichie par coupe (col rond, col V, oversize, polo),
 * coutures d'épaules, col côtelé, ombre de tombé et texture liée au grammage.
 */
export function TeeSilhouetteSvg({
  hex,
  styleId,
  materialId,
  angle = "front",
  label,
  className,
  showTexture = true,
}: TeeSilhouetteSvgProps) {
  const geo = getCutGeometry(styleId)
  const side = getSideGeometry(styleId)
  const weaveOpacity = weaveOpacityForMaterial(materialId)
  const isPique = materialId?.includes("pique") || geo.isPolo

  return (
    <svg
      aria-hidden={label ? undefined : true}
      aria-label={label}
      className={cn("h-full w-auto select-none", className)}
      role={label ? "img" : undefined}
      viewBox="0 0 220 220"
    >
      {angle === "detail" ? (
        <g>
          <rect
            fill={hex}
            height="168"
            rx="4"
            stroke="currentColor"
            strokeOpacity="0.22"
            strokeWidth="2"
            width="168"
            x="26"
            y="26"
          />
          {/* Trame textile représentant le grammage / tissage */}
          {[48, 68, 88, 108, 128, 148, 168].map((y) => (
            <path
              d={`M40 ${y} H180`}
              key={`h-${y}`}
              stroke="currentColor"
              strokeDasharray={isPique ? "4 4" : undefined}
              strokeOpacity={weaveOpacity}
              strokeWidth="1.5"
            />
          ))}
          {[56, 84, 112, 140, 168].map((x) => (
            <path
              d={`M${x} 40 V180`}
              key={`v-${x}`}
              stroke="currentColor"
              strokeDasharray={isPique ? "3 5" : undefined}
              strokeOpacity={weaveOpacity * 0.65}
              strokeWidth="1.2"
            />
          ))}
          {/* Couture double piqûre */}
          <rect
            fill="none"
            height="152"
            rx="2"
            stroke="currentColor"
            strokeDasharray="6 4"
            strokeOpacity="0.25"
            strokeWidth="1.2"
            width="152"
            x="34"
            y="34"
          />
        </g>
      ) : angle === "side" ? (
        <g>
          <ellipse cx="110" cy="206" fill="currentColor" opacity="0.08" rx="38" ry="6" />
          {[side.body, side.sleeve].map((d) => (
            <path
              d={d}
              fill={hex}
              key={d}
              stroke="currentColor"
              strokeOpacity="0.28"
              strokeWidth="1.8"
            />
          ))}
          <path
            d={side.collar}
            fill="none"
            stroke="currentColor"
            strokeOpacity="0.32"
            strokeWidth="2.5"
          />
          <path
            d={side.hemLine}
            fill="none"
            stroke="currentColor"
            strokeDasharray="4 3"
            strokeOpacity="0.26"
            strokeWidth="1.2"
          />
        </g>
      ) : (
        <g>
          {/* Ombre portée douce sous la silhouette */}
          <ellipse cx="110" cy="206" fill="currentColor" opacity="0.08" rx="54" ry="6" />
          {/* Corps du vêtement */}
          <path
            d={geo.body}
            fill={hex}
            stroke="currentColor"
            strokeOpacity="0.24"
            strokeWidth="1.8"
          />
          {/* Reflet subtil sur les épaules / plis de tombé */}
          <path
            d={
              styleId === "oversize"
                ? "M66 105 Q74 140 68 188 M154 105 Q146 140 152 188"
                : "M74 102 Q80 138 75 182 M146 102 Q140 138 145 182"
            }
            fill="none"
            stroke="currentColor"
            strokeOpacity={weaveOpacity * 0.7}
            strokeWidth="1.5"
          />
          {/* Coutures d'emmanchures et ourlet bas */}
          <path
            d={geo.sleeveSeams}
            fill="none"
            stroke="currentColor"
            strokeOpacity="0.18"
            strokeWidth="1.2"
          />
          <path
            d={geo.hemLine}
            fill="none"
            stroke="currentColor"
            strokeDasharray="4 3"
            strokeOpacity="0.26"
            strokeWidth="1.2"
          />
          {/* Texture légère pour les grammages élevés */}
          {showTexture &&
            (materialId?.includes("240") || materialId?.includes("280") || isPique) && (
              <path
                d="M78 122 H142 M76 140 H144 M78 158 H142"
                fill="none"
                stroke="currentColor"
                strokeDasharray={isPique ? "2 4" : "6 6"}
                strokeOpacity={weaveOpacity * 0.55}
                strokeWidth="1"
              />
            )}
          {/* Col face / dos */}
          {angle === "front" ? (
            geo.isPolo ? (
              <g>
                <path
                  d={geo.frontCollarOuter}
                  fill={hex}
                  stroke="currentColor"
                  strokeOpacity="0.34"
                  strokeWidth="2"
                />
                <path
                  d={geo.frontCollarInner}
                  fill="none"
                  stroke="currentColor"
                  strokeOpacity="0.32"
                  strokeWidth="1.6"
                />
                {/* Deux boutons du polo */}
                <circle cx="110" cy="68" fill="currentColor" fillOpacity="0.55" r="2.2" />
                <circle cx="110" cy="81" fill="currentColor" fillOpacity="0.55" r="2.2" />
              </g>
            ) : (
              <g>
                <path
                  d={geo.frontCollarOuter}
                  fill="none"
                  stroke="currentColor"
                  strokeOpacity="0.32"
                  strokeWidth="2.5"
                />
                <path
                  d={geo.frontCollarInner}
                  fill="none"
                  stroke="currentColor"
                  strokeOpacity="0.18"
                  strokeWidth="1.4"
                />
              </g>
            )
          ) : (
            <g>
              <path
                d={geo.backCollar}
                fill="none"
                stroke="currentColor"
                strokeOpacity="0.32"
                strokeWidth="2.5"
              />
              {/* Étiquette de propreté intérieure */}
              <rect
                fill="currentColor"
                fillOpacity="0.14"
                height="8"
                rx="1"
                width="18"
                x="101"
                y="46"
              />
            </g>
          )}
        </g>
      )}
    </svg>
  )
}
