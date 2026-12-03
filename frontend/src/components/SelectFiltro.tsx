import type { ReactNode } from 'react'
import { Icon } from '@iconify/react'

/* Select nativo com a seta desenhada por nós, com respiro da borda. */
export function SelectFiltro({ value, onChange, rotulo, className = '', children }: { value: string; onChange: (v: string) => void; rotulo: string; className?: string; children: ReactNode }) {
  return (
    <div className={`relative ${className}`}>
      <select value={value} onChange={(e) => onChange(e.target.value)} aria-label={rotulo}
        className="w-full appearance-none rounded border-[1.5px] border-border bg-surface py-2.5 pl-3 pr-10 text-sm text-ink outline-none focus:border-primary">
        {children}
      </select>
      <Icon icon="ph:caret-down-bold" width={14} aria-hidden className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-ink-muted" />
    </div>
  )
}
