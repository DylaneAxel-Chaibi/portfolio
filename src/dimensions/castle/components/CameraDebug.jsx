import { useEffect, useRef, useState } from 'react'
import { cameraDebug } from '../debugStore'

const FIELDS = [
  { key: 'x', hint: 'left / right of center' },
  { key: 'y', hint: 'front / back of center' },
  { key: 'r', hint: 'rotation: yaw (deg)' },
  { key: 'h', hint: 'rotation: pitch (deg)' },
  { key: 'up', hint: 'height above floor' },
]

export default function CameraDebug() {
  const [visible, setVisible] = useState(true)
  const [copied, setCopied] = useState(false)
  const refs = useRef({})

  // F2 toggles the panel
  useEffect(() => {
    const onKey = (e) => {
      if (e.code === 'F2') {
        e.preventDefault()
        setVisible((v) => !v)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  // Update the numbers every frame without re-rendering React
  useEffect(() => {
    if (!visible) return
    let raf
    const tick = () => {
      for (const { key } of FIELDS) {
        const el = refs.current[key]
        if (el) el.textContent = cameraDebug[key].toFixed(2)
      }
      raf = requestAnimationFrame(tick)
    }
    tick()
    return () => cancelAnimationFrame(raf)
  }, [visible])

  const copy = async () => {
    const text = FIELDS.map(({ key }) => `${key}=${cameraDebug[key].toFixed(2)}`).join(' ')
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 1200)
    } catch {
      /* clipboard unavailable */
    }
  }

  if (!visible) return null

  return (
    <div className="camera-debug pointer-events-none fixed bottom-4 left-4 z-30 select-none">
      <div className="pointer-events-auto rounded-2xl border border-white/20 bg-black/40 p-3 font-mono text-xs text-white shadow-lg backdrop-blur-xl">
        <div className="mb-2 flex items-center justify-between gap-6">
          <span className="text-[10px] uppercase tracking-[0.25em] text-white/50">Camera (room-relative)</span>
          <button
            type="button"
            tabIndex={-1}
            onMouseDown={(e) => e.preventDefault()}
            onClick={copy}
            className="rounded-full border border-white/20 bg-white/10 px-2.5 py-0.5 text-[10px] transition hover:bg-white/25"
          >
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>

        <div className="grid gap-0.5">
          {FIELDS.map(({ key, hint }) => (
            <div key={key} className="flex items-baseline justify-between gap-6">
              <span className="w-6 text-sky-300">{key}</span>
              <span ref={(el) => (refs.current[key] = el)} className="w-16 text-right tabular-nums">
                0.00
              </span>
              <span className="text-[10px] text-white/40">{hint}</span>
            </div>
          ))}
        </div>

        <div className="mt-2 text-[10px] text-white/40">F2 to hide</div>
      </div>
    </div>
  )
}