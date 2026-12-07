import { useEffect, useState } from 'react';
import { CELESTIAL_BODIES, CelestialBodyData } from '../data/bodies';
import { useAppStore } from '../state/useAppStore';
import { soundEngine } from '../audio/soundEngine';

interface PlanetInfoCardProps {
  body?: CelestialBodyData | null;
}

const STYLES = /* css */ `
  .reader-portfolio {
    margin-top: 14px;
    width: 100%;
    color: #f1f5f9;
    font-family: "Space Grotesk", system-ui, -apple-system, sans-serif;
    -webkit-font-smoothing: antialiased;
  }

  .reader-portfolio * {
    box-sizing: border-box;
  }

  /* Top Role & Live Status Pill */
  .reader-portfolio__meta-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 8px;
    margin-bottom: 12px;
  }

  .reader-portfolio__role {
    font-size: 12.5px;
    font-weight: 500;
    color: #f5b963;
    letter-spacing: 0.02em;
  }

  .reader-portfolio__status {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 4px 10px;
    border-radius: 999px;
    font-family: "Space Mono", ui-monospace, monospace;
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.12em;
    color: #7dd3fc;
    background: rgba(56, 189, 248, 0.12);
    border: 1px solid rgba(56, 189, 248, 0.3);
  }

  .reader-portfolio__status-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: #38bdf8;
    box-shadow: 0 0 8px #38bdf8;
  }

  /* Browser-Framed Visual Mockup */
  .reader-portfolio__mockup {
    position: relative;
    margin: 0 0 16px;
    border-radius: 12px;
    overflow: hidden;
    border: 1px solid rgba(255, 255, 255, 0.14);
    background: #060914;
    box-shadow: 0 12px 30px rgba(0, 0, 0, 0.45);
    cursor: zoom-in;
    transition: border-color 0.25s ease, transform 0.25s ease;
  }

  .reader-portfolio__mockup:hover {
    border-color: rgba(245, 185, 99, 0.55);
    transform: translateY(-1px);
  }

  .reader-portfolio__mockup:focus-visible {
    outline: 2px solid #f5b963;
    outline-offset: 3px;
  }

  .reader-portfolio__mockup-chrome {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 7px 11px;
    background: rgba(15, 23, 42, 0.92);
    border-bottom: 1px solid rgba(255, 255, 255, 0.08);
  }

  .reader-portfolio__dots {
    display: flex;
    align-items: center;
    gap: 5px;
  }

  .reader-portfolio__dots span {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: rgba(148, 163, 184, 0.35);
  }

  .reader-portfolio__dots span:first-child {
    background: rgba(248, 113, 113, 0.65);
  }

  .reader-portfolio__dots span:nth-child(2) {
    background: rgba(251, 191, 36, 0.65);
  }

  .reader-portfolio__dots span:nth-child(3) {
    background: rgba(52, 211, 153, 0.65);
  }

  .reader-portfolio__zoom-hint {
    font-family: "Space Mono", ui-monospace, monospace;
    font-size: 9.5px;
    letter-spacing: 0.1em;
    color: #94a3b8;
    text-transform: uppercase;
  }

  .reader-portfolio__mockup:hover .reader-portfolio__zoom-hint {
    color: #f5b963;
  }

  .reader-portfolio__mockup-frame {
    position: relative;
    width: 100%;
    aspect-ratio: 16 / 9;
    overflow: hidden;
    background: #040711;
  }

  .reader-portfolio__mockup-frame img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
    transition: transform 0.4s ease;
  }

  .reader-portfolio__mockup:hover .reader-portfolio__mockup-frame img {
    transform: scale(1.025);
  }

  /* Clear Headline & Subtitle */
  .reader-portfolio__title {
    margin: 0;
    font-family: "Montserrat", "Space Grotesk", sans-serif;
    font-size: clamp(21px, 2.4vw, 25px);
    font-weight: 700;
    letter-spacing: -0.01em;
    line-height: 1.22;
    color: #ffffff;
  }

  .reader-portfolio__tagline {
    margin: 5px 0 14px;
    font-size: 14px;
    font-weight: 400;
    line-height: 1.45;
    color: #a3adc2;
  }

  /* Segmented Tab Switcher (Progressive Disclosure) */
  .reader-portfolio__tabs {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 4px;
    padding: 4px;
    margin-bottom: 16px;
    border-radius: 10px;
    background: rgba(5, 8, 17, 0.85);
    border: 1px solid rgba(255, 255, 255, 0.1);
  }

  .reader-portfolio__tab {
    min-height: 44px;
    padding: 9px 12px;
    border-radius: 7px;
    font-size: 12.5px;
    font-weight: 600;
    letter-spacing: 0.03em;
    color: #94a3b8;
    background: transparent;
    border: none;
    cursor: pointer;
    transition: background 0.2s ease, color 0.2s ease;
  }

  .reader-portfolio__tab:hover {
    color: #f8fafc;
  }

  .reader-portfolio__tab.is-active {
    background: rgba(245, 185, 99, 0.18);
    color: #fef3c7;
    box-shadow: inset 0 0 0 1px rgba(245, 185, 99, 0.35);
  }

  /* High-Contrast Reading Surface */
  .reader-portfolio__body-box {
    padding: 16px 18px;
    border-radius: 12px;
    background: rgba(7, 10, 20, 0.82);
    border: 1px solid rgba(255, 255, 255, 0.08);
    margin-bottom: 16px;
  }

  .reader-portfolio__summary {
    margin: 0;
    font-size: 14.5px;
    line-height: 1.68;
    color: #e2e8f0;
  }

  /* Telemetry Metrics Row */
  .reader-portfolio__metrics {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px;
    margin-top: 14px;
    padding-top: 14px;
    border-top: 1px solid rgba(255, 255, 255, 0.08);
  }

  .reader-portfolio__metric {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .reader-portfolio__metric-val {
    font-family: "Space Mono", ui-monospace, monospace;
    font-size: 15.5px;
    font-weight: 700;
    color: #ffffff;
  }

  .reader-portfolio__metric-lbl {
    font-size: 11.5px;
    color: #94a3b8;
  }

  /* Deliverables Checklist (Specs Tab) */
  .reader-portfolio__subhead {
    font-size: 11.5px;
    font-weight: 600;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: #94a3b8;
    margin: 0 0 11px;
  }

  .reader-portfolio__list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 11px;
  }

  .reader-portfolio__list li {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    font-size: 14px;
    line-height: 1.58;
    color: #e2e8f0;
  }

  .reader-portfolio__check {
    flex-shrink: 0;
    margin-top: 3px;
    width: 16px;
    height: 16px;
    border-radius: 50%;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-size: 10px;
    color: #f5b963;
    background: rgba(245, 185, 99, 0.14);
    border: 1px solid rgba(245, 185, 99, 0.35);
  }

  /* Tech Stack Pills */
  .reader-portfolio__stack-wrap {
    margin-top: 16px;
    padding-top: 14px;
    border-top: 1px solid rgba(255, 255, 255, 0.08);
  }

  .reader-portfolio__tags {
    display: flex;
    flex-wrap: wrap;
    gap: 7px;
  }

  .reader-portfolio__tag {
    padding: 5px 11px;
    border-radius: 8px;
    font-size: 12px;
    font-weight: 500;
    color: #f1f5f9;
    background: rgba(30, 41, 59, 0.72);
    border: 1px solid rgba(148, 163, 184, 0.22);
  }

  /* Primary & Secondary Action Buttons */
  .reader-portfolio__actions {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
  }

  .reader-portfolio__btn {
    flex: 1 1 150px;
    min-height: 46px;
    padding: 12px 16px;
    border-radius: 10px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    font-size: 13px;
    font-weight: 600;
    letter-spacing: 0.03em;
    text-decoration: none;
    white-space: nowrap;
    transition: transform 0.2s ease, box-shadow 0.2s ease, background 0.2s ease;
  }

  .reader-portfolio__btn--primary {
    color: #090d16;
    background: linear-gradient(135deg, #fbbf24, #f59e0b);
    box-shadow: 0 8px 24px rgba(245, 158, 11, 0.28);
  }

  .reader-portfolio__btn--primary:hover {
    transform: translateY(-1px);
    box-shadow: 0 12px 28px rgba(245, 158, 11, 0.42);
  }

  .reader-portfolio__btn--secondary {
    color: #f1f5f9;
    background: rgba(255, 255, 255, 0.06);
    border: 1px solid rgba(255, 255, 255, 0.2);
  }

  .reader-portfolio__btn--secondary:hover {
    background: rgba(255, 255, 255, 0.12);
    border-color: rgba(245, 185, 99, 0.55);
    transform: translateY(-1px);
  }

  /* Fullscreen Lightbox Modal */
  .reader-lightbox {
    position: fixed;
    inset: 0;
    z-index: 60;
    background: rgba(2, 4, 12, 0.88);
    backdrop-filter: blur(14px);
    -webkit-backdrop-filter: blur(14px);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: clamp(12px, 4vw, 24px);
    overflow-y: auto;
    cursor: zoom-out;
  }

  .reader-lightbox__dialog {
    width: min(880px, 100%);
    max-height: calc(100vh - 24px);
    max-height: calc(100dvh - 24px);
    display: flex;
    flex-direction: column;
    border-radius: 16px;
    overflow: hidden;
    background: #080d1b;
    border: 1px solid rgba(245, 185, 99, 0.4);
    box-shadow: 0 32px 80px rgba(0, 0, 0, 0.85);
    cursor: default;
  }

  .reader-lightbox__bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 12px 18px;
    background: rgba(15, 23, 42, 0.95);
    border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  }

  .reader-lightbox__title {
    min-width: 0;
    font-size: 13.5px;
    font-weight: 600;
    color: #f8fafc;
    overflow-wrap: anywhere;
  }

  .reader-lightbox__close {
    min-height: 44px;
    flex-shrink: 0;
    padding: 6px 12px;
    border-radius: 999px;
    font-size: 12px;
    color: #cbd5e1;
    background: rgba(255, 255, 255, 0.08);
    border: 1px solid rgba(255, 255, 255, 0.14);
    cursor: pointer;
  }

  .reader-lightbox__close:hover {
    color: #ffffff;
    border-color: #f5b963;
  }

  .reader-lightbox__img {
    display: block;
    width: 100%;
    max-height: 76vh;
    max-height: min(76dvh, calc(100dvh - 92px));
    flex: 0 1 auto;
    object-fit: contain;
    background: #03060f;
  }

  @media (max-width: 480px) {
    .reader-portfolio {
      margin-top: 10px;
    }

    .reader-portfolio__title {
      font-size: clamp(19px, 5vw, 24px);
    }

    .reader-portfolio__body-box {
      padding: 12px;
    }

    .reader-portfolio__tab {
      padding: 8px 6px;
      font-size: 11.5px;
    }

    .reader-lightbox {
      padding: 12px;
    }

    .reader-lightbox__bar {
      padding: 8px 10px;
    }

    .reader-lightbox__title {
      font-size: 12px;
    }
  }

  @media (max-height: 500px) {
    .reader-lightbox {
      align-items: flex-start;
    }

    .reader-lightbox__dialog {
      max-height: calc(100vh - 24px);
      max-height: calc(100dvh - 24px);
    }

    .reader-lightbox__img {
      max-height: calc(100dvh - 90px);
    }
  }
`;

export function PlanetInfoCard({ body: propBody }: PlanetInfoCardProps) {
  const selectedBodyId = useAppStore((s) => s.selectedBodyId);
  const [activeTab, setActiveTab] = useState<'overview' | 'specs'>('overview');
  const [isZoomed, setIsZoomed] = useState(false);

  const body =
    propBody ??
    CELESTIAL_BODIES.find((b) => b.id === selectedBodyId) ??
    null;

  useEffect(() => {
    setActiveTab('overview');
    setIsZoomed(false);
  }, [body?.id]);

  useEffect(() => {
    if (!isZoomed) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setIsZoomed(false);
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [isZoomed]);

  if (!body || !body.project) return null;

  const { project } = body;

  return (
    <article className="reader-portfolio" aria-label={project.title}>
      <style>{STYLES}</style>

      {/* Role, Year & Status */}
      <div className="reader-portfolio__meta-bar">
        <span className="reader-portfolio__role">
          {project.role} &bull; {project.year}
        </span>
        <span className="reader-portfolio__status">
          <span className="reader-portfolio__status-dot" />
          {project.status}
        </span>
      </div>

      {/* Browser-Framed Interactive Mockup */}
      {project.previewImage ? (
        <div
          className="reader-portfolio__mockup"
          role="button"
          tabIndex={0}
          aria-label={`Expand preview for ${project.title}`}
          onClick={() => {
            soundEngine.playClick(740);
            setIsZoomed(true);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setIsZoomed(true);
            }
          }}
        >
          <div className="reader-portfolio__mockup-chrome">
            <div className="reader-portfolio__dots">
              <span />
              <span />
              <span />
            </div>
            <span className="reader-portfolio__zoom-hint">
              Open preview
            </span>
          </div>
          <div className="reader-portfolio__mockup-frame">
            <img
              src={project.previewImage}
              alt={`${project.title} interface mockup`}
              loading="lazy"
            />
          </div>
        </div>
      ) : null}

      {/* Project Headline & Tagline */}
      <h2 className="reader-portfolio__title">{project.title}</h2>
      <p className="reader-portfolio__tagline">{project.tagline}</p>

      {/* Tab Navigation for Effortless Reading */}
      <div className="reader-portfolio__tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'overview'}
          className={`reader-portfolio__tab ${
            activeTab === 'overview' ? 'is-active' : ''
          }`}
          onClick={() => {
            soundEngine.playClick(660);
            setActiveTab('overview');
          }}
        >
          Overview
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'specs'}
          className={`reader-portfolio__tab ${
            activeTab === 'specs' ? 'is-active' : ''
          }`}
          onClick={() => {
            soundEngine.playClick(700);
            setActiveTab('specs');
          }}
        >
          Highlights &amp; Stack
        </button>
      </div>

      {/* Tab 1: Clean Summary + Key Metrics */}
      {activeTab === 'overview' ? (
        <div className="reader-portfolio__body-box" role="tabpanel">
          <p className="reader-portfolio__summary">{project.summary}</p>

          {project.metrics && project.metrics.length > 0 ? (
            <div className="reader-portfolio__metrics">
              {project.metrics.map((m) => (
                <div key={m.label} className="reader-portfolio__metric">
                  <span className="reader-portfolio__metric-val">{m.value}</span>
                  <span className="reader-portfolio__metric-lbl">{m.label}</span>
                </div>
              ))}
            </div>
          ) : null}
        </div>
      ) : (
        /* Tab 2: Scannable Deliverables + Tech Stack */
        <div className="reader-portfolio__body-box" role="tabpanel">
          <h3 className="reader-portfolio__subhead">What Was Built</h3>
          <ul className="reader-portfolio__list">
            {project.highlights.map((item) => (
              <li key={item}>
                <span className="reader-portfolio__check">✓</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>

          <div className="reader-portfolio__stack-wrap">
            <h3 className="reader-portfolio__subhead">Built With</h3>
            <div className="reader-portfolio__tags">
              {project.techStack.map((tech) => (
                <span key={tech} className="reader-portfolio__tag">
                  {tech}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Always-Visible Primary & Secondary CTA Buttons */}
      <div className="reader-portfolio__actions">
        {project.liveUrl ? (
          <a
            href={project.liveUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="reader-portfolio__btn reader-portfolio__btn--primary"
            onClick={() => soundEngine.playClick(840)}
          >
            Live Demo ↗
          </a>
        ) : null}

        {project.repoUrl ? (
          <a
            href={project.repoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="reader-portfolio__btn reader-portfolio__btn--secondary"
            onClick={() => soundEngine.playClick(760)}
          >
            Source Code
          </a>
        ) : null}
      </div>

      {/* Lightbox Modal for Inspecting Mockups */}
      {isZoomed && project.previewImage ? (
        <div
          className="reader-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={`${project.title} preview`}
          onClick={() => setIsZoomed(false)}
        >
          <div
            className="reader-lightbox__dialog"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="reader-lightbox__bar">
              <span className="reader-lightbox__title">
                {project.title} &mdash; UI Preview
              </span>
              <button
                type="button"
                className="reader-lightbox__close"
                onClick={() => setIsZoomed(false)}
              >
                Close (Esc)
              </button>
            </div>
            <img
              className="reader-lightbox__img"
              src={project.previewImage}
              alt={`${project.title} expanded preview`}
            />
          </div>
        </div>
      ) : null}
    </article>
  );
}