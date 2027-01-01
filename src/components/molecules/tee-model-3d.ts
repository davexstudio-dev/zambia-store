import * as THREE from "three"

type Point = [number, number]

/** Demi-mesures d'une coupe : épaule, bout de manche, aisselle et ourlet, côté droit. */
const CUTS = {
  classique: {
    shoulder: [0.72, 0.9],
    cuffTop: [1.34, 0.46],
    cuffBottom: [1.08, 0.08],
    armpit: [0.7, 0.34],
    hem: [0.72, -1.12],
  },
  oversize: {
    shoulder: [0.94, 0.78],
    cuffTop: [1.5, 0.12],
    cuffBottom: [1.2, -0.24],
    armpit: [0.9, 0.04],
    hem: [0.92, -1.18],
  },
} satisfies Record<string, Record<string, Point>>

const NECK = 0.36
const NECK_Y = 1

function neckline(styleId: string): THREE.Vector2[] {
  const from = new THREE.Vector2(-NECK, NECK_Y)
  const to = new THREE.Vector2(NECK, NECK_Y)
  if (styleId === "col_v") {
    return [from, new THREE.Vector2(0, 0.56), to]
  }
  return new THREE.QuadraticBezierCurve(from, new THREE.Vector2(0, 0.64), to).getPoints(20)
}

function outline(styleId: string): THREE.Shape {
  const cut = styleId === "oversize" ? CUTS.oversize : CUTS.classique
  const right: Point[] = [cut.shoulder, cut.cuffTop, cut.cuffBottom, cut.armpit, cut.hem].map(
    ([x, y]) => [x, y],
  )
  const neck = neckline(styleId)
  const shape = new THREE.Shape()
  shape.moveTo(NECK, NECK_Y)
  for (const [x, y] of right) shape.lineTo(x, y)
  for (const [x, y] of [...right].reverse()) shape.lineTo(-x, y)
  for (const point of neck) shape.lineTo(point.x, point.y)
  return shape
}

/**
 * Tee-shirt extrudé et arrondi, sans fichier 3D à télécharger.
 * L'épaisseur et le mat du tissu suivent le grammage.
 */
export function createTeeModel({
  hex,
  styleId,
  gsm,
}: {
  hex: string
  styleId: string
  gsm: number | null
}) {
  const weight = THREE.MathUtils.clamp(((gsm ?? 180) - 150) / 130, 0, 1)
  const depth = 0.14 + weight * 0.16
  const bevel = 0.06 + weight * 0.04

  const fabric = new THREE.MeshStandardMaterial({
    color: new THREE.Color(hex),
    roughness: 0.76 + weight * 0.2,
    metalness: 0.02,
  })
  const trim = fabric.clone()
  trim.color.offsetHSL(0, 0, trim.color.getHSL({ h: 0, s: 0, l: 0 }).l < 0.3 ? 0.12 : -0.12)

  const group = new THREE.Group()
  const geometries: THREE.BufferGeometry[] = []
  const add = (geometry: THREE.BufferGeometry, material: THREE.Material) => {
    geometries.push(geometry)
    const mesh = new THREE.Mesh(geometry, material)
    group.add(mesh)
    return mesh
  }

  add(
    new THREE.ExtrudeGeometry(outline(styleId), {
      depth,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: 0.05,
      bevelSegments: 5,
    }),
    fabric,
  ).position.z = -depth / 2

  // Col côtelé, devant et dos.
  const face = depth / 2 + bevel
  for (const z of [face, -face]) {
    const path = new THREE.CatmullRomCurve3(
      neckline(styleId).map((p) => new THREE.Vector3(p.x, p.y, z)),
      false,
      "catmullrom",
      styleId === "col_v" ? 0.05 : 0.5,
    )
    add(new THREE.TubeGeometry(path, 40, 0.045, 8), trim)
  }

  if (styleId === "polo") {
    for (const side of [-1, 1]) {
      const flap = new THREE.Shape()
      flap.moveTo(side * NECK, NECK_Y)
      flap.lineTo(side * 0.5, 0.66)
      flap.lineTo(side * 0.04, 0.8)
      add(new THREE.ExtrudeGeometry(flap, { depth: 0.04, bevelEnabled: false }), trim).position.z =
        face
    }
    for (const y of [0.66, 0.46]) {
      add(new THREE.SphereGeometry(0.035, 12, 8), trim).position.set(0, y, face)
    }
  }

  return {
    group,
    dispose() {
      for (const geometry of geometries) geometry.dispose()
      fabric.dispose()
      trim.dispose()
    },
  }
}
