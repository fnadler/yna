import { useState } from 'react'
import { Icon } from '@iconify/react'
import { Badge } from '../../components/Badge'
import { Button } from '../../components/Button'
import { Modal } from '../../components/Modal'
import { CampoTipoInput } from '../../components/CamposTipo'
import { mngProfissionalService, itensVerificacao, pendenciasAprovacao, VERIF_ITEM_LABEL } from '../../services/mng'
import type { MngDecisaoCadastro, MngEntrevista, MngProfissionalDetalhe, MngVerifItem, MngVerifStatus, MngVerificacao } from '../../types'

/* Análise do cadastro no Manager — checklist de verificação manual,
   entrevista (agendada por fora no MVP) e decisão com motivo.
   Roadmap: automação das verificações (PRO-RM-01 a 07). */

const fmtData = (iso?: string) => (iso ? iso.split('-').reverse().join('/') : '—')
const inputCls = 'w-full rounded border-[1.5px] border-border bg-surface px-3 py-2 text-sm text-ink outline-none focus:border-primary'

const VERIF_UI: Record<MngVerifStatus, { label: string; icon: string; cls: string; tone: 'neutral' | 'success' | 'danger' }> = {
  pendente: { label: 'Pendente', icon: 'ph:circle-dashed-bold', cls: 'text-ink-muted', tone: 'neutral' },
  verificado: { label: 'Verificado', icon: 'ph:check-circle-fill', cls: 'text-success-ink', tone: 'success' },
  divergente: { label: 'Divergente', icon: 'ph:warning-circle-fill', cls: 'text-danger-ink', tone: 'danger' },
}
const DECISAO_LABEL: Record<MngDecisaoCadastro['tipo'], string> = {
  aprovar: 'Aprovado', ajuste: 'Devolvido para ajuste', reprovar: 'Reprovado', reabrir: 'Análise reaberta',
}

export const ancoraItem = (i: MngVerifItem) => `verif-${i}`

/* ── Rodapé de verificação de cada seção do cadastro ── */
export function VerificacaoSecao({ v, editavel, onSalvar }: {
  v: MngVerificacao; editavel: boolean; onSalvar: (status: MngVerifStatus, obs?: string) => Promise<void>
}) {
  // Formulário da divergência: registrar (nova) ou editar (já registrada).
  const [editando, setEditando] = useState(false)
  const [obs, setObs] = useState(v.status === 'divergente' ? v.obs ?? '' : '')
  const [salvando, setSalvando] = useState(false)
  const ui = VERIF_UI[v.status]
  const divergente = v.status === 'divergente'
  const salvar = async (status: MngVerifStatus, o?: string) => {
    setSalvando(true)
    await onSalvar(status, o)
    setSalvando(false)
    setEditando(false)
  }
  const abrirDivergencia = () => { setObs(divergente ? v.obs ?? '' : ''); setEditando(true) }

  return (
    <div className="mt-4 border-t border-border pt-3">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <span className={`flex items-center gap-1.5 text-[13px] font-semibold ${ui.cls}`}><Icon icon={ui.icon} width={17} aria-hidden /> {ui.label}</span>
        {v.por && v.status !== 'pendente' && <span className="text-[12px] text-ink-muted">por {v.por} em {fmtData(v.em)}</span>}
        {editavel && !editando && (
          <div className="ml-auto flex flex-wrap justify-end gap-2">
            {v.status === 'pendente' && (
              <>
                <Button size="sm" variant="ghost" iconLeft="ph:warning-circle-bold" disabled={salvando} onClick={abrirDivergencia}>Registrar divergência</Button>
                <Button size="sm" variant="secondary" iconLeft="ph:check-bold" disabled={salvando} onClick={() => void salvar('verificado')}>Marcar como verificado</Button>
              </>
            )}
            {v.status === 'verificado' && (
              <>
                <Button size="sm" variant="ghost" iconLeft="ph:arrow-counter-clockwise-bold" disabled={salvando} onClick={() => void salvar('pendente')}>Desfazer verificação</Button>
                <Button size="sm" variant="ghost" iconLeft="ph:warning-circle-bold" disabled={salvando} onClick={abrirDivergencia}>Registrar divergência</Button>
              </>
            )}
            {divergente && (
              <>
                <Button size="sm" variant="ghost" iconLeft="ph:arrow-counter-clockwise-bold" disabled={salvando} onClick={() => void salvar('pendente')}>Remover divergência</Button>
                <Button size="sm" variant="secondary" iconLeft="ph:check-bold" disabled={salvando} onClick={() => void salvar('verificado')}>Marcar como verificado</Button>
              </>
            )}
          </div>
        )}
      </div>

      {/* Divergência registrada, com edição */}
      {divergente && v.obs && !editando && (
        <div className="mt-2 flex items-start gap-2 rounded-lg border border-danger/25 bg-danger-bg px-3 py-2.5">
          <p className="min-w-0 flex-1 whitespace-pre-line text-[12.5px] leading-snug text-ink">{v.obs}</p>
          {editavel && (
            <button type="button" onClick={abrirDivergencia} className="inline-flex shrink-0 items-center gap-1 text-[12.5px] font-medium text-primary hover:underline dark:text-primary-300">
              <Icon icon="ph:pencil-simple-bold" width={13} aria-hidden /> Editar
            </button>
          )}
        </div>
      )}
      {/* Observação de uma verificação (ex.: onde o registro foi consultado) */}
      {!divergente && v.obs && !editando && <p className="mt-1.5 text-[12.5px] leading-snug text-ink-secondary">{v.obs}</p>}

      {editando && (
        <div className="mt-2 flex flex-col gap-2">
          <label className="block">
            <span className="mb-1 block text-[12.5px] font-semibold text-ink">{divergente ? 'Editar a divergência' : 'O que está divergente?'}</span>
            <textarea rows={3} autoFocus value={obs} onChange={(e) => setObs(e.target.value)} className={inputCls} placeholder="Ex.: o nome no documento é diferente do nome no CRP." />
          </label>
          <div className="flex justify-end gap-2">
            <Button size="sm" variant="ghost" onClick={() => setEditando(false)}>Cancelar</Button>
            <Button size="sm" variant="danger" disabled={!obs.trim() || salvando || (divergente && obs.trim() === (v.obs ?? '').trim())} onClick={() => void salvar('divergente', obs)}>
              {divergente ? 'Salvar alteração' : 'Registrar divergência'}
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

/* ── Painel lateral: progresso, entrevista e decisão ── */
export function PainelAnalise({ d, onMudou }: { d: MngProfissionalDetalhe; onMudou: () => Promise<void> }) {
  const editavel = d.status === 'para-analise' || d.status === 'em-analise'
  const itens = itensVerificacao(d)
  const verificados = itens.filter((i) => d.analise.itens[i].status === 'verificado').length
  const falta = pendenciasAprovacao(d)
  const [decisao, setDecisao] = useState<MngDecisaoCadastro['tipo'] | null>(null)
  const ultima = d.analise.decisoes[d.analise.decisoes.length - 1]

  return (
    <div className="flex flex-col gap-3">
      {/* Situação, quando já houve decisão */}
      {!editavel && ultima && <Situacao d={d} onMudou={onMudou} onReabrir={() => setDecisao('reabrir')} />}

      {/* Checklist */}
      <section className="rounded-lg border border-border bg-surface p-4">
        <div className="mb-2 flex items-center justify-between gap-2">
          <h3 className="font-heading text-[14px] font-semibold text-ink">Verificação</h3>
          <span className="font-mono text-[12px] text-ink-secondary">{verificados} de {itens.length}</span>
        </div>
        <div className="mb-3 h-1.5 overflow-hidden rounded-pill bg-surface-2"><div className="h-full rounded-pill bg-success transition-all" style={{ width: `${(verificados / itens.length) * 100}%` }} /></div>
        <ul className="flex flex-col gap-1">
          {itens.map((i) => {
            const ui = VERIF_UI[d.analise.itens[i].status]
            return (
              <li key={i}>
                <a href={`#${ancoraItem(i)}`} className="flex items-center gap-2 rounded px-1.5 py-1 text-[13px] text-ink transition-colors hover:bg-surface-hover">
                  <Icon icon={ui.icon} width={16} className={ui.cls} aria-hidden /> {VERIF_ITEM_LABEL[i]}
                  <span className={`ml-auto text-[11.5px] ${ui.cls}`}>{ui.label}</span>
                </a>
              </li>
            )
          })}
          {!d.cadastro.temCnpj && (
            <li className="flex items-center gap-2 px-1.5 py-1 text-[13px] text-ink-secondary">
              <Icon icon={d.analise.empresaConfirmada ? 'ph:check-circle-fill' : 'ph:hourglass-medium-bold'} width={16} className={d.analise.empresaConfirmada ? 'text-success-ink' : 'text-warning-ink'} aria-hidden /> Empresa (PJ)
              <span className="ml-auto text-[11.5px]">{d.analise.empresaConfirmada ? 'Confirmada' : 'Depois da aprovação'}</span>
            </li>
          )}
        </ul>
        <p className="mt-3 flex items-start gap-1.5 text-[11.5px] leading-snug text-ink-muted"><Icon icon="ph:hand-bold" width={13} className="mt-px shrink-0" aria-hidden /> Verificação manual no MVP. A automação está no roadmap.</p>
      </section>

      {/* Entrevista */}
      <EntrevistaCard d={d} editavel={editavel} onMudou={onMudou} />

      {/* Decisão */}
      {editavel && (
        <section className="rounded-lg border border-border bg-surface p-4">
          <h3 className="mb-2 font-heading text-[14px] font-semibold text-ink">Decisão</h3>
          {falta.length > 0 && (
            <p className="mb-3 text-[12.5px] leading-snug text-ink-secondary">Para aprovar, falta {falta.join(', ')}.</p>
          )}
          {!d.cadastro.temCnpj && falta.length === 0 && (
            <p className="mb-3 text-[12.5px] leading-snug text-warning-ink">Sem CNPJ: o profissional pode ser aprovado, mas só atende depois que a empresa for registrada.</p>
          )}
          <div className="flex flex-col gap-2">
            <Button fullWidth iconLeft="ph:check-bold" disabled={falta.length > 0} onClick={() => setDecisao('aprovar')}>Aprovar</Button>
            <Button fullWidth variant="secondary" iconLeft="ph:arrow-u-up-left-bold" onClick={() => setDecisao('ajuste')}>Devolver para ajuste</Button>
            <Button fullWidth variant="ghost" iconLeft="ph:x-bold" onClick={() => setDecisao('reprovar')}>Reprovar</Button>
          </div>
        </section>
      )}

      {/* Histórico */}
      {d.analise.decisoes.length > 0 && (
        <section className="rounded-lg border border-border bg-surface p-4">
          <h3 className="mb-2 font-heading text-[14px] font-semibold text-ink">Histórico</h3>
          <ol className="flex flex-col gap-2.5">
            {[...d.analise.decisoes].reverse().map((x, i) => (
              <li key={i} className="text-[12.5px] leading-snug">
                <p className="font-medium text-ink">{DECISAO_LABEL[x.tipo]} <span className="font-normal text-ink-muted">· {fmtData(x.em)} · {x.por}</span></p>
                {x.motivo && <p className="mt-0.5 text-ink-secondary">{x.motivo}</p>}
              </li>
            ))}
          </ol>
        </section>
      )}

      <DecisaoModal tipo={decisao} d={d} onClose={() => setDecisao(null)} onDecidido={async () => { setDecisao(null); await onMudou() }} />
    </div>
  )
}

/* Situação depois da decisão (aprovado, requer ajuste, reprovado). */
function Situacao({ d, onMudou, onReabrir }: { d: MngProfissionalDetalhe; onMudou: () => Promise<void>; onReabrir: () => void }) {
  const [empresa, setEmpresa] = useState(false)
  const ultima = d.analise.decisoes[d.analise.decisoes.length - 1]!
  const semEmpresa = !d.cadastro.temCnpj && !d.analise.empresaConfirmada

  if (d.status === 'aprovado') {
    return (
      <section className="rounded-lg border border-primary/30 bg-primary-50 p-4">
        <p className="flex items-center gap-2 font-heading text-[14px] font-semibold text-primary dark:text-primary-300"><Icon icon="ph:rocket-launch-bold" width={17} aria-hidden /> Aprovado em {fmtData(ultima.em)}</p>
        <p className="mt-1 text-[12.5px] leading-snug text-ink-secondary">Aguardando a ativação da conta pelo profissional (dados bancários, perfil e vídeo).</p>
        {semEmpresa ? (
          <div className="mt-3 rounded-lg border border-warning/30 bg-warning-bg p-3">
            <p className="flex items-center gap-1.5 text-[12.5px] font-semibold text-warning-ink"><Icon icon="ph:hourglass-medium-bold" width={14} aria-hidden /> Aguardando empresa (CNPJ)</p>
            <p className="mt-1 text-[12px] leading-snug text-ink-secondary">Não entra nos matches até a empresa ser registrada.</p>
            <Button size="sm" variant="secondary" className="mt-2" iconLeft="ph:buildings-bold" onClick={() => setEmpresa(true)}>Registrar empresa</Button>
          </div>
        ) : d.analise.empresaConfirmada && (
          <p className="mt-2 flex items-center gap-1.5 text-[12.5px] text-success-ink"><Icon icon="ph:check-circle-bold" width={14} aria-hidden /> Empresa registrada: {d.analise.empresaConfirmada.razaoSocial} · {d.analise.empresaConfirmada.cnpj}</p>
        )}
        <EmpresaModal open={empresa} id={d.id} onClose={() => setEmpresa(false)} onSalvo={async () => { setEmpresa(false); await onMudou() }} />
      </section>
    )
  }
  const reprovado = d.status === 'reprovado'
  return (
    <section className={`rounded-lg border p-4 ${reprovado ? 'border-danger/30 bg-danger-bg' : 'border-warning/30 bg-warning-bg'}`}>
      <p className={`font-heading text-[14px] font-semibold ${reprovado ? 'text-danger-ink' : 'text-warning-ink'}`}>{reprovado ? 'Cadastro reprovado' : 'Devolvido para ajuste'} em {fmtData(ultima.em)}</p>
      {ultima.motivo && <p className="mt-1 text-[12.5px] leading-snug text-ink">{ultima.motivo}</p>}
      <Button size="sm" variant="secondary" className="mt-3" iconLeft="ph:arrow-counter-clockwise-bold" onClick={onReabrir}>Reabrir análise</Button>
    </section>
  )
}

/* Entrevista — agendada fora da plataforma; aqui só o registro. */
function EntrevistaCard({ d, editavel, onMudou }: { d: MngProfissionalDetalhe; editavel: boolean; onMudou: () => Promise<void> }) {
  const [e, setE] = useState<MngEntrevista>(d.analise.entrevista)
  const [salvando, setSalvando] = useState(false)
  const mudou = JSON.stringify(e) !== JSON.stringify(d.analise.entrevista)
  const valido = e.status === 'a-agendar' || (e.data && (e.status === 'agendada' || (e.recomendacao && e.parecer?.trim())))
  const salvar = async () => {
    setSalvando(true)
    await mngProfissionalService.salvarEntrevista(d.id, e)
    setSalvando(false)
    await onMudou()
  }
  const STATUS = [['a-agendar', 'A agendar'], ['agendada', 'Agendada'], ['realizada', 'Realizada']] as const

  if (!editavel) {
    const x = d.analise.entrevista
    return (
      <section className="rounded-lg border border-border bg-surface p-4">
        <h3 className="mb-1 font-heading text-[14px] font-semibold text-ink">Entrevista</h3>
        <p className="text-[13px] text-ink">{STATUS.find(([v]) => v === x.status)?.[1]}{x.data ? ` · ${fmtData(x.data)}` : ''}</p>
        {x.recomendacao && <div className="mt-1.5"><Badge tone={x.recomendacao === 'favoravel' ? 'success' : 'danger'}>{x.recomendacao === 'favoravel' ? 'Favorável' : 'Desfavorável'}</Badge></div>}
        {x.parecer && <p className="mt-1.5 text-[12.5px] leading-snug text-ink-secondary">{x.parecer}</p>}
      </section>
    )
  }

  return (
    <section className="rounded-lg border border-border bg-surface p-4">
      <h3 className="font-heading text-[14px] font-semibold text-ink">Entrevista</h3>
      <p className="mb-3 mt-0.5 text-[12px] leading-snug text-ink-secondary">Combine o horário por WhatsApp ou e-mail ({d.cadastro.email}{d.cadastro.telefone ? ` · ${d.cadastro.telefone}` : ''}) e registre aqui.</p>
      <div className="mb-3 flex gap-1 rounded-lg bg-surface-2 p-1" role="radiogroup" aria-label="Situação da entrevista">
        {STATUS.map(([v, l]) => (
          <button key={v} type="button" role="radio" aria-checked={e.status === v} onClick={() => setE((x) => ({ ...x, status: v }))}
            className={`flex-1 rounded-lg px-2 py-1.5 font-heading text-[12.5px] font-semibold transition-all ${e.status === v ? 'bg-surface text-ink shadow-xs' : 'text-ink-secondary hover:text-ink'}`}>{l}</button>
        ))}
      </div>
      {e.status !== 'a-agendar' && (
        <div className="flex flex-col gap-3">
          <label className="block">
            <span className="mb-1 block text-[12.5px] font-semibold text-ink">{e.status === 'agendada' ? 'Data marcada' : 'Data da entrevista'}</span>
            <input type="date" value={e.data ?? ''} onChange={(ev) => setE((x) => ({ ...x, data: ev.target.value }))} className={inputCls} />
          </label>
          {e.status === 'realizada' && (
            <>
              <fieldset>
                <legend className="mb-1 text-[12.5px] font-semibold text-ink">Recomendação</legend>
                <div className="flex gap-2">
                  {([['favoravel', 'Favorável'], ['desfavoravel', 'Desfavorável']] as const).map(([v, l]) => (
                    <button key={v} type="button" aria-pressed={e.recomendacao === v} onClick={() => setE((x) => ({ ...x, recomendacao: v }))}
                      className={`flex-1 rounded-pill border-[1.5px] px-3 py-1.5 font-heading text-[12.5px] font-medium transition-colors ${e.recomendacao === v ? (v === 'favoravel' ? 'border-success bg-success-bg text-success-ink' : 'border-danger bg-danger-bg text-danger-ink') : 'border-border bg-surface text-ink-secondary hover:border-border-strong'}`}>{l}</button>
                  ))}
                </div>
              </fieldset>
              <label className="block">
                <span className="mb-1 block text-[12.5px] font-semibold text-ink">Parecer</span>
                <textarea rows={3} value={e.parecer ?? ''} onChange={(ev) => setE((x) => ({ ...x, parecer: ev.target.value }))} className={inputCls} placeholder="Impressões sobre postura, manejo clínico e encaixe com a YNA." />
              </label>
            </>
          )}
        </div>
      )}
      {mudou && <Button size="sm" fullWidth className="mt-3" disabled={!valido || salvando} onClick={() => void salvar()}>{salvando ? 'Salvando…' : 'Salvar entrevista'}</Button>}
    </section>
  )
}

/* Confirmação da decisão — motivo obrigatório para devolver e reprovar. */
function DecisaoModal({ tipo, d, onClose, onDecidido }: { tipo: MngDecisaoCadastro['tipo'] | null; d: MngProfissionalDetalhe; onClose: () => void; onDecidido: () => Promise<void> }) {
  const [motivo, setMotivo] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const [salvando, setSalvando] = useState(false)
  if (!tipo) return null
  const exigeMotivo = tipo === 'ajuste' || tipo === 'reprovar'
  const divergencias = itensVerificacao(d).filter((i) => d.analise.itens[i].status === 'divergente')
  const titulo = { aprovar: 'Aprovar cadastro', ajuste: 'Devolver para ajuste', reprovar: 'Reprovar cadastro', reabrir: 'Reabrir análise' }[tipo]
  const fechar = () => { setMotivo(''); setErro(null); onClose() }
  const confirmar = async () => {
    setSalvando(true)
    const r = await mngProfissionalService.decidir(d.id, tipo, motivo)
    setSalvando(false)
    if (!r.ok) { setErro(r.erro); return }
    setMotivo('')
    await onDecidido()
  }

  return (
    <Modal open title={titulo} onClose={fechar}>
      <div className="flex flex-col gap-4">
        <p className="text-[13.5px] leading-relaxed text-ink-secondary">
          {tipo === 'aprovar' && (d.cadastro.temCnpj
            ? <>{d.nome} passa para a ativação da conta: dados bancários, perfil e vídeo de apresentação.</>
            : <>{d.nome} passa para a ativação da conta, mas <strong className="text-ink">só começa a atender depois que a empresa (CNPJ) for registrada</strong>.</>)}
          {tipo === 'ajuste' && <>O profissional recebe o motivo e pode corrigir o cadastro e reenviar.</>}
          {tipo === 'reprovar' && <>O profissional é avisado de que o cadastro não foi aprovado. Você pode reabrir a análise depois.</>}
          {tipo === 'reabrir' && <>O cadastro volta para “Em análise”, com o checklist e a entrevista como estão.</>}
        </p>
        {exigeMotivo && divergencias.length > 0 && (
          <div className="rounded-lg bg-surface-2/60 px-3 py-2.5 text-[12.5px] text-ink-secondary">
            <p className="mb-1 font-semibold text-ink">Divergências registradas</p>
            <ul className="list-disc pl-4">{divergencias.map((i) => <li key={i}>{VERIF_ITEM_LABEL[i]}: {d.analise.itens[i].obs}</li>)}</ul>
          </div>
        )}
        {exigeMotivo && (
          <label className="block">
            <span className="mb-1.5 block text-[13px] font-semibold text-ink">Motivo <span className="font-normal text-ink-muted">(o profissional vê esta mensagem)</span></span>
            <textarea rows={4} autoFocus value={motivo} onChange={(e) => { setMotivo(e.target.value); setErro(null) }} className={inputCls}
              placeholder={tipo === 'ajuste' ? 'Ex.: envie a certidão de regularidade emitida nos últimos 30 dias.' : 'Ex.: o registro no conselho consta como cancelado.'} />
          </label>
        )}
        {erro && <p role="alert" className="text-[12.5px] font-medium text-danger-ink">{erro}</p>}
        <div className="flex gap-2">
          <Button variant="ghost" onClick={fechar}>Cancelar</Button>
          <Button fullWidth variant={tipo === 'reprovar' ? 'danger' : 'primary'} disabled={salvando || (exigeMotivo && !motivo.trim())} onClick={() => void confirmar()}>
            {salvando ? 'Salvando…' : titulo}
          </Button>
        </div>
      </div>
    </Modal>
  )
}

/* Registro da empresa de um aprovado que ainda não tinha CNPJ. */
function EmpresaModal({ open, id, onClose, onSalvo }: { open: boolean; id: string; onClose: () => void; onSalvo: () => Promise<void> }) {
  const [f, setF] = useState({ cnpj: '', razaoSocial: '', cartaoCnpj: '' })
  const [salvando, setSalvando] = useState(false)
  const valido = f.cnpj.trim() && f.razaoSocial.trim() && f.cartaoCnpj
  const salvar = async () => {
    setSalvando(true)
    await mngProfissionalService.confirmarEmpresa(id, f)
    setSalvando(false)
    await onSalvo()
  }
  return (
    <Modal open={open} title="Registrar empresa" onClose={onClose}>
      <div className="flex flex-col gap-4">
        <p className="text-[13px] leading-relaxed text-ink-secondary">Confira no cartão CNPJ: situação ativa, atividade compatível com a profissão, o profissional como sócio ou titular, e que não é MEI.</p>
        <label className="block"><span className="mb-1.5 block text-[13px] font-semibold text-ink">CNPJ</span><input className={inputCls} value={f.cnpj} onChange={(e) => setF((x) => ({ ...x, cnpj: e.target.value }))} placeholder="00.000.000/0000-00" inputMode="numeric" /></label>
        <label className="block"><span className="mb-1.5 block text-[13px] font-semibold text-ink">Razão social</span><input className={inputCls} value={f.razaoSocial} onChange={(e) => setF((x) => ({ ...x, razaoSocial: e.target.value }))} /></label>
        <CampoTipoInput c={{ id: 'cartao-cnpj-mng', label: 'Cartão CNPJ', tipo: 'file', obrigatorio: true, visibilidade: 'interno' }} valor={f.cartaoCnpj} onChange={(v) => setF((x) => ({ ...x, cartaoCnpj: v as string }))} />
        <div className="flex gap-2">
          <Button variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button fullWidth iconLeft="ph:check-bold" disabled={!valido || salvando} onClick={() => void salvar()}>{salvando ? 'Salvando…' : 'Confirmar empresa'}</Button>
        </div>
      </div>
    </Modal>
  )
}
