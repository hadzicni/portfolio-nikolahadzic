"use client"

import * as React from "react"

import { cn } from "cn"
import { BootField, TAKE_OFF } from "@/lib/boot-field"
import { bootLines } from "@/lib/content"

/** Fired once the name has landed, so the hero can take over from there. */
export const BOOT_DONE_EVENT = "boot:done"

/** How long the canvas overlaps the hero's own one before it goes. */
const HAND_OVER = 120

const SCROLL_KEYS = new Set([" ", "PageUp", "PageDown", "Home", "End", "ArrowUp", "ArrowDown"])

/** Cached so the external-store snapshot stays stable across renders. */
let decision: boolean | null = null
let finished = false

/** Whether the overlay is on screen, or about to be. Client only. */
export function bootPending() {
  return shouldBoot() && !finished
}

/** The decision itself is made before first paint, see `BootScript`. */
function shouldBoot() {
  decision ??= document.documentElement.dataset.boot === "pending"
  return decision
}

const noopSubscribe = () => () => {}

/** Splits "loading jvm .... ok" so the result can carry its own colour. */
function parseLine(line: string) {
  const match = /^(.*\.{2,} )(\w+)$/.exec(line)
  return match ? { text: match[1], result: match[2] } : { text: line, result: "" }
}

/**
 * A short boot sequence on the first load: a screen of code glyphs collapses
 * into the hero name, which then flies to its place on the page. It runs once
 * per browser session, any key or click cuts it short, and it is skipped for
 * anyone who prefers reduced motion.
 *
 * The line at the bottom sits exactly where the status bar does and turns into
 * it as the overlay fades.
 */
export function BootScreen() {
  const enabled = React.useSyncExternalStore(
    noopSubscribe,
    shouldBoot,
    () => false
  )
  const canvasRef = React.useRef<HTMLCanvasElement>(null)
  const progressRef = React.useRef<HTMLDivElement>(null)
  const [line, setLine] = React.useState(0)
  const [leaving, setLeaving] = React.useState(false)
  const [done, setDone] = React.useState(false)

  React.useLayoutEffect(() => {
    if (!enabled || done) return

    const root = document.documentElement
    const canvas = canvasRef.current
    const wrap = document.querySelector<HTMLElement>("[data-hero-name]")
    const label = wrap?.querySelector<HTMLElement>("[data-glyph-text]")
    const heroCanvas = wrap?.querySelector("canvas")

    let frame = 0
    let start = 0
    let skipped = false
    let left = false
    let cancelled = false
    let timer: ReturnType<typeof setTimeout> | undefined

    // The overlay covers the page now, so the cover from `BootScript` can go.
    root.dataset.boot = "running"

    const leave = () => {
      left = true
      // Lets the page start its own entrance underneath.
      delete root.dataset.boot
      setLeaving(true)
      try {
        sessionStorage.setItem("booted", "1")
      } catch {
        // Private mode: the boot simply replays next time.
      }
    }
    const finish = () => {
      finished = true
      window.dispatchEvent(new Event(BOOT_DONE_EVENT))
      timer = setTimeout(() => setDone(true), HAND_OVER)
    }

    const field =
      canvas && wrap && label && heroCanvas
        ? new BootField(canvas, { wrap, label, canvas: heroCanvas })
        : null

    const tick = (now: number) => {
      if (!field) return
      start ||= now
      const elapsed = now - start

      if (!left && (skipped || elapsed >= TAKE_OFF)) {
        field.takeOff(elapsed)
        leave()
      }

      const progress = left ? 1 : elapsed / TAKE_OFF
      if (progressRef.current) {
        progressRef.current.style.scale = `${progress} 1`
      }
      setLine(Math.min(bootLines.length - 1, Math.floor(progress * bootLines.length)))

      if (field.draw(elapsed)) finish()
      else frame = requestAnimationFrame(tick)
    }

    const skip = () => {
      skipped = true
    }
    // Scrolling is held back by hand: hiding the overflow would take the
    // scrollbar away and shift the page once it returns.
    const onScrollGesture = (event: Event) => {
      event.preventDefault()
      skip()
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (SCROLL_KEYS.has(event.key)) event.preventDefault()
      skip()
    }
    const onResize = () => {
      if (!left) field?.layout()
    }

    document.fonts.ready.then(() => {
      if (cancelled) return
      if (!field) {
        leave()
        finish()
        return
      }
      field.layout()
      frame = requestAnimationFrame(tick)
    })
    window.addEventListener("pointerdown", skip)
    window.addEventListener("keydown", onKeyDown)
    window.addEventListener("wheel", onScrollGesture, { passive: false })
    window.addEventListener("touchmove", onScrollGesture, { passive: false })
    window.addEventListener("resize", onResize)

    return () => {
      cancelled = true
      cancelAnimationFrame(frame)
      clearTimeout(timer)
      window.removeEventListener("pointerdown", skip)
      window.removeEventListener("keydown", onKeyDown)
      window.removeEventListener("wheel", onScrollGesture)
      window.removeEventListener("touchmove", onScrollGesture)
      window.removeEventListener("resize", onResize)
      delete root.dataset.boot
    }
  }, [enabled, done])

  if (!enabled || done) return null

  const { text, result } = parseLine(bootLines[line])

  return (
    <div aria-hidden className="fixed inset-0 z-100">
      <div
        className={cn(
          "absolute inset-0 bg-background transition-opacity duration-600 ease-in-out",
          leaving && "opacity-0"
        )}
      >
        <div className="absolute inset-x-0 bottom-0 border-t border-border/70">
          <div ref={progressRef} className="h-px w-full origin-left scale-x-0 bg-acid" />
          <p className="mono-xs flex h-9 items-center gap-2 px-4 whitespace-pre text-muted-foreground sm:px-6">
            <span className="size-1.5 rounded-full bg-acid" />
            <span
              className={cn("transition-opacity duration-150", leaving && "opacity-0")}
            >
              {text}
              <span className={result === "ok" ? "text-acid-ink" : "text-hot"}>{result}</span>
            </span>
          </p>
        </div>
      </div>
      <canvas ref={canvasRef} className="absolute inset-0 size-full" />
    </div>
  )
}
