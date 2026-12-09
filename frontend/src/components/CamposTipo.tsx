import { Icon } from '@iconify/react'
import { InfoTooltip } from './InfoTooltip'
import type { MngCampoCadastro } from '../types'

/* Renderiza os campos do cadastro definidos por um tipo de profissional
   (formulário flexível). Editor + visualização + validação, compartilhados
   pelo cadastro do profissional e pela avaliação no Manager. */

const inputCls = 'w-full rounded border-[1.5px] border-border bg-surface px-3.5 py-2.5 text-sm text-ink outline-none focus:border-primary'
const asArray = (v: string | string[] | undefined): string[] => (Array.isArray(v) ? v : v ? [v] : [])
const asStr = (v: string | string[] | undefined): string => (Array.isArray(v) ? v.join(', ') : v ?? '')

type Perfil = Record<string, string | string[]>

/* Itens e subitens: a resposta é uma lista com os itens marcados e os
   subitens no formato "Item › Subitem" (assim a triagem e os filtros, que
   olham os itens, continuam funcionando). */
export const SEP_SUBITEM = ' › '
const chaveSub = (item: string, sub: string) => `${item}${SEP_SUBITEM}${sub}`
/** Itens marcados, cada um com os seus subitens, na ordem do campo. */
export function respostaHierarquia(c: MngCampoCadastro, v: string | string[] | undefined): { item: string; subitens: string[] }[] {
  const sel = asArray(v)
  const ordem = (c.itens ?? []).map((i) => i.nome)
  const itens = sel.filter((x) => !x.includes(SEP_SUBITEM))
  itens.sort((a, b) => (ordem.indexOf(a) + 1 || 999) - (ordem.indexOf(b) + 1 || 999))
  return itens.map((item) => ({ item, subitens: sel.filter((x) => x.startsWith(item + SEP_SUBITEM)).map((x) => x.slice(item.length + SEP_SUBITEM.length)) }))
}

export function HierarquiaInput({ c, valor, onChange }: { c: MngCampoCadastro; valor: string | string[] | undefined; onChange: (v: string[]) => void }) {
  const sel = asArray(valor)
  const marcados = sel.filter((x) => !x.includes(SEP_SUBITEM))
  const max = c.maxSelecao
  // Item oculto só aparece para quem já o tinha marcado.
  const itens = (c.itens ?? []).filter((i) => i.nome.trim() && (!i.oculto || marcados.includes(i.nome)))
  const alternarItem = (nome: string) => onChange(marcados.includes(nome)
    ? sel.filter((x) => x !== nome && !x.startsWith(nome + SEP_SUBITEM))
    : [...sel, nome])
  const alternarSub = (item: string, sub: string) => {
    const k = chaveSub(item, sub)
    onChange(sel.includes(k) ? sel.filter((x) => x !== k) : [...sel, k])
  }
  return (
    <>
      <ul className="flex flex-col gap-1.5">
        {itens.map((i) => {
          const on = marcados.includes(i.nome)
          const bloqueado = !on && max !== undefined && marcados.length >= max
          const subs = i.subitens.filter((x) => x.trim())
          const nSubs = subs.filter((x) => sel.includes(chaveSub(i.nome, x))).length
          return (
            <li key={i.nome} className={`rounded-lg border-[1.5px] transition-colors ${on ? 'border-primary bg-primary-50/40' : 'border-border bg-surface'}`}>
              <button type="button" aria-pressed={on} disabled={bloqueado} onClick={() => alternarItem(i.nome)}
                className="flex w-full items-center gap-2.5 px-3 py-2.5 text-left text-[13px] text-ink disabled:cursor-not-allowed disabled:opacity-40">
                <Icon icon={on ? 'ph:check-square-fill' : 'ph:square-bold'} width={18} className={`shrink-0 ${on ? 'text-primary dark:text-primary-300' : 'text-ink-muted'}`} aria-hidden />
                <span className="flex-1 font-medium">{i.nome}</span>
                {on && nSubs > 0 && <span className="shrink-0 text-[11.5px] text-ink-secondary">{nSubs} {nSubs === 1 ? 'tema' : 'temas'}</span>}
              </button>
              {on && subs.length > 0 && (
                <div className="border-t border-primary/15 px-3 pb-3 pt-2.5">
                  <p className="mb-1.5 text-[12px] text-ink-secondary">Quer especificar? Marque os temas (opcional):</p>
                  <div className="flex flex-wrap gap-1.5" role="group" aria-label={`Temas de ${i.nome}`}>
                    {subs.map((x) => {
                      const s2 = sel.includes(chaveSub(i.nome, x))
                      return <button key={x} type="button" aria-pressed={s2} onClick={() => alternarSub(i.nome, x)} className={chipCls(s2)}>{x}</button>
                    })}
                  </div>
                </div>
              )}
            </li>
          )
        })}
      </ul>
      {max && <p className="mt-1.5 text-[11.5px] text-ink-muted">Até {max} áreas · {marcados.length} marcada(s)</p>}
    </>
  )
}

export function perfilValido(campos: MngCampoCadastro[], perfil: Perfil): boolean {
  return campos.every((c) => {
    if (!c.obrigatorio) return true
    const v = perfil[c.id]
    return Array.isArray(v) ? v.length > 0 : Boolean((v ?? '').toString().trim())
  })
}

const chipCls = (on: boolean) =>
  `rounded-pill border-[1.5px] px-3 py-1 font-heading text-[12.5px] font-medium transition-colors disabled:opacity-40 ${on ? 'border-primary bg-primary-50 text-primary dark:text-primary-300' : 'border-border bg-surface text-ink-secondary hover:border-border-strong hover:text-ink'}`

/** Rótulo sempre visível + ajuda abaixo dele (nunca só no placeholder).
   Controles de vários botões (múltipla seleção, sim/não, anexo) usam
   fieldset/legend; os de um só controle, label/htmlFor. */
/** `ajudaTooltip`: o texto de apoio vira um tooltip ao lado do rótulo, em
   vez de um parágrafo — usado em campos lado a lado, para os controles
   ficarem alinhados. */
export function CampoTipoInput({ c, valor, onChange, ajudaTooltip }: { c: MngCampoCadastro; valor: string | string[] | undefined; onChange: (v: string | string[]) => void; ajudaTooltip?: boolean }) {
  const id = `campo-${c.id}`
  const hintId = c.ajuda && !ajudaTooltip ? `${id}-ajuda` : undefined
  const titulo = <>{c.label || 'Campo sem nome'}{!c.obrigatorio && <span className="font-normal text-ink-muted"> (opcional)</span>}</>
  const ajuda = c.ajuda && !ajudaTooltip && <p id={hintId} className="mb-2 -mt-0.5 text-[12px] leading-snug text-ink-secondary">{c.ajuda}</p>
  const dica = c.ajuda && ajudaTooltip ? <InfoTooltip texto={c.ajuda} rotulo={c.label} /> : null
  const common = { id, className: inputCls, 'aria-describedby': hintId, placeholder: c.placeholder }

  if (c.tipo === 'hierarquia') {
    return (
      <fieldset aria-describedby={hintId}>
        <legend className="mb-1.5 flex items-center gap-1 text-[13px] font-semibold text-ink">{titulo}{dica}</legend>
        {ajuda}
        <HierarquiaInput c={c} valor={valor} onChange={onChange} />
      </fieldset>
    )
  }

  if (c.tipo === 'multiselect' || c.tipo === 'boolean' || c.tipo === 'file') {
    const sel = asArray(valor)
    const max = c.tipo === 'multiselect' ? c.maxSelecao : undefined
    return (
      <fieldset aria-describedby={hintId}>
        <legend className="mb-1.5 flex items-center gap-1 text-[13px] font-semibold text-ink">{titulo}{dica}</legend>
        {ajuda}
        {c.tipo === 'multiselect' && (
          <>
            <div className="flex flex-wrap gap-1.5">
              {(c.opcoes ?? []).map((o) => {
                const on = sel.includes(o)
                return <button key={o} type="button" aria-pressed={on} disabled={!on && max !== undefined && sel.length >= max} onClick={() => onChange(on ? sel.filter((x) => x !== o) : [...sel, o])} className={chipCls(on)}>{o}</button>
              })}
            </div>
            {max && <p className="mt-1.5 text-[11.5px] text-ink-muted">Até {max} opções · {sel.length} marcada(s)</p>}
          </>
        )}
        {c.tipo === 'boolean' && (
          <div className="flex gap-1.5">
            {['Sim', 'Não'].map((o) => <button key={o} type="button" aria-pressed={asStr(valor) === o} onClick={() => onChange(o)} className={chipCls(asStr(valor) === o)}>{o}</button>)}
          </div>
        )}
        {c.tipo === 'file' && (asStr(valor) ? (
          <div className="flex items-center justify-between rounded-lg border border-border bg-surface px-3 py-2.5 text-[13px]">
            <span className="flex items-center gap-2 text-ink"><Icon icon="ph:file-bold" width={16} className="text-primary dark:text-primary-300" aria-hidden /> {asStr(valor)}</span>
            <button type="button" onClick={() => onChange('')} className="text-ink-muted hover:text-ink" aria-label="Remover anexo"><Icon icon="ph:x-bold" width={14} aria-hidden /></button>
          </div>
        ) : (
          <button type="button" onClick={() => onChange('documento.pdf')} className="flex w-full items-center justify-center gap-2 rounded border-[1.5px] border-dashed border-border bg-surface px-4 py-3 text-[13px] font-medium text-ink-secondary transition-colors hover:border-primary hover:text-ink"><Icon icon="ph:upload-simple-bold" width={16} aria-hidden /> Anexar arquivo</button>
        ))}
      </fieldset>
    )
  }

  return (
    <div>
      <div className="mb-1.5 flex items-center gap-1">
        <label htmlFor={id} className="block text-[13px] font-semibold text-ink">{titulo}</label>
        {dica}
      </div>
      {ajuda}
      {c.tipo === 'text' && <input {...common} value={asStr(valor)} onChange={(e) => onChange(e.target.value)} />}
      {c.tipo === 'url' && <input {...common} type="url" placeholder={c.placeholder ?? 'https://'} value={asStr(valor)} onChange={(e) => onChange(e.target.value)} />}
      {c.tipo === 'number' && <input {...common} type="number" value={asStr(valor)} onChange={(e) => onChange(e.target.value)} />}
      {c.tipo === 'date' && <input {...common} type="date" value={asStr(valor)} onChange={(e) => onChange(e.target.value)} />}
      {c.tipo === 'textarea' && <textarea {...common} rows={3} value={asStr(valor)} onChange={(e) => onChange(e.target.value)} />}
      {c.tipo === 'select' && (
        <div className="relative">
          <select {...common} className={`${inputCls} appearance-none pr-9`} value={asStr(valor)} onChange={(e) => onChange(e.target.value)}>
            <option value="">Selecionar…</option>
            {(c.opcoes ?? []).map((o) => <option key={o} value={o}>{o}</option>)}
          </select>
          <Icon icon="ph:caret-down-bold" width={14} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted" aria-hidden />
        </div>
      )}
    </div>
  )
}

export function CamposTipoEditor({ campos, perfil, onChange }: { campos: MngCampoCadastro[]; perfil: Perfil; onChange: (id: string, v: string | string[]) => void }) {
  return (
    <div className="flex flex-col gap-5">
      {campos.map((c) => <CampoTipoInput key={c.id} c={c} valor={perfil[c.id]} onChange={(v) => onChange(c.id, v)} />)}
    </div>
  )
}

const fmtData = (iso: string) => (/^\d{4}-\d{2}-\d{2}$/.test(iso) ? iso.split('-').reverse().join('/') : iso)

/** Valor preenchido de um campo, só leitura (data em dd/mm/aaaa, anexo com
   download, seleções como chips). */
/** Imagem guardada como data URL (captura no cadastro) ou como arquivo de imagem. */
export const ehImagemArquivo = (v?: string) => !!v && (v.startsWith('data:image') || /\.(jpe?g|png|webp|gif|svg)(\?.*)?$/i.test(v))

/** `onAbrir`: o arquivo abre num visualizador (ex.: conferência de
   documentos no Manager) em vez de mostrar a opção de baixar. */
export function CampoTipoValor({ c, v, onAbrir }: { c: MngCampoCadastro; v: string | string[] | undefined; onAbrir?: () => void }) {
  const arr = asArray(v)
  if (c.tipo === 'file' && onAbrir && asStr(v)) {
    const img = ehImagemArquivo(asStr(v))
    return (
      <button type="button" onClick={onAbrir} className="group flex w-full items-center gap-3 rounded-lg border border-border bg-surface-2/40 p-2 text-left transition-colors hover:border-primary">
        {img
          ? <img src={asStr(v)} alt="" className="h-16 w-24 shrink-0 rounded-md border border-border bg-surface object-cover" />
          : <span className="flex h-16 w-24 shrink-0 items-center justify-center rounded-md bg-surface text-primary dark:text-primary-300"><Icon icon="ph:file-text-bold" width={22} aria-hidden /></span>}
        <span className="min-w-0 flex-1 text-[13px] text-ink">{c.label}</span>
        <span className="inline-flex shrink-0 items-center gap-1 pr-1 text-[12.5px] font-medium text-primary group-hover:underline dark:text-primary-300"><Icon icon="ph:arrows-out-bold" width={14} aria-hidden /> Abrir</span>
      </button>
    )
  }
  if (c.tipo === 'file') {
    // Imagem capturada no cadastro (câmera ou galeria): mostra a própria foto.
    if (ehImagemArquivo(asStr(v))) {
      return <img src={asStr(v)} alt={c.label} className="max-h-56 w-auto rounded-lg border border-border bg-surface-2 object-contain" />
    }
    return asStr(v) ? (
      <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-surface-2/40 px-3 py-2">
        <span className="flex min-w-0 items-center gap-2 text-[13px] text-ink"><Icon icon="ph:file-text-bold" width={16} className="shrink-0 text-primary dark:text-primary-300" aria-hidden /><span className="truncate">{asStr(v)}</span></span>
        <button type="button" className="inline-flex shrink-0 items-center gap-1 text-[12.5px] font-medium text-primary hover:underline dark:text-primary-300"><Icon icon="ph:download-simple-bold" width={14} aria-hidden /> Baixar</button>
      </div>
    ) : <p className="text-[13px] text-warning-ink">Não enviado</p>
  }
  if (c.tipo === 'hierarquia') {
    const r = respostaHierarquia(c, v)
    return r.length
      ? (
        <ul className="flex flex-col gap-1.5">
          {r.map((x) => (
            <li key={x.item} className="text-[13px] text-ink">
              <span className="font-medium">{x.item}</span>
              {x.subitens.length > 0 && (
                <div className="mt-1 flex flex-wrap gap-1.5">{x.subitens.map((s) => <span key={s} className="rounded-pill bg-surface-2 px-2.5 py-0.5 text-[11.5px] text-ink-secondary">{s}</span>)}</div>
              )}
            </li>
          ))}
        </ul>
      )
      : <p className="text-[13px] text-ink-muted">—</p>
  }
  if (c.tipo === 'multiselect' || c.tipo === 'select') {
    return arr.length
      ? <div className="flex flex-wrap gap-1.5">{arr.map((x) => <span key={x} className="rounded-pill bg-surface-2 px-2.5 py-0.5 text-[11.5px] text-ink-secondary">{x}</span>)}</div>
      : <p className="text-[13px] text-ink-muted">—</p>
  }
  const s = asStr(v)
  return <p className="whitespace-pre-line text-[13px] leading-relaxed text-ink">{(c.tipo === 'date' ? fmtData(s) : s) || '—'}</p>
}

/** `visibilidade`: marca os campos que só a YNA vê (não vão para o perfil público). */
export function CamposTipoView({ campos, perfil, visibilidade }: { campos: MngCampoCadastro[]; perfil: Perfil; visibilidade?: boolean }) {
  return (
    <div className="flex flex-col gap-3">
      {campos.map((c) => (
        <div key={c.id}>
          <p className="mb-1 flex items-center gap-1.5 text-[11px] uppercase tracking-wide text-ink-muted">
            {c.label}
            {visibilidade && c.visibilidade === 'interno' && (
              <span className="inline-flex items-center gap-1 rounded-pill bg-surface-2 px-1.5 py-0.5 text-[10px] font-medium normal-case tracking-normal text-ink-secondary"><Icon icon="ph:lock-simple-bold" width={10} aria-hidden /> Só a YNA vê</span>
            )}
          </p>
          <CampoTipoValor c={c} v={perfil[c.id]} />
        </div>
      ))}
    </div>
  )
}
