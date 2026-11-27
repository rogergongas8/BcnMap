import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import ca from './locales/ca'
import es from './locales/es'
import en from './locales/en'

const SUPPORTED = ['ca', 'es', 'en']

// Saved choice first, then the browser's language, then English.
export const initialLang = (() => {
  try {
    const saved = localStorage.getItem('bcn:lang')
    if (SUPPORTED.includes(saved)) return saved
  } catch { /* storage blocked */ }
  const browser = (navigator.languages ?? [navigator.language ?? 'en'])
    .map((l) => l.toLowerCase().slice(0, 2))
    .find((l) => SUPPORTED.includes(l))
  return browser ?? 'en'
})()

document.documentElement.lang = initialLang

i18n
  .use(initReactI18next)
  .init({
    resources: {
      ca: { translation: ca },
      es: { translation: es },
      en: { translation: en },
    },
    lng:          initialLang,
    fallbackLng:  'en',
    interpolation: { escapeValue: false },
  })

export default i18n
