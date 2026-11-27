import React, { useState, useRef, useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useTranslation } from 'react-i18next'
import { Icons } from './icons'
import { useDrawerStore } from '../../store/drawerStore'
import { useMapStore } from '../../store/mapStore'
import { useLeisureStore } from '../../store/leisureStore'
import { useChatStore } from '../../store/chatStore'
import { useDataStore } from '../../store/dataStore'
import { useAuthStore } from '../../store/authStore'
import { useLangStore } from '../../store/langStore'
import { useAuth } from '../../hooks/useAuth'
import LoginModal from './LoginModal'
import PreferencesModal from './PreferencesModal'
import CityHud from './CityHud'
import LineStrip from './LineStrip'
import { useIsMobile } from '../../hooks/useIsMobile'

const DEMO_MODE = import.meta.env.VITE_DEMO_MODE === 'true'

const THEME_IDS  = ['dark', 'voyager', 'minimal']
const LAYER_DEFS = [
  { id: 'traffic', color: '#4CC38A' },
  { id: 'bicing',  color: '#00aaff' },
  { id: 'bus',     color: '#FF6B35' },
  { id: 'metro',   color: '#A855F7' },
  { id: 'events',  color: '#FF9F43' },
]

const CARD_STYLE = {
  background:   '#0E1116',
  border:       '1px solid #262C36',
  borderRadius: 8,
  boxShadow:    '0 2px 20px rgba(0,0,0,0.55)',
}

// ── Sub-components ────────────────────────────────────────────────────────────

function IconBtn({ active, onClick, icon: Icon, label, badge, badgeColor = 'var(--sodium)', size = 40 }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      aria-label={label}
      aria-pressed={!!active}
      className="relative flex items-center justify-center rounded-lg transition-colors duration-150 flex-shrink-0"
      style={{
        width: size,
        height: size,
        background: active ? 'rgba(243,185,95,0.12)' : 'transparent',
        color:      active ? 'var(--sodium)' : 'var(--ink-2)',
      }}
      onMouseEnter={e => { if (!active) { e.currentTarget.style.background = 'var(--night-3)'; e.currentTarget.style.color = 'var(--ink-1)' } }}
      onMouseLeave={e => { if (!active) { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'var(--ink-2)' } }}
    >
      <Icon size={16} />
      {badge && (
        <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full" style={{ background: badgeColor, boxShadow: '0 0 0 2px var(--night-1)' }} />
      )}
    </button>
  )
}

function LayersDropdown({ onClose }) {
  const { t } = useTranslation()
  const { mapTheme, setMapTheme, activeLayers, toggleLayer } = useMapStore()
  const { showBeaches, toggleBeaches } = useLeisureStore()
  const disruptions = useDataStore(s => s.disruptions)

  return (
    <motion.div
      initial={{ opacity: 0, y: -6, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -6, scale: 0.97 }}
      transition={{ duration: 0.15 }}
      className="absolute top-10 left-0 z-[60] w-[230px] overflow-hidden"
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
                {layer.id === 'metro' && disruptions.length > 0 && (
                  <span className="font-mono text-[11px] px-1.5 py-0.5 rounded-full flex-shrink-0"
                    style={{ background: '#FF5D6320', color: '#FF5D63', border: '1px solid #FF5D6340' }}>
                    {disruptions.length}
                  </span>
                )}
                {!(layer.id === 'metro' && disruptions.length > 0) && (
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

// ── Profile ───────────────────────────────────────────────────────────────────

function LangToggle() {
  const { t }           = useTranslation()
  const { lang, langs, setLang } = useLangStore()

  return (
    <div className="flex items-center gap-0.5">
      {langs.map(l => (
        <button
          key={l.id}
          onClick={() => setLang(l.id)}
          type="button"
          aria-pressed={lang === l.id}
          aria-label={l.label}
          className="h-8 min-w-[32px] px-2 text-[12px] font-semibold rounded-md transition-colors duration-150"
          style={{
            background: lang === l.id ? 'var(--night-3)' : 'transparent',
            color:      lang === l.id ? 'var(--ink-1)' : 'var(--ink-3)',
          }}
        >{l.label}</button>
      ))}
    </div>
  )
}

function ProfileBtn() {
  const { t }              = useTranslation()
  const { isLogged, user } = useAuthStore()
  const { logout }         = useAuth()
  const [open, setOpen]      = useState(false)
  const [showLogin, setShowLogin]   = useState(false)
  const [showPrefs, setShowPrefs]   = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    if (!open) return
    const handler = e => { if (ref.current && !ref.current.contains(e.target)) setOpen(false) }
    window.addEventListener('mousedown', handler)
    return () => window.removeEventListener('mousedown', handler)
  }, [open])

  if (!isLogged) {
    return (
      <>
        <IconBtn onClick={() => setShowLogin(true)} icon={Icons.user} label={t('topbar.login')} />
        {showLogin && <LoginModal onClose={() => setShowLogin(false)} />}
      </>
    )
  }

  const initials = (user?.name ?? 'U').slice(0, 2).toUpperCase()

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(v => !v)}
        className="w-9 h-9 flex items-center justify-center rounded-lg font-mono text-[11px] font-bold transition-all"
        style={{
          background: open ? '#F3B95F1A' : '#151920',
          border: `1px solid ${open ? '#F3B95F' : '#262C36'}`,
          color: open ? '#F3B95F' : '#EDEFF2',
        }}
      >{initials}</button>

      <AnimatePresence>
        {showPrefs && (
          <PreferencesModal onClose={() => setShowPrefs(false)} />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.95 }}
            transition={{ duration: 0.15, ease: 'easeOut' }}
            className="absolute top-11 right-0 w-[180px] z-[60] overflow-hidden pointer-events-auto"
            style={{ ...CARD_STYLE }}
          >
            <div className="px-3.5 py-3" style={{ borderBottom: '1px solid #171B22' }}>
              <p className="font-syne text-[12px] font-medium truncate" style={{ color: '#EDEFF2' }}>{user?.name}</p>
              <p className="font-mono text-[11px] truncate mt-0.5" style={{ color: '#8A939F' }}>{user?.email}</p>
            </div>
            <button
              onClick={() => { setOpen(false); setShowPrefs(true) }}
              className="w-full text-left px-3.5 py-2.5 font-mono text-[11px] transition-colors"
              style={{ color: '#A3ABB6', borderBottom: '1px solid #171B22' }}
              onMouseEnter={e => { e.currentTarget.style.color = '#EDEFF2'; e.currentTarget.style.background = '#151920' }}
              onMouseLeave={e => { e.currentTarget.style.color = '#A3ABB6'; e.currentTarget.style.background = 'transparent' }}
            >Preferències</button>
            <button
              onClick={async () => { setOpen(false); await logout() }}
              className="w-full text-left px-3.5 py-2.5 font-mono text-[11px] transition-colors"
              style={{ color: '#A3ABB6' }}
              onMouseEnter={e => { e.currentTarget.style.color = '#EDEFF2'; e.currentTarget.style.background = '#151920' }}
              onMouseLeave={e => { e.currentTarget.style.color = '#A3ABB6'; e.currentTarget.style.background = 'transparent' }}
            >{t('topbar.logout')}</button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

// ── Ask the AI ─────────────────────────────────────────────────────────────────

function ChatIcon({ size = 16 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M8 1.5C4.41 1.5 1.5 4.02 1.5 7.12c0 1.64.73 3.11 1.9 4.14L3 14.5l3.88-1.94c.35.07.72.1 1.12.1 3.59 0 6.5-2.52 6.5-5.54S11.59 1.5 8 1.5Z"
        stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M8 4.6l.7 1.6 1.6.7-1.6.7L8 9.2l-.7-1.6-1.6-.7 1.6-.7L8 4.6Z" fill="currentColor" />
    </svg>
  )
}

function AskButton({ open, onClick, hasUnread, compact }) {
  const { t } = useTranslation()
  if (open) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label={t('topbar.chat')}
        className="w-11 h-11 flex items-center justify-center rounded-[10px] flex-shrink-0 pointer-events-auto transition-colors duration-150"
        style={{ background: 'var(--night-1)', border: '1px solid var(--line)', color: 'var(--ink-1)' }}
      >
        <Icons.close size={12} />
      </button>
    )
  }
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={t('live.askAI')}
      className="relative h-11 flex items-center justify-center gap-2 rounded-[10px] flex-shrink-0 pointer-events-auto font-semibold text-[14px] transition-[transform,background-color] duration-150 hover:-translate-y-px active:translate-y-0"
      style={{
        padding: compact ? 0 : '0 16px 0 14px',
        width: compact ? 44 : 'auto',
        background: 'var(--sodium)',
        color: 'var(--sodium-ink)',
        boxShadow: '0 8px 24px rgba(243,185,95,0.22), 0 2px 8px rgba(0,0,0,0.4)',
      }}
    >
      <ChatIcon size={compact ? 18 : 16} />
      {!compact && <span>{t('live.askAI')}</span>}
      {hasUnread && (
        <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full" style={{ background: 'var(--ink-1)', boxShadow: '0 0 0 2px var(--night-0)' }} />
      )}
    </button>
  )
}

// ── TopBar ────────────────────────────────────────────────────────────────────

const SHELL = {
  background:   'rgba(14,17,22,0.92)',
  border:       '1px solid var(--line)',
  borderRadius: 10,
  boxShadow:    '0 12px 32px rgba(0,0,0,0.45)',
  backdropFilter: 'blur(12px)',
  WebkitBackdropFilter: 'blur(12px)',
}

export default function TopBar({ children }) {
  const { t } = useTranslation()
  const isMobile = useIsMobile()
  const { view, openNearby, openSaved, openEvents, close } = useDrawerStore()
  const { activeLayers, toggleLayer } = useMapStore()
  const { isOpen: chatOpen, toggleChat, hasUnread } = useChatStore()

  useEffect(() => {
    if (view === 'events' && !activeLayers.includes('events')) toggleLayer('events')
    if (view !== 'events' &&  activeLayers.includes('events')) toggleLayer('events')
  }, [view])

  const nav = (
    <>
      <IconBtn size={isMobile ? 40 : 38} active={view === 'nearby'} onClick={() => view === 'nearby' ? close() : openNearby()} icon={Icons.search}   label={t('topbar.nearby')} />
      <IconBtn size={isMobile ? 40 : 38} active={view === 'saved'}  onClick={() => view === 'saved'  ? close() : openSaved()}  icon={Icons.bookmark} label={t('topbar.saved')} />
      <IconBtn size={isMobile ? 40 : 38} active={view === 'events'} onClick={() => view === 'events' ? close() : openEvents()} icon={Icons.calendar} label={t('topbar.events')} />
    </>
  )

  if (isMobile) {
    return (
      <div className="absolute top-0 left-0 right-0 z-[60] px-3 pt-3 flex flex-col gap-2 pointer-events-none">
        <div className="flex items-center gap-2">
          <div className="flex-1 min-w-0 pointer-events-auto">{children}</div>
          <AskButton compact open={chatOpen} onClick={toggleChat} hasUnread={hasUnread} />
        </div>
        {!chatOpen && (
          <div className="pointer-events-auto flex items-center gap-2 overflow-x-auto -mx-3 px-3 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <div className="flex items-center px-2 h-11 flex-shrink-0" style={SHELL}><LineStrip compact /></div>
            <div className="flex items-center gap-0.5 px-1 h-11 flex-shrink-0" style={SHELL}>{nav}</div>
            <div className="flex items-center px-1 h-11 flex-shrink-0" style={SHELL}><LangToggle /></div>
          </div>
        )}
      </div>
    )
  }

  const fade = {
    opacity:       chatOpen ? 0 : 1,
    transform:     chatOpen ? 'translateX(-12px)' : 'translateX(0)',
    pointerEvents: chatOpen ? 'none' : 'auto',
    transition:    'opacity 0.22s var(--ease-out), transform 0.22s var(--ease-out)',
  }

  return (
    <div className="absolute top-0 left-0 right-0 z-[60] flex items-center h-16 px-3 gap-2 overflow-visible pointer-events-none">
      <div className="flex-shrink-0 pointer-events-auto overflow-visible">{children}</div>

      <div className="hidden xl:flex items-center px-3 h-11 flex-shrink-0" style={{ ...SHELL, ...fade }}>
        <LineStrip />
      </div>

      <div className="flex-1 pointer-events-none" />

      <div className="flex items-center gap-0.5 px-1 h-11 flex-shrink-0" style={{ ...SHELL, ...fade }}>{nav}</div>

      <div className="hidden lg:flex items-center flex-shrink-0 h-11" style={{ ...SHELL, ...fade }}>
        <CityHud />
      </div>

      <div className="flex items-center gap-0.5 px-1 h-11 flex-shrink-0" style={{ ...SHELL, ...fade }}>
        <LangToggle />
        {!DEMO_MODE && (
          <>
            <div style={{ width: 1, height: 18, background: 'var(--line)', flexShrink: 0, margin: '0 4px' }} />
            <ProfileBtn />
          </>
        )}
      </div>

      <AskButton open={chatOpen} onClick={toggleChat} hasUnread={hasUnread} />
    </div>
  )
}
