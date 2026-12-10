import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth } from './AuthContext.jsx';
import { LANGUAGES } from '../config/languages.js';

const LanguageContext = createContext(null);
const KEY = 'lingua:language';

export function LanguageProvider({ children }) {
  const { user } = useAuth();
  const [language, setLanguageState] = useState(() => {
    const saved = localStorage.getItem(KEY);
    return saved && LANGUAGES[saved] ? saved : null;
  });

  // Saqlangan tanlov bo'lmasa — foydalanuvchining asosiy tili
  useEffect(() => {
    if (!language && user) setLanguageState(user.settings?.defaultLanguage || 'ru');
  }, [user, language]);

  const setLanguage = (code) => {
    if (!LANGUAGES[code]) return;
    localStorage.setItem(KEY, code);
    setLanguageState(code);
  };

  const current = language || 'ru';
  const level = user?.settings?.levels?.[current] || 'A1';
  const value = useMemo(() => ({ language: current, setLanguage, meta: LANGUAGES[current], level }), [current, level]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export const useLanguage = () => useContext(LanguageContext);
