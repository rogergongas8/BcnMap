import React, { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useTranslation } from 'react-i18next'
import { useDataStore } from '../../store/dataStore'
import { useMapStore } from '../../store/mapStore'
import { useDrawerStore } from '../../store/drawerStore'
import { useRouteStore } from '../../store/routeStore'
import { useChatStore } from '../../store/chatStore'
import { fetchMetroArrivals } from '../../services/api'
import { useIsMobile } from '../../hooks/useIsMobile'

const REFRESH_MS = 30_000

const metres = (a, b) => {
  const R = 6371e3, rad = Math.PI / 180
  const dLat = (b.lat - a.lat) * rad, dLng = (b.lng - a.lng) * rad
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}

const roundel = (line, color) => (
  <span
    className="inline-flex items-center justify-center rounded-full text-[11px] font-semibold flex-shrink-0"
    style={{ width: 22, height: 22, background: `#${String(color).replace('#', '')}`, color: ['L4', 'L11'].includes(line) ? '#0E1116' : '#fff' }}
  >
    {line}
  </span>
)

/**
 * "Departures near you": the two closest metro stations to the visitor (or to
 * the map centre when their location is unknown) with live next trains.
 */
export default function DeparturesCard() {
  const { t } = useTranslation()
  const isMobile = useIsMobile()
  const stations = useDataStore((s) => s.metro)
  const userLocation = useMapStore((s) => s.userLocation)
  const center = useMapStore((s) => s.center)
  const flyTo = useMapStore((s) => s.flyTo)
  const drawerView = useDrawerStore((s) => s.view)
  const routeOpen = useRouteStore((s) => s.isOpen || !!s.destination || !!s.chatRequest)
  const chatOpen = useChatStore((s) => s.isOpen)
  const [arrivals, setArrivals] = useState({})
  const [collapsed, setCollapsed] = useState(false)

  const origin = userLocation ?? (Array.isArray(center) ? { lng: center[0], lat: center[1] } : null)
  // Round the origin so small pans don't refetch.
  const originKey = origin ? `${origin.lat.toFixed(3)},${origin.lng.toFixed(3)}` : ''

  const nearest = useMemo(() => {
    if (!origin || !stations?.length) return []
    return stations
      .filter((s) => s.type === 'metro')
      .map((s) => ({ ...s, distance: metres(origin, { lat: +s.lat, lng: +s.lng }) }))
      .sort((a, b) => a.distance - b.distance)
      .slice(0, isMobile ? 1 : 2)
  }, [originKey, stations, isMobile]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!nearest.length) return
    let alive = true
    const load = () => Promise.allSettled(nearest.map((s) => fetchMetroArrivals(s.station_id)))
      .then((res) => {
        if (!alive) return
        const next = {}
        res.forEach((r, i) => { next[nearest[i].station_id] = r.status === 'fulfilled' ? (r.value.trains ?? []) : null })
        setArrivals(next)
      })
    load()
    const id = setInterval(load, REFRESH_MS)
    return () => { alive = false; clearInterval(id) }
  }, [nearest.map((s) => s.station_id).join(',')]) // eslint-disable-line react-hooks/exhaustive-deps

  const hidden = chatOpen || routeOpen || !!drawerView || !nearest.length

  return (
    <AnimatePresence>
      {!hidden && (
        <motion.section
          key="departures"
          aria-label={t('live.nearYou')}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 12 }}
          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          className="absolute z-30 panel-glass overflow-hidden"
          style={isMobile
            ? { left: 12, right: 68, bottom: 16 }
            : { left: 16, bottom: 84, width: 320 }}
        >
          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            aria-expanded={!collapsed}
            className="w-full flex items-center justify-between px-3.5 pt-3 pb-2 text-left"
          >
            <span className="flex items-center gap-2 text-[13px] font-semibold" style={{ color: 'var(--ink-1)' }}>
              <span className="relative flex w-2 h-2" aria-hidden="true">
                <span className="absolute inline-flex w-full h-full rounded-full opacity-60 animate-ping" style={{ background: 'var(--ok)' }} />
                <span className="relative inline-flex w-2 h-2 rounded-full" style={{ background: 'var(--ok)' }} />
              </span>
              {t('live.nearYou')}
            </span>
            <span className="text-[12px]" style={{ color: 'var(--ink-3)' }}>{collapsed ? '+' : '–'}</span>
          </button>

          {!collapsed && (
            <ul className="px-1.5 pb-2">
              {nearest.map((station) => {
                const trains = arrivals[station.station_id]
                return (
                  <li key={station.station_id} className="rounded-lg">
                    <button
                      type="button"
                      onClick={() => flyTo({ lat: +station.lat, lng: +station.lng, zoom: 16 })}
                      className="w-full flex items-baseline justify-between px-2 pt-2 pb-1 rounded-md text-left transition-colors duration-150 hover:bg-[var(--night-3)]"
                    >
                      <span className="text-[14px] font-semibold truncate" style={{ color: 'var(--ink-1)' }}>{station.station_name}</span>
                      <span className="text-[12px] flex-shrink-0 pl-2 tabular-nums" style={{ color: 'var(--ink-3)' }}>
                        {station.distance < 1000 ? `${Math.round(station.distance / 10) * 10} m` : `${(station.distance / 1000).toFixed(1)} km`}
                      </span>
                    </button>
                    {trains == null && trains !== undefined ? (
                      <p className="px-2 pb-2 text-[12px]" style={{ color: 'var(--ink-3)' }}>{t('live.noDepartures')}</p>
                    ) : !trains ? (
                      <div className="px-2 pb-2 space-y-1.5" aria-hidden="true">
                        {[0, 1].map((i) => <div key={i} className="h-5 rounded animate-pulse" style={{ background: 'var(--night-2)' }} />)}
                      </div>
                    ) : trains.length === 0 ? (
                      <p className="px-2 pb-2 text-[12px]" style={{ color: 'var(--ink-3)' }}>{t('live.noDepartures')}</p>
                    ) : (
                      <ul className="px-2 pb-2 space-y-1">
                        {trains.slice(0, isMobile ? 2 : 4).map((tr, i) => (
                          <li key={`${tr.line}-${tr.dest}-${i}`} className="flex items-center gap-2 min-h-[26px]">
                            {roundel(tr.line, tr.color)}
                            <span className="flex-1 truncate text-[13px]" style={{ color: 'var(--ink-2)' }}>{tr.dest}</span>
                            <span className="flex items-baseline gap-1.5 flex-shrink-0 tabular-nums">
                              {(tr.arrivals ?? []).slice(0, 2).map((m, j) => (
                                <span key={j} className="text-[13px] font-semibold" style={{ color: j === 0 ? 'var(--ink-1)' : 'var(--ink-3)' }}>
                                  {m <= 0 ? t('live.now') : `${m}`}
                                  {m > 0 && j === 0 && <span className="text-[11px] font-normal" style={{ color: 'var(--ink-3)' }}> {t('live.min')}</span>}
                                </span>
                              ))}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </li>
                )
              })}
            </ul>
          )}
        </motion.section>
      )}
    </AnimatePresence>
  )
}
