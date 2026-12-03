import { Icon } from '@iconify/react'

/* Cards de big numbers por status, clicáveis (filtram a lista). Ícone e
   rótulo no topo; o número embaixo, em destaque. */
export type CardTom = 'success' | 'primary' | 'warning' | 'danger' | 'neutral'
export interface CardStatusDef<K extends string> { valor: K; label: string; icon: string; tom: CardTom; titulo?: string }

const ICONE: Record<CardTom, string> = {
  success: 'bg-success-bg text-success-ink', primary: 'bg-primary-50 text-primary dark:text-primary-300',
  warning: 'bg-warning-bg text-warning-ink', danger: 'bg-danger-bg text-danger-ink', neutral: 'bg-surface-2 text-ink-secondary',
}
const ATIVO: Record<CardTom, string> = {
  success: 'border-success bg-success-bg', primary: 'border-primary bg-primary-50',
  warning: 'border-warning bg-warning-bg', danger: 'border-danger bg-danger-bg', neutral: 'border-border-strong bg-surface-2',
}
const COLUNAS: Record<number, string> = {
  1: 'grid-cols-2 sm:grid-cols-4', 2: 'grid-cols-2 sm:grid-cols-4', 3: 'grid-cols-2 sm:grid-cols-3',
  4: 'grid-cols-2 sm:grid-cols-4', 5: 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5', 6: 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-6',
}

export function CardsStatus<K extends string>({ cards, contagem, selecionado, onSelecionar }: {
  cards: CardStatusDef<K>[]; contagem: Partial<Record<K, number>>; selecionado: K | 'todos'; onSelecionar: (v: K | 'todos') => void
}) {
  return (
    <div className={`mb-4 grid gap-2.5 ${COLUNAS[cards.length] ?? 'grid-cols-2 sm:grid-cols-4 xl:grid-cols-7'}`}>
      {cards.map((c) => {
        const sel = selecionado === c.valor
        return (
          <button key={c.valor} onClick={() => onSelecionar(sel ? 'todos' : c.valor)} aria-pressed={sel} title={c.titulo}
            className={`flex min-w-0 flex-col gap-2.5 rounded-lg border px-3.5 py-3 text-left transition-colors ${sel ? ATIVO[c.tom] : 'border-border bg-surface hover:bg-surface-hover'}`}>
            <span className="flex min-w-0 items-center gap-1.5">
              <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md ${ICONE[c.tom]}`}><Icon icon={c.icon} width={14} aria-hidden /></span>
              <span className="truncate text-[12.5px] font-medium text-ink-secondary">{c.label}</span>
            </span>
            <span className="font-heading text-[26px] font-bold leading-none text-ink">{contagem[c.valor] ?? 0}</span>
          </button>
        )
      })}
    </div>
  )
}
