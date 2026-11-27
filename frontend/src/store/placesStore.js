import { create } from 'zustand'

// Home and work saved in this browser only: works on the public demo, which has no accounts.
const KEY = 'bcn:places'

const load = () => {
  try { return JSON.parse(localStorage.getItem(KEY)) ?? {} } catch { return {} }
}

const save = (places) => {
  try { localStorage.setItem(KEY, JSON.stringify(places)) } catch { /* storage blocked */ }
}

export const usePlacesStore = create((set, get) => ({
  places: load(), // { home?: { lat, lng, label }, work?: { lat, lng, label } }
  setPlace: (kind, place) => {
    const places = { ...get().places, [kind]: place }
    save(places)
    set({ places })
  },
  removePlace: (kind) => {
    const { [kind]: _removed, ...places } = get().places
    save(places)
    set({ places })
  },
}))
