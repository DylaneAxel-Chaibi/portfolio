import { useEffect, useRef, useState } from 'react';
import { CELESTIAL_BODIES } from '../data/bodies';
import { useAppStore } from '../state/useAppStore';
import { AgendaPanel } from './AgendaPanel';
import { PlanetInfoCard } from './PlanetInfoCard';
import { soundEngine } from '../audio/soundEngine';

export function HudDrawer() {
  const selectedBodyId = useAppStore((s) => s.selectedBodyId);
  const selectBody = useAppStore((s) => s.selectBody);
  const drawerSize = useAppStore((s) => s.drawerSize);
  const cycleDrawerSize = useAppStore((s) => s.cycleDrawerSize);

  const drawerRef = useRef<HTMLElement>(null);
  const [isMobile, setIsMobile] = useState(() => window.innerWidth <= 960);

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth <= 960);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    if (drawerRef.current) drawerRef.current.scrollTop = 0;
  }, [selectedBodyId]);

  const idx = CELESTIAL_BODIES.findIndex((b) => b.id === selectedBodyId);
  const body = idx >= 0 ? CELESTIAL_BODIES[idx] : null;
  const prevBody = idx > 0 ? CELESTIAL_BODIES[idx - 1] : null;
  const nextBody =
    idx >= 0 && idx < CELESTIAL_BODIES.length - 1
      ? CELESTIAL_BODIES[idx + 1]
      : null;

  const isOpen = Boolean(body);

  const resizeTitle =
    drawerSize === 'default'
      ? 'Expand panel'
      : drawerSize === 'expanded'
        ? 'Minimize panel'
        : 'Restore standard size';

  const desktopStyle: React.CSSProperties = {
    position: 'fixed',
    zIndex: 6,
    right: 'calc(16px + env(safe-area-inset-right, 0px))',
    top: 'calc(78px + env(safe-area-inset-top, 0px))',
    bottom:
      drawerSize === 'compact'
        ? 'auto'
        : 'calc(20px + env(safe-area-inset-bottom, 0px))',
    width:
      drawerSize === 'expanded'
        ? 'min(560px, 52vw)'
        : drawerSize === 'compact'
          ? 'min(340px, 30vw)'
          : 'min(420px, 38vw)',
    minWidth: drawerSize === 'compact' ? '260px' : '320px',
    maxHeight: drawerSize === 'compact' ? '220px' : undefined,
    borderRadius: '22px',
    padding: '22px 22px 18px',
    overflowY: drawerSize === 'compact' ? 'hidden' : 'auto',
    overflowX: 'hidden',
    transform: isOpen ? 'none' : 'translateX(118%)',
    opacity: isOpen ? 1 : 0,
    pointerEvents: isOpen ? 'auto' : 'none',
    transition:
      'transform 0.55s cubic-bezier(0.2, 0.8, 0.2, 1), opacity 0.4s, width 0.35s cubic-bezier(0.2, 0.8, 0.2, 1), max-height 0.35s cubic-bezier(0.2, 0.8, 0.2, 1)',
    scrollbarWidth: 'thin',
  };

  const mobileStyle: React.CSSProperties = {
    position: 'fixed',
    zIndex: 6,
    top: 'auto',
    bottom: 'calc(12px + env(safe-area-inset-bottom, 0px))',
    left: 'calc(12px + env(safe-area-inset-left, 0px))',
    right: 'calc(12px + env(safe-area-inset-right, 0px))',
    width: 'auto',
    minWidth: 0,
    maxHeight:
      drawerSize === 'compact'
        ? '155px'
        : drawerSize === 'expanded'
          ? '82dvh'
          : '48dvh',
    borderRadius: '22px',
    padding: '18px 18px 16px',
    overflowY: drawerSize === 'compact' ? 'hidden' : 'auto',
    overflowX: 'hidden',
    transform: isOpen ? 'none' : 'translateY(120%)',
    opacity: isOpen ? 1 : 0,
    pointerEvents: isOpen ? 'auto' : 'none',
    transition:
      'transform 0.55s cubic-bezier(0.2, 0.8, 0.2, 1), opacity 0.4s, max-height 0.35s cubic-bezier(0.2, 0.8, 0.2, 1)',
    scrollbarWidth: 'thin',
  };

  return (
    <aside
      ref={drawerRef}
      className="glass hud-panel"
      aria-live="polite"
      aria-hidden={!isOpen}
      style={isMobile ? mobileStyle : desktopStyle}
    >
      {body && (
        <>
          {/* Top-right action cluster: Resize button (⤢/⤡) + Close (×) */}
          <div
            style={{
              position: 'absolute',
              top: '14px',
              right: '14px',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              zIndex: 2,
            }}
          >
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick(640);
                cycleDrawerSize();
              }}
              title={resizeTitle}
              aria-label="Resize info panel"
              style={{
                width: '44px',
                height: '44px',
                borderRadius: '50%',
                color: 'var(--dim)',
                fontSize: '16px',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {drawerSize === 'expanded' ? '⤡' : '⤢'}
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.playClick(540);
                selectBody(null);
              }}
              aria-label="Close panel"
              style={{
                width: '44px',
                height: '44px',
                borderRadius: '50%',
                color: 'var(--dim)',
                fontSize: '18px',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              ×
            </button>
          </div>

          {/* Sector Kicker */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              fontFamily: 'var(--mono)',
              fontSize: '10px',
              letterSpacing: '0.24em',
              color: 'var(--dim)',
              textTransform: 'uppercase',
              paddingRight: '104px',
            }}
          >
            <span
              style={{
                width: '6px',
                height: '6px',
                borderRadius: '50%',
                background: '#38bdf8',
                boxShadow: '0 0 8px #38bdf8',
                flexShrink: 0,
              }}
            />
            <span>
              SECTOR // {body.n.toUpperCase()} • 0{idx + 1} / 0
              {CELESTIAL_BODIES.length}
            </span>
          </div>

          {/* Agenda (if station has agenda data) + Portfolio Project Showcase */}
          {'agenda' in body && body.agenda ? (
            <div style={{ marginTop: '14px' }}>
              <AgendaPanel agenda={body.agenda as never} />
            </div>
          ) : null}

          <PlanetInfoCard body={body} />

          {/* Previous / Next Navigation Buttons */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              gap: '8px',
              marginTop: '18px',
              paddingTop: '14px',
              borderTop: '1px solid var(--line)',
            }}
          >
            <button
              type="button"
              disabled={!prevBody}
              onClick={() => {
                if (!prevBody) return;
                soundEngine.playClick(640);
                selectBody(prevBody.id);
              }}
              style={{
                flex: 1,
                minWidth: 0,
                minHeight: '44px',
                padding: '10px 12px',
                borderRadius: '999px',
                border: '1px solid var(--line)',
                background: 'rgba(255, 255, 255, 0.04)',
                fontSize: '10.5px',
                letterSpacing: '0.14em',
                textTransform: 'uppercase',
                color: 'var(--ink)',
                opacity: prevBody ? 1 : 0.3,
                cursor: prevBody ? 'pointer' : 'default',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              ← {prevBody ? prevBody.project.title : 'Start'}
            </button>

            <button
              type="button"
              disabled={!nextBody}
              onClick={() => {
                if (!nextBody) return;
                soundEngine.playClick(680);
                selectBody(nextBody.id);
              }}
              style={{
                flex: 1,
                minWidth: 0,
                minHeight: '44px',
                padding: '10px 12px',
                borderRadius: '999px',
                border: '1px solid var(--line)',
                background: 'rgba(255, 255, 255, 0.04)',
                fontSize: '10.5px',
                letterSpacing: '0.14em',
                textTransform: 'uppercase',
                color: 'var(--ink)',
                opacity: nextBody ? 1 : 0.3,
                cursor: nextBody ? 'pointer' : 'default',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {nextBody ? nextBody.project.title : 'End'} →
            </button>
          </div>
        </>
      )}
    </aside>
  );
}