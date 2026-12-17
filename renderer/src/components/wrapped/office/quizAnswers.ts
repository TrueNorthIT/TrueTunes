import { createContext } from 'react';

/** Picked quiz answers survive going back and forth between cards. The panel provides it; a story needs no provider. */
export const QuizAnswers = createContext<{
  answers: Record<string, string>;
  set: (id: string, choice: string) => void;
} | null>(null);
