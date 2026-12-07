import { useEffect } from 'react';
import { useQuizStore } from '../state/useQuizStore';
import { soundEngine } from '../audio/soundEngine';

export function QuizPanel() {
  const {
    isOpen,
    list,
    index,
    score,
    answered,
    pickedOption,
    closeQuiz,
    startQuiz,
    answerQuestion,
    nextQuestion,
  } = useQuizStore();

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeQuiz();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, closeQuiz]);

  if (!isOpen) return null;

  const total = list.length;
  const isComplete = index >= total;
  const currentQ = list[index];

  const summaryMessage =
    score >= 5
      ? 'Lazarus trajectory verified — ready for Edmunds’ Planet.'
      : score >= 3
        ? 'Solid navigation — review the telemetry logs for full clearance.'
        : 'Mind the time dilation — take another orbit around Gargantua.';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Interstellar mission quiz"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeQuiz();
      }}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 25,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'rgba(2, 3, 10, 0.68)',
        padding:
          'calc(16px + env(safe-area-inset-top, 0px)) calc(12px + env(safe-area-inset-right, 0px)) calc(16px + env(safe-area-inset-bottom, 0px)) calc(12px + env(safe-area-inset-left, 0px))',
      }}
    >
      <div
        className="glass hud-panel astroverse-quiz-panel"
        style={{
          width: 'min(560px, 100%)',
          borderRadius: '24px',
          padding: 'clamp(20px, 4vw, 28px)',
          overflowY: 'auto',
          overscrollBehavior: 'contain',
        }}
      >
        {/* Progress Segments */}
        <div style={{ display: 'flex', gap: '5px' }}>
          {list.map((_, k) => {
            const filled = k < index || (k === index && answered);
            return (
              <i
                key={k}
                style={{
                  flex: 1,
                  height: '2px',
                  borderRadius: '2px',
                  background: filled ? 'var(--acc)' : 'rgba(255, 255, 255, 0.14)',
                }}
              />
            );
          })}
        </div>

        {isComplete ? (
          <>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: '10px',
                letterSpacing: '0.24em',
                color: 'var(--dim)',
                textTransform: 'uppercase',
                margin: '12px 0 18px',
              }}
            >
              <span>Complete</span>
              <span>
                Score {score} / {total}
              </span>
            </div>

            <div
              style={{
                fontFamily: 'var(--serif)',
                fontSize: '56px',
                lineHeight: 1,
                margin: '10px 0',
              }}
            >
              {score} / {total}
            </div>

            <p
              style={{
                fontSize: '13.5px',
                lineHeight: 1.55,
                color: '#b9c0d2',
                margin: '14px 0 4px',
              }}
            >
              {summaryMessage}
            </p>

            <div
              style={{
                display: 'flex',
                gap: '10px',
                justifyContent: 'flex-end',
                marginTop: '18px',
              }}
            >
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick(540);
                  closeQuiz();
                }}
                style={{
                  padding: '10px 20px',
                  minHeight: '44px',
                  borderRadius: '999px',
                  border: '1px solid var(--line)',
                  color: 'var(--dim)',
                  fontSize: '12px',
                  letterSpacing: '0.14em',
                }}
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick(680);
                  startQuiz();
                }}
                style={{
                  padding: '10px 20px',
                  minHeight: '44px',
                  borderRadius: '999px',
                  border: '1px solid rgba(245, 185, 99, 0.5)',
                  background: 'rgba(245, 185, 99, 0.16)',
                  fontSize: '12px',
                  letterSpacing: '0.14em',
                }}
              >
                Play again
              </button>
            </div>
          </>
        ) : (
          <>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: '10px',
                letterSpacing: '0.24em',
                color: 'var(--dim)',
                textTransform: 'uppercase',
                margin: '12px 0 18px',
              }}
            >
              <span>
                Question {index + 1} / {total}
              </span>
              <span>Score {score}</span>
            </div>

            <h3
              style={{
                fontFamily: 'var(--serif)',
                fontWeight: 400,
                fontSize: 'clamp(22px, 3vw, 27px)',
                lineHeight: 1.25,
                margin: '0 0 20px',
              }}
            >
              {currentQ.q}
            </h3>

            <div>
              {currentQ.o.map((opt, k) => {
                let bg = 'rgba(255, 255, 255, 0.03)';
                let border = 'var(--line)';
                if (answered) {
                  if (opt.c) {
                    bg = 'rgba(80, 200, 140, 0.16)';
                    border = 'rgba(80, 200, 140, 0.6)';
                  } else if (k === pickedOption) {
                    bg = 'rgba(240, 90, 90, 0.14)';
                    border = 'rgba(240, 90, 90, 0.55)';
                  }
                }

                return (
                  <button
                    key={k}
                    type="button"
                    className="hud-card"
                    disabled={answered}
                    onClick={() => {
                      const ok = answerQuestion(k);
                      soundEngine.playQuizTone(ok);
                    }}
                    style={{
                      display: 'flex',
                      gap: '14px',
                      alignItems: 'center',
                      width: '100%',
                      minHeight: '44px',
                      textAlign: 'left',
                      padding: '13px 15px',
                      marginBottom: '9px',
                      borderRadius: '12px',
                      border: `1px solid ${border}`,
                      background: bg,
                      fontSize: '14px',
                      cursor: answered ? 'default' : 'pointer',
                    }}
                  >
                    <b
                      style={{
                        fontWeight: 400,
                        fontSize: '11px',
                        color: 'var(--dim)',
                        width: '12px',
                      }}
                    >
                      {'ABCD'[k]}
                    </b>
                    {opt.t}
                  </button>
                );
              })}
            </div>

            {answered && pickedOption !== null && (
              <div>
                <p
                  style={{
                    fontSize: '13.5px',
                    lineHeight: 1.55,
                    color: '#b9c0d2',
                    margin: '14px 0 4px',
                  }}
                >
                  <b style={{ fontWeight: 500 }}>
                    {currentQ.o[pickedOption]?.c ? 'Correct.' : 'Not quite.'}
                  </b>{' '}
                  {currentQ.e}
                </p>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'flex-end',
                    marginTop: '16px',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick(660);
                      nextQuestion();
                    }}
                    style={{
                      padding: '10px 20px',
                      borderRadius: '999px',
                      border: '1px solid rgba(245, 185, 99, 0.5)',
                      background: 'rgba(245, 185, 99, 0.16)',
                      fontSize: '12px',
                      letterSpacing: '0.14em',
                    }}
                  >
                    {index === total - 1 ? 'See result' : 'Next'}
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}