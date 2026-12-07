const KEYS = [
  ['W A S D / Arrows', 'Move'],
  ['Shift', 'Run'],
  ['Space', 'Jump'],
  ['Drag / Double-click', 'Look'],
  ['Scroll', 'Zoom'],
  ['E', 'Interact'],
]

export default function HUD({ dimensions, current, onChange, insideZone, modalOpen }) {
  return (
    <div className="pointer-events-none fixed inset-0 z-30 text-white">
      <div className="absolute left-4 top-4 rounded-2xl border border-white/15 bg-black/30 p-3 text-xs backdrop-blur-md">
        {KEYS.map(([key, label]) => (
          <div key={key} className="flex items-center justify-between gap-6 py-0.5">
            <span className="rounded border border-white/20 bg-white/10 px-1.5 py-0.5 font-mono text-[11px]">
              {key}
            </span>
            <span className="text-white/70">{label}</span>
          </div>
        ))}
      </div>

      <div className="pointer-events-auto absolute right-4 top-4 flex flex-col gap-2 rounded-2xl border border-white/15 bg-black/30 p-3 backdrop-blur-md">
        <span className="text-[10px] uppercase tracking-[0.25em] text-white/50">Dimension</span>
        {Object.entries(dimensions).map(([id, d]) => {
          const available = !!d.Component
          const active = id === current
          return (
            <button
              key={id}
              disabled={!available}
              onClick={() => onChange(id)}
              className={`rounded-xl border px-3 py-1.5 text-left text-sm transition ${
                active
                  ? 'border-sky-300/60 bg-sky-300/20'
                  : 'border-white/15 bg-white/5 hover:bg-white/15'
              } disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-white/5`}
            >
              {d.label}
              {!available && <span className="ml-2 text-[10px] text-white/50">soon</span>}
            </button>
          )
        })}
      </div>

      {insideZone && !modalOpen && (
        <div className="absolute bottom-10 left-1/2 -translate-x-1/2 rounded-full border border-white/25 bg-white/10 px-5 py-2 text-sm backdrop-blur-md">
          Press <span className="mx-1 rounded bg-white/20 px-1.5 font-mono">E</span> to open
        </div>
      )}
    </div>
  )
}