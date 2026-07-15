import { useEffect, useRef, useState } from 'react'

const TRAIL = 12

type Pt = { x: number; y: number }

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
    el.closest('input:not([type="checkbox"]):not([type="radio"]):not([type="button"]):not([type="submit"]), textarea, [contenteditable="true"]'),
  )
}

export function NeonCursor() {
  const [enabled, setEnabled] = useState(false)
  const [hover, setHover] = useState(false)
  const [typing, setTyping] = useState(false)
  const [visible, setVisible] = useState(false)
  const tipRef = useRef<HTMLDivElement>(null)
  const ringRef = useRef<HTMLDivElement>(null)
  const trailRefs = useRef<(HTMLSpanElement | null)[]>([])
  const mouse = useRef<Pt>({ x: 0, y: 0 })
  const tip = useRef<Pt>({ x: 0, y: 0 })
  const trail = useRef<Pt[]>(Array.from({ length: TRAIL }, () => ({ x: 0, y: 0 })))
  const raf = useRef(0)

  useEffect(() => {
    const fine = window.matchMedia('(pointer: fine)').matches
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    setEnabled(fine && !reduce)
  }, [])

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

    window.addEventListener('mousemove', onMove, { passive: true })
    document.addEventListener('mouseleave', onLeave)
    document.addEventListener('mouseenter', onEnter)

    const tick = () => {
      tip.current.x += (mouse.current.x - tip.current.x) * 0.35
      tip.current.y += (mouse.current.y - tip.current.y) * 0.35

      let px = tip.current.x
      let py = tip.current.y
      for (let i = 0; i < TRAIL; i++) {
        const t = trail.current[i]
        t.x += (px - t.x) * (0.28 - i * 0.012)
        t.y += (py - t.y) * (0.28 - i * 0.012)
        px = t.x
        py = t.y
        const el = trailRefs.current[i]
        if (el) {
          el.style.transform = `translate3d(${t.x}px, ${t.y}px, 0) translate(-50%, -50%) scale(${1 - i * 0.06})`
          el.style.opacity = String(Math.max(0.08, 0.55 - i * 0.04))
        }
      }

      if (tipRef.current) {
        tipRef.current.style.transform = `translate3d(${tip.current.x}px, ${tip.current.y}px, 0) translate(-50%, -50%)`
      }
      if (ringRef.current) {
        const rx = tip.current.x + (mouse.current.x - tip.current.x) * 0.15
        const ry = tip.current.y + (mouse.current.y - tip.current.y) * 0.15
        ringRef.current.style.transform = `translate3d(${rx}px, ${ry}px, 0) translate(-50%, -50%)`
      }

      raf.current = requestAnimationFrame(tick)
    }
    raf.current = requestAnimationFrame(tick)

    return () => {
      document.documentElement.classList.remove('neon-cursor-on')
      cancelAnimationFrame(raf.current)
      window.removeEventListener('mousemove', onMove)
      document.removeEventListener('mouseleave', onLeave)
      document.removeEventListener('mouseenter', onEnter)
    }
  }, [enabled])

  if (!enabled) return null

  return (
    <div
      className={`neon-cursor ${visible ? 'is-on' : ''} ${hover ? 'is-hover' : ''} ${typing ? 'is-typing' : ''}`}
      aria-hidden
    >
      {Array.from({ length: TRAIL }, (_, i) => (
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
    </div>
  )
}
