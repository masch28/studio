
'use client';

import React, { createContext, useState, useEffect } from 'react';

export type Language = 'en' | 'de';

type LanguageProviderProps = {
  children: React.ReactNode;
  defaultLanguage?: Language;
  storageKey?: string;
};

type LanguageProviderState = {
  language: Language;
  setLanguage: (language: Language) => void;
};

const initialState: LanguageProviderState = {
  language: 'de',
  setLanguage: () => null,
};

export const LanguageProviderContext = createContext<LanguageProviderState>(initialState);

export function LanguageProvider({
  children,
  defaultLanguage = 'de',
  storageKey = 'gaugewise-language',
  ...props
}: LanguageProviderProps) {
  const [language, setLanguage] = useState<Language>(defaultLanguage);

  useEffect(() => {
    const storedLanguage = localStorage.getItem(storageKey) as Language;
    if (storedLanguage) {
      setLanguage(storedLanguage);
    }
  }, [storageKey]);

  const value = {
    language,
    setLanguage: (lang: Language) => {
        localStorage.setItem(storageKey, lang);
        setLanguage(lang);
    },
  };

  return (
    <LanguageProviderContext.Provider {...props} value={value}>
      {children}
    </LanguageProviderContext.Provider>
  );
}
