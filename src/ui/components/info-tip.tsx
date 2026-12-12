import type { ComponentChildren } from 'preact'
import { useEffect, useRef, useState } from 'preact/hooks'

interface InfoTipProps {
  label: string
  children: ComponentChildren
  onToggle?: (open: boolean) => void
  onPress?: () => void
  pressed?: boolean
  title?: string
}

export function InfoTip({ label, children, onToggle, onPress, pressed, title }: InfoTipProps) {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    if (!open) return
    onToggle?.(true)
    return () => onToggle?.(false)
  }, [open])
  useEffect(() => {
    if (!open) return
    const closeFromOutside = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false)
    }
    addEventListener('pointerdown', closeFromOutside)
    return () => removeEventListener('pointerdown', closeFromOutside)
  }, [open])
  return (
    <span
      ref={root}
      class="info-tip"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onKeyDown={(event) => {
        if (event.key === 'Escape') setOpen(false)
      }}
    >
      <button
        type="button"
        class="info-tip-button"
        aria-label={label}
        aria-expanded={open}
        aria-pressed={pressed}
        title={title}
        onClick={() => {
          setOpen(true)
          onPress?.()
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
      >
        i
      </button>
      {open && (
        <div class="info-tip-panel" role="tooltip">
          {children}
        </div>
      )}
    </span>
  )
}
