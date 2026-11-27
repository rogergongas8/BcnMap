// Barcelona metropolitan area. A position outside it (a visitor in another city)
// is not used as a route origin: the map centre is used instead.
const BCN_BOUNDS = { minLat: 41.25, maxLat: 41.55, minLng: 1.95, maxLng: 2.35 }

export const isInBarcelona = ({ lat, lng }) =>
  lat >= BCN_BOUNDS.minLat && lat <= BCN_BOUNDS.maxLat &&
  lng >= BCN_BOUNDS.minLng && lng <= BCN_BOUNDS.maxLng

export const toPosition = ({ coords }) => ({
  lat: coords.latitude,
  lng: coords.longitude,
  accuracy: coords.accuracy,
})

export const GEO_OPTIONS = { enableHighAccuracy: true, maximumAge: 15_000, timeout: 12_000 }

// Status of the visitor's location, for UI copy:
// 'pending' | 'granted' | 'outside' | 'denied' | 'unavailable' | 'unsupported'
export const locationStatusFromError = (err) => (err?.code === 1 ? 'denied' : 'unavailable')
