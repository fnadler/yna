import { useState } from 'react'
import { Icon } from '@iconify/react'
import { Badge } from '../../components/Badge'
import { Button } from '../../components/Button'
import { Sheet } from '../../components/Sheet'
import { camposComuns, camposVinculaveis } from '../../data/tiposProfissional'
import type { MngTipoProfissional, MngTriagemPergunta, MngTriagemTipo, MngTriagemUso } from '../../types'
import {
  CAMPO_TIPO_LABEL, TRIAGEM_TIPO_LABEL, TRIAGEM_COM_OPCOES, USO_LABEL, USO_ICON, USO_TONE,
  Campo, SelectNativo, OpcoesRadio, Marcar, OpcoesEditor, AcoesLinha, inputCls, mover, uid,
} from './tipoProfissionalUi'
import { BotaoAdicionar } from './tipoProfissionalPartes'

/* Triagem e matching do tipo de profissional — FORA DO CADASTRO POR ORA
   (decisão de 26/11/2026: o cadastro do tipo não inclui a triagem neste
   momento). Guardado para quando a triagem voltar: perguntas ao beneficiário
   ligadas aos campos do profissional (filtra / pontua / informativa). */

export function TriagemTipo({ t, set, irParaCadastro }: { t: MngTipoProfissional; set: (p: Partial<MngTipoProfissional>) => void; irParaCadastro: () => void }) {
  const [editando, setEditando] = useState<{ q: MngTriagemPergunta; novo: boolean } | null>(null)
  const vinculaveis = camposVinculaveis(t)
  const campoPorId = (id?: string) => vinculaveis.find((c) => c.id === id)
  const criterios = t.triagem.filter((q) => q.uso !== 'informativa')

  const salvar = (q: MngTriagemPergunta) => {
    const existe = t.triagem.some((x) => x.id === q.id)
    set({ triagem: existe ? t.triagem.map((x) => (x.id === q.id ? q : x)) : [...t.triagem, q] })
    setEditando(null)
  }

  return (
    <div className="lg:grid lg:grid-cols-[1fr_300px] lg:items-start lg:gap-6">
      <div className="flex flex-col gap-4">
        <p className="max-w-[680px] text-[13.5px] leading-relaxed text-ink-secondary">
          Perguntas feitas ao beneficiário antes da indicação. As que entram no matching são <strong className="font-semibold text-ink">ligadas a um campo do cadastro do profissional</strong> e usam as mesmas opções, para que as respostas possam ser comparadas.
        </p>

        {t.triagem.length === 0
          ? <p className="rounded-lg border border-dashed border-border px-4 py-6 text-center text-[12.5px] text-ink-muted">Nenhuma pergunta ainda.</p>
          : (
            <ol className="flex flex-col divide-y divide-border rounded-lg border border-border bg-surface">
              {t.triagem.map((q, i) => {
                const campo = campoPorId(q.campoId)
                const quebrada = q.uso !== 'informativa' && !campo
                return (
                  <li key={q.id} className="flex items-center gap-3 px-3 py-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-surface-2 font-mono text-[11.5px] font-bold text-ink-secondary">{i + 1}</span>
                    <button onClick={() => setEditando({ q, novo: false })} className="min-w-0 flex-1 text-left">
                      <span className="block text-[13.5px] font-semibold leading-snug text-ink">{q.pergunta || <span className="italic text-ink-muted">Pergunta sem texto</span>}</span>
                      <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11.5px] text-ink-secondary">
                        <Badge tone={USO_TONE[q.uso]} icon={USO_ICON[q.uso]} className="!px-2 !py-0.5 !text-[11px]">{USO_LABEL[q.uso]}</Badge>
                        {q.uso !== 'informativa'
                          ? (campo
                              ? <span className="flex items-center gap-1"><Icon icon="ph:link-bold" width={12} aria-hidden /> {campo.label}</span>
                              : <span className="flex items-center gap-1 font-medium text-warning-ink"><Icon icon="ph:warning-bold" width={12} aria-hidden /> Sem campo ligado</span>)
                          : <span>{TRIAGEM_TIPO_LABEL[q.tipo]}</span>}
                        <span>· {q.obrigatoria ? 'Obrigatória' : 'Opcional'}</span>
                      </span>
                    </button>
                    <AcoesLinha index={i} total={t.triagem.length} nome={q.pergunta || 'pergunta'} onMove={(d) => set({ triagem: mover(t.triagem, i, d) })} onEdit={() => setEditando({ q, novo: false })} />
                    {quebrada && <span className="sr-only">Pendente: ligar a um campo</span>}
                  </li>
                )
              })}
            </ol>
          )}
        <BotaoAdicionar label="Adicionar pergunta" onClick={() => setEditando({ q: { id: uid(), pergunta: '', tipo: 'unica', obrigatoria: true, uso: 'pontua' }, novo: true })} />
      </div>

      {/* Resumo do matching */}
      <aside className="mt-6 rounded-lg border border-border bg-surface p-4 lg:sticky lg:top-6 lg:mt-0">
        <h2 className="mb-1 text-[14px] font-semibold text-ink">Como o matching usa a triagem</h2>
        <p className="mb-3 text-[12px] text-ink-secondary">{criterios.length} critério(s) configurado(s).</p>
        <ul className="flex flex-col gap-2.5 text-[12.5px]">
          {(['filtro', 'pontua'] as const).map((uso) => {
            const qs = criterios.filter((q) => q.uso === uso)
            return (
              <li key={uso}>
                <p className="flex items-center gap-1.5 font-semibold text-ink"><Icon icon={USO_ICON[uso]} width={14} className="text-primary dark:text-primary-300" aria-hidden /> {uso === 'filtro' ? 'Filtra (elimina)' : 'Pontua (ordena)'}</p>
                {qs.length
                  ? <ul className="mt-1 flex flex-wrap gap-1">{qs.map((q) => <li key={q.id} className="rounded-pill bg-surface-2 px-2 py-0.5 text-[11.5px] text-ink-secondary">{campoPorId(q.campoId)?.label ?? '—'}</li>)}</ul>
                  : <p className="mt-0.5 text-[12px] text-ink-muted">Nenhum.</p>}
              </li>
            )
          })}
        </ul>
        {vinculaveis.length <= camposComuns(t).filter((c) => c.tipo === 'select' || c.tipo === 'multiselect').length && (
          <p className="mt-3 border-t border-border pt-3 text-[12px] text-ink-secondary">
            Para ter mais critérios, crie campos de seleção na aba{' '}
            <button onClick={() => irParaCadastro()} className="font-medium text-primary hover:underline dark:text-primary-300">Cadastro do profissional</button>.
          </p>
        )}
      </aside>

      <Sheet open={editando !== null} onClose={() => setEditando(null)} title={editando?.novo ? 'Nova pergunta' : 'Editar pergunta'} icon="ph:list-checks-bold" size="md">
        {editando && (
          <PerguntaForm key={editando.q.id} inicial={editando.q} novo={editando.novo} t={t}
            onCancel={() => setEditando(null)} onSave={salvar}
            onRemove={() => { set({ triagem: t.triagem.filter((x) => x.id !== editando.q.id) }); setEditando(null) }}
            irParaCadastro={() => { setEditando(null); irParaCadastro() }} />
        )}
      </Sheet>
    </div>
  )
}

function PerguntaForm({ inicial, novo, t, onSave, onCancel, onRemove, irParaCadastro }: {
  inicial: MngTriagemPergunta; novo: boolean; t: MngTipoProfissional
  onSave: (q: MngTriagemPergunta) => void; onCancel: () => void; onRemove: () => void; irParaCadastro: () => void
}) {
  const [q, setQ] = useState(inicial)
  const up = (p: Partial<MngTriagemPergunta>) => setQ((prev) => ({ ...prev, ...p }))
  const vinculaveis = camposVinculaveis(t)
  const comunsIds = new Set(camposComuns(t).map((c) => c.id))
  const campo = vinculaveis.find((c) => c.id === q.campoId)
  const matching = q.uso !== 'informativa'
  const opcoesValidas = (q.opcoes ?? []).filter((o) => o.trim())

  const valido = q.pergunta.trim().length >= 5 && (matching
    ? !!campo
    : !TRIAGEM_COM_OPCOES.includes(q.tipo) || opcoesValidas.length >= 2)

  const ligarCampo = (campoId: string) => {
    const c = vinculaveis.find((x) => x.id === campoId)
    up({ campoId: campoId || undefined, tipo: c?.tipo === 'select' ? 'unica' : 'multipla' })
  }
  const mudarUso = (uso: MngTriagemUso) => {
    if (uso === 'informativa') up({ uso, campoId: undefined, semPreferencia: undefined })
    else up({ uso, tipo: q.tipo === 'unica' || q.tipo === 'multipla' ? q.tipo : 'unica', semPreferencia: uso === 'filtro' ? q.semPreferencia : undefined })
  }

  const salvar = () => {
    if (!valido) return
    onSave({
      ...q, pergunta: q.pergunta.trim(), ajuda: q.ajuda?.trim() || undefined,
      // Pergunta de matching não guarda opções próprias: usa as do campo.
      opcoes: !matching && TRIAGEM_COM_OPCOES.includes(q.tipo) ? opcoesValidas.map((o) => o.trim()) : undefined,
      campoId: matching ? q.campoId : undefined,
    })
  }

  return (
    <div className="flex flex-col gap-5 px-5 py-6 lg:px-6">
      <Campo label="Pergunta" ajuda="Como o beneficiário vai ler. Tom de conversa, uma pergunta por vez.">
        {(p) => <input {...p} autoFocus className={inputCls} value={q.pergunta} onChange={(e) => up({ pergunta: e.target.value })} />}
      </Campo>
      <Campo label="Texto de apoio" opcional ajuda="Aparece abaixo da pergunta. Ex.: Só o profissional indicado vai ler.">
        {(p) => <input {...p} className={inputCls} value={q.ajuda ?? ''} onChange={(e) => up({ ajuda: e.target.value })} />}
      </Campo>

      <OpcoesRadio legenda="Papel no matching" valor={q.uso} onChange={mudarUso} opcoes={[
        { v: 'filtro', l: 'Filtra profissionais', icon: USO_ICON.filtro, desc: 'Só indica quem tem a resposta no cadastro. Ex.: público atendido, gênero.' },
        { v: 'pontua', l: 'Pontua afinidade', icon: USO_ICON.pontua, desc: 'Ordena quem tem mais respostas em comum. Ex.: temas a trabalhar.' },
        { v: 'informativa', l: 'Só informativa', icon: USO_ICON.informativa, desc: 'Não entra no matching. O profissional indicado vê a resposta.' },
      ]} />

      {matching ? (
        <>
          <Campo label="Campo do profissional comparado" ajuda="A resposta do beneficiário é comparada com o que o profissional marcou neste campo.">
            {(p) => (
              <SelectNativo {...p} value={q.campoId ?? ''} onChange={ligarCampo} opcoes={[
                { v: '', l: 'Selecionar campo…' },
                ...vinculaveis.map((c) => ({ v: c.id, l: `${c.label}${comunsIds.has(c.id) ? ' (comum)' : ''} · ${CAMPO_TIPO_LABEL[c.tipo]}` })),
              ]} />
            )}
          </Campo>
          {campo && (
            <>
              <div>
                <p className="mb-1.5 text-[13px] font-semibold text-ink">Opções que o beneficiário vê</p>
                <ul className="flex flex-wrap gap-1.5">
                  {(campo.opcoes ?? []).map((o) => <li key={o} className="rounded-pill bg-surface-2 px-2.5 py-1 text-[12px] text-ink-secondary">{o}</li>)}
                  {q.uso === 'filtro' && q.semPreferencia && <li className="rounded-pill border border-dashed border-border px-2.5 py-1 text-[12px] text-ink-muted">Sem preferência</li>}
                </ul>
                <p className="mt-1.5 text-[12px] text-ink-secondary">
                  Vêm do campo, para que as respostas batam.{' '}
                  {!comunsIds.has(campo.id) && <button type="button" onClick={irParaCadastro} className="font-medium text-primary hover:underline dark:text-primary-300">Editar opções no cadastro</button>}
                </p>
              </div>
              <OpcoesRadio legenda="O beneficiário pode marcar" valor={q.tipo as 'unica' | 'multipla'} onChange={(tipo) => up({ tipo })} colunas={2} opcoes={[
                { v: 'unica', l: 'Uma opção' },
                { v: 'multipla', l: 'Várias opções' },
              ]} />
              {q.uso === 'filtro' && (
                <Marcar on={!!q.semPreferencia} onChange={(semPreferencia) => up({ semPreferencia })} label='Oferecer "Sem preferência"' desc="Quem escolher essa opção não tem o filtro aplicado." />
              )}
            </>
          )}
          {vinculaveis.length === 0 && <p className="text-[12.5px] text-warning-ink">Não há campos de seleção no cadastro. Crie um na aba Cadastro do profissional.</p>}
        </>
      ) : (
        <>
          <Campo label="Tipo de resposta">
            {(p) => <SelectNativo {...p} value={q.tipo} onChange={(v) => up({ tipo: v as MngTriagemTipo })} opcoes={(Object.keys(TRIAGEM_TIPO_LABEL) as MngTriagemTipo[]).map((k) => ({ v: k, l: TRIAGEM_TIPO_LABEL[k] }))} />}
          </Campo>
          {TRIAGEM_COM_OPCOES.includes(q.tipo) && <OpcoesEditor opcoes={q.opcoes ?? []} onChange={(opcoes) => up({ opcoes })} />}
        </>
      )}

      <div className="rounded-lg border border-border p-3.5">
        <Marcar on={q.obrigatoria} onChange={(obrigatoria) => up({ obrigatoria })} label="Obrigatória" desc="O beneficiário não avança sem responder." />
      </div>

      <div className="flex flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
        {!novo ? <Button variant="ghost" iconLeft="ph:trash-bold" className="text-danger-ink" onClick={onRemove}>Remover pergunta</Button> : <span />}
        <div className="flex flex-col-reverse gap-2 sm:flex-row">
          <Button variant="ghost" onClick={onCancel}>Cancelar</Button>
          <Button iconLeft="ph:check-bold" disabled={!valido} onClick={salvar}>{novo ? 'Adicionar pergunta' : 'Aplicar'}</Button>
        </div>
      </div>
    </div>
  )
}
