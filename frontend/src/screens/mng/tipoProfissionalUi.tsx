import { useId } from 'react'
import { Icon } from '@iconify/react'
import type { MngCampoTipo, MngTipoArea, MngTipoStatus, MngTriagemTipo, MngTriagemUso } from '../../types'

/* Rótulos e controles de formulário do CRUD de tipos de profissional.
   Regra: todo controle tem rótulo visível fora do campo; o placeholder só
   mostra exemplo, nunca a instrução. */

export const AREA_LABEL: Record<MngTipoArea, string> = { mente: 'Mente', corpo: 'Corpo' }
export const STATUS_TIPO_LABEL: Record<MngTipoStatus, string> = { rascunho: 'Rascunho', ativo: 'Ativo', inativo: 'Inativo', arquivado: 'Arquivado' }
export const STATUS_TIPO_TONE: Record<MngTipoStatus, 'warning' | 'success' | 'neutral'> = { rascunho: 'warning', ativo: 'success', inativo: 'neutral', arquivado: 'neutral' }

export const CAMPO_TIPO_LABEL: Record<MngCampoTipo, string> = {
  text: 'Texto curto', textarea: 'Texto longo', select: 'Seleção única', multiselect: 'Múltipla seleção',
  number: 'Número', date: 'Data', boolean: 'Sim ou não', url: 'Link', file: 'Anexo (arquivo)',
}
export const CAMPO_TIPO_ICON: Record<MngCampoTipo, string> = {
  text: 'ph:text-aa-bold', textarea: 'ph:text-align-left-bold', select: 'ph:radio-button-bold', multiselect: 'ph:check-square-bold',
  number: 'ph:hash-bold', date: 'ph:calendar-blank-bold', boolean: 'ph:toggle-left-bold', url: 'ph:link-bold', file: 'ph:paperclip-bold',
}
export const CAMPO_COM_OPCOES: MngCampoTipo[] = ['select', 'multiselect']
export const CAMPO_COM_PLACEHOLDER: MngCampoTipo[] = ['text', 'textarea', 'number', 'url']

export const TRIAGEM_TIPO_LABEL: Record<MngTriagemTipo, string> = {
  aberta: 'Resposta aberta', escala: 'Escala (0 a 10)', unica: 'Escolha única', multipla: 'Múltipla escolha',
}
export const TRIAGEM_COM_OPCOES: MngTriagemTipo[] = ['unica', 'multipla']

export const USO_LABEL: Record<MngTriagemUso, string> = { filtro: 'Filtra', pontua: 'Pontua', informativa: 'Informativa' }
export const USO_ICON: Record<MngTriagemUso, string> = { filtro: 'ph:funnel-bold', pontua: 'ph:star-bold', informativa: 'ph:info-bold' }
export const USO_TONE: Record<MngTriagemUso, 'primary' | 'success' | 'neutral'> = { filtro: 'primary', pontua: 'success', informativa: 'neutral' }

export const inputCls = 'min-h-[44px] w-full rounded border-[1.5px] border-border bg-surface px-3.5 py-2.5 text-sm text-ink outline-none transition-colors placeholder:text-ink-muted hover:border-border-strong focus:border-primary'

/** Campo com rótulo visível + ajuda opcional abaixo do controle. */
export function Campo({ label, ajuda, opcional, children }: { label: string; ajuda?: string; opcional?: boolean; children: (p: { id: string; 'aria-describedby'?: string }) => React.ReactNode }) {
  const id = useId()
  const hintId = ajuda ? `${id}-ajuda` : undefined
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-[13px] font-semibold text-ink">
        {label}{opcional && <span className="font-normal text-ink-muted"> (opcional)</span>}
      </label>
      {children({ id, 'aria-describedby': hintId })}
      {ajuda && <p id={hintId} className="mt-1.5 text-[12px] leading-snug text-ink-secondary">{ajuda}</p>}
    </div>
  )
}

/** Lista nativa estilizada — acessível por teclado e leitores de tela. */
export function SelectNativo({ value, onChange, opcoes, ...rest }: { value: string; onChange: (v: string) => void; opcoes: { v: string; l: string; disabled?: boolean }[]; id?: string; 'aria-describedby'?: string; disabled?: boolean }) {
  return (
    <div className="relative">
      <select {...rest} value={value} onChange={(e) => onChange(e.target.value)} className={`${inputCls} appearance-none pr-9 disabled:cursor-not-allowed disabled:bg-surface-2 disabled:text-ink-secondary`}>
        {opcoes.map((o) => <option key={o.v} value={o.v} disabled={o.disabled}>{o.l}</option>)}
      </select>
      <Icon icon="ph:caret-down-bold" width={14} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted" aria-hidden />
    </div>
  )
}

/** Liga/desliga com role=switch e descrição. */
export function Interruptor({ on, onChange, label, desc, disabled }: { on: boolean; onChange: (v: boolean) => void; label: string; desc?: string; disabled?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={on} disabled={disabled} onClick={() => onChange(!on)}
      className="flex w-full items-start gap-3 rounded-lg border border-border bg-surface px-3.5 py-3 text-left transition-colors hover:bg-surface-hover disabled:opacity-50">
      <span className={`mt-0.5 flex h-5 w-9 shrink-0 items-center rounded-pill p-0.5 transition-colors ${on ? 'bg-primary' : 'bg-surface-2 ring-1 ring-inset ring-border-strong'}`}>
        <span className={`h-4 w-4 rounded-full bg-white shadow-xs transition-transform ${on ? 'translate-x-4' : ''}`} />
      </span>
      <span className="min-w-0">
        <span className="block text-[13px] font-semibold text-ink">{label}</span>
        {desc && <span className="block text-[12px] leading-snug text-ink-secondary">{desc}</span>}
      </span>
    </button>
  )
}

/** Escolha entre poucas opções, com descrição em cada uma (radio nativo). */
export function OpcoesRadio<T extends string>({ legenda, valor, onChange, opcoes, colunas = 1 }: {
  legenda: string; valor: T; onChange: (v: T) => void; colunas?: 1 | 2 | 3
  opcoes: { v: T; l: string; desc?: string; icon?: string; disabled?: boolean }[]
}) {
  const name = useId()
  const grid = colunas === 3 ? 'sm:grid-cols-3' : colunas === 2 ? 'sm:grid-cols-2' : ''
  return (
    <fieldset>
      <legend className="mb-1.5 text-[13px] font-semibold text-ink">{legenda}</legend>
      <div className={`grid gap-2 ${grid}`}>
        {opcoes.map((o) => {
          const on = valor === o.v
          return (
            <label key={o.v} className={`flex cursor-pointer items-start gap-2.5 rounded-lg border-[1.5px] px-3 py-2.5 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary/40 ${on ? 'border-primary bg-primary-50' : 'border-border bg-surface hover:border-border-strong'} ${o.disabled ? 'pointer-events-none opacity-45' : ''}`}>
              <input type="radio" name={name} className="sr-only" checked={on} disabled={o.disabled} onChange={() => onChange(o.v)} />
              <span className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-[1.5px] ${on ? 'border-primary' : 'border-border-strong'}`} aria-hidden>
                {on && <span className="h-2 w-2 rounded-full bg-primary" />}
              </span>
              <span className="min-w-0">
                <span className="flex items-center gap-1.5 text-[13px] font-semibold text-ink">{o.icon && <Icon icon={o.icon} width={14} className="text-primary dark:text-primary-300" aria-hidden />}{o.l}</span>
                {o.desc && <span className="mt-0.5 block text-[12px] leading-snug text-ink-secondary">{o.desc}</span>}
              </span>
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}

/** Caixa de seleção nativa com rótulo e descrição. */
export function Marcar({ on, onChange, label, desc, disabled }: { on: boolean; onChange: (v: boolean) => void; label: string; desc?: string; disabled?: boolean }) {
  return (
    <label className={`flex cursor-pointer items-start gap-2.5 ${disabled ? 'pointer-events-none opacity-45' : ''}`}>
      <input type="checkbox" checked={on} disabled={disabled} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
      <span className={`mt-0.5 flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[5px] border-[1.5px] transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-primary/40 ${on ? 'border-primary bg-primary text-white' : 'border-border-strong bg-surface'}`} aria-hidden>
        {on && <Icon icon="ph:check-bold" width={11} />}
      </span>
      <span className="min-w-0">
        <span className="block text-[13px] font-semibold text-ink">{label}</span>
        {desc && <span className="block text-[12px] leading-snug text-ink-secondary">{desc}</span>}
      </span>
    </label>
  )
}

/** Editor de lista de opções: cada linha tem rótulo acessível e número visível. */
/** `fixas`: as N primeiras opções já foram usadas em respostas — podem ser renomeadas, não removidas. */
export function OpcoesEditor({ opcoes, onChange, legenda = 'Opções', fixas = 0 }: { opcoes: string[]; onChange: (v: string[]) => void; legenda?: string; fixas?: number }) {
  const lista = opcoes.length ? opcoes : ['']
  return (
    <fieldset className="rounded-lg border border-border bg-surface-2 p-3">
      <legend className="px-1 text-[13px] font-semibold text-ink">{legenda}</legend>
      <ol className="flex flex-col gap-1.5">
        {lista.map((o, i) => (
          <li key={i} className="flex items-center gap-2">
            <span className="w-5 shrink-0 text-right font-mono text-[11.5px] text-ink-muted" aria-hidden>{i + 1}.</span>
            <input className={inputCls} value={o} aria-label={`Opção ${i + 1}`} onChange={(e) => onChange(lista.map((x, j) => (j === i ? e.target.value : x)))}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); onChange([...lista, '']) } }} />
            {i < fixas
              ? <span className="flex h-9 w-9 shrink-0 items-center justify-center text-ink-muted" title="Já usada por profissionais: pode renomear, não remover"><Icon icon="ph:lock-simple-bold" width={13} aria-label="Opção em uso, não pode ser removida" /></span>
              : <button type="button" onClick={() => onChange(lista.filter((_, j) => j !== i))} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-surface-hover hover:text-danger-ink" aria-label={`Remover opção ${i + 1}`}><Icon icon="ph:x-bold" width={14} aria-hidden /></button>}
          </li>
        ))}
      </ol>
      <button type="button" onClick={() => onChange([...lista, ''])} className="ml-7 mt-2 inline-flex items-center gap-1 text-[12.5px] font-medium text-primary hover:underline dark:text-primary-300"><Icon icon="ph:plus-bold" width={12} aria-hidden /> Adicionar opção</button>
      <p className="ml-7 mt-1 text-[11.5px] text-ink-muted">Dica: Enter adiciona a próxima opção.{fixas > 0 && ' As opções com cadeado já foram escolhidas por profissionais: dá para renomear, não remover.'}</p>
    </fieldset>
  )
}

/** Botões de reordenar / editar de uma linha de lista. */
export function AcoesLinha({ index, total, onMove, onEdit, nome }: { index: number; total: number; onMove: (d: -1 | 1) => void; onEdit: () => void; nome: string }) {
  const btn = 'flex h-9 w-9 items-center justify-center rounded-lg text-ink-secondary transition-colors hover:bg-surface-hover hover:text-ink disabled:opacity-30'
  return (
    <div className="flex shrink-0 items-center">
      <button type="button" onClick={() => onMove(-1)} disabled={index === 0} className={btn} aria-label={`Mover "${nome}" para cima`}><Icon icon="ph:arrow-up-bold" width={15} aria-hidden /></button>
      <button type="button" onClick={() => onMove(1)} disabled={index === total - 1} className={btn} aria-label={`Mover "${nome}" para baixo`}><Icon icon="ph:arrow-down-bold" width={15} aria-hidden /></button>
      <button type="button" onClick={onEdit} className={btn} aria-label={`Editar "${nome}"`}><Icon icon="ph:pencil-simple-bold" width={15} aria-hidden /></button>
    </div>
  )
}

export function mover<T>(arr: T[], i: number, dir: -1 | 1): T[] {
  const j = i + dir
  if (j < 0 || j >= arr.length) return arr
  const out = [...arr]; [out[i], out[j]] = [out[j], out[i]]; return out
}

export const uid = () => Math.random().toString(36).slice(2, 8)
