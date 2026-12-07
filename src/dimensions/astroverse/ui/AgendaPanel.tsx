import { AgendaDay } from '../data/agenda';

interface AgendaPanelProps {
  agenda: AgendaDay[];
}

export function AgendaPanel({ agenda }: AgendaPanelProps) {
  return (
    <div>
      {agenda.map((dayBlock) => (
        <div
          key={dayBlock.day}
          style={{ marginTop: '14px', marginBottom: '6px' }}
        >
          <div
            style={{
              fontSize: '10px',
              letterSpacing: '0.24em',
              textTransform: 'uppercase',
              color: 'var(--acc)',
              padding: '6px 0',
              borderBottom: '1px solid rgba(245, 185, 99, 0.35)',
              fontWeight: 500,
            }}
          >
            {dayBlock.day}
          </div>

          {dayBlock.items.map((item) => (
            <div
              key={`${dayBlock.day}-${item.time}`}
              className="hud-card"
              style={{
                display: 'grid',
                gridTemplateColumns: '62px 1fr',
                gap: '10px',
                padding: '9px 0',
                borderBottom: '1px solid var(--line)',
                alignItems: 'baseline',
              }}
            >
              <span
                style={{
                  fontSize: '11px',
                  letterSpacing: '0.08em',
                  color: 'var(--acc)',
                  fontWeight: 500,
                }}
              >
                {item.time}
              </span>
              <div>
                <div
                  style={{
                    fontSize: '13px',
                    color: '#f1f5f9',
                    lineHeight: 1.35,
                  }}
                >
                  {item.title}
                </div>
                <span
                  style={{
                    display: 'block',
                    fontSize: '11.5px',
                    color: 'var(--dim)',
                    marginTop: '2px',
                    lineHeight: 1.4,
                  }}
                >
                  {item.desc}
                </span>
              </div>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}