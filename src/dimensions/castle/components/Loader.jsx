import { useEffect, useState } from 'react'
import { useProgress } from '@react-three/drei'

export default function Loader() {
  const { progress, active } = useProgress()
  const [hidden, setHidden] = useState(false)
  const finished = progress >= 100 && !active

  useEffect(() => {
    if (!finished) return
    const t = setTimeout(() => setHidden(true), 800)
    return () => clearTimeout(t)
  }, [finished])

  if (hidden) return null

  return (
    <div
      className={`fixed inset-0 z-50 grid place-items-center bg-[#05060a] transition-opacity duration-700 ${
        finished ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
    >
      <div className="w-72 text-center text-white">
        <p className="mb-4 text-sm uppercase tracking-[0.3em] text-white/60">Entering the castle</p>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full bg-gradient-to-r from-sky-300 to-fuchsia-300 transition-[width] duration-200"
            style={{ width: `${progress}%` }}
          />
        </div>
        <p className="mt-3 text-xs tabular-nums text-white/50">{Math.round(progress)}%</p>
      </div>
    </div>
  )
}