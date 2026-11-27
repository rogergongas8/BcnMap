import React from 'react'
import { useTranslation } from 'react-i18next'

const C = {
  orange: '#F3B95F',
  blue:   '#4C9BFF',
  green:  '#4CC38A',
  amber:  '#FF9F43',
  red:    '#FF5D63',
  purple: '#8B6AD4',
}

function Card({ accent, children }) {
  return (
    <div className="flex overflow-hidden pointer-events-none"
      style={{ background: '#0E1116', border: '1px solid #262C36', borderRadius: 8, minWidth: 200, maxWidth: 260, boxShadow: '0 4px 24px rgba(0,0,0,0.6)' }}
    >
      <div className="w-[3px] flex-shrink-0" style={{ background: accent, borderRadius: '2px 0 0 2px' }} />
      <div className="flex-1 min-w-0 p-3">{children}</div>
    </div>
  )
}

function Label({ children }) {
  return <p className="font-mono text-[10px] uppercase tracking-[0.14em] mb-0.5" style={{ color: '#555' }}>{children}</p>
}

function MiniBar({ pct, color }) {
  return (
    <div className="h-[2px] w-full rounded-full mt-1" style={{ background: '#262C36' }}>
      <div className="h-full rounded-full" style={{ width: `${Math.min(100, Math.max(0, pct))}%`, background: color }} />
    </div>
  )
}

function ArrivalPill({ mins }) {
  const color = mins <= 1 ? C.green : mins <= 5 ? C.amber : '#888'
  return (
    <span className="font-mono text-[11px] font-semibold tabular-nums" style={{ color }}>
      {mins <= 0 ? 'ara' : `${mins}'`}
    </span>
  )
}

function BusTooltip({ object }) {
  const { t } = useTranslation()
  const buses = object.buses ?? []
  return (
    <Card accent={C.orange}>
      <Label>{t('tooltip.busStop')}</Label>
      <p className="font-syne text-[13px] font-medium truncate mb-2" style={{ color: '#EDEFF2' }}>{object.stop_name}</p>
      {object.address && (
        <p className="font-mono text-[11px] truncate mb-2" style={{ color: '#555' }}>{object.address}</p>
      )}
      {object.loading ? (
        <p className="font-mono text-[11px]" style={{ color: '#555' }}>{t('tooltip.loading')}</p>
      ) : buses.length === 0 ? (
        <p className="font-mono text-[11px]" style={{ color: '#555' }}>{t('tooltip.noRealtime')}</p>
      ) : (
        <div className="flex flex-col gap-1.5">
          {buses.slice(0, 5).map((b, i) => (
            <div key={i} className="flex items-center gap-2">
              <span className="font-mono text-[11px] font-bold px-1.5 py-0.5 rounded flex-shrink-0"
                style={{ background: C.orange, color: '#fff', minWidth: 26, textAlign: 'center' }}>
                {b.line}
              </span>
              <span className="font-mono text-[11px] truncate flex-1" style={{ color: '#888' }}>{b.dest}</span>
              <div className="flex items-center gap-1.5 flex-shrink-0">
                {(b.arrivals ?? []).slice(0, 2).map((mins, j) => (
                  <React.Fragment key={j}>
                    {j > 0 && <span style={{ color: '#6B7480' }}>·</span>}
                    <ArrivalPill mins={mins} />
                  </React.Fragment>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </Card>
  )
}

function MetroTooltip({ object }) {
  const { t } = useTranslation()
  const lines  = object.lines  ?? []
  const trains = object.trains ?? []
  const primaryColor = lines[0]?.color ? `#${lines[0].color.replace(/^#/, '')}` : C.purple

  // Group API trains by line name for easy lookup
  const trainsByLine = {}
  for (const t of trains) {
    if (!trainsByLine[t.line]) trainsByLine[t.line] = []
    trainsByLine[t.line].push(t)
  }

  return (
    <Card accent={primaryColor}>
      {/* Station header */}
      <div className="flex items-center gap-1.5 mb-1.5 flex-wrap">
        {lines.map((l, i) => (
          <span key={i} className="font-mono text-[11px] font-bold px-1.5 py-0.5 rounded"
            style={{ background: `#${l.color.replace(/^#/, '')}`, color: '#fff' }}>
            {l.name}
          </span>
        ))}
        <span className="font-mono text-[10px] uppercase tracking-[0.12em]" style={{ color: '#555' }}>{t('tooltip.operational')}</span>
      </div>
      <p className="font-syne text-[13px] font-medium truncate mb-2" style={{ color: '#EDEFF2' }}>{object.station_name}</p>

      {object.loading ? (
        <p className="font-mono text-[11px]" style={{ color: '#555' }}>{t('tooltip.loading')}</p>
      ) : trains.length === 0 ? (
        <p className="font-mono text-[11px]" style={{ color: '#555' }}>{t('tooltip.noRealtime')}</p>
      ) : (
        <div className="flex flex-col gap-2.5">
          {lines.map((l, li) => {
            const lineColor = `#${l.color.replace(/^#/, '')}`
            const lineTrains = trainsByLine[l.name] ?? []
            return (
              <div key={li}>
                <div className="flex items-center gap-1.5 mb-1">
                  <div className="w-[3px] h-3 rounded-full flex-shrink-0" style={{ background: lineColor }} />
                  <span className="font-mono text-[11px] uppercase tracking-[0.1em]" style={{ color: lineColor }}>{l.name}</span>
                  <div className="flex-1 h-px" style={{ background: '#1A1A1A' }} />
                </div>
                {lineTrains.length === 0 ? (
                  <p className="font-mono text-[11px]" style={{ color: '#444' }}>{t('tooltip.noData')}</p>
                ) : (
                  <div className="flex flex-col gap-1">
                    {lineTrains.slice(0, 2).map((tr, i) => (
                      <div key={i} className="flex items-center gap-2">
                        <span className="font-mono text-[11px] truncate flex-1" style={{ color: '#888' }}>{tr.dest}</span>
                        <div className="flex items-center gap-1.5 flex-shrink-0">
                          {(tr.arrivals ?? []).slice(0, 2).map((mins, j) => (
                            <React.Fragment key={j}>
                              {j > 0 && <span style={{ color: '#6B7480' }}>·</span>}
                              <ArrivalPill mins={mins} />
                            </React.Fragment>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </Card>
  )
}

function BicingTooltip({ object }) {
  const { t } = useTranslation()
  const bikes  = object.bikes  ?? 0
  const ebikes = object.ebikes ?? 0
  const docks  = object.docks  ?? 0
  const total  = bikes + ebikes + docks
  const pct    = total > 0 ? Math.round(((bikes + ebikes) / total) * 100) : 0
  const isActive = object.status === 'active' || object.status == null

  return (
    <Card accent={isActive ? C.orange : '#555'}>
      <div className="flex items-center justify-between mb-1">
        <Label>{t('tooltip.bicingStation')}</Label>
        <span className="font-mono text-[10px] uppercase tracking-[0.1em] px-1.5 py-0.5 rounded"
          style={{ background: isActive ? '#F3B95F18' : '#12161C', color: isActive ? C.orange : '#555', border: `1px solid ${isActive ? '#F3B95F44' : '#262C36'}` }}>
          {isActive ? t('tooltip.active') : t('tooltip.inactive')}
        </span>
      </div>
      <p className="font-syne text-[13px] font-medium truncate mb-2.5" style={{ color: '#EDEFF2' }}>{object.name}</p>
      <div className="flex gap-4">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.1em] mb-0.5" style={{ color: '#555' }}>{t('tooltip.mechanical')}</p>
          <p className="font-mono text-[16px] font-semibold leading-none" style={{ color: C.orange }}>{bikes}</p>
        </div>
        {ebikes > 0 && (
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.1em] mb-0.5" style={{ color: '#555' }}>{t('tooltip.ebikes')}</p>
            <p className="font-mono text-[16px] font-semibold leading-none" style={{ color: C.green }}>{ebikes}</p>
          </div>
        )}
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.1em] mb-0.5" style={{ color: '#555' }}>{t('tooltip.docks')}</p>
          <p className="font-mono text-[16px] font-semibold leading-none" style={{ color: '#888' }}>{docks}</p>
        </div>
      </div>
      <MiniBar pct={pct} color={C.orange} />
      <p className="font-mono text-[11px] mt-1" style={{ color: '#555' }}>{t('tooltip.available', { n: bikes + ebikes, total })}</p>
    </Card>
  )
}

function EventTooltip({ object }) {
  const { t, i18n } = useTranslation()
  const color    = EVENT_COLORS[object.category] ?? EVENT_COLORS.altres
  const catLabel = t(`tooltip.events.${object.category}`, { defaultValue: object.category })

  const formatDate = (iso) => {
    if (!iso) return null
    const d = new Date(iso + 'T00:00:00')
    const today = new Date(); today.setHours(0,0,0,0)
    const tomorrow = new Date(today); tomorrow.setDate(tomorrow.getDate() + 1)
    if (d.getTime() === today.getTime())    return t('tooltip.today')
    if (d.getTime() === tomorrow.getTime()) return t('tooltip.tomorrow')
    return d.toLocaleDateString(i18n.language || 'ca', { day: 'numeric', month: 'short' })
  }

  const dateStr = object.start
    ? formatDate(object.start) + (object.end && object.end !== object.start ? ` → ${formatDate(object.end)}` : '')
    : null

  return (
    <Card accent={color}>
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <span
          className="font-mono text-[10px] uppercase tracking-[0.12em] px-1.5 py-0.5 rounded"
          style={{ background: color + '22', color, border: `1px solid ${color}44` }}
        >
          {catLabel}
        </span>
        {object.url && (
          <span className="font-mono text-[10px]" style={{ color: '#353C47' }}>↗</span>
        )}
      </div>

      <p className="font-syne text-[13px] font-medium leading-snug" style={{ color: '#EDEFF2' }}>
        {object.title}
      </p>

      {object.place && (
        <p className="font-mono text-[11px] truncate mt-0.5" style={{ color: '#666' }}>
          {object.place}
        </p>
      )}

      {(dateStr || object.time) && (
        <p className="font-mono text-[11px] mt-1.5" style={{ color: '#555' }}>
          {dateStr}{object.time ? ` · ${object.time}h` : ''}
        </p>
      )}

      <p className="font-mono text-[10px] mt-2" style={{ color: '#353C47' }}>
        {t('tooltip.clickDetails')}
      </p>
    </Card>
  )
}

const EVENT_COLORS = {
  musica:      '#FF9F43',
  esport:      '#4CC38A',
  cultura:     '#8B6AD4',
  gastronomia: '#F3B95F',
  familia:     '#4C9BFF',
  altres:      '#6B7480',
}

function TrafficTooltip({ object }) {
  const { t } = useTranslation()
  const estado = object.estado ?? ''
  const color  = estado === 'fluido' ? C.green : estado === 'lento' ? C.amber : estado === 'congestionado' ? C.red : '#FF5D63'
  const label = t(`tooltip.traffic.${estado}`, { defaultValue: estado.toUpperCase() })

  return (
    <Card accent={color}>
      <Label>{t('tooltip.trafficIncident')}</Label>
      <p className="font-syne text-[13px] font-medium truncate mb-1.5" style={{ color: '#EDEFF2' }}>{object.name}</p>
      <span className="font-mono text-[11px] uppercase tracking-[0.1em] px-1.5 py-0.5 rounded"
        style={{ background: color + '18', color, border: `1px solid ${color}44` }}>
        {label}
      </span>
      {object.velocidad != null && (
        <p className="font-mono text-[11px] mt-2" style={{ color: '#555' }}>
          {t('tooltip.speed')}<span style={{ color: '#EDEFF2' }}>{object.velocidad} km/h</span>
        </p>
      )}
    </Card>
  )
}

export default function Tooltip({ info }) {
  if (!info?.object) return null

  const { x, y, object } = info

  let content
  if (object.type === 'event') {
    content = <EventTooltip object={object} />
  } else if (object.type === 'metro' || object.type === 'tram' || object.type === 'fgc') {
    content = <MetroTooltip object={object} />
  } else if (object.type === 'bus') {
    content = <BusTooltip object={object} />
  } else if (object.bikes != null) {
    content = <BicingTooltip object={object} />
  } else {
    content = <TrafficTooltip object={object} />
  }

  return (
    <div className="absolute z-50 pointer-events-none" style={{ left: x + 14, top: y - 14 }}>
      {content}
    </div>
  )
}
