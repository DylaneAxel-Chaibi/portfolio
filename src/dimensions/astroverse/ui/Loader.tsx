import { useEffect, useState } from 'react';

export function Loader() {
  const [gone, setGone] = useState(false);
  const [removed, setRemoved] = useState(false);

  useEffect(() => {
    const t1 = window.setTimeout(() => setGone(true), 450);
    const t2 = window.setTimeout(() => setRemoved(true), 1200);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, []);

  if (removed) return null;

  return (
    <div
      className="astroverse-loader"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 50,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '14px',
        letterSpacing: '0.34em',
        fontSize: '13px',
        opacity: gone ? 0 : 1,
        pointerEvents: 'none',
        transition: 'opacity 0.75s ease',
      }}
    >
      <span className="astroverse-loader__title">ASTROVERSE</span>
      <small
        className="astroverse-loader__detail"
        style={{
          letterSpacing: '0.2em',
          color: 'var(--dim)',
          fontSize: '10px',
          textTransform: 'uppercase',
        }}
      >
        Docking Endurance at Cooper Station…
      </small>
    </div>
  );
}