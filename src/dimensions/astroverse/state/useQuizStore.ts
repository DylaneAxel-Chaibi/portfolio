import { create } from 'zustand';
import { QUIZ_QUESTIONS, QuizQuestion } from '../data/quiz';

export interface ShuffledQuestion {
  q: string;
  e: string;
  o: { t: string; c: boolean }[];
}

interface QuizState {
  isOpen: boolean;
  list: ShuffledQuestion[];
  index: number;
  score: number;
  answered: boolean;
  pickedOption: number | null;
  openQuiz: () => void;
  closeQuiz: () => void;
  startQuiz: () => void;
  answerQuestion: (optionIdx: number) => boolean;
  nextQuestion: () => void;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildQuestions(): ShuffledQuestion[] {
  return QUIZ_QUESTIONS.map((item: QuizQuestion) => ({
    q: item.q,
    e: item.e,
    o: shuffle(item.o.map((t, i) => ({ t, c: i === item.a }))),
  }));
}

export const useQuizStore = create<QuizState>((set, get) => ({
  isOpen: false,
  list: buildQuestions(),
  index: 0,
  score: 0,
  answered: false,
  pickedOption: null,

  openQuiz: () =>
    set({
      isOpen: true,
      list: buildQuestions(),
      index: 0,
      score: 0,
      answered: false,
      pickedOption: null,
    }),

  closeQuiz: () => set({ isOpen: false }),

  startQuiz: () =>
    set({
      list: buildQuestions(),
      index: 0,
      score: 0,
      answered: false,
      pickedOption: null,
    }),

  answerQuestion: (optionIdx) => {
    const { answered, list, index, score } = get();
    if (answered) return false;
    const ok = Boolean(list[index]?.o[optionIdx]?.c);
    set({
      answered: true,
      pickedOption: optionIdx,
      score: ok ? score + 1 : score,
    });
    return ok;
  },

  nextQuestion: () =>
    set((s) => ({
      index: s.index + 1,
      answered: false,
      pickedOption: null,
    })),
}));