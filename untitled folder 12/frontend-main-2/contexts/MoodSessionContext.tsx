import React, { createContext, useContext, useMemo, useState, ReactNode } from 'react';

export type MoodSession = {
  rating: number | null;
  text: string;
  setRating: (v: number | null) => void;
  setText: (t: string) => void;
  reset: () => void;
};

const MoodSessionContext = createContext<MoodSession | undefined>(undefined);

export const MoodSessionProvider = ({ children }: { children: ReactNode }) => {
  const [rating, setRating] = useState<number | null>(null);
  const [text, setText] = useState<string>('');

  const value = useMemo<MoodSession>(() => ({
    rating,
    text,
    setRating,
    setText,
    reset: () => { setRating(null); setText(''); },
  }), [rating, text]);

  return (
    <MoodSessionContext.Provider value={value}>
      {children}
    </MoodSessionContext.Provider>
  );
};

export const useMoodSession = () => {
  const ctx = useContext(MoodSessionContext);
  if (!ctx) throw new Error('useMoodSession must be used within MoodSessionProvider');
  return ctx;
};
