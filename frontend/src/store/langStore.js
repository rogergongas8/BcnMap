import { create } from 'zustand'
import i18n, { initialLang } from '../i18n'

const LANGS = [
  { id: 'ca', label: 'CA' },
  { id: 'es', label: 'ES' },
  { id: 'en', label: 'EN' },
]

export const useLangStore = create((set) => ({
  lang:    initialLang,
  langs:   LANGS,
  setLang: (lang) => {
    try { localStorage.setItem('bcn:lang', lang) } catch { /* storage blocked */ }
    document.documentElement.lang = lang
    i18n.changeLanguage(lang)
    set({ lang })
  },
}))
