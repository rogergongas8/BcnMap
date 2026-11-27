import React from 'react'
import { useTranslation } from 'react-i18next'
import { Icons } from '../icons'
import { usePlacesStore } from '../../../store/placesStore'
import { useMapStore } from '../../../store/mapStore'
import { useRouteStore } from '../../../store/routeStore'
import { useDrawerStore } from '../../../store/drawerStore'

// Home and work saved in this browser, with one-tap "take me there".
export default function LocalPlaces() {
  const { t } = useTranslation()
  const places = usePlacesStore((s) => s.places)
  const removePlace = usePlacesStore((s) => s.removePlace)

  const go = (place) => {
    const { userLocation, center } = useMapStore.getState()
    const origin = userLocation
      ? { ...userLocation, label: t('search.myLocation') }
      : Array.isArray(center) ? { lng: center[0], lat: center[1], label: 'Centro del mapa' } : null
    useDrawerStore.getState().close()
    useRouteStore.getState().setChatRequest({ origin, destination: place, mode: 'foot' })
  }

  const rows = [
    { kind: 'home', icon: Icons.home, title: t('live.home'), cta: t('live.takeMeHome') },
    { kind: 'work', icon: Icons.building, title: t('live.work'), cta: t('live.takeMeWork') },
  ]

  return (
    <div className="px-3 py-3 space-y-2">
      {rows.map(({ kind, icon: Icon, title, cta }) => {
        const place = places[kind]
        return (
          <div key={kind} className="panel-inner px-3 py-3 flex items-center gap-3">
            <span className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0"
              style={{ background: 'rgba(243,185,95,0.12)', color: 'var(--sodium)' }}>
              <Icon size={16} />
            </span>
            <div className="flex-1 min-w-0">
              <p className="text-[14px] font-semibold" style={{ color: 'var(--ink-1)' }}>{title}</p>
              <p className="text-[12px] truncate" style={{ color: 'var(--ink-3)' }}>
                {place ? place.label : t('live.noPlaces')}
              </p>
            </div>
            {place && (
              <div className="flex items-center gap-1 flex-shrink-0">
                <button type="button" onClick={() => go(place)}
                  className="h-9 px-3 rounded-lg text-[13px] font-semibold"
                  style={{ background: 'var(--sodium)', color: 'var(--sodium-ink)' }}>
                  {cta}
                </button>
                <button type="button" onClick={() => removePlace(kind)} aria-label={`${title}: ✕`}
                  className="w-9 h-9 rounded-lg flex items-center justify-center"
                  style={{ color: 'var(--ink-3)' }}>
                  <Icons.close size={10} />
                </button>
              </div>
            )}
          </div>
        )
      })}
      <p className="px-1 pt-1 text-[12px]" style={{ color: 'var(--ink-3)' }}>{t('live.savedLocally')}</p>
    </div>
  )
}
