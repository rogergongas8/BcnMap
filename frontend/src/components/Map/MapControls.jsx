import React, { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useTranslation } from 'react-i18next'
import { useMapStore } from '../../store/mapStore'
import { useLeisureStore } from '../../store/leisureStore'
import { useDataStore } from '../../store/dataStore'
import { useChatStore } from '../../store/chatStore'
import { Icons } from '../UI/icons'
import { isInBarcelona, toPosition, GEO_OPTIONS, locationStatusFromError } from '../../utils/geo'

const BCN_CENTER = { lat: 41.3851, lng: 2.1734, zoom: 13 }

const THEME_IDS  = ['dark', 'voyager', 'minimal']
const LAYER_DEFS = [
  { id: 'traffic', color: '#4CC38A' },
  { id: 'bicing',  color: '#00aaff' },
  { id: 'bus',     color: '#FF6B35' },
  { id: 'metro',   color: '#A855F7' },
  { id: 'events',  color: '#FF9F43' },
]

function GeoIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 12 12" fill="none" aria-hidden="true">
      <circle cx="6" cy="6" r="1.8" fill="currentColor"/>
      <circle cx="6" cy="6" r="4" stroke="currentColor" strokeWidth="1"/>
      <line x1="6" y1="0" x2="6" y2="1.5" stroke="currentColor" strokeWidth="1" strokeLinecap="round"/>
      <line x1="6" y1="10.5" x2="6" y2="12" stroke="currentColor" strokeWidth="1" strokeLinecap="round"/>
      <line x1="0" y1="6" x2="1.5" y2="6" stroke="currentColor" strokeWidth="1" strokeLinecap="round"/>
      <line x1="10.5" y1="6" x2="12" y2="6" stroke="currentColor" strokeWidth="1" strokeLinecap="round"/>
    </svg>
  )
}

function LayersPanel({ onClose }) {
  const { t } = useTranslation()
  const { mapTheme, setMapTheme, activeLayers, toggleLayer } = useMapStore()
  const { showBeaches, toggleBeaches } = useLeisureStore()
  const disruptions = useDataStore(s => s.disruptions)

  return (
    <motion.div
      initial={{ opacity: 0, x: 8 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 8 }}
      transition={{ duration: 0.15, ease: [0.2, 0.7, 0.2, 1] }}
      className="absolute bottom-0 right-full mr-2 z-[60] w-[230px] overflow-hidden"
      style={{ background: '#0E1116', border: '1px solid #262C36', borderRadius: 8, boxShadow: '0 8px 32px rgba(0,0,0,0.7)' }}
    >
      <header className="px-3.5 py-2.5 flex items-center justify-between" style={{ borderBottom: '1px solid #171B22' }}>
        <p className="font-syne text-[12px] font-medium" style={{ color: '#EDEFF2' }}>{t('topbar.layersTitle')}</p>
        <button onClick={onClose} style={{ color: '#8A939F' }}>
          <Icons.close size={10} />
        </button>
      </header>

      <section className="px-3 py-2.5" style={{ borderBottom: '1px solid #171B22' }}>
        <p className="font-mono text-[11px] uppercase tracking-[0.15em] mb-2" style={{ color: '#8A939F' }}>{t('topbar.mapStyle')}</p>
        <div className="grid grid-cols-3 gap-1">
          {THEME_IDS.map(id => (
            <button key={id} onClick={() => setMapTheme(id)}
              className="py-1.5 font-syne text-[11px] font-medium transition-colors"
              style={{
                borderRadius: 6,
                background: mapTheme === id ? '#F3B95F' : '#151920',
                border: `1px solid ${mapTheme === id ? '#F3B95F' : '#262C36'}`,
                color: mapTheme === id ? '#1A1204' : '#A3ABB6',
              }}
            >{t(`topbar.themes.${id}`)}</button>
          ))}
        </div>
      </section>

      <section className="px-3 py-2.5" style={{ borderBottom: '1px solid #171B22' }}>
        <p className="font-mono text-[11px] uppercase tracking-[0.15em] mb-2" style={{ color: '#8A939F' }}>{t('topbar.liveData')}</p>
        <div className="flex flex-col gap-0.5">
          {LAYER_DEFS.map(layer => {
            const on = activeLayers.includes(layer.id)
            return (
              <button key={layer.id} onClick={() => toggleLayer(layer.id)}
                className="flex items-center gap-2.5 px-2.5 py-1.5 w-full transition-colors"
                style={{ borderRadius: 6, background: on ? '#151920' : 'transparent' }}
              >
                <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: layer.color, opacity: on ? 1 : 0.35 }} />
                <span className="font-syne text-[11px] flex-1 text-left" style={{ color: on ? '#EDEFF2' : '#A3ABB6' }}>{t(`topbar.layers.${layer.id}`)}</span>
                {layer.id === 'metro' && disruptions.length > 0 ? (
                  <span className="font-mono text-[11px] px-1.5 py-0.5 rounded-full flex-shrink-0"
                    style={{ background: '#FF5D6320', color: '#FF5D63', border: '1px solid #FF5D6340' }}>
                    {disruptions.length}
                  </span>
                ) : (
                  <span className="font-mono text-[11px]" style={{ color: on ? '#F3B95F' : 'transparent' }}>on</span>
                )}
              </button>
            )
          })}
        </div>
      </section>

      <section className="px-3 py-2.5">
        <button onClick={toggleBeaches}
          className="flex items-center gap-2.5 px-2.5 py-1.5 w-full transition-colors"
          style={{ borderRadius: 6, background: showBeaches ? '#151920' : 'transparent' }}
        >
          <Icons.beach size={12} style={{ color: showBeaches ? '#4C9BFF' : '#8A939F', flexShrink: 0 }} />
          <span className="font-syne text-[11px] flex-1 text-left" style={{ color: showBeaches ? '#EDEFF2' : '#A3ABB6' }}>{t('topbar.beaches')}</span>
          <span className="font-mono text-[11px]" style={{ color: showBeaches ? '#F3B95F' : 'transparent' }}>on</span>
        </button>
      </section>
    </motion.div>
  )
}

export default function MapControls() {
  const { t } = useTranslation()
  const { flyTo, togglePitch, toggleBuildings, pitch, showBuildings3D, mapTheme, mapInstance } = useMapStore()
  const { activeLayers } = useMapStore()
  const { showBeaches }  = useLeisureStore()
  const chatOpen = useChatStore(s => s.isOpen)
  const hasAnimatedIn = useRef(false)
  const containerRef  = useRef(null)

  const [layersOpen, setLayersOpen] = useState(false)

  const is3D             = pitch > 10
  const canToggleBuildings = mapTheme !== 'minimal'
  const hasLayersOn = showBeaches || activeLayers.filter(l => l !== 'events').length > 0

  useEffect(() => {
    if (!layersOpen) return
    const handler = e => {
      if (containerRef.current && !containerRef.current.contains(e.target) && e.target.tagName === 'CANVAS') {
        setLayersOpen(false)
      }
    }
    window.addEventListener('mousedown', handler)
    return () => window.removeEventListener('mousedown', handler)
  }, [layersOpen])

  function geolocate() {
    const store = useMapStore.getState()
    if (!navigator.geolocation) { store.setLocationStatus('unsupported'); return }
    navigator.geolocation.getCurrentPosition(
      (raw) => {
        const pos = toPosition(raw)
        if (!isInBarcelona(pos)) { useMapStore.getState().setLocationStatus('outside'); return }
        useMapStore.getState().setLocationStatus('granted')
        useMapStore.getState().setUserLocation(pos)
        mapInstance?.getSource('user-location-src')?.setData({
          type: 'FeatureCollection',
          features: [{ type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: [pos.lng, pos.lat] } }],
        })
        mapInstance?.flyTo({ center: [pos.lng, pos.lat], zoom: 16, duration: 1400 })
      },
      (err) => useMapStore.getState().setLocationStatus(locationStatusFromError(err)),
      GEO_OPTIONS,
    )
  }

  const introDelay = hasAnimatedIn.current ? 0 : 4.1

  return (
    <motion.div
      ref={containerRef}
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: chatOpen ? 0 : 1, x: 0, pointerEvents: chatOpen ? 'none' : 'auto' }}
      transition={chatOpen
        ? { duration: 0.15, ease: 'easeIn' }
        : { delay: hasAnimatedIn.current ? 0.18 : introDelay, duration: 0.28, ease: [0.25, 0.46, 0.45, 0.94] }
      }
      onAnimationComplete={() => { hasAnimatedIn.current = true }}
      className="absolute right-3 bottom-8 md:right-4 select-none flex flex-col items-end gap-2"
    >
      {/* LayersPanel — absolute, positioned relative to motion.div (bottom-0 right-full) */}
      <AnimatePresence>
        {layersOpen && <LayersPanel onClose={() => setLayersOpen(false)} />}
      </AnimatePresence>

      {/* Layers button */}
      <button
        type="button"
        onClick={() => setLayersOpen(v => !v)}
        title={t('topbar.layersTitle')}
        aria-label={t('topbar.layersTitle')}
        aria-expanded={layersOpen}
        className="relative w-11 h-11 flex items-center justify-center transition-colors panel-glass"
        style={{ color: layersOpen ? 'var(--sodium)' : 'var(--ink-2)' }}
      >
        <Icons.layers size={17} />
        {hasLayersOn && (
          <span className="absolute top-2 right-2 w-1.5 h-1.5 rounded-full" style={{ background: 'var(--sodium)' }} />
        )}
      </button>

      {/* Camera controls */}
      <div className="panel-glass flex flex-col overflow-hidden w-11">
        {[
          { key: 'pitch', onClick: togglePitch, label: is3D ? '2D' : '3D', active: is3D,
            content: <span className="text-[12px] font-semibold">{is3D ? '2D' : '3D'}</span> },
          ...(canToggleBuildings ? [{ key: 'buildings', onClick: toggleBuildings, active: showBuildings3D,
            label: showBuildings3D ? 'Hide 3D buildings' : 'Show 3D buildings',
            content: <Icons.building size={17} /> }] : []),
          { key: 'home', onClick: () => flyTo(BCN_CENTER), label: 'Barcelona', active: false,
            content: <Icons.home size={17} /> },
          { key: 'me', onClick: geolocate, label: t('search.myLocation'), active: false,
            content: <GeoIcon /> },
        ].map((b, i) => (
          <button
            key={b.key}
            type="button"
            onClick={b.onClick}
            title={b.label}
            aria-label={b.label}
            aria-pressed={b.key === 'pitch' || b.key === 'buildings' ? !!b.active : undefined}
            className="w-11 h-11 flex items-center justify-center transition-colors duration-150"
            style={{
              color: b.active ? 'var(--sodium)' : 'var(--ink-2)',
              borderTop: i ? '1px solid var(--line)' : 'none',
            }}
            onMouseEnter={e => { e.currentTarget.style.background = 'var(--night-3)' }}
            onMouseLeave={e => { e.currentTarget.style.background = 'transparent' }}
          >
            {b.content}
          </button>
        ))}
      </div>
    </motion.div>
  )
}
