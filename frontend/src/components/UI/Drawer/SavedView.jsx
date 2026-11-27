import React, { useEffect, useState, useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { Icons } from '../icons'
import { useAuthStore } from '../../../store/authStore'
import { useRouteStore } from '../../../store/routeStore'
import { useMapStore } from '../../../store/mapStore'
import { useDrawerStore } from '../../../store/drawerStore'
import {
  fetchFavorites, addFavorite, deleteFavorite,
  fetchSavedRoutes, addSavedRoute, deleteSavedRoute,
} from '../../../services/api'
import CommuteView from './CommuteView'
import LocalPlaces from './LocalPlaces'

const TAB = { favs: 'favs', routes: 'routes', commutes: 'commutes' }

function EmptyState({ icon: Icon, title, description, highlightIcon: HighlightIcon, highlightText }) {
  return (
    <div className="px-6 py-12 flex flex-col items-center text-center gap-3">
      <div className="w-12 h-12 rounded-2xl flex items-center justify-center" style={{ background: 'rgba(243,185,95,0.1)', border: '1px solid rgba(243,185,95,0.2)' }}>
        <Icon size={20} style={{ color: '#F3B95F' }} />
      </div>
      <div>
        <p className="font-syne text-[14px] font-semibold mb-1" style={{ color: '#EDEFF2' }}>{title}</p>
        {description && (
          <p className="font-mono text-[11px] leading-relaxed max-w-[240px] mx-auto mt-2" style={{ color: '#8A939F' }}>
            {description}
          </p>
        )}
      </div>
      {HighlightIcon && highlightText && (
        <div className="mt-4 px-3 py-1.5 rounded-lg flex items-center gap-2" style={{ background: '#12161C', border: '1px solid #262C36' }}>
          <HighlightIcon size={12} style={{ color: '#8A939F' }} />
          <span className="font-mono text-[11px] uppercase tracking-[0.05em]" style={{ color: '#A3ABB6' }}>{highlightText}</span>
        </div>
      )}
    </div>
  )
}

function FavRow({ fav, onDelete, onSelect }) {
  return (
    <li
      onClick={() => onSelect(fav)}
      className="flex cursor-pointer transition-colors group"
      style={{ borderBottom: '1px solid #171B22' }}
    >
      <div className="w-[3px] flex-shrink-0 self-stretch group-hover:bg-[#F3B95F] transition-colors" />
      <div className="flex items-start gap-3 px-3.5 py-3 flex-1 min-w-0">
        <div className="w-7 h-7 rounded-md flex items-center justify-center flex-shrink-0" style={{ background: '#262C36', color: '#A3ABB6' }}>
          <Icons.pin size={12} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-syne text-[13px] font-medium truncate" style={{ color: '#EDEFF2' }}>{fav.name}</p>
          {fav.address && (
            <p className="font-mono text-[11px] truncate mt-0.5" style={{ color: '#8A939F' }}>{fav.address}</p>
          )}
        </div>
        <button
          onClick={e => { e.stopPropagation(); onDelete(fav.id) }}
          className="opacity-0 group-hover:opacity-100 transition-opacity w-6 h-6 flex items-center justify-center rounded flex-shrink-0"
          style={{ color: '#8A939F' }}
          onMouseEnter={e => { e.currentTarget.style.color = '#FF5D63' }}
          onMouseLeave={e => { e.currentTarget.style.color = '#8A939F' }}
        >
          <Icons.close size={10} />
        </button>
      </div>
    </li>
  )
}

function RouteRow({ route, onDelete, onLoad }) {
  const modeColor = { foot: '#ffffff', bicing: '#4CC38A', bus: '#ff6b35', car: '#FF9F43' }
  const color = modeColor[route.mode] ?? '#A3ABB6'

  return (
    <li
      onClick={() => onLoad(route)}
      className="flex cursor-pointer transition-colors group"
      style={{ borderBottom: '1px solid #171B22' }}
    >
      <div className="w-[3px] flex-shrink-0 self-stretch group-hover:bg-[#F3B95F] transition-colors" />
      <div className="flex items-start gap-3 px-3.5 py-3 flex-1 min-w-0">
        <div className="w-7 h-7 rounded-md flex items-center justify-center flex-shrink-0 font-mono text-[11px] font-bold" style={{ background: color + '18', color, border: `1px solid ${color}33` }}>
          {route.mode === 'foot' ? 'PE' : route.mode === 'bicing' ? 'BC' : route.mode === 'metro' ? 'ME' : route.mode === 'bus' ? 'BU' : 'CO'}
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-syne text-[13px] font-medium truncate" style={{ color: '#EDEFF2' }}>{route.name ?? route.to_label}</p>
          <p className="font-mono text-[11px] truncate mt-0.5" style={{ color: '#8A939F' }}>
            {route.from_label} → {route.to_label}
          </p>
        </div>
        <button
          onClick={e => { e.stopPropagation(); onDelete(route.id) }}
          className="opacity-0 group-hover:opacity-100 transition-opacity w-6 h-6 flex items-center justify-center rounded flex-shrink-0"
          style={{ color: '#8A939F' }}
          onMouseEnter={e => { e.currentTarget.style.color = '#FF5D63' }}
          onMouseLeave={e => { e.currentTarget.style.color = '#8A939F' }}
        >
          <Icons.close size={10} />
        </button>
      </div>
    </li>
  )
}

export default function SavedView() {
  const { t } = useTranslation()
  const isLogged = useAuthStore(s => s.isLogged)
  const [tab,      setTab]      = useState(TAB.favs)
  const [favs,     setFavs]     = useState([])
  const [routes,   setRoutes]   = useState([])
  const [loading,  setLoading]  = useState(false)
  const flyTo         = useMapStore(s => s.flyTo)
  const openPlace     = useDrawerStore(s => s.openPlace)
  const setChatRequest = useRouteStore(s => s.setChatRequest)

  const load = useCallback(async () => {
    if (!isLogged) return
    setLoading(true)
    try {
      const [f, r] = await Promise.all([fetchFavorites(), fetchSavedRoutes()])
      setFavs(Array.isArray(f) ? f : (f?.data ?? []))
      setRoutes(Array.isArray(r) ? r : (r?.data ?? []))
    } catch { /* silent */ } finally {
      setLoading(false)
    }
  }, [isLogged])

  useEffect(() => { load() }, [load])

  const handleDeleteFav = async (id) => {
    await deleteFavorite(id)
    setFavs(prev => prev.filter(f => f.id !== id))
  }

  const handleDeleteRoute = async (id) => {
    await deleteSavedRoute(id)
    setRoutes(prev => prev.filter(r => r.id !== id))
  }

  const handleSelectFav = (fav) => {
    flyTo({ lat: fav.lat, lng: fav.lng, zoom: 16 })
    openPlace({ kind: 'fav', id: fav.id, name: fav.name, lat: fav.lat, lng: fav.lng, address: fav.address })
  }

  const handleLoadRoute = (route) => {
    setChatRequest({
      origin:      { lat: route.from_lat, lng: route.from_lng, label: route.from_label },
      destination: { lat: route.to_lat,   lng: route.to_lng,   label: route.to_label  },
      mode:        route.mode ?? 'foot',
    })
    flyTo({ lat: route.to_lat, lng: route.to_lng, zoom: 14 })
  }

  if (!isLogged) {
    return <LocalPlaces />
  }

  return (
    <>
      {/* Tabs */}
      <div className="flex px-3 pt-2.5 pb-0 gap-1" style={{ borderBottom: '1px solid #262C36' }}>
        {[
          { id: TAB.favs,     label: t('drawer.savedView.favs') },
          { id: TAB.routes,   label: t('drawer.savedView.routes') },
          { id: TAB.commutes, label: t('drawer.savedView.commutes') },
        ].map(tabItem => (
          <button
            key={tabItem.id}
            onClick={() => setTab(tabItem.id)}
            className="px-3 pb-2.5 font-syne text-[12px] font-medium transition-colors relative"
            style={{ color: tab === tabItem.id ? '#EDEFF2' : '#8A939F' }}
          >
            {tabItem.label}
            {tab === tabItem.id && (
              <span className="absolute bottom-0 left-0 right-0 h-[2px] rounded-full" style={{ background: '#F3B95F' }} />
            )}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto min-h-0">
        {loading && (
          <div className="px-6 py-12 flex justify-center gap-1.5">
            {[0, 140, 280].map(d => (
              <span key={d} className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: '#F3B95F', animationDelay: `${d}ms` }} />
            ))}
          </div>
        )}

        {!loading && tab === TAB.favs && (
          favs.length === 0
            ? <EmptyState icon={Icons.pin} title={t('drawer.savedView.noFavsTitle')} description={t('drawer.savedView.noFavsDesc')} highlightIcon={Icons.pin} highlightText={t('drawer.savedView.pressSaveBtn')} />
            : <ul>{favs.map(f => <FavRow key={f.id} fav={f} onDelete={handleDeleteFav} onSelect={handleSelectFav} />)}</ul>
        )}

        {!loading && tab === TAB.routes && (
          routes.length === 0
            ? <EmptyState icon={Icons.search} title={t('drawer.savedView.noRoutesTitle')} description={t('drawer.savedView.noRoutesDesc')} highlightIcon={Icons.bookmark} highlightText={t('drawer.savedView.pressSaveBtn')} />
            : <ul>{routes.map(r => <RouteRow key={r.id} route={r} onDelete={handleDeleteRoute} onLoad={handleLoadRoute} />)}</ul>
        )}

        {tab === TAB.commutes && <CommuteView />}
      </div>
    </>
  )
}
