import React from 'react'
import i18n, { shortDate } from '../../../i18n'
import { Icons } from '../icons'
import { useNearbyStore, NEARBY_CATEGORIES } from '../../../store/nearbyStore'
import { useDrawerStore } from '../../../store/drawerStore'
import { useMapStore } from '../../../store/mapStore'
import { useChatStore } from '../../../store/chatStore'
import { useNearbyPois } from '../../../hooks/useNearbyPois'

function formatDistance(m) {
  if (m == null) return ''
  if (m < 1000) return `${m} m`
  return `${(m / 1000).toFixed(1)} km`
}

function CategoryRail() {
  const { activeCategory, setCategory } = useNearbyStore()

  return (
    <div className="px-3 py-2.5" style={{ borderBottom: '1px solid #262C36' }}>
      <div className="flex gap-1.5 overflow-x-auto scrollbar-hide pb-1 -mb-1">
        {NEARBY_CATEGORIES.map(cat => {
          const Icon   = cat.icon
          const active = activeCategory === cat.id
          return (
            <button
              key={cat.id}
              onClick={() => setCategory(cat.id)}
              className="flex-shrink-0 flex items-center gap-1.5 px-2.5 py-1.5 whitespace-nowrap transition-all duration-150"
              style={{
                fontFamily: 'var(--font-ui)',
                fontSize: 11,
                fontWeight: active ? 600 : 400,
                borderRadius: 6,
                border: `1px solid ${active ? '#F3B95F' : '#262C36'}`,
                background: active ? '#F3B95F' : '#151920',
                color: active ? '#1A1204' : '#A3ABB6',
              }}
            >
              <span style={{ color: active ? '#1A1204' : '#8A939F' }}><Icon size={12} /></span>
              <span>{cat.label}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

const EVT_COLORS = {
  musica: '#FF9F43', esport: '#4CC38A', cultura: '#8B6AD4',
  gastronomia: '#F3B95F', familia: '#4C9BFF', altres: '#5D6672',
}

function formatEvtDate(start) {
  if (!start) return null
  const d = new Date(start + 'T00:00:00')
  const today = new Date(); today.setHours(0, 0, 0, 0)
  const tomorrow = new Date(today); tomorrow.setDate(tomorrow.getDate() + 1)
  if (d.getTime() === today.getTime()) return i18n.t('live.today')
  if (d.getTime() === tomorrow.getTime()) return i18n.t('live.tomorrow')
  return shortDate(d)
}

function EventRow({ evt, onSelect, isHovered, onHover }) {
  const color = EVT_COLORS[evt.category] ?? '#5D6672'
  return (
    <li
      onClick={() => onSelect(evt)}
      onMouseEnter={() => onHover(evt.id)}
      onMouseLeave={() => onHover(null)}
      className="flex cursor-pointer transition-colors"
      style={{ borderBottom: '1px solid #171B22', background: isHovered ? '#151920' : 'transparent' }}
    >
      <div className="w-[3px] flex-shrink-0 self-stretch transition-colors" style={{ background: isHovered ? color : 'transparent' }} />
      <div className="flex items-start gap-3 px-3.5 py-3 flex-1 min-w-0">
        <div className="w-7 h-7 rounded-md flex items-center justify-center flex-shrink-0 font-mono text-[10px] font-bold"
          style={{ background: color + '18', color, border: `1px solid ${color}33` }}>
          {(evt.category ?? 'ev').slice(0, 2).toUpperCase()}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-2">
            <p className="font-syne text-[13px] font-medium leading-tight truncate" style={{ color: '#EDEFF2' }}>{evt.name}</p>
            {evt.distance_m != null && (
              <span className="font-mono text-[11px] flex-shrink-0" style={{ color: '#8A939F' }}>{formatDistance(evt.distance_m)}</span>
            )}
          </div>
          <div className="flex items-center gap-2 mt-0.5">
            {evt.place && <p className="font-mono text-[11px] truncate" style={{ color: '#8A939F' }}>{evt.place}</p>}
            {evt.date_start && (
              <span className="font-mono text-[11px] px-1.5 py-0.5 rounded flex-shrink-0"
                style={{ background: color + '18', color }}>
                {formatEvtDate(evt.date_start)}
              </span>
            )}
          </div>
        </div>
      </div>
    </li>
  )
}

function PoiRow({ poi, categoryIcon, onSelect, onHover, isHovered }) {
  const Icon = categoryIcon

  return (
    <li
      onClick={() => onSelect(poi)}
      onMouseEnter={() => onHover(poi.id)}
      onMouseLeave={() => onHover(null)}
      className="flex cursor-pointer transition-colors"
      style={{
        borderBottom: '1px solid #171B22',
        background: isHovered ? '#151920' : 'transparent',
      }}
    >
      {/* Accent bar */}
      <div className="w-[3px] flex-shrink-0 self-stretch" style={{ background: isHovered ? '#F3B95F' : 'transparent', transition: 'background 0.15s' }} />

      <div className="flex items-start gap-3 px-3.5 py-3 flex-1 min-w-0">
        <div
          className="w-7 h-7 rounded-md flex items-center justify-center flex-shrink-0"
          style={{ background: '#262C36', color: '#A3ABB6' }}
        >
          <Icon size={13} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-2">
            <p className="font-syne text-[13px] font-medium leading-tight truncate" style={{ color: '#EDEFF2' }}>
              {poi.name}
            </p>
            {poi.distance_m != null && (
              <span className="font-mono text-[11px] flex-shrink-0 tabular-nums" style={{ color: '#8A939F' }}>
                {formatDistance(poi.distance_m)}
              </span>
            )}
          </div>
          {poi.address && (
            <p className="font-mono text-[11px] truncate mt-0.5" style={{ color: '#8A939F' }}>{poi.address}</p>
          )}
          {poi.cuisine && (
            <p className="font-mono text-[11px] mt-0.5 capitalize" style={{ color: '#8A939F' }}>
              {poi.cuisine.replace(/_/g, ' · ')}
            </p>
          )}
        </div>
      </div>
    </li>
  )
}

export default function NearbyView() {
  useNearbyPois()
  const { activeCategory, pois, isLoading, hoveredId, setHovered } = useNearbyStore()
  const openPlace          = useDrawerStore(s => s.openPlace)
  const flyTo              = useMapStore(s => s.flyTo)
  const openChatWithPrompt = useChatStore(s => s.openChatWithPrompt)

  const activeMeta = NEARBY_CATEGORIES.find(c => c.id === activeCategory)
  const isEventsMode = activeCategory === 'events'

  const handleSelect = (item) => {
    flyTo({ lat: item.lat, lng: item.lng, zoom: 16 })
    if (isEventsMode) return  // just fly — events have no PlaceView
    openPlace({
      kind:     'poi',
      id:       item.id,
      name:     item.name,
      lat:      item.lat,
      lng:      item.lng,
      address:  item.address,
      meta:     item,
      category: activeMeta,
    })
  }

  return (
    <>
      <CategoryRail />

      <div className="flex-1 overflow-y-auto min-h-0">
        {!activeCategory && (
          <div className="px-6 py-12 flex flex-col items-center text-center gap-2">
            <div className="w-9 h-9 rounded-lg flex items-center justify-center" style={{ background: '#151920', color: '#8A939F' }}>
              <Icons.search size={15} />
            </div>
            <p className="font-syne text-[13px] leading-snug max-w-[200px]" style={{ color: '#A3ABB6' }}>
              {i18n.t('live.nearbyEmpty')}
            </p>
            <p className="font-mono text-[11px]" style={{ color: '#8A939F' }}>
              {i18n.t('live.nearbyCount', { count: NEARBY_CATEGORIES.length })}
            </p>
          </div>
        )}

        {activeCategory && isLoading && (
          <ul>
            {Array.from({ length: 6 }).map((_, i) => (
              <li key={i} className="flex" style={{ borderBottom: '1px solid #171B22' }}>
                <div className="w-[3px] flex-shrink-0" />
                <div className="flex items-center gap-3 px-3.5 py-3 flex-1">
                  <div className="w-7 h-7 rounded-md flex-shrink-0 animate-pulse" style={{ background: '#262C36' }} />
                  <div className="flex-1 flex flex-col gap-2">
                    <div className="h-3 rounded animate-pulse" style={{ background: '#262C36', width: `${55 + (i % 3) * 15}%` }} />
                    <div className="h-2.5 rounded animate-pulse" style={{ background: '#151920', width: `${35 + (i % 4) * 12}%` }} />
                  </div>
                  <div className="w-8 h-2.5 rounded animate-pulse flex-shrink-0" style={{ background: '#151920' }} />
                </div>
              </li>
            ))}
          </ul>
        )}

        {activeCategory && !isLoading && pois.length === 0 && (
          <div className="px-6 py-12 flex flex-col items-center text-center gap-2">
            <div className="w-9 h-9 rounded-lg flex items-center justify-center" style={{ background: '#151920', color: '#8A939F' }}>
              <Icons.info size={15} />
            </div>
            <p className="font-syne text-[13px]" style={{ color: '#A3ABB6' }}>Sense resultats a prop</p>
            <p className="font-mono text-[11px]" style={{ color: '#8A939F' }}>Prova amb una altra categoria</p>
          </div>
        )}

        {activeCategory && !isLoading && pois.length > 0 && (
          <>
            <ul>
              {pois.map(item => isEventsMode
                ? <EventRow key={item.id} evt={item} onSelect={handleSelect} onHover={setHovered} isHovered={hoveredId === item.id} />
                : <PoiRow   key={item.id} poi={item} categoryIcon={activeMeta?.icon ?? Icons.pin} onSelect={handleSelect} onHover={setHovered} isHovered={hoveredId === item.id} />
              )}
            </ul>
            <div className="px-4 py-3" style={{ borderTop: '1px solid #262C36' }}>
              <button
                onClick={() => openChatWithPrompt(
                  `¿Cuál de estas ${activeMeta?.label.toLowerCase() ?? 'lugares'} me recomiendas? Tengo ${pois.length} opciones cerca.`
                )}
                className="w-full flex items-center justify-center gap-2 px-3 py-2.5 transition-colors"
                style={{
                  fontFamily: 'var(--font-ui)',
                  fontSize: 12,
                  fontWeight: 500,
                  borderRadius: 6,
                  border: '1px solid #262C36',
                  background: '#151920',
                  color: '#A3ABB6',
                }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = '#F3B95F'; e.currentTarget.style.color = '#F3B95F' }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = '#262C36'; e.currentTarget.style.color = '#A3ABB6' }}
              >
                <svg width="13" height="13" viewBox="0 0 16 16" fill="none">
                  <path d="M8 1.5C4.41 1.5 1.5 4.02 1.5 7.12c0 1.64.73 3.11 1.9 4.14L3 14.5l3.88-1.94c.35.07.72.1 1.12.1 3.59 0 6.5-2.52 6.5-5.54S11.59 1.5 8 1.5Z"
                    stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" fill="none"/>
                  <circle cx="5.5" cy="7.5" r="0.8" fill="currentColor"/>
                  <circle cx="8" cy="7.5" r="0.8" fill="currentColor"/>
                  <circle cx="10.5" cy="7.5" r="0.8" fill="currentColor"/>
                </svg>
                Preguntar al asistente
              </button>
            </div>
          </>
        )}
      </div>
    </>
  )
}
