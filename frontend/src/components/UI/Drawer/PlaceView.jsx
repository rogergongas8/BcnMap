import React, { useCallback, useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Icons, POI_CATEGORY_COLORS } from '../icons'
import { useDrawerStore } from '../../../store/drawerStore'
import { useMapStore } from '../../../store/mapStore'
import { useRouteStore } from '../../../store/routeStore'
import { fetchPlaceEnrich, fetchRoutePlan, addFavorite } from '../../../services/api'
import { sharePlaceUrl } from '../../../hooks/useDeepLink'
import { useAuthStore } from '../../../store/authStore'
import { useTranslation } from 'react-i18next'

/* ── Skeleton ───────────────────────────────────────────────────────────── */

function Sk({ w = 'w-full', h = 'h-3', rounded = 'rounded' }) {
  return <div className={`${w} ${h} ${rounded} animate-pulse`} style={{ background: '#262C36' }} />
}

function PlaceSkeleton() {
  return (
    <div className="px-4 pt-3 pb-4 flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <Sk w="w-16" h="h-4" />
        <Sk w="w-12" h="h-5" rounded="rounded-full" />
      </div>
      <Sk w="w-full" h="h-3" />
      <Sk w="w-4/5" h="h-3" />
      <Sk w="w-3/5" h="h-3" />
    </div>
  )
}

/* ── Constants ─────────────────────────────────────────────────────────── */

const C = {
  orange: '#F3B95F',
  blue:   '#4C9BFF',
  green:  '#4CC38A',
  amber:  '#FF9F43',
  red:    '#FF5D63',
}

const FLAG_LABEL = { green: 'Bandera verda', yellow: 'Bandera groga', red: 'Bandera vermella' }
const FLAG_COLOR = { green: C.green, yellow: C.amber, red: C.red }
const OCC_LABEL  = { low: 'Poca afluència', medium: 'Afluència moderada', high: 'Molta afluència' }
const OCC_COLOR  = { low: C.green, medium: C.amber, high: C.red }

const CATEGORY_ICONS = {
  restaurant: Icons.restaurant, cafe: Icons.cafe, bar: Icons.bar,
  bakery: Icons.bakery, supermarket: Icons.supermarket, pharmacy: Icons.pharmacy,
  hospital: Icons.hospital, bank: Icons.bank, museum: Icons.museum,
  attraction: Icons.attraction, monument: Icons.monument, hotel: Icons.hotel,
}

/* ── Format helpers ─────────────────────────────────────────────────────── */

function fmtDur(s) {
  if (s == null || s <= 0) return '—'
  const m = Math.round(s / 60)
  if (m < 60) return `${m} min`
  return `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, '0')}min`
}

function fmtKm(m) {
  if (m == null || m <= 0) return null
  return m < 1000 ? `${Math.round(m)} m` : `${(m / 1000).toFixed(1)} km`
}

/* ── Small helpers ──────────────────────────────────────────────────────── */

function DataRow({ label, value, color, pct }) {
  return (
    <div>
      <div className="flex items-baseline justify-between mb-1">
        <span className="font-mono text-[11px] uppercase tracking-[0.12em]" style={{ color: '#8A939F' }}>{label}</span>
        <span className="font-mono text-[11px] font-medium" style={{ color: color ?? '#EDEFF2' }}>{value}</span>
      </div>
      {pct != null && (
        <div className="h-[2px] w-full rounded-full" style={{ background: '#262C36' }}>
          <div className="h-full rounded-full transition-all duration-700"
            style={{ width: `${Math.min(100, Math.max(0, pct))}%`, background: color ?? '#A3ABB6' }} />
        </div>
      )}
    </div>
  )
}

function MetaRow({ icon: Icon, children, href }) {
  if (!children) return null
  const content = (
    <div className="flex items-start gap-2.5 py-1.5">
      <span className="flex-shrink-0 mt-0.5" style={{ color: '#8A939F' }}><Icon size={13} /></span>
      <span className="font-mono text-[11px] leading-snug min-w-0 break-words" style={{ color: '#A3ABB6' }}>{children}</span>
    </div>
  )
  if (href) return <a href={href} target="_blank" rel="noreferrer" className="block hover:opacity-80 transition-opacity">{content}</a>
  return content
}

function StarRating({ rating }) {
  if (rating == null) return null
  const full  = Math.floor(rating)
  const half  = rating - full >= 0.25 && rating - full < 0.75
  const empty = 5 - full - (half ? 1 : 0)
  return (
    <div className="flex items-center gap-1.5">
      <div className="flex items-center gap-0.5">
        {Array.from({ length: full  }).map((_, i) => <StarFull  key={`f${i}`} />)}
        {half && <StarHalf />}
        {Array.from({ length: empty }).map((_, i) => <StarEmpty key={`e${i}`} />)}
      </div>
      <span className="font-mono text-[12px] font-semibold tabular-nums" style={{ color: '#EDEFF2' }}>{rating.toFixed(1)}</span>
    </div>
  )
}

const StarFull  = () => <svg width="11" height="11" viewBox="0 0 12 12" fill="#FF9F43"><path d="M6 1l1.4 2.8 3.1.45-2.25 2.2.53 3.1L6 8.1 3.22 9.55l.53-3.1L1.5 4.25l3.1-.45z"/></svg>
const StarHalf  = () => <svg width="11" height="11" viewBox="0 0 12 12"><path d="M6 1l1.4 2.8 3.1.45-2.25 2.2.53 3.1L6 8.1V1z" fill="#FF9F43"/><path d="M6 1L4.6 3.8l-3.1.45 2.25 2.2-.53 3.1L6 8.1V1z" fill="#151920"/></svg>
const StarEmpty = () => <svg width="11" height="11" viewBox="0 0 12 12" fill="#262C36"><path d="M6 1l1.4 2.8 3.1.45-2.25 2.2.53 3.1L6 8.1 3.22 9.55l.53-3.1L1.5 4.25l3.1-.45z"/></svg>

/* ── Photo / Hero ───────────────────────────────────────────────────────── */

function PlaceHero({ photos, category }) {
  const [idx,      setIdx]      = useState(0)
  const [loaded,   setLoaded]   = useState(false)
  const [imgError, setImgError] = useState(false)

  const showPhoto = photos?.length > 0 && !imgError
  const catId     = category?.id ?? 'attraction'
  const accent    = POI_CATEGORY_COLORS[catId] ?? '#8b5cf6'
  const CatIcon   = CATEGORY_ICONS[catId] ?? Icons.pin

  if (!showPhoto) {
    return (
      <div className="relative w-full h-[120px] flex-shrink-0 flex items-center justify-center overflow-hidden"
        style={{ background: `linear-gradient(135deg, ${accent}18 0%, ${accent}06 100%)`, borderBottom: '1px solid #262C36' }}>
        <div className="w-14 h-14 rounded-xl flex items-center justify-center"
          style={{ background: `${accent}14`, boxShadow: `0 0 32px ${accent}28` }}>
          <span style={{ color: accent, opacity: 0.85 }}><CatIcon size={28} /></span>
        </div>
      </div>
    )
  }

  return (
    <div className="relative w-full h-[150px] overflow-hidden flex-shrink-0" style={{ borderBottom: '1px solid #262C36' }}>
      <AnimatePresence mode="wait">
        <motion.img
          key={photos[idx]}
          src={photos[idx]}
          alt=""
          initial={{ opacity: 0, scale: 1.04 }}
          animate={{ opacity: loaded ? 1 : 0, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.32 }}
          onLoad={() => setLoaded(true)}
          onError={() => setImgError(true)}
          className="w-full h-full object-cover"
        />
      </AnimatePresence>
      <div className="absolute inset-0 bg-gradient-to-t from-[#0E1116]/80 via-transparent to-transparent pointer-events-none" />
      {photos.length > 1 && (
        <div className="absolute bottom-2 left-0 right-0 flex justify-center gap-1.5">
          {photos.map((_, i) => (
            <button key={i} onClick={() => { setIdx(i); setLoaded(false) }}
              className="w-1.5 h-1.5 rounded-full transition-all"
              style={{ background: i === idx ? '#fff' : 'rgba(255,255,255,0.3)', transform: i === idx ? 'scale(1.3)' : 'scale(1)' }}
            />
          ))}
        </div>
      )}
    </div>
  )
}

/* ── Enrichment hook ────────────────────────────────────────────────────── */

function usePlaceEnrich(place) {
  const [data, setData]       = useState(null)
  const [loading, setLoading] = useState(false)
  useEffect(() => {
    if (place?.kind !== 'poi') { setData(null); return }
    let cancelled = false
    setData(null)
    setLoading(true)
    fetchPlaceEnrich(place.name, place.lat, place.lng, place.category?.id ?? '')
      .then(res => { if (!cancelled) setData(res?.data ?? null) })
      .catch(() => { if (!cancelled) setData(null) })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [place?.id])
  return { data, loading }
}

/* ── Route plan hook (pre-fetched eagerly so "Com arribar-hi" is instant) ── */

function useRoutePlan(place, userLocation) {
  const [plan,    setPlan]    = useState(null)
  const [loading, setLoading] = useState(false)
  const [error,   setError]   = useState(false)

  const doFetch = useCallback(() => {
    if (place?.kind !== 'poi' || !userLocation) return
    let cancelled = false
    setLoading(true)
    setError(false)
    setPlan(null)
    fetchRoutePlan(userLocation.lat, userLocation.lng, place.lat, place.lng)
      .then(r  => { if (!cancelled) setPlan(r) })
      .catch(() => { if (!cancelled) setError(true) })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [place?.id, userLocation?.lat, userLocation?.lng])

  useEffect(() => doFetch(), [doFetch])

  return { plan, loading, error, refetch: doFetch }
}

/* ── Tabs ───────────────────────────────────────────────────────────────── */

const TABS = [
  { id: 'info',      label: 'Info' },
  { id: 'horaris',   label: 'Horaris' },
  { id: 'ruta',      label: 'Com arribar-hi' },
]

function TabBar({ active, onChange }) {
  return (
    <div className="flex flex-shrink-0" style={{ borderBottom: '1px solid #262C36' }}>
      {TABS.map(tab => (
        <button
          key={tab.id}
          onClick={() => onChange(tab.id)}
          className="flex-1 py-2.5 font-mono text-[11px] uppercase tracking-[0.1em] transition-colors relative"
          style={{ color: active === tab.id ? '#EDEFF2' : '#8A939F' }}
        >
          {tab.label}
          {active === tab.id && (
            <motion.div
              layoutId="tab-underline"
              className="absolute bottom-0 left-3 right-3 h-[2px] rounded-full"
              style={{ background: '#F3B95F' }}
              transition={{ type: 'spring', stiffness: 400, damping: 38 }}
            />
          )}
        </button>
      ))}
    </div>
  )
}

/* ── Tab: Info ──────────────────────────────────────────────────────────── */

function InfoTab({ place, enrich, enrichLoading }) {
  const m = place.meta ?? {}
  const website      = enrich?.website ?? m.website
  const phone        = enrich?.phone   ?? m.phone
  const cuisine      = m.cuisine
  const cleanWebsite = website ? website.replace(/^https?:\/\//, '').replace(/\/$/, '') : null

  return (
    <div className="flex-1 overflow-y-auto min-h-0">

      {/* Rating + status */}
      {enrichLoading ? (
        <PlaceSkeleton />
      ) : enrich && (enrich.rating != null || enrich.is_open_now != null || enrich.price) ? (
        <motion.div
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          className="px-4 pt-3 pb-2 flex items-center gap-3 flex-wrap"
          style={{ borderBottom: '1px solid #171B22' }}
        >
          {enrich.rating != null && <StarRating rating={enrich.rating} />}
          {enrich.price && (
            <span className="font-mono text-[11px]" style={{ color: '#8A939F' }}>{enrich.price}</span>
          )}
          {enrich.is_open_now != null && (
            <span className="font-mono text-[11px] uppercase tracking-[0.08em] px-2 py-0.5 rounded"
              style={{
                color:      enrich.is_open_now ? C.green : C.red,
                background: enrich.is_open_now ? `${C.green}18` : `${C.red}18`,
                border:     `1px solid ${enrich.is_open_now ? C.green : C.red}44`,
              }}>
              {enrich.is_open_now ? 'Obert ara' : 'Tancat'}
            </span>
          )}
        </motion.div>
      ) : null}

      {/* Description */}
      {enrich?.description && !enrichLoading && (
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="px-4 py-3 font-mono text-[11px] leading-relaxed"
          style={{ color: '#A3ABB6', borderBottom: '1px solid #171B22' }}
        >
          {enrich.description}
        </motion.p>
      )}

      {/* Meta info */}
      <div className="px-4 py-2">
        {cuisine && (
          <MetaRow icon={Icons.restaurant}>
            <span className="capitalize">{cuisine.replace(/_/g, ' · ')}</span>
          </MetaRow>
        )}
        {phone && <MetaRow icon={Icons.phone} href={`tel:${phone}`}>{phone}</MetaRow>}
        {cleanWebsite && (
          <MetaRow icon={Icons.globe} href={website}>
            <span className="flex items-center gap-1">
              {cleanWebsite}
              <Icons.external size={9} />
            </span>
          </MetaRow>
        )}
        {m.distance_m != null && (
          <MetaRow icon={Icons.crosshair}>
            {m.distance_m < 1000 ? `${m.distance_m} m` : `${(m.distance_m / 1000).toFixed(1)} km`}
          </MetaRow>
        )}
        {m.wheelchair === 'yes' && (
          <MetaRow icon={Icons.check}><span style={{ color: C.green }}>Accessible</span></MetaRow>
        )}
      </div>

      {enrich?.wiki_url && (
        <div className="px-4 pb-3" style={{ borderTop: '1px solid #171B22' }}>
          <a href={enrich.wiki_url} target="_blank" rel="noreferrer"
            className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.1em] transition-colors"
            style={{ color: '#8A939F' }}
            onMouseEnter={e => { e.currentTarget.style.color = '#A3ABB6' }}
            onMouseLeave={e => { e.currentTarget.style.color = '#8A939F' }}>
            <Icons.external size={9} />
            Veure a Wikipedia
          </a>
        </div>
      )}
    </div>
  )
}

/* ── Tab: Horaris ───────────────────────────────────────────────────────── */

function HorarisTab({ place, enrich, enrichLoading }) {
  const hours = enrich?.hours ?? place.meta?.opening_hours

  if (enrichLoading) {
    return (
      <div className="flex-1 px-4 pt-3 flex flex-col gap-3">
        {['w-full', 'w-4/5', 'w-3/5', 'w-full', 'w-2/3'].map((w, i) => <Sk key={i} w={w} h="h-3" />)}
      </div>
    )
  }

  if (!hours) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center gap-2 px-6 text-center">
        <div className="w-9 h-9 rounded-lg flex items-center justify-center" style={{ background: '#151920', color: '#8A939F' }}>
          <Icons.clock size={16} />
        </div>
        <p className="font-syne text-[13px]" style={{ color: '#A3ABB6' }}>Horari no disponible</p>
        <p className="font-mono text-[11px]" style={{ color: '#8A939F' }}>No tenim dades d'horari per a aquest lloc</p>
      </div>
    )
  }

  const { t, i18n } = useTranslation()
  const lang = i18n.language || 'es'

  const dayMap = {
    'Mo': lang === 'ca' ? 'Dl' : (lang === 'en' ? 'Mo' : 'Lu'),
    'Tu': lang === 'ca' ? 'Dt' : (lang === 'en' ? 'Tu' : 'Ma'),
    'We': lang === 'ca' ? 'Dc' : (lang === 'en' ? 'We' : 'Mi'),
    'Th': lang === 'ca' ? 'Dj' : (lang === 'en' ? 'Th' : 'Ju'),
    'Fr': lang === 'ca' ? 'Dv' : (lang === 'en' ? 'Fr' : 'Vi'),
    'Sa': lang === 'ca' ? 'Ds' : (lang === 'en' ? 'Sa' : 'Sá'),
    'Su': lang === 'ca' ? 'Dg' : (lang === 'en' ? 'Su' : 'Do'),
    'PH': lang === 'ca' ? 'Festius' : (lang === 'en' ? 'PH' : 'Festivos'),
    'off': lang === 'ca' ? 'tancat' : (lang === 'en' ? 'off' : 'cerrado'),
  }

  // Replace English abbreviations with localized ones
  const localizedHours = typeof hours === 'string'
    ? hours.replace(/\b(Mo|Tu|We|Th|Fr|Sa|Su|PH|off)\b/g, match => dayMap[match])
    : hours

  // Parse "Mo-Fr 09:00-20:00; Sa 09:00-14:00" style or plain text
  const lines = typeof localizedHours === 'string'
    ? localizedHours.split(';').map(s => s.trim()).filter(Boolean)
    : []

  return (
    <div className="flex-1 overflow-y-auto min-h-0">
      <div className="px-4 pt-3 pb-4">
        <p className="font-mono text-[11px] uppercase tracking-[0.14em] mb-3" style={{ color: '#8A939F' }}>Horari d'obertura</p>

        {enrich?.is_open_now != null && (
          <div className="mb-3 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full flex-shrink-0"
              style={{ background: enrich.is_open_now ? C.green : C.red,
                       boxShadow: `0 0 6px ${enrich.is_open_now ? C.green : C.red}` }} />
            <span className="font-syne text-[13px] font-medium"
              style={{ color: enrich.is_open_now ? C.green : C.red }}>
              {enrich.is_open_now ? 'Obert ara' : 'Tancat ara'}
            </span>
          </div>
        )}

        {lines.length > 0 ? (
          <div className="flex flex-col" style={{ borderRadius: 6, border: '1px solid #262C36', overflow: 'hidden' }}>
            {lines.map((line, i) => (
              <div key={i} className="px-3 py-2 font-mono text-[11px]"
                style={{ color: '#A3ABB6', borderBottom: i < lines.length - 1 ? '1px solid #171B22' : 'none' }}>
                {line}
              </div>
            ))}
          </div>
        ) : (
          <p className="font-mono text-[11px] leading-relaxed" style={{ color: '#A3ABB6' }}>{hours}</p>
        )}
      </div>
    </div>
  )
}

/* ── Tab: Com arribar-hi ────────────────────────────────────────────────── */

const ROUTE_MODES = [
  { id: 'foot',   label: 'A peu',  color: '#a78bfa', icon: Icons.walking },
  { id: 'bicing', label: 'Bicing', color: '#4CC38A', icon: Icons.bike },
  { id: 'metro',  label: 'Metro',  color: '#ff6b35', icon: Icons.metro },
  { id: 'bus',    label: 'Bus',    color: '#00b4ff', icon: Icons.bus },
  { id: 'car',    label: 'Cotxe',  color: '#FF9F43', icon: Icons.car },
]

function modeSubtitle(modeId, route) {
  if (!route) return null
  if (modeId === 'metro' || modeId === 'bus') return route.lines_label ?? null
  return null
}

function modeAlternatives(modeId, route) {
  if (modeId !== 'metro' && modeId !== 'bus') return []
  return route?.alternatives ?? []
}

function RutaTab({ place, onRoute, plan, planLoading, planError, onRefetch }) {
  const userLocation = useMapStore(s => s.userLocation)
  const setRoute     = useRouteStore(s => s.setRoute)
  const flyTo        = useMapStore(s => s.flyTo)

  const [selectedMode, setSelectedMode] = useState('foot')
  const [selectedAlt,  setSelectedAlt]  = useState(0)
  const prevPlanRef = useRef(null)

  // When plan freshly arrives: set recommended mode, preview on map, fly to midpoint
  useEffect(() => {
    if (!plan || plan === prevPlanRef.current) return
    prevPlanRef.current = plan
    const recommended = plan.recommended ?? 'foot'
    setSelectedMode(recommended)
    setSelectedAlt(0)
    const recommendedRoute = plan.options?.[recommended]
    if (recommendedRoute?.segments) setRoute(recommendedRoute)
    if (userLocation) {
      flyTo({ lat: (userLocation.lat + place.lat) / 2, lng: (userLocation.lng + place.lng) / 2, zoom: 14 })
    }
  }, [plan])

  // Preview route on map whenever selected mode/alt changes
  useEffect(() => {
    if (!plan?.options) return
    const route = plan.options[selectedMode]
    if (!route?.segments) return
    const alts = route.alternatives ?? []
    const preview = alts.length > 1 && selectedAlt > 0 && alts[selectedAlt]
      ? { ...route, ...alts[selectedAlt] }
      : route
    setRoute(preview)
  }, [selectedMode, selectedAlt, plan])

  // Cleanup route preview when tab unmounts
  useEffect(() => () => setRoute(null), [])

  // No location
  if (!userLocation) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center gap-3 px-6 text-center">
        <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: '#151920', color: '#5D6672' }}>
          <Icons.myLocation size={18} />
        </div>
        <p className="font-syne text-[13px]" style={{ color: '#A3ABB6' }}>Activa la ubicació</p>
        <p className="font-mono text-[11px]" style={{ color: '#5D6672' }}>Necessitem la teva posició per calcular rutes</p>
      </div>
    )
  }

  // Loading
  if (planLoading) {
    return (
      <div className="flex-1 flex flex-col gap-2.5 px-4 pt-4">
        {ROUTE_MODES.map((_, i) => (
          <div key={i} className="h-14 rounded-lg animate-pulse" style={{ background: '#12161C' }} />
        ))}
      </div>
    )
  }

  // Error
  if (planError || (!planLoading && !plan)) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center gap-3 px-6 text-center">
        <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: '#151920', color: '#5D6672' }}>
          <Icons.alert size={18} />
        </div>
        <p className="font-syne text-[13px]" style={{ color: '#A3ABB6' }}>No s'ha pogut calcular</p>
        <button onClick={onRefetch} className="font-mono text-[11px] uppercase tracking-wide px-3 py-1.5 rounded"
          style={{ background: '#151920', border: '1px solid #262C36', color: '#8A939F' }}>
          Reintentar
        </button>
      </div>
    )
  }

  const activeMode  = ROUTE_MODES.find(m => m.id === selectedMode)
  const activeRoute = plan?.options?.[selectedMode]
  const transitAlts = modeAlternatives(selectedMode, activeRoute)

  // Foot distance from plan — determines if transit/car makes sense
  const footDist = plan?.options?.foot?.distance ?? 0
  const isVeryClose = footDist > 0 && footDist <= 600   // <600m: transit/car absurd
  const isClose     = footDist > 0 && footDist <= 1500  // <1.5km: transit rarely worth it

  const isModeRecommended = (modeId, route) => {
    if (!route || route.error || route.inefficient) return false
    if (isVeryClose && (modeId === 'metro' || modeId === 'bus' || modeId === 'car')) return false
    if (isClose && (modeId === 'metro' || modeId === 'bus')) return false
    return true
  }

  return (
    <div className="flex-1 flex flex-col min-h-0">
      {/* Mode list */}
      <div className="flex-1 overflow-y-auto min-h-0 px-3 pt-3 pb-2 flex flex-col gap-1.5">
        {ROUTE_MODES.map(m => {
          const route     = plan?.options?.[m.id]
          const isActive  = selectedMode === m.id
          const isRecom   = plan?.recommended === m.id
          const ModeIcon  = m.icon
          const subtitle  = modeSubtitle(m.id, route)
          const hasRoute  = !!route && !route.error

          const isEfficient = isModeRecommended(m.id, route)
          const isDisabled  = !hasRoute || (!isEfficient && !isActive)
          const labelColor  = isActive ? '#EDEFF2' : isEfficient ? '#8A939F' : '#3A414C'

          return (
            <button
              key={m.id}
              onClick={() => { setSelectedMode(m.id); setSelectedAlt(0) }}
              disabled={!hasRoute}
              className="w-full flex items-center gap-3 px-3 py-2.5 text-left transition-all active:scale-[0.99]"
              style={{
                borderRadius: 8,
                border: `1px solid ${isActive ? m.color + '55' : '#1C2129'}`,
                background: isActive ? m.color + '0d' : '#171512',
                opacity: isDisabled ? 0.4 : 1,
              }}
            >
              {/* Icon badge */}
              <span className="w-8 h-8 rounded-md flex items-center justify-center flex-shrink-0"
                style={{ background: isActive ? m.color + '20' : '#12161C' }}>
                <ModeIcon size={14} style={{ color: isActive ? m.color : isEfficient ? '#5D6672' : '#3A414C' }} />
              </span>

              {/* Label + subtitle */}
              <div className="flex-1 min-w-0">
                <p className="font-syne text-[12px] font-semibold leading-tight" style={{ color: labelColor }}>
                  {m.label}
                </p>
                {subtitle && isEfficient && (
                  <p className="font-mono text-[11px] truncate mt-0.5" style={{ color: isActive ? m.color + 'cc' : '#5D6672' }}>
                    {subtitle}
                  </p>
                )}
                {!isEfficient && hasRoute && (
                  <p className="font-mono text-[10px] mt-0.5" style={{ color: '#4A525E' }}>
                    No recomanat
                  </p>
                )}
              </div>

              {/* Time + recommended badge */}
              <div className="flex flex-col items-end gap-0.5 flex-shrink-0">
                {hasRoute ? (
                  <span className="font-syne text-[14px] font-bold tabular-nums"
                    style={{ color: isActive ? m.color : isEfficient ? '#A3ABB6' : '#4A525E' }}>
                    {Math.round(route.duration / 60)} min
                  </span>
                ) : (
                  <span className="font-mono text-[11px]" style={{ color: '#3A414C' }}>—</span>
                )}
                {isRecom && isEfficient && (
                  <span className="font-mono text-[7px] uppercase tracking-wide px-1.5 py-0.5 rounded-full"
                    style={{ background: m.color + '22', color: m.color, border: `1px solid ${m.color}44` }}>
                    Recomanat
                  </span>
                )}
                {hasRoute && isEfficient && route.transfers != null && (
                  <span className="font-mono text-[11px]" style={{ color: isActive ? m.color + 'aa' : '#5D6672' }}>
                    {route.transfers === 0 ? 'Directe' : `${route.transfers} transbord${route.transfers > 1 ? 's' : ''}`}
                  </span>
                )}
              </div>
            </button>
          )
        })}

        {/* Transit Alternatives (if any) */}
        {transitAlts.length > 1 && (
          <div className="px-3 pb-3">
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] px-1 mb-2" style={{ color: '#5D6672' }}>
              Rutes alternatives
            </p>
            <div className="flex flex-col gap-1.5">
              {transitAlts.map((alt, i) => {
                const isAlt = selectedAlt === i
                const mColor = activeMode?.color ?? '#A3ABB6'

                // Extract line colors from segments to color the badges
                const lineToColor = {}
                if (alt.segments) {
                  alt.segments.forEach(seg => {
                    if (seg.meta?.lines && seg.meta?.line_colors) {
                      seg.meta.lines.forEach(l => {
                        if (seg.meta.line_colors[l]) lineToColor[l] = seg.meta.line_colors[l]
                      })
                    }
                  })
                }

                return (
                  <button
                    key={i}
                    onClick={() => setSelectedAlt(i)}
                    className="flex items-center justify-between px-3 py-2 text-left transition-all active:scale-[0.98]"
                    style={{
                      borderRadius: 6,
                      background: isAlt ? mColor + '12' : '#12161C',
                      border: `1px solid ${isAlt ? mColor + '40' : '#1C2129'}`,
                    }}
                  >
                    <div className="flex flex-col gap-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                        {(alt.lines_label ?? '').split(' → ').slice(0, 3).map((line, li) => {
                          const lName = line.trim();
                          let badgeColor = mColor;
                          let textColor = '#8A939F';
                          let bgAlpha = '#262C36';

                          if (lineToColor[lName]) {
                            const raw = String(lineToColor[lName]);
                            const hex = raw.startsWith('#') ? raw : '#' + raw;
                            badgeColor = hex;
                            textColor = '#ffffff';
                            bgAlpha = hex;
                          } else if (isAlt) {
                            textColor = mColor;
                            bgAlpha = mColor + '25';
                          }

                          return (
                            <span key={li} className="inline-flex items-center">
                              {li > 0 && <span className="text-[10px] mx-0.5" style={{ color: '#5D6672' }}>→</span>}
                              <span className="font-mono text-[11px] font-bold px-1.5 py-0.5 rounded"
                                style={{ background: bgAlpha, color: textColor, boxShadow: lineToColor[lName] ? `0 0 6px ${badgeColor}66` : 'none' }}>
                                {lName}
                              </span>
                            </span>
                          )
                        })}
                      </div>
                      <p className="font-mono text-[11px] text-white/40">
                        {alt.transfers === 0 ? 'Sense transbords' : `${alt.transfers} transbord${alt.transfers > 1 ? 's' : ''}`}
                      </p>
                    </div>
                    <span className="font-syne text-[13px] font-bold tabular-nums ml-3 flex-shrink-0"
                      style={{ color: isAlt ? mColor : '#8A939F' }}>
                      {Math.round(alt.duration / 60)} min
                    </span>
                  </button>
                )
              })}
            </div>
          </div>
        )}
      </div>

      {/* CTA */}
      <div className="px-3 pb-4 pt-2 flex-shrink-0" style={{ borderTop: '1px solid #171B22' }}>
        <button
          onClick={() => {
            const altRoute = transitAlts.length > 1 && selectedAlt > 0 && transitAlts[selectedAlt]
              ? { ...activeRoute, ...transitAlts[selectedAlt] }
              : null
            onRoute(selectedMode, plan ?? null, altRoute)
          }}
          className="w-full h-12 flex items-center justify-center gap-2.5 font-syne text-[13px] font-bold transition-all active:scale-[0.98]"
          style={{
            borderRadius: 8,
            background: activeMode?.color ?? '#F3B95F',
            color: selectedMode === 'foot' ? '#fff' : '#000',
          }}
        >
          {activeMode?.icon && <activeMode.icon size={14} style={{ color: selectedMode === 'foot' ? '#fff' : '#000' }} />}
          Veure al mapa
        </button>
      </div>
    </div>
  )
}

/* ── Beach body ─────────────────────────────────────────────────────────── */

function BeachBody({ place }) {
  const b = place.meta ?? {}
  const flagColor = FLAG_COLOR[b.flag] ?? '#A3ABB6'
  const occColor  = OCC_COLOR[b.occupancy_level] ?? '#A3ABB6'

  return (
    <div className="flex-1 overflow-y-auto min-h-0">
      {/* Stats grid */}
      <div className="px-4 pt-3 pb-3 grid grid-cols-3 gap-2" style={{ borderBottom: '1px solid #171B22' }}>
        <DataRow label="Aire"  value={`${b.weather?.temp ?? '—'}°`} color="#EDEFF2" />
        <DataRow label="Aigua" value={`${b.water_temp ?? '—'}°`}    color={C.blue} />
        <DataRow label="Afluència" value={`${b.occupancy_pct ?? '—'}%`} color={occColor} />
      </div>

      {/* Flag + occupancy */}
      <div className="px-4 py-3" style={{ borderBottom: '1px solid #171B22' }}>
        <div className="flex items-center gap-2 mb-2">
          <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: flagColor }} />
          <span className="font-syne text-[12px] font-medium" style={{ color: '#EDEFF2' }}>
            {FLAG_LABEL[b.flag] ?? b.flag}
          </span>
          {b.flag_reason && <span className="font-mono text-[11px]" style={{ color: '#8A939F' }}>· {b.flag_reason}</span>}
        </div>
        <div className="flex items-center gap-2">
          <span className="font-mono text-[11px] w-24" style={{ color: '#A3ABB6' }}>{OCC_LABEL[b.occupancy_level]}</span>
          <div className="flex-1 h-[2px] rounded-full" style={{ background: '#262C36' }}>
            <div className="h-full rounded-full" style={{ width: `${b.occupancy_pct}%`, background: occColor }} />
          </div>
        </div>
      </div>

      {/* Amenities */}
      {b.amenities?.length > 0 && (
        <div className="px-4 py-3">
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] mb-2" style={{ color: '#8A939F' }}>Serveis</p>
          <div className="flex flex-wrap gap-1.5">
            {b.amenities.map(a => (
              <span key={a} className="font-mono text-[11px] px-2 py-1 uppercase tracking-[0.08em]"
                style={{ borderRadius: 4, background: '#151920', border: '1px solid #262C36', color: '#A3ABB6' }}>
                {a === 'lifeguard' ? 'socorrista' : a === 'showers' ? 'dutxes' : a === 'accessible' ? 'accessible' : a}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

/* ── Pin body ───────────────────────────────────────────────────────────── */

function PinBody({ place }) {
  return (
    <div className="flex-1 px-4 py-4">
      <p className="font-mono text-[11px] uppercase tracking-[0.14em] mb-2" style={{ color: '#8A939F' }}>Coordenades</p>
      <p className="font-mono text-[12px] tabular-nums" style={{ color: '#A3ABB6' }}>
        {place.lat.toFixed(5)}, {place.lng.toFixed(5)}
      </p>
    </div>
  )
}

/* ── Main component ─────────────────────────────────────────────────────── */

export default function PlaceView() {
  const place        = useDrawerStore(s => s.place)
  const back         = useDrawerStore(s => s.back)
  const close        = useDrawerStore(s => s.close)
  const userLocation = useMapStore(s => s.userLocation)
  const [tab,    setTab]    = useState('info')
  const [copied, setCopied] = useState(false)
  const [shared, setShared] = useState(false)
  
  const isLogged = useAuthStore(s => s.isLogged)
  const [isSaving, setIsSaving] = useState(false)
  const [isSaved, setIsSaved] = useState(false)

  const { data: enrich, loading: enrichLoading } = usePlaceEnrich(place)
  const { plan: routePlan, loading: routePlanLoading, error: routePlanError, refetch: refetchRoutePlan } = useRoutePlan(place, userLocation)

  // Reset tab when place changes
  useEffect(() => { setTab('info') }, [place?.id])

  if (!place) return null

  const handleRoute = (mode = 'foot', plan = null, overrideRoute = null) => {
    const { setDestination, setOrigin, setMode, setChatRequest } = useRouteStore.getState()
    const origin      = userLocation ? { ...userLocation, label: 'La meva ubicació' } : null
    const destination = { lat: place.lat, lng: place.lng, label: place.name }
    setMode(mode)
    if (origin) setOrigin(origin)
    setDestination(destination)

    if (plan?.options) {
      // Inject pre-computed plan — SearchBar hydrates without re-fetching
      const options = overrideRoute
        ? { ...plan.options, [mode]: overrideRoute }
        : plan.options
      setChatRequest({ origin, destination, mode, plan: { ...plan, options }, route: null })
    } else {
      setChatRequest({ origin, destination, mode, route: null })
    }
    close()
  }

  // Direct route (from "Porta'm aquí") — uses foot mode, bypasses tab
  const handleDirectRoute = () => handleRoute('foot')

  const handleCopy = () => {
    navigator.clipboard?.writeText(`${place.lat.toFixed(6)}, ${place.lng.toFixed(6)}`)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  const handleShare = () => {
    const url = sharePlaceUrl(place.name, place.lat, place.lng, place.category?.id ?? '')
    if (navigator.share) {
      navigator.share({ title: place.name, url }).catch(() => {})
    } else {
      navigator.clipboard?.writeText(url)
    }
    setShared(true)
    setTimeout(() => setShared(false), 1800)
  }

  const handleSave = () => {
    if (!isLogged) {
      alert('Inicia sessió per guardar llocs a favorits.')
      return
    }
    setIsSaving(true)
    addFavorite({
      name: place.name,
      lat: place.lat,
      lng: place.lng,
      address: place.address ?? place.meta?.address ?? '',
      category: place.category?.id ?? 'place'
    }).then(() => {
      setIsSaved(true)
      setTimeout(() => setIsSaved(false), 2000)
    }).catch(e => {
      console.error('Error saving favorite', e)
    }).finally(() => {
      setIsSaving(false)
    })
  }

  const catId  = place.category?.id ?? 'attraction'
  const accent = POI_CATEGORY_COLORS[catId] ?? '#8b5cf6'

  const subtitle = place.kind === 'beach'
    ? ['Platja', place.meta?.district ? `Districte de ${place.meta.district}` : null, place.meta?.length_m ? `${place.meta.length_m}m` : null].filter(Boolean).join(' · ')
    : place.kind === 'poi' ? (place.address ?? null)
    : place.address ?? `${place.lat.toFixed(5)}, ${place.lng.toFixed(5)}`

  const showTabs = place.kind === 'poi'

  return (
    <div className="flex flex-col h-full overflow-hidden">

      {/* Hero */}
      {place.kind === 'poi' && (
        <PlaceHero photos={enrich?.photos} category={place.category} />
      )}

      {/* Title block */}
      <div className="flex items-start justify-between gap-3 px-4 pt-3 pb-2.5 flex-shrink-0"
        style={{ borderBottom: showTabs ? 'none' : '1px solid #262C36' }}>
        <div className="min-w-0 flex-1">
          {place.kind === 'poi' && (
            <button onClick={back}
              className="flex items-center gap-1 mb-1.5 font-mono text-[11px] uppercase tracking-[0.1em] transition-colors"
              style={{ color: '#8A939F' }}
              onMouseEnter={e => { e.currentTarget.style.color = '#A3ABB6' }}
              onMouseLeave={e => { e.currentTarget.style.color = '#8A939F' }}>
              ← Tornar
            </button>
          )}
          <h2 className="font-syne text-[15px] font-semibold leading-tight" style={{ color: '#EDEFF2' }}>
            {place.name}
          </h2>
          {place.kind === 'poi' && place.category?.label && (
            <span className="inline-block mt-1 font-mono text-[10px] uppercase tracking-[0.1em] px-1.5 py-0.5"
              style={{ color: accent, background: `${accent}18`, borderRadius: 3, border: `1px solid ${accent}30` }}>
              {place.category.label}
            </span>
          )}
          {subtitle && (
            <p className="font-mono text-[11px] mt-1.5 truncate" style={{ color: '#8A939F' }}>{subtitle}</p>
          )}
        </div>
        <button onClick={close}
          className="w-7 h-7 flex items-center justify-center rounded-md transition-colors flex-shrink-0"
          style={{ color: '#8A939F' }}
          onMouseEnter={e => { e.currentTarget.style.color = '#EDEFF2' }}
          onMouseLeave={e => { e.currentTarget.style.color = '#8A939F' }}>
          <Icons.close size={12} />
        </button>
      </div>

      {/* Tabs (POI only) */}
      {showTabs && (
        <TabBar active={tab} onChange={setTab} />
      )}

      {/* Tab content */}
      <AnimatePresence mode="wait">
        <motion.div
          key={tab}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.16, ease: [0.25, 0.46, 0.45, 0.94] }}
          className="flex-1 flex flex-col min-h-0 overflow-hidden"
        >
          {/* POI tabs */}
          {showTabs && tab === 'info' && (
            <InfoTab place={place} enrich={enrich} enrichLoading={enrichLoading} />
          )}
          {showTabs && tab === 'horaris' && (
            <HorarisTab place={place} enrich={enrich} enrichLoading={enrichLoading} />
          )}
          {showTabs && tab === 'ruta' && (
            <RutaTab
              place={place}
              onRoute={handleRoute}
              plan={routePlan}
              planLoading={routePlanLoading}
              planError={routePlanError}
              onRefetch={refetchRoutePlan}
            />
          )}


          {/* Non-POI content */}
          {place.kind === 'beach' && <BeachBody place={place} />}
          {place.kind === 'pin'   && <PinBody   place={place} />}
        </motion.div>
      </AnimatePresence>

      {/* Action bar — hide when ruta tab active (it has its own CTA) */}
      {!(showTabs && tab === 'ruta') && (
        <div className="px-4 pt-3 pb-4 flex-shrink-0 flex flex-col gap-2" style={{ borderTop: '1px solid #171B22' }}>
          {/* Primary CTA — goes directly to route (foot), bypasses tab selector */}
          <button
            onClick={handleDirectRoute}
            className="w-full h-12 flex items-center justify-center gap-2.5 transition-all active:scale-[0.98]"
            style={{ borderRadius: 8, background: '#F3B95F', border: '1px solid #F3B95F' }}
          >
            <Icons.navigation size={14} style={{ color: '#fff' }} />
            <span className="font-syne text-[14px] font-semibold whitespace-nowrap" style={{ color: '#fff' }}>Porta'm aquí</span>
          </button>

          {/* Secondary actions */}
          <div className="flex gap-2">
            {(enrich?.website || place.meta?.website) && (
              <a
                href={enrich?.website || place.meta?.website}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 h-10 flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
                style={{ borderRadius: 7, background: '#12161C', border: '1px solid #262C36', color: '#EDEFF2' }}
              >
                <Icons.external size={12} />
                <span className="font-syne text-[12px] font-medium whitespace-nowrap">Web / Entrades</span>
              </a>
            )}

            {!(enrich?.website || place.meta?.website) && (
              <a
                href={`https://www.google.com/search?q=${encodeURIComponent(place.name + ' Barcelona')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 h-10 flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
                style={{ borderRadius: 7, background: '#12161C', border: '1px solid #262C36', color: '#EDEFF2' }}
              >
                <Icons.search size={12} />
                <span className="font-syne text-[12px] font-medium whitespace-nowrap">Cercar a Web</span>
              </a>
            )}

            {place.kind === 'poi' && (
              <button
                onClick={handleShare}
                className="flex-1 h-10 flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
                style={{ borderRadius: 7, background: '#12161C', border: `1px solid ${shared ? '#4C9BFF55' : '#262C36'}`, color: shared ? '#4C9BFF' : '#8A939F' }}
              >
                <Icons.external size={12} />
                <span className="font-mono text-[11px] uppercase tracking-[0.08em]">{shared ? 'Copiat!' : 'Compartir'}</span>
              </button>
            )}

            <button
              onClick={handleSave}
              disabled={isSaving || isSaved}
              className="flex-1 h-10 flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
              style={{ borderRadius: 7, background: '#12161C', border: `1px solid ${isSaved ? '#4CC38A55' : '#262C36'}`, color: isSaved ? '#4CC38A' : '#8A939F' }}
            >
              {isSaved ? <Icons.check size={12} /> : <Icons.pin size={12} />}
              <span className="font-syne text-[12px] font-medium whitespace-nowrap">{isSaved ? 'Guardat' : 'Guardar'}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
