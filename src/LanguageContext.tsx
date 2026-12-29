import { createContext, useContext, type ReactNode } from 'react';

export interface I18nContextValue {
  lang: string;
  isTamil: boolean;
  tr: (en: string, ta: string) => string;
  setAppLanguage: (lang: 'en' | 'ta') => void;
}

const LanguageContext = createContext<I18nContextValue>({
  lang: 'en',
  isTamil: false,
  tr: (en) => en,
  setAppLanguage: () => {},
});

export function LanguageProvider({
  lang,
  onChangeLanguage,
  children,
}: {
  lang: string;
  onChangeLanguage: (nextLang: 'en' | 'ta') => void;
  children: ReactNode;
}) {
  const isTamil = lang === 'ta';
  const tr = (en: string, ta: string) => (isTamil ? ta : en);

  return (
    <LanguageContext.Provider
      value={{
        lang,
        isTamil,
        tr,
        setAppLanguage: onChangeLanguage,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useI18n() {
  return useContext(LanguageContext);
}
