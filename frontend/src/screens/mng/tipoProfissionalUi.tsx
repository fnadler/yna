import { useId, useState } from 'react'
import { Icon } from '@iconify/react'
import { Button } from '../../components/Button'
import type { MngCampoItem, MngCampoTipo, MngTipoArea, MngTipoStatus, MngTriagemTipo, MngTriagemUso } from '../../types'

/* Rótulos e controles de formulário do CRUD de tipos de profissional.
   Regra: todo controle tem rótulo visível fora do campo; o placeholder só
   mostra exemplo, nunca a instrução. */

export const AREA_LABEL: Record<MngTipoArea, string> = { mente: 'Mente', corpo: 'Corpo' }
export const STATUS_TIPO_LABEL: Record<MngTipoStatus, string> = { rascunho: 'Rascunho', ativo: 'Ativo', inativo: 'Inativo', arquivado: 'Arquivado' }
export const STATUS_TIPO_TONE: Record<MngTipoStatus, 'warning' | 'success' | 'neutral'> = { rascunho: 'warning', ativo: 'success', inativo: 'neutral', arquivado: 'neutral' }

export const CAMPO_TIPO_LABEL: Record<MngCampoTipo, string> = {
  text: 'Texto curto', textarea: 'Texto longo', select: 'Seleção única', multiselect: 'Múltipla seleção',
  number: 'Número', date: 'Data', boolean: 'Sim ou não', url: 'Link', file: 'Anexo (arquivo)', hierarquia: 'Itens e subitens',
}
export const CAMPO_TIPO_ICON: Record<MngCampoTipo, string> = {
  text: 'ph:text-aa-bold', textarea: 'ph:text-align-left-bold', select: 'ph:radio-button-bold', multiselect: 'ph:check-square-bold',
  number: 'ph:hash-bold', date: 'ph:calendar-blank-bold', boolean: 'ph:toggle-left-bold', url: 'ph:link-bold', file: 'ph:paperclip-bold', hierarquia: 'ph:tree-structure-bold',
}
export const CAMPO_COM_OPCOES: MngCampoTipo[] = ['select', 'multiselect']
/** Tipos que podem ser usados na triagem (têm opções para o matching). */
export const CAMPO_VINCULAVEL: MngCampoTipo[] = ['select', 'multiselect', 'hierarquia']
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
export function SelectNativo({ value, onChange, opcoes, ...rest }: { value: string; onChange: (v: string) => void; opcoes: { v: string; l: string; disabled?: boolean }[]; id?: string; 'aria-describedby'?: string; 'aria-label'?: string; disabled?: boolean }) {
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

/** Limpa uma linha colada de uma lista: tira numeração ("1.", "2)") e
   marcadores de múltipla escolha ("( )", "[ ]", "-", "•"). */
export const limparLinhaLista = (l: string) =>
  l.replace(/^\s*(?:\d+\s*[.)-]\s*|\(\s*\)\s*|\[\s*\]\s*|[-•*]\s+)+/, '').trim()
const linhas = (t: string) => t.split('\n').map(limparLinhaLista).filter(Boolean)

/** Editor do campo "Itens e subitens": cada item tem nome, subitens (um por
   linha, para colar listas prontas) e pode ser ocultado. `fixas`: itens já
   marcados por profissionais (os primeiros), que podem ser renomeados ou
   ocultados, mas não removidos. */
export function ItensEditor({ itens, onChange, fixas = 0, legenda = 'Itens' }: { itens: MngCampoItem[]; onChange: (v: MngCampoItem[]) => void; fixas?: number; legenda?: string }) {
  const [aberto, setAberto] = useState<number | null>(null)
  // Subitens são editados num rascunho e só entram no item ao confirmar.
  const [rascunhoSub, setRascunhoSub] = useState('')
  const abrirSub = (i: number) => { if (aberto === i) { setAberto(null); return } setAberto(i); setRascunhoSub(itens[i].subitens.join('\n')) }
  const salvarSub = (i: number) => { up(i, { subitens: linhas(rascunhoSub) }); setAberto(null) }
  const [colando, setColando] = useState(false)
  const [colado, setColado] = useState('')
  const up = (i: number, p: Partial<MngCampoItem>) => onChange(itens.map((x, j) => (j === i ? { ...x, ...p } : x)))
  const adicionar = () => { onChange([...itens, { nome: '', subitens: [] }]); setAberto(null) }
  const colar = () => {
    const novos = linhas(colado).filter((n) => !itens.some((x) => x.nome.trim() === n)).map((nome) => ({ nome, subitens: [] }))
    onChange([...itens.filter((x) => x.nome.trim() || x.subitens.length), ...novos])
    setColado(''); setColando(false)
  }
  const btn = 'flex h-9 shrink-0 items-center justify-center gap-1 rounded-lg px-2 text-[12px] text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink'
  return (
    <fieldset className="rounded-lg border border-border bg-surface-2 p-3">
      <legend className="px-1 text-[13px] font-semibold text-ink">{legenda}</legend>
      {itens.length > 0 && (
        <ol className="flex flex-col gap-1.5">
          {itens.map((it, i) => {
            const nSubs = it.subitens.filter((x) => x.trim()).length
            const exp = aberto === i
            return (
              <li key={i} className={`rounded-lg border border-border bg-surface ${it.oculto ? 'opacity-70' : ''}`}>
                <div className="flex items-center gap-1.5 p-1.5">
                  <span className="w-6 shrink-0 text-right font-mono text-[11.5px] text-ink-muted" aria-hidden>{i + 1}.</span>
                  <input className={inputCls} value={it.nome} aria-label={`Item ${i + 1}`} placeholder="Nome do item" onChange={(e) => up(i, { nome: e.target.value })} />
                  <button type="button" onClick={() => abrirSub(i)} aria-expanded={exp} className={btn} title="Subitens">
                    <Icon icon="ph:list-bullets-bold" width={14} aria-hidden /><span className="whitespace-nowrap">{nSubs}</span><span className="sr-only">subitens de {it.nome || `item ${i + 1}`}</span>
                  </button>
                  <button type="button" onClick={() => up(i, { oculto: !it.oculto })} aria-pressed={!!it.oculto} className={btn}
                    title={it.oculto ? 'Oculto: não aparece para novos cadastros. Clique para mostrar.' : 'Ocultar este item'}>
                    <Icon icon={it.oculto ? 'ph:eye-slash-bold' : 'ph:eye-bold'} width={15} aria-hidden /><span className="sr-only">{it.oculto ? 'Mostrar' : 'Ocultar'} {it.nome}</span>
                  </button>
                  {i < fixas
                    ? <span className="flex h-9 w-9 shrink-0 items-center justify-center text-ink-muted" title="Já marcado por profissionais: pode renomear ou ocultar, não remover"><Icon icon="ph:lock-simple-bold" width={13} aria-label="Item em uso, não pode ser removido" /></span>
                    : <button type="button" onClick={() => { onChange(itens.filter((_, j) => j !== i)); setAberto(null) }} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-surface-hover hover:text-danger-ink" aria-label={`Remover item ${i + 1}`}><Icon icon="ph:x-bold" width={14} aria-hidden /></button>}
                </div>
                {it.oculto && <p className="-mt-1 pb-2 pl-9 text-[11.5px] text-ink-muted">Oculto: não aparece para novos cadastros.</p>}
                {exp && (
                  <div className="border-t border-border px-3 pb-3 pt-2.5 pl-9">
                    <label htmlFor={`subitens-${i}`} className="mb-1 block text-[12.5px] font-semibold text-ink">Subitens de “{it.nome || `item ${i + 1}`}”</label>
                    <p className="mb-1.5 text-[11.5px] text-ink-muted">Um por linha. Pode colar a lista pronta: a numeração e os parênteses são removidos.</p>
                    <textarea id={`subitens-${i}`} autoFocus rows={Math.min(10, Math.max(4, it.subitens.length + 1))} className={inputCls} value={rascunhoSub}
                      onChange={(e) => setRascunhoSub(e.target.value)} />
                    <div className="mt-2.5 flex flex-wrap items-center gap-2">
                      <Button size="sm" iconLeft="ph:check-bold" onClick={() => salvarSub(i)}>Salvar subitens</Button>
                      <Button size="sm" variant="ghost" onClick={() => setAberto(null)}>Cancelar</Button>
                      <span className="text-[11.5px] text-ink-muted">{linhas(rascunhoSub).length} {linhas(rascunhoSub).length === 1 ? 'subitem' : 'subitens'}</span>
                    </div>
                  </div>
                )}
              </li>
            )
          })}
        </ol>
      )}
      {colando ? (
        <div className="mt-2">
          <label htmlFor="colar-itens" className="mb-1 block text-[12.5px] font-semibold text-ink">Colar itens</label>
          <p className="mb-1.5 text-[11.5px] text-ink-muted">Um item por linha. A numeração é removida.</p>
          <textarea id="colar-itens" autoFocus rows={6} className={inputCls} value={colado} onChange={(e) => setColado(e.target.value)} />
          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            <Button size="sm" iconLeft="ph:check-bold" onClick={colar} disabled={!linhas(colado).length}>Incluir na lista</Button>
            <Button size="sm" variant="ghost" onClick={() => { setColando(false); setColado('') }}>Cancelar</Button>
            <span className="text-[11.5px] text-ink-muted">{linhas(colado).length} {linhas(colado).length === 1 ? 'item encontrado' : 'itens encontrados'}</span>
          </div>
        </div>
      ) : (
        <div className="ml-8 mt-2 flex flex-wrap gap-x-4 gap-y-1">
          <button type="button" onClick={adicionar} className="inline-flex items-center gap-1 text-[12.5px] font-medium text-primary hover:underline dark:text-primary-300"><Icon icon="ph:plus-bold" width={12} aria-hidden /> Adicionar item</button>
          <button type="button" onClick={() => setColando(true)} className="inline-flex items-center gap-1 text-[12.5px] font-medium text-primary hover:underline dark:text-primary-300"><Icon icon="ph:clipboard-text-bold" width={12} aria-hidden /> Colar lista de itens</button>
        </div>
      )}
      <p className="ml-8 mt-1 text-[11.5px] text-ink-muted">
        O profissional marca o item e, se quiser, especifica marcando os subitens. Item sem subitem fica só como item.
        {fixas > 0 && ' Os itens com cadeado já foram marcados por profissionais: dá para renomear ou ocultar, não remover.'}
      </p>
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
