import { useEffect, useRef } from 'react'
import { useMapStore } from '../../../store/mapStore'
import { isInBarcelona, toPosition, GEO_OPTIONS, locationStatusFromError } from '../../../utils/geo'

const SRC = 'user-location-src'
const LYR_PULSE = 'user-location-pulse'
const LYR_DOT   = 'user-location-dot'

function buildGeojson(pos) {
  if (!pos) return { type: 'FeatureCollection', features: [] }
  return {
    type: 'FeatureCollection',
    features: [{
      type: 'Feature',
      properties: {},
      geometry: { type: 'Point', coordinates: [pos.lng, pos.lat] },
    }],
  }
}

export default function UserLocationLayer() {
  const { mapInstance, isLoaded, styleKey } = useMapStore()
  const watchIdRef = useRef(null)

  useEffect(() => {
    if (!mapInstance || !isLoaded) return

    try {
      const currentLocation = useMapStore.getState().userLocation

      if (!mapInstance.getSource(SRC)) {
        mapInstance.addSource(SRC, { type: 'geojson', data: buildGeojson(currentLocation) })

        mapInstance.addLayer({
          id: LYR_PULSE,
          type: 'circle',
          source: SRC,
          paint: {
            'circle-radius':  14,
            'circle-color':   '#4C9BFF',
            'circle-opacity': 0.15,
          },
        })

        mapInstance.addLayer({
          id: LYR_DOT,
          type: 'circle',
          source: SRC,
          paint: {
            'circle-radius':       6,
            'circle-color':        '#4C9BFF',
            'circle-opacity':      0.95,
            'circle-stroke-color': '#ffffff',
            'circle-stroke-width': 2,
          },
        })
      } else {
        // Source already exists — just refresh the data with the current location
        mapInstance.getSource(SRC).setData(buildGeojson(currentLocation))
      }
    } catch (err) {
      console.error('[UserLocationLayer]', err)
    }
  }, [mapInstance, isLoaded, styleKey])

  // Real geolocation: the browser asks for permission on first load.
  useEffect(() => {
    const store = useMapStore.getState()
    if (!('geolocation' in navigator)) { store.setLocationStatus('unsupported'); return }
    store.setLocationStatus('pending')

    let centred = false
    const show = (pos) => {
      useMapStore.getState().setUserLocation(pos)
      useMapStore.getState().mapInstance?.getSource(SRC)?.setData(buildGeojson(pos))
    }

    watchIdRef.current = navigator.geolocation.watchPosition(
      (raw) => {
        const pos = toPosition(raw)
        if (!isInBarcelona(pos)) {
          useMapStore.getState().setLocationStatus('outside')
          show(null)
          return
        }
        useMapStore.getState().setLocationStatus('granted')
        show(pos)
        if (!centred) {
          centred = true
          // Wait for the intro flight to finish so the two camera moves don't fight.
          const map = useMapStore.getState().mapInstance
          const go = () => useMapStore.getState().flyTo({ lat: pos.lat, lng: pos.lng, zoom: 15 })
          if (map?.isMoving()) map.once('moveend', go)
          else go()
        }
      },
      (err) => useMapStore.getState().setLocationStatus(locationStatusFromError(err)),
      GEO_OPTIONS,
    )

    return () => {
      if (watchIdRef.current != null) navigator.geolocation.clearWatch(watchIdRef.current)
    }
  }, [])

  return null
}
