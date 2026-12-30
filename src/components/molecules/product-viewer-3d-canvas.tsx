"use client"

import { useEffect, useRef } from "react"
import * as THREE from "three"
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js"

import { createTeeModel } from "./tee-model-3d"

export type ProductViewer3DCanvasProps = {
  hex: string
  styleId: string
  gsm: number | null
  reducedMotion: boolean
  locale?: "fr" | "en"
}

const LABEL = {
  fr: "Modèle 3D simplifié, orientable avec les flèches, zoom avec plus et moins",
  en: "Simplified 3D model, turn with the arrow keys, zoom with plus and minus",
}

/** Rendu 3D simplifié : Three.js ne vit que dans ce chunk, chargé à la demande. */
export default function ProductViewer3DCanvas({
  hex,
  styleId,
  gsm,
  reducedMotion,
  locale = "fr",
}: ProductViewer3DCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const width = container.clientWidth || 320
    const height = container.clientHeight || 320

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100)
    camera.position.set(0, 0.2, 4.6)

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    renderer.setSize(width, height)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    container.replaceChildren(renderer.domElement)

    scene.add(new THREE.AmbientLight(0xffffff, 0.9))
    const sun = new THREE.DirectionalLight(0xffffff, 1.3)
    sun.position.set(2, 4, 3)
    scene.add(sun)
    const back = new THREE.DirectionalLight(0xffffff, 0.5)
    back.position.set(-3, 1, -3)
    scene.add(back)

    const model = createTeeModel({ hex, styleId, gsm })
    scene.add(model.group)

    const render = () => renderer.render(scene, camera)
    // Rotation de l'écran ou fenêtre redimensionnée : la vue suit son cadre.
    const resize = () => {
      const nextWidth = container.clientWidth || width
      const nextHeight = container.clientHeight || height
      camera.aspect = nextWidth / nextHeight
      camera.updateProjectionMatrix()
      renderer.setSize(nextWidth, nextHeight)
      render()
    }
    const observer =
      typeof ResizeObserver === "undefined" ? null : new ResizeObserver(() => resize())
    observer?.observe(container)

    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enablePan = false
    controls.minDistance = 3
    controls.maxDistance = 7
    controls.addEventListener("change", render)

    // Rotation de présentation, arrêtée au premier geste ; aucune si les animations sont réduites.
    let frameId = 0
    const stop = () => window.cancelAnimationFrame(frameId)
    const spin = () => {
      model.group.rotation.y += 0.008
      render()
      frameId = window.requestAnimationFrame(spin)
    }
    controls.addEventListener("start", stop)
    render()
    if (!reducedMotion) spin()

    const onKeyDown = (event: KeyboardEvent) => {
      const turn = { ArrowLeft: -0.2, ArrowRight: 0.2 }[event.key]
      const zoom = { "+": 0.9, "-": 1.1 }[event.key]
      if (!turn && !zoom) return
      event.preventDefault()
      stop()
      if (turn) model.group.rotation.y += turn
      if (zoom) camera.position.multiplyScalar(zoom)
      controls.update()
      render()
    }
    container.addEventListener("keydown", onKeyDown)

    return () => {
      stop()
      observer?.disconnect()
      container.removeEventListener("keydown", onKeyDown)
      controls.dispose()
      model.dispose()
      renderer.dispose()
      container.replaceChildren()
    }
  }, [hex, styleId, gsm, reducedMotion])

  return (
    <div
      aria-label={`${LABEL[locale]}${gsm ? ` (${gsm} g/m²)` : ""}`}
      className="h-[min(52vh,360px)] w-full cursor-grab overflow-hidden rounded-sm border border-border bg-muted/40 focus-visible:outline-2 focus-visible:outline-ring active:cursor-grabbing"
      data-testid="three-d-canvas"
      ref={containerRef}
      role="application"
      // biome-ignore lint/a11y/noNoninteractiveTabindex: the 3D view is turned with the keyboard
      tabIndex={0}
    />
  )
}
