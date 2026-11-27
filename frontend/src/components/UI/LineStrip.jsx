import React from 'react'
import { useTranslation } from 'react-i18next'
import { useDataStore } from '../../store/dataStore'
import { useDrawerStore } from '../../store/drawerStore'
import { useMapStore } from '../../store/mapStore'

// Official TMB order: L1…L5, then the L9/L10/L11 family.
const lineOrder = (name) => {
  const n = parseInt(String(name).replace(/\D/g, ''), 10)
  return Number.isNaN(n) ? 99 : n
}

// Dark ink on light line colours (L4 yellow, L11 lime), white elsewhere.
const inkFor = (hex) => {
  const c = hex.replace('#', '')
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(c.slice(i, i + 2), 16) / 255)
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b
  return lum > 0.55 ? '#0E1116' : '#FFFFFF'
}

/**
 * The signature element of "Ciutat de nit": metro lines as roundels in their
 * official colours, each carrying its live service state. Tapping a line opens
 * the alerts and turns the metro layer on.
 */
export default function LineStrip({ compact = false }) {
  const { t } = useTranslation()
  const lines        = useDataStore((s) => s.metroLines)
  const disruptions  = useDataStore((s) => s.disruptions)
  const openDisruptions = useDrawerStore((s) => s.openDisruptions)
  const { activeLayers, toggleLayer } = useMapStore()

  if (!lines?.length) return null

  const issuesByLine = disruptions.reduce((acc, d) => {
    const key = String(d.line ?? '').toUpperCase()
    acc[key] = (acc[key] ?? 0) + 1
    return acc
  }, {})
  const total = disruptions.length
  const sorted = [...lines].sort((a, b) => lineOrder(a.name) - lineOrder(b.name))

  const onLine = () => {
    if (!activeLayers.includes('metro')) toggleLayer('metro')
    openDisruptions()
  }

  return (
    <div
      className="flex items-center gap-2"
      role="group"
      aria-label={total ? t('live.metroIssues', { count: total }) : t('live.metroOk')}
    >
      <ul className="flex items-center gap-1.5">
        {sorted.map((line) => {
          const color = `#${String(line.color ?? '888888').replace('#', '')}`
          const issues = issuesByLine[String(line.name).toUpperCase()] ?? 0
          const label = issues
            ? t('live.lineIssue', { line: line.name })
            : t('live.lineNormal', { line: line.name })
          return (
            <li key={line.name}>
              <button
                type="button"
                onClick={onLine}
                title={label}
                aria-label={label}
                className="relative flex items-center justify-center rounded-full font-semibold transition-transform duration-150 hover:-translate-y-px active:translate-y-0"
                style={{
                  width: compact ? 28 : 26,
                  height: compact ? 28 : 26,
                  fontSize: 11,
                  letterSpacing: '-0.01em',
                  background: color,
                  color: inkFor(color),
                  boxShadow: issues
                    ? '0 0 0 2px var(--night-1), 0 0 0 4px var(--warn)'
                    : '0 0 0 2px var(--night-1)',
                }}
              >
                {line.name}
                {issues > 0 && (
                  <span
                    aria-hidden="true"
                    className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full"
                    style={{ background: 'var(--warn)', boxShadow: '0 0 0 2px var(--night-1)' }}
                  />
                )}
              </button>
            </li>
          )
        })}
      </ul>
      {!compact && (
        <span className="text-[12px] whitespace-nowrap pl-1" style={{ color: total ? 'var(--warn)' : 'var(--ink-3)' }}>
          {total ? t('live.metroIssues', { count: total }) : t('live.metroOk')}
        </span>
      )}
    </div>
  )
}
