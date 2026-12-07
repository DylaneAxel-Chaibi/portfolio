import { ZONES } from '../data/portfolio'

export default function PortfolioModal({ zoneId, onClose }) {
  const zone = ZONES.find((z) => z.id === zoneId)
  if (!zone) return null

  return (
    <div
      className="fixed inset-0 z-40 grid place-items-center bg-black/40 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={zone.title}
        onClick={(e) => e.stopPropagation()}
        className="animate-pop max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-white/20 bg-white/10 p-8 text-white shadow-2xl backdrop-blur-2xl"
        style={{ boxShadow: `0 0 60px ${zone.color}33` }}
      >
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span
              className="h-3 w-3 rounded-full"
              style={{ background: zone.color, boxShadow: `0 0 12px ${zone.color}` }}
            />
            <h2 className="text-3xl font-semibold tracking-tight">{zone.title}</h2>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="grid h-9 w-9 place-items-center rounded-full border border-white/20 bg-white/10 text-lg transition hover:bg-white/20"
          >
            ×
          </button>
        </div>

        {zone.paragraphs?.map((p, i) => (
          <p key={i} className="mb-4 leading-relaxed text-white/85">
            {p}
          </p>
        ))}

        {zone.items && (
          <div className="grid gap-3">
            {zone.items.map((item) => (
              <div key={item.title} className="rounded-2xl border border-white/15 bg-white/5 p-4">
                <h3 className="mb-1 text-lg font-medium">{item.title}</h3>
                <p className="mb-3 text-sm text-white/75">{item.text}</p>
                <div className="flex flex-wrap gap-2">
                  {item.tags?.map((t) => (
                    <span
                      key={t}
                      className="rounded-full border border-white/20 bg-white/10 px-3 py-0.5 text-xs text-white/85"
                    >
                      {t}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {zone.links && (
          <div className="mt-2 flex flex-wrap gap-3">
            {zone.links.map((l) => (
              <a
                key={l.label}
                href={l.href}
                target="_blank"
                rel="noreferrer"
                className="rounded-full border border-white/25 bg-white/10 px-5 py-2 text-sm font-medium transition hover:bg-white/25"
              >
                {l.label}
              </a>
            ))}
          </div>
        )}

        <p className="mt-8 text-xs text-white/50">Press E or Esc to close</p>
      </div>
    </div>
  )
}