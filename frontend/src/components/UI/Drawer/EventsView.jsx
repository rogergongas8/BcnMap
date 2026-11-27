import React, { useMemo, useState, useEffect, useCallback, useRef } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Icons } from '../icons'
import { useDataStore } from '../../../store/dataStore'
import { useMapStore } from '../../../store/mapStore'
import { useChatStore } from '../../../store/chatStore'
import { useRouteStore } from '../../../store/routeStore'
import { useDrawerStore } from '../../../store/drawerStore'
import { fetchRoutePlan } from '../../../services/api'
import { addReminder, removeReminder, hasReminder } from '../../../hooks/useReminders'

const CATEGORIES = [
  { id: null,          label: 'Tots' },
  { id: 'musica',      label: 'Música' },
  { id: 'cultura',     label: 'Cultura' },
  { id: 'esport',      label: 'Esport' },
  { id: 'gastronomia', label: 'Gastro' },
  { id: 'familia',     label: 'Família' },
]

const CAT_COLOR = {
  musica:      '#FF9F43',
  esport:      '#4CC38A',
  cultura:     '#8B6AD4',
  gastronomia: '#F3B95F',
  familia:     '#4C9BFF',
  altres:      '#5D6672',
}

const CAT_LABELS = {
  musica: 'Música', esport: 'Esport', cultura: 'Cultura',
  gastronomia: 'Gastro', familia: 'Família', altres: 'Altres',
}

// Sources that sell tickets directly
const TICKET_SOURCES = new Set(['ticketmaster', 'songkick'])

function parseFirstTime(timetable) {
  if (!timetable) return null
  const m = timetable.match(/\b(\d{1,2}):(\d{2})\b/)
  return m ? `${String(m[1]).padStart(2, '0')}:${m[2]}` : null
}

function getDisplayTime(event) {
  return event.time ?? parseFirstTime(event.timetable)
}

function formatDate(start, end) {
  if (!start) return null
  const s = new Date(start + 'T00:00:00')
  const today = new Date(); today.setHours(0,0,0,0)
  const tomorrow = new Date(today); tomorrow.setDate(tomorrow.getDate() + 1)

  const label = s.getTime() === today.getTime()   ? 'Avui'
              : s.getTime() === tomorrow.getTime() ? 'Demà'
              : s.toLocaleDateString('ca', { day: 'numeric', month: 'short' })

  if (end && end !== start) {
    const e = new Date(end + 'T00:00:00')
    return `${label} → ${e.toLocaleDateString('ca', { day: 'numeric', month: 'short' })}`
  }
  return label
}

function SearchAndFilter({ search, onSearch, activeCategory, onCategory }) {
  const inputRef = React.useRef(null)
  return (
    <div className="flex flex-col gap-0" style={{ borderBottom: '1px solid #262C36' }}>
      <div className="px-3 pt-2.5 pb-2 flex items-center gap-2"
        style={{ borderBottom: '1px solid #171B22' }}
      >
        <svg width="12" height="12" viewBox="0 0 16 16" fill="none" style={{ color: '#8A939F', flexShrink: 0 }}>
          <circle cx="7" cy="7" r="5" stroke="currentColor" strokeWidth="1.4"/>
          <line x1="10.7" y1="10.7" x2="14.5" y2="14.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
        </svg>
        <input
          ref={inputRef}
          value={search}
          onChange={e => onSearch(e.target.value)}
          placeholder="Cerca per nom, lloc…"
          className="flex-1 bg-transparent font-mono text-[11px] outline-none placeholder-[#353C47]"
          style={{ color: '#EDEFF2' }}
        />
        {search && (
          <button onClick={() => { onSearch(''); inputRef.current?.focus() }}
            style={{ color: '#8A939F' }}
            onMouseEnter={e => e.currentTarget.style.color = '#A3ABB6'}
            onMouseLeave={e => e.currentTarget.style.color = '#8A939F'}
          >
            <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
              <line x1="1.5" y1="1.5" x2="8.5" y2="8.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
              <line x1="8.5" y1="1.5" x2="1.5" y2="8.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
            </svg>
          </button>
        )}
      </div>

      <div className="px-3 py-2">
        <div className="flex gap-1.5 overflow-x-auto" style={{ scrollbarWidth: 'none' }}>
          {CATEGORIES.map(cat => {
            const isActive = activeCategory === cat.id
            const color = cat.id ? CAT_COLOR[cat.id] : '#F3B95F'
            return (
              <button
                key={String(cat.id)}
                onClick={() => onCategory(cat.id)}
                className="flex-shrink-0 px-2.5 py-1 whitespace-nowrap font-syne text-[11px] transition-all"
                style={{
                  borderRadius: 5,
                  fontWeight: isActive ? 600 : 400,
                  border: `1px solid ${isActive ? color : '#262C36'}`,
                  background: isActive ? color + '18' : 'transparent',
                  color: isActive ? color : '#9AA2AD',
                }}
              >
                {cat.label}
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}

function EventRow({ event, expanded, onToggle, rowRef }) {
  const flyTo                   = useMapStore(s => s.flyTo)
  const userLocation            = useMapStore(s => s.userLocation)
  const openChatWithPromptNoFly = useChatStore(s => s.openChatWithPromptNoFly)
  const setChatRequest          = useRouteStore(s => s.setChatRequest)

  const [navigating,    setNavigating]    = useState(false)
  const [reminded,      setReminded]      = useState(() => hasReminder(event))
  const [reminderFlash, setReminderFlash] = useState(null) // 'added'|'denied'|'exists'|null

  const color       = CAT_COLOR[event.category] ?? CAT_COLOR.altres
  const displayTime = getDisplayTime(event)
  const isTicket    = TICKET_SOURCES.has(event.source) && !!event.url
  const hasUrl      = !!event.url
  const hasCoords   = !!(event.lat && event.lng)

  // ── Navigate: plan_trip for optimal mode ────────────────────────────────
  const handleNavigate = useCallback(async () => {
    if (!hasCoords) return
    const dest = { lat: event.lat, lng: event.lng, label: event.place || event.title }
    flyTo({ lat: event.lat, lng: event.lng, zoom: 15 })

    if (!userLocation) {
      setChatRequest({ origin: null, destination: dest, mode: 'foot' })
      return
    }
    const origin = { lat: userLocation.lat, lng: userLocation.lng, label: 'La meva ubicació' }
    setNavigating(true)
    try {
      const plan = await fetchRoutePlan(origin.lat, origin.lng, dest.lat, dest.lng, null)
      setChatRequest({ origin, destination: dest, mode: plan.recommended ?? 'foot', plan })
    } catch {
      setChatRequest({ origin, destination: dest, mode: 'foot' })
    } finally {
      setNavigating(false)
    }
  }, [event, userLocation, hasCoords, flyTo, setChatRequest])

  // ── Reminder ─────────────────────────────────────────────────────────────
  const handleReminder = useCallback(async () => {
    if (reminded) {
      removeReminder(event)
      setReminded(false)
      setReminderFlash(null)
      return
    }
    const result = await addReminder(event)
    if (result === 'added') {
      setReminded(true)
      setReminderFlash('added')
      setTimeout(() => setReminderFlash(null), 2500)
    } else if (result === 'denied') {
      setReminderFlash('denied')
      setTimeout(() => setReminderFlash(null), 3000)
    } else if (result === 'exists') {
      setReminded(true)
    }
  }, [event, reminded])

  const handleClick = () => {
    onToggle()
    if (hasCoords) flyTo({ lat: event.lat, lng: event.lng, zoom: 16 })
  }

  const sourceLabel = event.source === 'ticketmaster' ? 'Ticketmaster'
    : event.source === 'songkick' ? 'Songkick' : null

  return (
    <li ref={rowRef} style={{ borderBottom: '1px solid #171B22' }}>
      {/* ── Row header ── */}
      <div
        onClick={handleClick}
        className="flex cursor-pointer transition-colors"
        style={{ background: expanded ? '#151920' : 'transparent' }}
        onMouseEnter={e => { if (!expanded) e.currentTarget.style.background = '#181818' }}
        onMouseLeave={e => { if (!expanded) e.currentTarget.style.background = 'transparent' }}
      >
        <div className="w-[3px] flex-shrink-0 self-stretch" style={{ background: color, opacity: expanded ? 1 : 0.5 }} />
        <div className="px-3.5 py-3 flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <p className="font-syne text-[13px] font-medium leading-snug" style={{ color: '#EDEFF2' }}>
              {event.title}
            </p>
            <div className="flex items-center gap-1.5 flex-shrink-0 mt-0.5">
              {reminded && (
                <span title="Recordatori actiu" style={{ color: '#FF9F43' }}>
                  <Icons.bell size={10} />
                </span>
              )}
              <span className="transition-transform" style={{ color: '#7B8491', transform: expanded ? 'rotate(180deg)' : 'rotate(0deg)' }}>
                <Icons.chevronDown size={11} />
              </span>
            </div>
          </div>
          {event.place && (
            <p className="font-mono text-[11px] truncate mt-0.5" style={{ color: '#9AA2AD' }}>
              {event.place}{event.district ? ` · ${event.district}` : ''}
            </p>
          )}
          <div className="flex items-center gap-2 mt-1.5 flex-wrap">
            <span
              className="font-mono text-[10px] uppercase tracking-[0.1em] px-1.5 py-0.5 rounded flex-shrink-0"
              style={{ background: color + '18', color, border: `1px solid ${color}33` }}
            >
              {CAT_LABELS[event.category] ?? event.category}
            </span>
            {event.start && (
              <span className="font-mono text-[11px]" style={{ color: '#8A939F' }}>
                {formatDate(event.start, event.end)}
                {displayTime && ` · ${displayTime}h`}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* ── Expanded detail ── */}
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.18 }}
            style={{ overflow: 'hidden', background: '#10141A', borderTop: '1px solid #222' }}
          >
            <div className="px-4 py-3 flex flex-col gap-2.5">

              {/* Timetable */}
              {event.timetable && (
                <div className="flex items-start gap-2">
                  <span style={{ color: '#8A939F', flexShrink: 0, marginTop: 1 }}><Icons.clock size={11} /></span>
                  <p className="font-mono text-[11px] leading-relaxed" style={{ color: '#A3ABB6' }}>{event.timetable}</p>
                </div>
              )}

              {/* Venue + district */}
              {(event.place || event.district) && (
                <div className="flex items-start gap-2">
                  <span style={{ color: '#8A939F', flexShrink: 0, marginTop: 1 }}><Icons.pin size={11} /></span>
                  <p className="font-mono text-[11px]" style={{ color: '#A3ABB6' }}>
                    {[event.place, event.district].filter(Boolean).join(' · ')}
                  </p>
                </div>
              )}

              {/* Date range + extra dates */}
              {event.start && (
                <div className="flex items-start gap-2">
                  <span style={{ color: '#8A939F', flexShrink: 0, marginTop: 1 }}><Icons.calendar size={11} /></span>
                  <div>
                    <p className="font-mono text-[11px]" style={{ color: '#A3ABB6' }}>
                      {formatDate(event.start, event.end)}
                      {displayTime && ` · ${displayTime}h`}
                    </p>
                    {(() => {
                      const extras = typeof event.extra_dates === 'string'
                        ? JSON.parse(event.extra_dates || '[]')
                        : (event.extra_dates ?? [])
                      if (!extras.length) return null
                      const labels = extras.slice(0, 4).map(d => {
                        const dt = new Date(d + 'T00:00:00')
                        return dt.toLocaleDateString('ca', { day: 'numeric', month: 'short' })
                      })
                      return (
                        <p className="font-mono text-[11px] mt-0.5" style={{ color: '#8A939F' }}>
                          Tb: {labels.join(', ')}{extras.length > 4 ? '…' : ''}
                        </p>
                      )
                    })()}
                  </div>
                </div>
              )}

              {/* Source */}
              {sourceLabel && (
                <p className="font-mono text-[11px] uppercase tracking-[0.1em]" style={{ color: '#353C47' }}>
                  via {sourceLabel}
                </p>
              )}

              {/* ── Actions ── */}
              <div className="flex flex-col gap-1.5 mt-1">

                {/* Primary: navigate */}
                {hasCoords && (
                  <button
                    onClick={handleNavigate}
                    disabled={navigating}
                    className="w-full flex items-center justify-center gap-2 py-2.5 font-syne text-[12px] font-semibold transition-colors disabled:opacity-60"
                    style={{ borderRadius: 6, background: '#F3B95F', color: '#1A1204' }}
                    onMouseEnter={e => { if (!navigating) e.currentTarget.style.background = '#C9773A' }}
                    onMouseLeave={e => { if (!navigating) e.currentTarget.style.background = '#F3B95F' }}
                  >
                    {navigating
                      ? <span className="w-3 h-3 border border-white/40 border-t-white rounded-full animate-spin" />
                      : <Icons.navigation size={12} />
                    }
                    {navigating ? 'Calculant ruta…' : 'Porta\'m aquí'}
                  </button>
                )}

                {/* Secondary row: ticket/info + reminder + ask AI */}
                <div className="flex gap-1.5">

                  {/* Ticket / Més info — if URL exists; Google search fallback otherwise */}
                  {hasUrl ? (
                    <a
                      href={event.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 flex items-center justify-center gap-1.5 py-2 font-syne text-[11px] font-medium transition-colors"
                      style={{ borderRadius: 6, background: color + '18', border: `1px solid ${color}44`, color }}
                      onMouseEnter={e => e.currentTarget.style.background = color + '28'}
                      onMouseLeave={e => e.currentTarget.style.background = color + '18'}
                    >
                      {isTicket ? <Icons.ticket size={11} /> : <Icons.forward size={11} />}
                      {isTicket ? 'Entrades' : 'Més info'}
                    </a>
                  ) : (
                    <a
                      href={`https://www.google.com/search?q=${encodeURIComponent([event.title, event.place, 'Barcelona', 'horari'].filter(Boolean).join(' '))}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 flex items-center justify-center gap-1.5 py-2 font-syne text-[11px] font-medium transition-colors"
                      style={{ borderRadius: 6, background: '#13171D', border: '1px solid #262C36', color: '#8A939F' }}
                      onMouseEnter={e => { e.currentTarget.style.borderColor = '#3A414C'; e.currentTarget.style.color = '#A3ABB6' }}
                      onMouseLeave={e => { e.currentTarget.style.borderColor = '#262C36'; e.currentTarget.style.color = '#8A939F' }}
                    >
                      <Icons.search size={11} />
                      Cercar a Google
                    </a>
                  )}

                  {/* Reminder bell */}
                  {event.start && (
                    <button
                      onClick={handleReminder}
                      title={reminded ? 'Eliminar recordatori' : 'Afegir recordatori'}
                      className="flex items-center justify-center gap-1.5 py-2 px-3 font-syne text-[11px] font-medium transition-all"
                      style={{
                        borderRadius: 6,
                        background: reminded ? 'rgba(201,142,46,0.12)' : '#151920',
                        border: `1px solid ${reminded ? 'rgba(201,142,46,0.4)' : '#262C36'}`,
                        color: reminded ? '#FF9F43' : '#A3ABB6',
                        flexShrink: 0,
                      }}
                      onMouseEnter={e => {
                        if (!reminded) { e.currentTarget.style.borderColor = '#FF9F43'; e.currentTarget.style.color = '#FF9F43' }
                      }}
                      onMouseLeave={e => {
                        if (!reminded) { e.currentTarget.style.borderColor = '#262C36'; e.currentTarget.style.color = '#A3ABB6' }
                      }}
                    >
                      <Icons.bell size={11} />
                    </button>
                  )}

                  {/* Ask AI */}
                  <button
                    onClick={() => openChatWithPromptNoFly(`Explica'm més sobre "${event.title}"${event.place ? ` a ${event.place}` : ''}`)}
                    className="flex-1 flex items-center justify-center gap-1.5 py-2 font-syne text-[11px] font-medium transition-colors"
                    style={{ borderRadius: 6, background: '#151920', border: '1px solid #262C36', color: '#A3ABB6' }}
                    onMouseEnter={e => { e.currentTarget.style.borderColor = '#F3B95F'; e.currentTarget.style.color = '#F3B95F' }}
                    onMouseLeave={e => { e.currentTarget.style.borderColor = '#262C36'; e.currentTarget.style.color = '#A3ABB6' }}
                  >
                    <svg width="11" height="11" viewBox="0 0 16 16" fill="none">
                      <path d="M8 1.5C4.41 1.5 1.5 4.02 1.5 7.12c0 1.64.73 3.11 1.9 4.14L3 14.5l3.88-1.94c.35.07.72.1 1.12.1 3.59 0 6.5-2.52 6.5-5.54S11.59 1.5 8 1.5Z"
                        stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" fill="none"/>
                      <circle cx="5.5" cy="7.5" r="0.8" fill="currentColor"/>
                      <circle cx="8" cy="7.5" r="0.8" fill="currentColor"/>
                      <circle cx="10.5" cy="7.5" r="0.8" fill="currentColor"/>
                    </svg>
                    Preguntar
                  </button>
                </div>

                {/* Reminder feedback flash */}
                <AnimatePresence>
                  {reminderFlash && (
                    <motion.p
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      className="font-mono text-[11px] text-center"
                      style={{ color: reminderFlash === 'denied' ? '#FF5D63' : '#FF9F43' }}
                    >
                      {reminderFlash === 'added'  && 'Recordatori afegit · rebràs una notificació 30 min abans'}
                      {reminderFlash === 'denied' && 'Cal permís de notificacions al navegador'}
                    </motion.p>
                  )}
                </AnimatePresence>

              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </li>
  )
}

export default function EventsView() {
  const events             = useDataStore(s => s.events)
  const openChatWithPrompt = useChatStore(s => s.openChatWithPrompt)
  const focusedEventKey    = useDrawerStore(s => s.focusedEventKey)
  const clearEventFocus    = useDrawerStore(s => s.clearEventFocus)
  const eventsCategory     = useDrawerStore(s => s.eventsCategory)
  const [activeCategory, setActiveCategory] = useState(eventsCategory)
  const [searchQuery,    setSearchQuery]    = useState('')
  const [expandedId,     setExpandedId]     = useState(null)
  const rowRefs = useRef({})

  useEffect(() => {
    if (!focusedEventKey) return
    const [focusTitle, focusStart] = focusedEventKey.split('|')
    const idx = events.findIndex(e => e.title === focusTitle && (e.start ?? '') === (focusStart ?? ''))
    if (idx === -1) { clearEventFocus(); return }
    const e  = events[idx]
    const id = `${e.title}-${e.start}-${idx}`
    setActiveCategory(null)
    setExpandedId(id)
    clearEventFocus()
    requestAnimationFrame(() => {
      rowRefs.current[id]?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    })
  }, [focusedEventKey])

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    const base = events.filter(e => {
      if (activeCategory && e.category !== activeCategory) return false
      if (q) {
        const haystack = [e.title, e.place, e.district].join(' ').toLowerCase()
        if (!haystack.includes(q)) return false
      }
      return true
    })
    return [...base].sort((a, b) => {
      if (a.today && !b.today) return -1
      if (!a.today && b.today) return 1
      if (a.start && b.start && a.start !== b.start) return a.start.localeCompare(b.start)
      const ta = getDisplayTime(a), tb = getDisplayTime(b)
      if (ta && tb) return ta.localeCompare(tb)
      return 0
    })
  }, [events, activeCategory, searchQuery])

  const activeMeta = CATEGORIES.find(c => c.id === activeCategory)

  return (
    <>
      <SearchAndFilter
        search={searchQuery}
        onSearch={setSearchQuery}
        activeCategory={activeCategory}
        onCategory={setActiveCategory}
      />

      <div className="flex-1 overflow-y-auto min-h-0">
        {events.length === 0 && (
          <div className="px-6 py-12 flex flex-col items-center text-center gap-2">
            <div className="w-9 h-9 rounded-lg flex items-center justify-center" style={{ background: '#151920', color: '#8A939F' }}>
              <Icons.calendar size={15} />
            </div>
            <p className="font-syne text-[13px]" style={{ color: '#A3ABB6' }}>Carregant esdeveniments…</p>
          </div>
        )}

        {events.length > 0 && filtered.length === 0 && (
          <div className="px-6 py-12 flex flex-col items-center text-center gap-2">
            <p className="font-syne text-[13px]" style={{ color: '#A3ABB6' }}>
              {searchQuery ? `Sense resultats per "${searchQuery}"` : `Sense ${activeMeta?.label.toLowerCase()} per avui`}
            </p>
            <button
              onClick={() => { setActiveCategory(null); setSearchQuery('') }}
              className="font-mono text-[11px] underline"
              style={{ color: '#8A939F' }}
            >
              Veure tots
            </button>
          </div>
        )}

        {filtered.length > 0 && (
          <>
            <div className="px-4 py-2" style={{ borderBottom: '1px solid #171B22' }}>
              <span className="font-mono text-[11px] uppercase tracking-[0.12em]" style={{ color: '#353C47' }}>
                {filtered.length} de {events.length}
                {activeCategory ? ` · ${activeMeta?.label}` : ''}
                {searchQuery ? ` · "${searchQuery}"` : ''}
              </span>
            </div>

            <ul>
              {filtered.map((event, i) => {
                const id = `${event.title}-${event.start}-${i}`
                return (
                  <EventRow
                    key={id}
                    rowRef={el => { rowRefs.current[id] = el }}
                    event={event}
                    expanded={expandedId === id}
                    onToggle={() => {
                      const next = expandedId === id ? null : id
                      setExpandedId(next)
                      if (next === id) {
                        setTimeout(() => {
                          rowRefs.current[id]?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                        }, 160)
                      }
                    }}
                  />
                )
              })}
            </ul>

            <div className="px-4 py-3" style={{ borderTop: '1px solid #262C36' }}>
              <button
                onClick={() => openChatWithPrompt(
                  activeCategory
                    ? `Quin esdeveniment de ${activeMeta?.label.toLowerCase()} recomanaries avui a Barcelona?`
                    : `Quins esdeveniments destacats hi ha avui a Barcelona?`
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
                  <circle cx="8"   cy="7.5" r="0.8" fill="currentColor"/>
                  <circle cx="10.5" cy="7.5" r="0.8" fill="currentColor"/>
                </svg>
                Preguntar a l'assistent
              </button>
            </div>
          </>
        )}
      </div>
    </>
  )
}
