"use client"

import { useEffect, useRef } from "react"
import * as THREE from "three"

export type ProductViewer3DCanvasProps = {
  hex: string
  styleId: string
  materialWeight: string
  reducedMotion: boolean
}

/**
 * Rendu 3D simplifié (Three.js uniquement dans ce chunk chargé à la demande via next/dynamic).
 * Représente un tee-shirt géométrique paramétré par couleur, coupe et grammage.
 */
export default function ProductViewer3DCanvas({
  hex,
  styleId,
  materialWeight,
  reducedMotion,
}: ProductViewer3DCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const width = container.clientWidth || 320
    const height = container.clientHeight || 320

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100)
    camera.position.set(0, 0.2, 4.2)

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    renderer.setSize(width, height)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    container.innerHTML = ""
    container.appendChild(renderer.domElement)

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.9)
    scene.add(ambientLight)
    const directionalLight = new THREE.DirectionalLight(0xffffff, 1.1)
    directionalLight.position.set(2, 4, 3)
    scene.add(directionalLight)

    const isOversize = styleId === "oversize"
    const isHeavy = materialWeight.includes("240") || materialWeight.includes("280")
    const shirtGroup = new THREE.Group()

    const fabricMaterial = new THREE.MeshStandardMaterial({
      color: new THREE.Color(hex),
      roughness: isHeavy ? 0.92 : 0.78,
      metalness: 0.04,
    })

    // Torse simplifié
    const torsoGeometry = new THREE.BoxGeometry(
      isOversize ? 1.85 : 1.5,
      isOversize ? 2.1 : 1.95,
      isHeavy ? 0.42 : 0.34,
    )
    const torso = new THREE.Mesh(torsoGeometry, fabricMaterial)
    shirtGroup.add(torso)

    // Manches simplifiées
    const sleeveGeometry = new THREE.BoxGeometry(
      isOversize ? 0.72 : 0.55,
      isOversize ? 0.95 : 0.72,
      isHeavy ? 0.36 : 0.28,
    )
    const leftSleeve = new THREE.Mesh(sleeveGeometry, fabricMaterial)
    leftSleeve.position.set(isOversize ? -1.16 : -0.96, 0.55, 0)
    leftSleeve.rotation.z = isOversize ? 0.45 : 0.38
    shirtGroup.add(leftSleeve)

    const rightSleeve = new THREE.Mesh(sleeveGeometry, fabricMaterial)
    rightSleeve.position.set(isOversize ? 1.16 : 0.96, 0.55, 0)
    rightSleeve.rotation.z = isOversize ? -0.45 : -0.38
    shirtGroup.add(rightSleeve)

    scene.add(shirtGroup)

    let frameId = 0
    const renderFrame = () => {
      if (!reducedMotion) {
        shirtGroup.rotation.y += 0.008
      }
      renderer.render(scene, camera)
      if (!reducedMotion) {
        frameId = window.requestAnimationFrame(renderFrame)
      }
    }
    renderFrame()

    return () => {
      if (frameId) window.cancelAnimationFrame(frameId)
      torsoGeometry.dispose()
      sleeveGeometry.dispose()
      fabricMaterial.dispose()
      renderer.dispose()
      container.innerHTML = ""
    }
  }, [hex, styleId, materialWeight, reducedMotion])

  return (
    <div
      aria-label={`Modèle 3D simplifié (${materialWeight})`}
      className="h-[min(52vh,360px)] w-full overflow-hidden rounded-sm border border-border bg-muted/40"
      data-testid="three-d-canvas"
      ref={containerRef}
      role="img"
    />
  )
}
