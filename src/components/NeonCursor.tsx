import { useEffect, useRef, useState } from 'react'

const BASE_TRAIL = 10
const MAX_TRAIL = 40
const FOOD_COUNT = 10
const EAT_RADIUS = 22
const MAX_GROWTH = 24

type Pt = { x: number; y: number }
type Food = { id: number; x: number; y: number; pulse: number }

function isInteractive(el: EventTarget | null): boolean {
  if (!(el instanceof Element)) return false
  return Boolean(
    el.closest(
      'a, button, [role="button"], .btn, .tab, .chip, .wallet-option, .icon-btn, label, select, summary',
    ),
  )
}

function isTextField(el: EventTarget | null): boolean {
  if (!(el instanceof Element)) return false
  return Boolean(
    el.closest(
      'input:not([type="checkbox"]):not([type="radio"]):not([type="button"]):not([type="submit"]), textarea, [contenteditable="true"]',
    ),
  )
}

function randFood(id: number): Food {
  const pad = 48
  const w = Math.max(pad * 2, window.innerWidth)
  const h = Math.max(pad * 2, window.innerHeight)
  return {
    id,
    x: pad + Math.random() * (w - pad * 2),
    y: pad + Math.random() * (h - pad * 2),
    pulse: Math.random() * Math.PI * 2,
  }
}

export function NeonCursor() {
  const [enabled, setEnabled] = useState(false)
  const [hover, setHover] = useState(false)
  const [typing, setTyping] = useState(false)
  const [visible, setVisible] = useState(false)
  const [growth, setGrowth] = useState(0)
  const [foods, setFoods] = useState<Food[]>([])
  const [chomp, setChomp] = useState(false)

  const tipRef = useRef<HTMLDivElement>(null)
  const ringRef = useRef<HTMLDivElement>(null)
  const trailRefs = useRef<(HTMLSpanElement | null)[]>([])
  const foodRefs = useRef<Map<number, HTMLSpanElement>>(new Map())
  const mouse = useRef<Pt>({ x: 0, y: 0 })
  const tip = useRef<Pt>({ x: 0, y: 0 })
  const trail = useRef<Pt[]>(Array.from({ length: MAX_TRAIL }, () => ({ x: 0, y: 0 })))
  const growthRef = useRef(0)
  const foodsRef = useRef<Food[]>([])
  const nextId = useRef(FOOD_COUNT)
  const raf = useRef(0)
  const lastDecay = useRef(0)

  useEffect(() => {
    const fine = window.matchMedia('(pointer: fine)').matches
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    setEnabled(fine && !reduce)
  }, [])

  useEffect(() => {
    if (!enabled) return
    const initial = Array.from({ length: FOOD_COUNT }, (_, i) => randFood(i))
    foodsRef.current = initial
    setFoods(initial)
  }, [enabled])

  useEffect(() => {
    growthRef.current = growth
  }, [growth])

  useEffect(() => {
    if (!enabled) return

    document.documentElement.classList.add('neon-cursor-on')

    const onMove = (e: MouseEvent) => {
      mouse.current = { x: e.clientX, y: e.clientY }
      const overText = isTextField(e.target)
      setTyping(overText)
      setVisible(!overText)
      setHover(!overText && isInteractive(e.target))
    }
    const onLeave = () => setVisible(false)
    const onEnter = () => setVisible(true)
    const onResize = () => {
      foodsRef.current = foodsRef.current.map((f) => ({
        ...f,
        x: Math.min(f.x, window.innerWidth - 24),
        y: Math.min(f.y, window.innerHeight - 24),
      }))
      setFoods([...foodsRef.current])
    }

    window.addEventListener('mousemove', onMove, { passive: true })
    window.addEventListener('resize', onResize)
    document.addEventListener('mouseleave', onLeave)
    document.addEventListener('mouseenter', onEnter)

    const tick = (now: number) => {
      tip.current.x += (mouse.current.x - tip.current.x) * 0.35
      tip.current.y += (mouse.current.y - tip.current.y) * 0.35

      const g = growthRef.current
      const activeTrail = Math.min(MAX_TRAIL, BASE_TRAIL + g)
      const sizeBoost = 1 + g * 0.045
      const follow = 0.28 + Math.min(0.08, g * 0.003)

      let px = tip.current.x
      let py = tip.current.y
      for (let i = 0; i < MAX_TRAIL; i++) {
        const t = trail.current[i]
        const el = trailRefs.current[i]
        if (i >= activeTrail) {
          if (el) el.style.opacity = '0'
          continue
        }
        const lag = Math.max(0.12, follow - i * 0.01)
        t.x += (px - t.x) * lag
        t.y += (py - t.y) * lag
        px = t.x
        py = t.y
        if (el) {
          const scale = (1 - i * (0.035 - g * 0.0004)) * sizeBoost
          el.style.transform = `translate3d(${t.x}px, ${t.y}px, 0) translate(-50%, -50%) scale(${scale})`
          el.style.opacity = String(Math.max(0.1, 0.62 - i * 0.028))
          el.style.width = `${7 + g * 0.25}px`
          el.style.height = `${7 + g * 0.25}px`
        }
      }

      if (tipRef.current) {
        tipRef.current.style.transform = `translate3d(${tip.current.x}px, ${tip.current.y}px, 0) translate(-50%, -50%) scale(${1 + g * 0.02})`
      }
      if (ringRef.current) {
        const rx = tip.current.x + (mouse.current.x - tip.current.x) * 0.15
        const ry = tip.current.y + (mouse.current.y - tip.current.y) * 0.15
        const ring = 34 + g * 1.1
        ringRef.current.style.width = `${ring}px`
        ringRef.current.style.height = `${ring}px`
        ringRef.current.style.transform = `translate3d(${rx}px, ${ry}px, 0) translate(-50%, -50%)`
      }

      // Pulse + eat foods
      let eaten = false
      for (const f of foodsRef.current) {
        f.pulse += 0.06
        const el = foodRefs.current.get(f.id)
        if (el) {
          const bob = Math.sin(f.pulse) * 3
          const glow = 0.75 + Math.sin(f.pulse * 1.4) * 0.25
          el.style.transform = `translate3d(${f.x}px, ${f.y + bob}px, 0) translate(-50%, -50%) scale(${glow})`
          el.style.opacity = String(0.55 + glow * 0.35)
        }
        const dx = tip.current.x - f.x
        const dy = tip.current.y - f.y
        if (dx * dx + dy * dy < EAT_RADIUS * EAT_RADIUS) {
          eaten = true
          const nid = nextId.current++
          const idx = foodsRef.current.findIndex((x) => x.id === f.id)
          if (idx >= 0) foodsRef.current[idx] = randFood(nid)
        }
      }

      if (eaten) {
        const next = Math.min(MAX_GROWTH, growthRef.current + 1)
        growthRef.current = next
        setGrowth(next)
        setFoods([...foodsRef.current])
        setChomp(true)
        window.setTimeout(() => setChomp(false), 180)
      }

      // Mild decay so player keeps hunting
      if (!lastDecay.current) lastDecay.current = now
      if (now - lastDecay.current > 2800 && growthRef.current > 0) {
        lastDecay.current = now
        const next = Math.max(0, growthRef.current - 1)
        if (next !== growthRef.current) {
          growthRef.current = next
          setGrowth(next)
        }
      }

      raf.current = requestAnimationFrame(tick)
    }
    raf.current = requestAnimationFrame(tick)

    return () => {
      document.documentElement.classList.remove('neon-cursor-on')
      cancelAnimationFrame(raf.current)
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('resize', onResize)
      document.removeEventListener('mouseleave', onLeave)
      document.removeEventListener('mouseenter', onEnter)
    }
  }, [enabled])

  if (!enabled) return null

  const trailLen = Math.min(MAX_TRAIL, BASE_TRAIL + growth)

  return (
    <div
      className={`neon-cursor ${visible ? 'is-on' : ''} ${hover ? 'is-hover' : ''} ${typing ? 'is-typing' : ''} ${chomp ? 'is-chomp' : ''}`}
      aria-hidden
    >
      {foods.map((f) => (
        <span
          key={f.id}
          className="neon-food"
          ref={(el) => {
            if (el) foodRefs.current.set(f.id, el)
            else foodRefs.current.delete(f.id)
          }}
        />
      ))}
      {Array.from({ length: trailLen }, (_, i) => (
        <span
          key={i}
          className="neon-cursor-dot"
          ref={(el) => {
            trailRefs.current[i] = el
          }}
        />
      ))}
      <div className="neon-cursor-ring" ref={ringRef} />
      <div className="neon-cursor-tip" ref={tipRef}>
        <svg viewBox="0 0 32 32" width="28" height="28">
          <path
            d="M16 2 L20 12 L30 16 L20 20 L16 30 L12 20 L2 16 L12 12 Z"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
          />
          <circle cx="16" cy="16" r="2.2" fill="currentColor" />
        </svg>
      </div>
      {growth > 0 ? (
        <div className="neon-snake-hud">
          snake:{growth}/{MAX_GROWTH}
        </div>
      ) : null}
    </div>
  )
}
