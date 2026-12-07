import { useEffect } from 'react';
import { useAppStore } from './state/useAppStore';
import { useQuizStore } from './state/useQuizStore';
import { useMountSoundLifecycle, useSoundEngine } from './audio/useSoundEngine';
import { HudDrawer } from './ui/HudDrawer';
import { QuizPanel } from './ui/QuizPanel';
import { Loader } from './ui/Loader';

interface AstroversePageProps {
  onExit: () => void;
}

export function AstroversePage({ onExit }: AstroversePageProps) {
  const {
    selectedBodyId,
    selectBody,
    stepBody,
    exploreMode,
    setExploreMode,
    speed,
    setSpeed,
    guidesVisible,
    toggleGuides,
  } = useAppStore();

  const isQuizOpen = useQuizStore((s) => s.isOpen);
  const openQuiz = useQuizStore((s) => s.openQuiz);
  const {
    enabled: soundEnabled,
    toggle: toggleSound,
    playClick,
    stopBgm,
  } = useSoundEngine();
  useMountSoundLifecycle();

  useEffect(() => {
    if (useAppStore.getState().selectedBodyId === null) {
      selectBody('station');
    }
  }, [selectBody]);

  // Keyboard Navigation (Escape, Left/Right Arrows)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isQuizOpen) return;
      if (e.key === 'Escape' && selectedBodyId) {
        selectBody(null);
      } else if (e.key === 'ArrowRight') {
        stepBody(1);
      } else if (e.key === 'ArrowLeft') {
        stepBody(-1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isQuizOpen, selectedBodyId, selectBody, stepBody]);

  const chipStyle = (active: boolean): React.CSSProperties => ({
    color: active ? '#fff' : 'var(--dim)',
    background: active ? 'rgba(245, 185, 99, 0.22)' : 'transparent',
    transition: 'background 0.2s, color 0.2s',
    whiteSpace: 'nowrap',
  });

  const barStyle: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    gap: '2px',
    padding: '4px',
    borderRadius: '999px',
  };

  return (
    <div className="astroverse-ui">
      <Loader />

      {/* Top Interactive HUD Bar */}
      <header className="astroverse-header">
        <button
          type="button"
          className="astroverse-brand"
          onClick={() => {
            playClick(620);
            stopBgm();
            onExit();
          }}
          style={{
            pointerEvents: 'auto',
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            letterSpacing: '0.34em',
            fontSize: 'clamp(11px, 1.4vw, 13px)',
            fontWeight: 400,
            padding: '6px 4px',
            color: 'var(--ink)',
            textDecoration: 'none',
            border: 0,
            background: 'transparent',
            cursor: 'pointer',
          }}
        >
          <svg
            width="26"
            height="20"
            viewBox="0 0 26 20"
            fill="none"
            stroke="#e9ecf5"
            strokeWidth="1.3"
          >
            <ellipse
              cx="13"
              cy="10"
              rx="11.5"
              ry="6"
              transform="rotate(-18 13 10)"
            />
            <circle cx="12" cy="10" r="4.2" />
          </svg>
          ASTROVERSE
        </button>

        <div
          className="astroverse-controls"
        >
          {/* Mode Selector */}
          <div className="glass astroverse-control-group" style={barStyle} role="group" aria-label="Layout mode">
            {(['linear', 'orbit'] as const).map((m) => (
              <button
                key={m}
                type="button"
                className="astroverse-chip"
                onClick={() => {
                  playClick(680);
                  setExploreMode(m);
                }}
                style={chipStyle(exploreMode === m)}
              >
                {m === 'linear' ? 'Linear' : 'Orbit'}
              </button>
            ))}
          </div>

          {/* Time Speed */}
          <div className="glass astroverse-control-group" style={barStyle} role="group" aria-label="Time speed">
            {[
              { label: 'Pause', val: 0 },
              { label: '1×', val: 1 },
              { label: '5×', val: 5 },
            ].map((s) => (
              <button
                key={s.val}
                type="button"
                className="astroverse-chip"
                onClick={() => {
                  playClick(620);
                  setSpeed(s.val);
                }}
                style={chipStyle(speed === s.val)}
              >
                {s.label}
              </button>
            ))}
          </div>

          {/* Station Agenda, Overview, Guides, Sound & Quiz */}
          <div className="glass astroverse-control-group" style={barStyle} role="group" aria-label="Astroverse actions">
            <button
              type="button"
              className="astroverse-chip"
              onClick={() => {
                playClick(680);
                selectBody('station');
              }}
              style={chipStyle(selectedBodyId === 'station')}
            >
              Agenda
            </button>

            <button
              type="button"
              className="astroverse-chip"
              onClick={() => {
                playClick(600);
                selectBody(null);
              }}
              style={chipStyle(selectedBodyId === null)}
            >
              Overview
            </button>

            <button
              type="button"
              className="astroverse-chip"
              onClick={() => {
                playClick(640);
                toggleGuides();
              }}
              aria-pressed={guidesVisible}
              style={chipStyle(guidesVisible)}
            >
              Guides
            </button>

            <button
              type="button"
              className="astroverse-chip"
              onClick={() => toggleSound()}
              aria-pressed={soundEnabled}
              style={chipStyle(soundEnabled)}
            >
              Sound
            </button>

            <button
              type="button"
              className="astroverse-chip"
              onClick={() => {
                playClick(720);
                openQuiz();
              }}
              style={chipStyle(isQuizOpen)}
            >
              Quiz
            </button>
          </div>
        </div>
      </header>

      <HudDrawer />
      <QuizPanel />
    </div>
  );
}