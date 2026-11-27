import React, { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useTranslation } from 'react-i18next'
import { useMapStore } from '../../store/mapStore'

// One quiet line explaining where routes start when the visitor's location
// can't be used (outside Barcelona or permission denied).
export default function LocationNotice() {
  const { t } = useTranslation()
  const status = useMapStore((s) => s.locationStatus)
  const [shown, setShown] = useState(null)

  useEffect(() => {
    if (status !== 'outside' && status !== 'denied') return
    setShown(status)
    const id = setTimeout(() => setShown(null), 7000)
    return () => clearTimeout(id)
  }, [status])

  return (
    <AnimatePresence>
      {shown && (
        <motion.div
          role="status"
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          className="absolute left-1/2 -translate-x-1/2 top-[120px] md:top-[76px] z-[55] panel-glass px-3.5 py-2.5 text-[13px] max-w-[min(92vw,460px)] text-center"
          style={{ color: 'var(--ink-2)' }}
          onClick={() => setShown(null)}
        >
          {shown === 'outside' ? t('live.locationOutside') : t('live.locationDenied')}
        </motion.div>
      )}
    </AnimatePresence>
  )
}
