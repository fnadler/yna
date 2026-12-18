import { useState } from 'react'
import { Icon } from '@iconify/react'
import { Badge } from '../../components/Badge'
import { Button } from '../../components/Button'
import { Modal } from '../../components/Modal'
import { EmailPreview } from '../../components/EmailPreview'
import { MultiSelect } from '../../components/MultiSelect'
import { useService } from '../../hooks/useService'
import { useMng } from '../../contexts/MngContext'
import { mngGestorService, mngProfissionalService, reprovadoPorFaltas, itensVerificacao, pendenciasAprovacao, pendenciasRevisao, VERIF_ITEM_LABEL } from '../../services/mng'
import { ENTREVISTA_MAX_FALTAS, PRAZO_AJUSTE_DIAS, SECAO_LABEL, fmtData, pendenciaEmAberto, somaDias, diasEntre, HOJE } from '../../data/ajustesCadastro'
import { PRAZO_ESCOLHA_BASE_DIAS, mngConfigCadastro, nomesEntrevistadores } from '../../data/mngMock'
import type { GrupoVerif, MngDecisaoCadastro, MngEntrevista, MngProfissionalDetalhe, MngVerifItem, MngVerifStatus, MngVerificacao, PendenciaCadastro, PendenciaSecao } from '../../types'
import { ComunicacaoCard, SituacaoAjuste, abrirPendencia, emailDe } from './PendenciasCadastro'

/* Análise do cadastro no Manager — a coluna da direita concentra tudo o que
   é da análise: totalizador de pendências, checklist por grupo com as
   pendências de cada um, e, ao fim da revisão, a observação geral e a
   decisão. Etapas: análise do cadastro → (ajustes) → entrevista → habilitado.
   Quem foi aprovado sem empresa tem uma conferência à parte, só da empresa.
   Roadmap: automação das verificações (PRO-RM-01 a 07). */

const inputCls = 'w-full rounded border-[1.5px] border-border bg-surface px-3 py-2 text-sm text-ink outline-none focus:border-primary'

export const DECISAO_LABEL: Record<MngDecisaoCadastro['tipo'], string> = {
  'aprovar-cadastro': 'Cadastro aprovado, avançou para a entrevista', 'aprovar-espera': 'Cadastro aprovado, em Validados', 'chamar-entrevista': 'Chamado para a entrevista', aprovar: 'Profissional aprovado', ajuste: 'Devolvido para ajuste', reprovar: 'Reprovado', reabrir: 'Análise reaberta',
  'prorrogar-empresa': 'Prazo da empresa prorrogado', inativar: 'Conta inativada', reativar: 'Conta reativada',
}
/** Decisões tomadas pela coluna da análise (as demais têm ações próprias). */
type TipoDecisao = 'aprovar-cadastro' | 'aprovar' | 'ajuste' | 'reprovar' | 'reabrir'
/** Grupos sem verificação própria: só aparecem na coluna se tiverem pendência
   (casos antigos; hoje a atuação não é pendenciável). */
const GRUPOS_EXTRA: PendenciaSecao[] = ['atuacao']

export const ancoraItem = (i: GrupoVerif) => `verif-${i}`
export const ancoraSecao = (s: PendenciaSecao) => (s === 'atuacao' ? `secao-${s}` : ancoraItem(s))
/** Pendências em aberto de um grupo — para o rodapé de verificação da seção. */
export const pendenciasDoGrupo = (d: MngProfissionalDetalhe, s: PendenciaSecao) => d.analise.pendencias.filter((p) => p.secao === s && pendenciaEmAberto(p))
const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`

/* ── Verificação de cada grupo (rodapé da seção) ──
   "Marcar como verificado" confirma o que foi conferido no grupo: os campos
   sem pendência ficam ok; os pendenciados seguem com a pendência. A
   confirmação deixa claro se o grupo fica verificado com ou sem pendências. */
export function VerificacaoSecao({ grupo, v, editavel, pendencias, onSalvar }: {
  grupo: string; v: MngVerificacao; editavel: boolean; pendencias: PendenciaCadastro[]
  onSalvar: (status: MngVerifStatus, obs?: string) => Promise<void>
}) {
  const [confirmar, setConfirmar] = useState(false)
  const [salvando, setSalvando] = useState(false)
  const n = pendencias.length
  const salvar = async (status: MngVerifStatus) => {
    setSalvando(true)
    await onSalvar(status)
    setSalvando(false)
    setConfirmar(false)
  }
  const verificado = v.status === 'verificado'

  return (
    <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-border pt-3">
      <span className={`flex items-center gap-1.5 text-[13px] font-semibold ${verificado ? (n ? 'text-warning-ink' : 'text-success-ink') : v.status === 'divergente' ? 'text-danger-ink' : 'text-ink-muted'}`}>
        <Icon icon={verificado ? (n ? 'ph:warning-circle-fill' : 'ph:check-circle-fill') : v.status === 'divergente' ? 'ph:warning-circle-fill' : 'ph:circle-dashed-bold'} width={17} aria-hidden />
        {verificado ? (n ? `Verificado com ${plural(n, 'pendência', 'pendências')}` : 'Verificado, sem pendências') : v.status === 'divergente' ? 'Divergente' : 'Não verificado'}
      </span>
      {v.por && v.status !== 'pendente' && <span className="text-[12px] text-ink-muted">por {v.por} em {fmtData(v.em)}</span>}
      {!verificado && n > 0 && <span className="text-[12px] text-warning-ink">{plural(n, 'pendência registrada', 'pendências registradas')}</span>}
      {editavel && (
        <div className="ml-auto">
          {verificado
            ? <Button size="sm" variant="ghost" iconLeft="ph:arrow-counter-clockwise-bold" disabled={salvando} onClick={() => void salvar('pendente')}>Desfazer verificação</Button>
            : <Button size="sm" variant="secondary" iconLeft="ph:check-bold" disabled={salvando} onClick={() => setConfirmar(true)}>Marcar como verificado</Button>}
        </div>
      )}
      {v.status === 'divergente' && v.obs && <p className="w-full text-[12.5px] leading-snug text-ink-secondary">{v.obs}</p>}

      <Modal open={confirmar} title={`Marcar ${grupo} como verificado`} onClose={() => setConfirmar(false)}>
        <div className="flex flex-col gap-4">
          {n ? (
            <>
              <div className="flex items-start gap-3 rounded-lg border border-warning/30 bg-warning-bg px-3.5 py-3">
                <Icon icon="ph:warning-circle-fill" width={20} className="mt-0.5 shrink-0 text-warning" aria-hidden />
                <p className="text-[13.5px] leading-relaxed text-ink">
                  O grupo será marcado como <strong className="font-semibold">verificado com {plural(n, 'pendência', 'pendências')}</strong>. Os demais campos ficam conferidos; {n === 1 ? 'o campo pendenciado segue' : 'os campos pendenciados seguem'} para o profissional corrigir.
                </p>
              </div>
              <ul className="flex flex-col gap-2">
                {pendencias.map((p) => (
                  <li key={p.id} className="rounded-lg border border-border px-3 py-2 text-[12.5px] leading-snug">
                    <p className="font-semibold text-ink">{p.campo.label}</p>
                    <p className="text-ink-secondary">{p.pedido}</p>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <div className="flex items-start gap-3 rounded-lg border border-success/30 bg-success-bg px-3.5 py-3">
              <Icon icon="ph:check-circle-fill" width={20} className="mt-0.5 shrink-0 text-success" aria-hidden />
              <p className="text-[13.5px] leading-relaxed text-ink">
                O grupo será marcado como <strong className="font-semibold">verificado, sem pendências</strong>: todos os campos de {grupo} foram conferidos e estão corretos.
              </p>
            </div>
          )}
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="ghost" onClick={() => setConfirmar(false)}>Cancelar e continuar avaliando</Button>
            <Button iconLeft="ph:check-bold" disabled={salvando} onClick={() => void salvar('verificado')}>{n ? 'Verificar com pendências' : 'Marcar como verificado'}</Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}

/* ── Coluna da análise ── */
export function PainelAnalise({ d, onMudou }: { d: MngProfissionalDetalhe; onMudou: () => Promise<void> }) {
  const { pode } = useMng()
  const daEmpresa = d.fase === 'empresa'
  const editavel = !d.suspenso && (daEmpresa ? d.status === 'validacao' : d.status === 'para-analise' || d.status === 'em-analise')
  // Cadastro visto como histórico (aprovado; a conferência atual é a da empresa).
  const historico = !daEmpresa && (['aprovado', 'validacao', 'validacao-ajuste'] as const).some((s) => s === d.status)
  const [decisao, setDecisao] = useState<TipoDecisao | null>(null)
  const [prorrogar, setProrrogar] = useState(false)
  const [obs, setObs] = useState('')
  const r = d.analise.rodadas[d.analise.rodadas.length - 1]
  const rodadaRespondida = editavel && r?.respondidaEm && d.analise.pendencias.some((p) => p.rodada === r.numero && p.status === 'respondida') ? r : undefined

  return (
    <div className="flex flex-col gap-3">
      {d.suspenso ? <Suspenso d={d} onMudou={onMudou} /> : daEmpresa ? (
        <>
          {d.status === 'validacao-ajuste' && <SituacaoAjuste d={d} />}
          {(d.status === 'aprovado' || d.status === 'empresa-expirada') && <PrazoEmpresa d={d} onProrrogar={() => setProrrogar(true)} onEncerrar={() => setDecisao('reprovar')} />}
          {d.status === 'validacao' && <Aviso titulo="Empresa para conferir" icon="ph:buildings-bold" texto={`Enviada${d.analise.enviadaEm ? ` em ${fmtData(d.analise.enviadaEm)}` : ''}. Confira o cartão CNPJ e a conta e, ao fim, habilite o profissional ou devolva para ajuste.`} />}
        </>
      ) : historico ? (
        <ResumoCadastro d={d} />
      ) : (
        <>
          {(d.status === 'requer-ajuste' || d.status === 'expirado') && <SituacaoAjuste d={d} />}
          {d.status === 'reprovado' && d.analise.decisoes.length > 0 && <Reprovado d={d} onReabrir={() => setDecisao('reabrir')} />}
          {(d.status === 'entrevista' || d.status === 'em-espera') && <EtapaEntrevista d={d} onMudou={onMudou} onDecidir={setDecisao} />}
        </>
      )}
      {rodadaRespondida && (
        <section className="rounded-lg border border-primary/30 bg-primary-50 p-4">
          <p className="flex items-center gap-2 font-heading text-[14px] font-semibold text-primary dark:text-primary-300"><Icon icon="ph:chat-circle-dots-bold" width={17} aria-hidden /> Ajustes recebidos · rodada {rodadaRespondida.numero}</p>
          <p className="mt-1 text-[12.5px] leading-snug text-ink">Reenviado em {fmtData(rodadaRespondida.respondidaEm)}. Abra cada campo corrigido para aceitar a correção ou manter a pendência.</p>
          {rodadaRespondida.comentario && <p className="mt-2 border-t border-primary/20 pt-2 text-[12px] leading-snug text-ink-secondary">Recado do profissional: “{rodadaRespondida.comentario}”</p>}
        </section>
      )}

      <Checklist d={d} editavel={editavel} />
      {editavel && (pode('processo.editar') || pode('processo.decidir')) && <Conclusao d={d} obs={obs} setObs={setObs} onDecidir={setDecisao} />}

      <ComunicacaoCard d={d} />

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

      <DecisaoModal tipo={decisao} d={d} texto={obs} onClose={() => setDecisao(null)} onDecidido={async () => { setDecisao(null); setObs(''); await onMudou() }} />
      <ProrrogarModal open={prorrogar} d={d} onClose={() => setProrrogar(false)} onFeito={async () => { setProrrogar(false); await onMudou() }} />
    </div>
  )
}

const ICONE_PEND: Record<PendenciaCadastro['status'], { icon: string; cls: string; label: string }> = {
  rascunho: { icon: 'ph:warning-circle-fill', cls: 'text-warning', label: 'para enviar' },
  aberta: { icon: 'ph:hourglass-medium-fill', cls: 'text-warning', label: 'com o profissional' },
  respondida: { icon: 'ph:chat-circle-dots-fill', cls: 'text-primary dark:text-primary-300', label: 'para conferir' },
  aceita: { icon: 'ph:check-circle-fill', cls: 'text-success', label: 'aceita' },
  mantida: { icon: 'ph:flag-bold', cls: 'text-ink-muted', label: 'mantida' },
}

/** Totalizador de pendências + checklist por grupo, com as pendências de cada grupo. */
function Checklist({ d, editavel }: { d: MngProfissionalDetalhe; editavel: boolean }) {
  const itens = itensVerificacao(d)
  const verificados = itens.filter((i) => d.analise.itens[i]?.status === 'verificado').length
  const ps = d.analise.pendencias.filter((p) => p.status !== 'mantida')
  const abertas = ps.filter(pendenciaEmAberto)
  const contagem = {
    rascunho: abertas.filter((p) => p.status === 'rascunho').length,
    aberta: abertas.filter((p) => p.status === 'aberta').length,
    respondida: abertas.filter((p) => p.status === 'respondida').length,
  }
  const grupos: PendenciaSecao[] = [...itens, ...GRUPOS_EXTRA.filter((g) => ps.some((p) => p.secao === g))]
  const detalhe = [
    contagem.rascunho && `${contagem.rascunho} para enviar`,
    contagem.aberta && `${contagem.aberta} com o profissional`,
    contagem.respondida && `${contagem.respondida} para conferir`,
  ].filter(Boolean).join(' · ')

  return (
    <section className="rounded-lg border border-border bg-surface p-4">
      <h3 className="font-heading text-[14px] font-semibold text-ink">{d.fase === 'empresa' ? 'Conferência da empresa' : 'Análise do cadastro'}</h3>

      {/* Totalizador */}
      <div className={`mt-2.5 flex items-center gap-3 rounded-lg px-3 py-2.5 ${abertas.length ? 'bg-warning-bg' : 'bg-surface-2/70'}`}>
        <span className={`font-heading text-[28px] font-bold leading-none ${abertas.length ? 'text-warning-ink' : 'text-ink-muted'}`}>{abertas.length}</span>
        <div className="min-w-0 text-[12.5px] leading-snug">
          <p className="font-semibold text-ink">{abertas.length === 1 ? 'pendência' : 'pendências'} {d.fase === 'empresa' ? 'na empresa' : 'no cadastro'}</p>
          <p className="text-ink-secondary">{detalhe || (editavel ? 'Para registrar, use a bandeira ao lado de cada campo.' : 'Nenhuma em aberto.')}</p>
        </div>
      </div>

      <div className="mb-1 mt-3.5 flex items-center justify-between text-[12px] text-ink-secondary">
        <span>Grupos verificados</span><span className="font-mono">{verificados} de {itens.length}</span>
      </div>
      <div className="mb-3 h-1.5 overflow-hidden rounded-pill bg-surface-2"><div className="h-full rounded-pill bg-success transition-all" style={{ width: `${(verificados / itens.length) * 100}%` }} /></div>

      <ul className="flex flex-col gap-1">
        {grupos.map((g) => {
          const doGrupo = ps.filter((p) => p.secao === g)
          const nAbertas = doGrupo.filter(pendenciaEmAberto).length
          const v = g in d.analise.itens ? d.analise.itens[g as MngVerifItem] : undefined
          const ok = v?.status === 'verificado'
          const ui = !v ? { icon: 'ph:list-bullets-bold', cls: 'text-ink-muted', label: '' }
            : ok ? (nAbertas ? { icon: 'ph:warning-circle-fill', cls: 'text-warning-ink', label: 'Verificado' } : { icon: 'ph:check-circle-fill', cls: 'text-success-ink', label: 'Verificado' })
            : { icon: 'ph:circle-dashed-bold', cls: 'text-ink-muted', label: 'Não verificado' }
          return (
            <li key={g}>
              <a href={`#${ancoraSecao(g)}`} className="flex items-center gap-2 rounded px-1.5 py-1.5 text-[13px] text-ink transition-colors hover:bg-surface-hover">
                <Icon icon={ui.icon} width={16} className={ui.cls} aria-hidden />
                <span className="font-medium">{g in d.analise.itens ? VERIF_ITEM_LABEL[g as MngVerifItem] : SECAO_LABEL[g]}</span>
                <span className={`ml-auto text-[11.5px] ${ui.cls}`}>{ui.label}{nAbertas ? `${ui.label ? ' · ' : ''}${plural(nAbertas, 'pendência', 'pendências')}` : ''}</span>
              </a>
              {doGrupo.length > 0 && (
                <ul className="mb-1.5 ml-[26px] flex flex-col gap-1 border-l-2 border-border pl-2.5">
                  {doGrupo.map((p) => (
                    <li key={p.id}>
                      <button type="button" onClick={() => abrirPendencia(p.alvo)} className="w-full rounded px-1.5 py-1 text-left transition-colors hover:bg-surface-hover">
                        <span className="flex items-center gap-1.5 text-[12.5px] font-medium text-ink">
                          <Icon icon={ICONE_PEND[p.status].icon} width={14} className={`shrink-0 ${ICONE_PEND[p.status].cls}`} aria-hidden />
                          <span className={`truncate ${p.status === 'aceita' ? 'text-ink-muted line-through' : ''}`}>{p.campo.label}</span>
                          <span className="ml-auto shrink-0 text-[10.5px] font-normal text-ink-muted">{ICONE_PEND[p.status].label}</span>
                        </span>
                        {p.status !== 'aceita' && <span className="mt-0.5 line-clamp-2 block pl-[20px] text-[12px] leading-snug text-ink-secondary">{p.pedido}</span>}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          )
        })}
        {d.fase !== 'empresa' && !itens.includes('empresa') && (
          <li className="flex items-center gap-2 px-1.5 py-1.5 text-[13px] text-ink-secondary">
            <Icon icon="ph:hourglass-medium-bold" width={16} className="text-warning-ink" aria-hidden /> {VERIF_ITEM_LABEL.empresa}
            <span className="ml-auto text-[11.5px]">Depois da aprovação</span>
          </li>
        )}
      </ul>
      <p className="mt-3 flex items-start gap-1.5 text-[11.5px] leading-snug text-ink-muted"><Icon icon="ph:hand-bold" width={13} className="mt-px shrink-0" aria-hidden /> Verificação manual no MVP. A automação está no roadmap.</p>
    </section>
  )
}

/** Fim da revisão: observação geral e decisão. Só aparece com todos os grupos
   verificados e nenhuma correção por conferir. Com pendências, as opções são
   devolver para ajuste ou reprovar; sem pendências, aprovar ou reprovar. */
function Conclusao({ d, obs, setObs, onDecidir }: { d: MngProfissionalDetalhe; obs: string; setObs: (v: string) => void; onDecidir: (t: TipoDecisao) => void }) {
  const { pode } = useMng()
  const decide = pode('processo.decidir')
  const ajusta = pode('processo.editar')
  const falta = pendenciasRevisao(d)
  const paraEnviar = d.analise.pendencias.filter((p) => p.status === 'rascunho').length
  const podeAprovar = pendenciasAprovacao(d).length === 0

  if (falta.length) {
    return (
      <section className="rounded-lg border border-dashed border-border-strong bg-surface p-4">
        <p className="flex items-center gap-2 font-heading text-[13.5px] font-semibold text-ink"><Icon icon="ph:list-checks-bold" width={16} className="text-ink-muted" aria-hidden /> Concluir a análise</p>
        <p className="mt-1 text-[12.5px] leading-snug text-ink-secondary">A decisão fica disponível ao fim da revisão. Falta {falta.join(', ')}.</p>
      </section>
    )
  }
  // Nada a fazer com as permissões da pessoa: a decisão é de outra.
  if (!decide && !paraEnviar) {
    return (
      <section className="rounded-lg border border-border bg-surface p-4">
        <p className="font-heading text-[14px] font-semibold text-ink">Pronto para a decisão</p>
        <p className="mt-1 text-[12.5px] leading-snug text-ink-secondary">Revisão concluída, sem pendências. A aprovação ou a reprovação cabe a quem tem a permissão Decidir.</p>
      </section>
    )
  }
  return (
    <section className="rounded-lg border border-border bg-surface p-4">
      <h3 className="font-heading text-[14px] font-semibold text-ink">Concluir a análise</h3>
      <p className="mb-3 mt-0.5 text-[12.5px] leading-snug text-ink-secondary">
        {paraEnviar ? `Revisão concluída com ${plural(paraEnviar, 'pendência', 'pendências')}. Devolva para o profissional corrigir ou reprove ${d.fase === 'empresa' ? 'o profissional' : 'o cadastro'}.` : d.fase === 'empresa' ? 'Revisão concluída, sem pendências.' : 'Revisão concluída, sem pendências. Ao aprovar, você escolhe se o profissional avança para a entrevista ou fica em Validados.'}
      </p>
      <label className="block">
        <span className="mb-1 block text-[12.5px] font-semibold text-ink">Observação geral</span>
        <textarea rows={3} value={obs} onChange={(e) => setObs(e.target.value)} className={inputCls}
          placeholder={paraEnviar ? 'Ex.: seu cadastro está quase pronto. Falta só regularizar os itens abaixo.' : 'Ex.: documentação completa, bom perfil para atender adultos.'} />
        <span className="mt-1 block text-[11.5px] leading-snug text-ink-muted">Ao devolver para ajuste, o profissional recebe este texto por e-mail. Ao aprovar ou reprovar, ele fica só no registro interno.</span>
      </label>
      <div className="mt-3 flex flex-col gap-2">
        {paraEnviar
          ? ajusta && <Button fullWidth iconLeft="ph:arrow-u-up-left-bold" onClick={() => onDecidir('ajuste')}>Devolver para ajuste ({paraEnviar})</Button>
          : podeAprovar && (d.fase === 'empresa'
            ? <Button fullWidth iconLeft="ph:rocket-launch-bold" onClick={() => onDecidir('aprovar')}>Habilitar profissional</Button>
            : <Button fullWidth iconLeft="ph:check-bold" onClick={() => onDecidir('aprovar-cadastro')}>Aprovar cadastro</Button>)}
        {decide && <Button fullWidth variant="ghost" iconLeft="ph:x-bold" disabled={!obs.trim()} onClick={() => onDecidir('reprovar')}>Reprovar</Button>}
        {decide && !obs.trim() && <p className="-mt-1 text-center text-[11.5px] text-ink-muted">Para reprovar, escreva o motivo na observação geral.</p>}
      </div>
    </section>
  )
}

/* ── Etapa da entrevista (depois do cadastro aprovado) ──
   Agendada fora da plataforma no MVP; aqui se registra a data e a hora, o
   resultado e, por fim, a decisão sobre o profissional. */
function EtapaEntrevista({ d, onMudou, onDecidir }: { d: MngProfissionalDetalhe; onMudou: () => Promise<void>; onDecidir: (t: TipoDecisao) => void }) {
  const salvo = d.analise.entrevista
  const { gestor, pode } = useMng()
  const agenda = pode('processo.editar')
  const decide = pode('processo.decidir')
  // Quem conduz a entrevista registra o resultado mesmo sem a permissão Editar.
  const registra = agenda || (!!gestor.conduzEntrevistas && !!salvo.entrevistadores?.includes(gestor.id))
  const [e, setE] = useState<MngEntrevista>(salvo)
  const [editando, setEditando] = useState<'agenda' | 'resultado' | null>(agenda && salvo.status === 'a-agendar' && d.status !== 'em-espera' ? 'agenda' : null)
  const faltas = salvo.faltas ?? 0
  const ultimaFalta = faltas + 1 >= ENTREVISTA_MAX_FALTAS
  const [confirmarFalta, setConfirmarFalta] = useState(false)
  const [salvando, setSalvando] = useState(false)
  const aprovadoEm = [...d.analise.decisoes].reverse().find((x) => x.tipo === 'aprovar-cadastro' || x.tipo === 'aprovar-espera')?.em
  const emEspera = d.status === 'em-espera'
  const podem = useService(() => mngGestorService.entrevistadores(), [])
  const opcoes = podem.status === 'success' ? podem.data.map((g) => ({ value: g.id, label: g.nome })) : []
  // Quem deixou de entrevistar ou foi inativado sai da escolha ao remarcar.
  const escolhidos = (e.entrevistadores ?? []).filter((id) => opcoes.some((o) => o.value === id))
  // Mesma data, hora e link: o profissional não recebe outro e-mail.
  const soEntrevistadores = salvo.status === 'agendada' && e.data === salvo.data && e.hora === salvo.hora && e.link === salvo.link
  const salvar = async (novo: MngEntrevista) => {
    setSalvando(true)
    await mngProfissionalService.salvarEntrevista(d.id, novo)
    setSalvando(false)
    setEditando(null)
    await onMudou()
  }
  const quando = salvo.data ? `${fmtData(salvo.data)}${salvo.hora ? ` às ${salvo.hora}` : ''}` : ''

  return (
    <>
      <section className="rounded-lg border border-success/30 bg-success-bg p-4">
        <p className="flex items-center gap-2 font-heading text-[14px] font-semibold text-success-ink"><Icon icon="ph:check-circle-bold" width={17} aria-hidden /> Cadastro aprovado{aprovadoEm ? ` em ${fmtData(aprovadoEm)}` : ''}</p>
        <p className="mt-1 text-[12.5px] leading-snug text-ink">{emEspera ? 'Validado: sem demanda aberta quando o cadastro foi aprovado. Quando houver, agende a entrevista para o profissional avançar.' : 'Próxima etapa: a entrevista. Depois dela, a decisão final habilita o profissional.'}</p>
      </section>

      <section className="rounded-lg border border-border bg-surface p-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-heading text-[14px] font-semibold text-ink">Entrevista</h3>
          <Badge tone={salvo.status === 'realizada' ? 'success' : salvo.status === 'agendada' ? 'primary' : salvo.status === 'nao-compareceu' ? 'danger' : 'warning'}>
            {salvo.status === 'realizada' ? 'Realizada' : salvo.status === 'agendada' ? 'Agendada' : salvo.status === 'nao-compareceu' ? 'Não compareceu' : 'A agendar'}
          </Badge>
        </div>

        {!agenda && salvo.status === 'a-agendar' && <p className="mt-2 text-[12.5px] leading-snug text-ink-secondary">A entrevista ainda não foi agendada.</p>}
        {agenda && emEspera && editando === null && (
          <Button fullWidth className="mt-3" iconLeft="ph:calendar-plus-bold" onClick={() => setEditando('agenda')}>Agendar entrevista</Button>
        )}

        {editando === 'agenda' && (
          <div className="mt-3 flex flex-col gap-3">
            <p className="text-[12.5px] leading-snug text-ink-secondary">Combine o horário por WhatsApp ou e-mail ({d.cadastro.telefone ? `${d.cadastro.telefone} · ` : ''}{d.cadastro.email}) e registre aqui. Ao salvar, o profissional e quem vai entrevistar recebem por e-mail a data, a hora e o link da chamada{emEspera ? ', e o cadastro passa para a etapa de entrevista' : ''}.</p>
            <div className="grid grid-cols-[1fr_110px] gap-2">
              <label className="block"><span className="mb-1 block text-[12.5px] font-semibold text-ink">Data</span><input type="date" value={e.data ?? ''} onChange={(ev) => setE((x) => ({ ...x, data: ev.target.value }))} className={inputCls} /></label>
              <label className="block"><span className="mb-1 block text-[12.5px] font-semibold text-ink">Hora</span><input type="time" value={e.hora ?? ''} onChange={(ev) => setE((x) => ({ ...x, hora: ev.target.value }))} className={inputCls} /></label>
            </div>
            <label className="block"><span className="mb-1 block text-[12.5px] font-semibold text-ink">Link da chamada</span><input type="url" value={e.link ?? ''} onChange={(ev) => setE((x) => ({ ...x, link: ev.target.value }))} className={inputCls} placeholder="https://meet.google.com/..." /></label>
            <div>
              <span className="mb-1 block text-[12.5px] font-semibold text-ink">Quem vai entrevistar</span>
              <MultiSelect values={escolhidos} onChange={(entrevistadores) => setE((x) => ({ ...x, entrevistadores }))} options={opcoes} ariaLabel="Quem vai entrevistar" placeholder={podem.status === 'success' ? 'Selecionar pessoas' : 'Carregando…'} disabled={podem.status !== 'success'} searchable searchPlaceholder="Buscar por nome…" />
              <p className="mt-1 text-[12px] leading-snug text-ink-muted">{soEntrevistadores
                ? 'Se mudar só as pessoas, quem entra ou sai é avisado por e-mail, e o profissional não recebe outro aviso.'
                : 'Aparecem os usuários ativos marcados com Conduz entrevistas.'}</p>
              {podem.status === 'error' && <button type="button" onClick={podem.reload} className="mt-1 text-[12px] font-medium text-danger-ink hover:underline">Não foi possível carregar a lista. Tentar de novo</button>}
            </div>
            <div className="flex justify-end gap-2">
              {(salvo.status === 'agendada' || emEspera) && <Button size="sm" variant="ghost" onClick={() => { setE(salvo); setEditando(null) }}>Cancelar</Button>}
              <Button size="sm" iconLeft="ph:calendar-check-bold" disabled={!e.data || !e.hora || !/^https?:\/\/\S+\.\S+/.test(e.link ?? '') || !escolhidos.length || salvando} onClick={() => void salvar({ ...e, entrevistadores: escolhidos, status: 'agendada' })}>{salvo.status === 'a-agendar' ? 'Agendar e avisar' : soEntrevistadores ? 'Salvar' : 'Remarcar e avisar'}</Button>
            </div>
          </div>
        )}

        {salvo.status === 'agendada' && editando === null && (
          <div className="mt-2">
            <p className="flex items-center gap-1.5 text-[13.5px] text-ink"><Icon icon="ph:calendar-blank-bold" width={15} className="text-ink-muted" aria-hidden /> {quando}</p>
            {salvo.link && <a href={salvo.link} target="_blank" rel="noreferrer" className="mt-1 flex items-center gap-1.5 truncate text-[12.5px] font-medium text-primary no-underline hover:underline dark:text-primary-300"><Icon icon="ph:video-camera-bold" width={14} aria-hidden /> {salvo.link}</a>}
            <Entrevistadores ids={salvo.entrevistadores} />
            {faltas > 0 && <p className="mt-1 text-[12px] text-warning-ink">Já faltou {faltas === 1 ? '1 vez' : `${faltas} vezes`}.</p>}
            <div className="mt-3 flex flex-col gap-2">
              {registra && <Button size="sm" fullWidth iconLeft="ph:clipboard-text-bold" onClick={() => { setE({ ...salvo, status: 'realizada' }); setEditando('resultado') }}>Registrar entrevista realizada</Button>}
              {agenda && <Button size="sm" fullWidth variant="ghost" iconLeft="ph:calendar-dots-bold" onClick={() => { setE(salvo); setEditando('agenda') }}>Remarcar</Button>}
              {registra && <Button size="sm" fullWidth variant="ghost" iconLeft="ph:user-minus-bold" onClick={() => setConfirmarFalta(true)}>Não compareceu</Button>}
            </div>
          </div>
        )}

        {/* Falta: até ENTREVISTA_MAX_FALTAS - 1 remarcações; depois, a reprovação é automática. */}
        {salvo.status === 'nao-compareceu' && editando === null && (
          <div className="mt-2">
            <p className="text-[12.5px] leading-snug text-ink">
              Não compareceu à entrevista de {quando} ({faltas === 1 ? '1ª falta' : `${faltas}ª falta`}). O profissional recebeu um e-mail para combinar uma nova data.
            </p>
            {agenda && <Button size="sm" fullWidth className="mt-3" iconLeft="ph:calendar-plus-bold" onClick={() => { setE({ status: 'agendada', faltas, entrevistadores: salvo.entrevistadores }); setEditando('agenda') }}>Remarcar entrevista</Button>}
          </div>
        )}
        <Modal open={confirmarFalta} title="Registrar falta na entrevista" onClose={() => setConfirmarFalta(false)}>
          <div className="flex flex-col gap-4">
            <p className="text-[13.5px] leading-relaxed text-ink-secondary">
              {ultimaFalta
                ? <><strong className="text-ink">É a {faltas + 1}ª falta: o cadastro de {d.nome} será reprovado automaticamente.</strong> O profissional recebe o e-mail neutro de encerramento e escolhe se mantém os dados. Se for o caso, o cadastro pode ser reativado na aba Reprovados.</>
                : <>{d.nome} recebe um e-mail para combinar uma nova data. Se faltar {ENTREVISTA_MAX_FALTAS - faltas - 1 === 1 ? 'mais uma vez' : `mais ${ENTREVISTA_MAX_FALTAS - faltas - 1} vezes`}, o cadastro é reprovado automaticamente.</>}
            </p>
            <div className="flex gap-2">
              <Button variant="ghost" onClick={() => setConfirmarFalta(false)}>Cancelar</Button>
              <Button fullWidth variant={ultimaFalta ? 'danger' : 'primary'} disabled={salvando} onClick={() => { setConfirmarFalta(false); void salvar({ ...salvo, status: 'nao-compareceu' }) }}>{ultimaFalta ? 'Registrar falta e reprovar' : 'Registrar falta'}</Button>
            </div>
          </div>
        </Modal>

        {editando === 'resultado' && (
          <div className="mt-3 flex flex-col gap-3">
            <p className="text-[12.5px] text-ink-secondary">Entrevista de {quando}.</p>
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
            <div className="flex justify-end gap-2">
              <Button size="sm" variant="ghost" onClick={() => { setE(salvo); setEditando(null) }}>Cancelar</Button>
              <Button size="sm" iconLeft="ph:check-bold" disabled={!e.recomendacao || !e.parecer?.trim() || salvando} onClick={() => void salvar({ ...e, status: 'realizada' })}>Salvar resultado</Button>
            </div>
          </div>
        )}

        {salvo.status === 'realizada' && editando === null && (
          <div className="mt-2">
            <p className="text-[12.5px] text-ink-secondary">{quando}</p>
            <Entrevistadores ids={salvo.entrevistadores} />
            <div className="mt-1.5"><Badge tone={salvo.recomendacao === 'favoravel' ? 'success' : 'danger'}>{salvo.recomendacao === 'favoravel' ? 'Favorável' : 'Desfavorável'}</Badge></div>
            {salvo.parecer && <p className="mt-1.5 text-[12.5px] leading-snug text-ink">{salvo.parecer}</p>}
            {registra && <button type="button" onClick={() => { setE(salvo); setEditando('resultado') }} className="mt-1.5 inline-flex items-center gap-1 text-[12.5px] font-medium text-primary hover:underline dark:text-primary-300"><Icon icon="ph:pencil-simple-bold" width={13} aria-hidden /> Editar resultado</button>}
          </div>
        )}
      </section>

      {salvo.status === 'realizada' && !decide && <Aviso titulo="Aguardando a decisão" icon="ph:hourglass-medium-bold" texto="A aprovação ou a reprovação cabe a quem tem a permissão Decidir." />}
      {decide && salvo.status === 'realizada' && (
        <section className="rounded-lg border border-border bg-surface p-4">
          <h3 className="mb-1 font-heading text-[14px] font-semibold text-ink">Decisão</h3>
          <p className="mb-3 text-[12.5px] leading-snug text-ink-secondary">
            {salvo.recomendacao === 'favoravel'
              ? (d.cadastro.temCnpj ? 'Aprovar habilita o profissional: a conta fica ativa.' : 'Ainda sem empresa: aprovar conclui o cadastro, e o profissional só fica habilitado depois de enviar a empresa e a YNA conferir.')
              : 'A recomendação da entrevista foi desfavorável.'}
          </p>
          <div className="flex flex-col gap-2">
            {salvo.recomendacao === 'favoravel' && <Button fullWidth iconLeft="ph:check-bold" onClick={() => onDecidir('aprovar')}>Aprovar profissional</Button>}
            <Button fullWidth variant={salvo.recomendacao === 'favoravel' ? 'ghost' : 'danger'} iconLeft="ph:x-bold" onClick={() => onDecidir('reprovar')}>Reprovar</Button>
          </div>
        </section>
      )}
    </>
  )
}

/** Quem conduz (ou conduziu) a entrevista. */
function Entrevistadores({ ids }: { ids?: string[] }) {
  const nomes = nomesEntrevistadores(ids)
  return nomes ? <p className="mt-1 flex items-start gap-1.5 text-[12.5px] leading-snug text-ink"><Icon icon="ph:users-bold" width={14} className="mt-0.5 shrink-0 text-ink-muted" aria-hidden /> <span><span className="sr-only">Entrevista com </span>{nomes}</span></p> : null
}

/* Cadastro reprovado: motivo interno, a escolha do profissional sobre os
   dados (base de talentos) e a opção de reabrir. */
function Reprovado({ d, onReabrir }: { d: MngProfissionalDetalhe; onReabrir: () => void }) {
  const { pode } = useMng()
  const ultima = [...d.analise.decisoes].reverse().find((x) => x.tipo === 'reprovar') ?? d.analise.decisoes[d.analise.decisoes.length - 1]!
  const b = d.analise.baseTalentos
  const excluido = b?.escolha === 'excluir' || (!b?.escolha && !!b && HOJE > b.prazoEscolha)
  return (
    <section className="rounded-lg border border-danger/30 bg-danger-bg p-4">
      <p className="font-heading text-[14px] font-semibold text-danger-ink">Reprovado em {fmtData(ultima.em)}</p>
      {ultima.motivo && <p className="mt-1 text-[12.5px] leading-snug text-ink"><span className="font-semibold">Motivo interno:</span> {ultima.motivo}</p>}
      <p className="mt-1.5 text-[12px] text-ink-secondary">O profissional recebeu um e-mail neutro, sem o motivo.</p>
      {b && (
        <div className="mt-3 rounded-lg border border-border bg-surface px-3 py-2.5 text-[12.5px] leading-snug">
          <p className="font-semibold text-ink">Base de talentos</p>
          <p className="mt-0.5 text-ink-secondary">
            {b.escolha === 'manter' ? `O profissional escolheu manter os dados na base em ${fmtData(b.em)}.`
              : b.escolha === 'excluir' ? `O profissional pediu a exclusão dos dados em ${fmtData(b.em)}. Os dados foram excluídos.`
              : excluido ? `Sem escolha até ${fmtData(b.prazoEscolha)}: os dados foram excluídos.`
              : `Aguardando a escolha do profissional: manter os dados ou excluí-los. Prazo até ${fmtData(b.prazoEscolha)} (${diasEntre(HOJE, b.prazoEscolha)} dias); sem escolha, os dados são excluídos.`}
          </p>
        </div>
      )}
      {excluido
        ? <p className="mt-3 text-[12px] text-ink-secondary">Com os dados excluídos, a análise não pode ser reaberta. Para voltar, o profissional precisa de um novo convite.</p>
        : pode('processo.decidir') && <Button size="sm" variant="secondary" className="mt-3" iconLeft="ph:arrow-counter-clockwise-bold" onClick={onReabrir}>{reprovadoPorFaltas(d) ? 'Reativar cadastro' : 'Reabrir análise'}</Button>}
    </section>
  )
}

/* Tipo inativado: o processo para, com os prazos pausados. Uma entrevista que já
   estava marcada precisa ser resolvida pela equipe. */
function Suspenso({ d, onMudou }: { d: MngProfissionalDetalhe; onMudou: () => Promise<void> }) {
  const { pode } = useMng()
  const [confirmar, setConfirmar] = useState(false)
  const [salvando, setSalvando] = useState(false)
  const e = d.fase === 'empresa' ? undefined : d.analise.entrevista
  const marcada = d.status === 'entrevista' && e?.status === 'agendada'
  const quando = marcada ? `${fmtData(e.data)} às ${e.hora}` : ''
  const desmarcar = async () => { setSalvando(true); await mngProfissionalService.desmarcarEntrevista(d.id); setSalvando(false); setConfirmar(false); await onMudou() }
  return (
    <>
      <section className="rounded-lg border border-border bg-surface-2 p-4">
        <p className="flex items-center gap-2 font-heading text-[14px] font-semibold text-ink"><Icon icon="ph:pause-circle-bold" width={17} aria-hidden /> Processo suspenso</p>
        <p className="mt-1 text-[12.5px] leading-snug text-ink-secondary">O tipo {d.tipoLabel} foi inativado. O cadastro fica parado nesta etapa, com os prazos pausados, e volta ao mesmo ponto se o tipo for reativado. O profissional foi avisado por e-mail.</p>
      </section>
      {marcada && (
        <section className="rounded-lg border border-warning/30 bg-warning-bg p-4">
          <p className="flex items-center gap-2 font-heading text-[14px] font-semibold text-warning-ink"><Icon icon="ph:warning-bold" width={17} aria-hidden /> Entrevista marcada para {quando}</p>
          <p className="mt-1 text-[12.5px] leading-snug text-ink">Ela foi marcada antes da suspensão. Desmarque para avisar o candidato e quem ia entrevistar.</p>
          <Entrevistadores ids={e.entrevistadores} />
          {pode('processo.editar') && <Button size="sm" fullWidth className="mt-3" iconLeft="ph:calendar-x-bold" onClick={() => setConfirmar(true)}>Desmarcar entrevista</Button>}
        </section>
      )}
      <Modal open={confirmar} title="Desmarcar entrevista" onClose={() => setConfirmar(false)}>
        <p className="mb-4 text-[13.5px] leading-relaxed text-ink-secondary">{d.nome} e quem ia entrevistar recebem um e-mail avisando que a entrevista de {quando} foi desmarcada. Uma nova data pode ser combinada quando o tipo for reativado.</p>
        <div className="flex gap-2">
          <Button variant="ghost" onClick={() => setConfirmar(false)}>Cancelar</Button>
          <Button fullWidth disabled={salvando} onClick={() => void desmarcar()}>{salvando ? 'Enviando…' : 'Desmarcar e avisar'}</Button>
        </div>
      </Modal>
    </>
  )
}

/* Aprovado sem empresa: prazo para enviá-la, com prorrogação ou encerramento quando vence. */
function PrazoEmpresa({ d, onProrrogar, onEncerrar }: { d: MngProfissionalDetalhe; onProrrogar: () => void; onEncerrar: () => void }) {
  const { pode } = useMng()
  const prazo = d.analise.prazoEmpresa
  const vencido = d.status === 'empresa-expirada'
  const faltam = prazo ? diasEntre(HOJE, prazo) : undefined
  return (
    <section className={`rounded-lg border p-4 ${vencido ? 'border-danger/30 bg-danger-bg' : 'border-primary/30 bg-primary-50'}`}>
      <p className={`flex items-center gap-2 font-heading text-[14px] font-semibold ${vencido ? 'text-danger-ink' : 'text-primary dark:text-primary-300'}`}>
        <Icon icon={vencido ? 'ph:timer-bold' : 'ph:hourglass-medium-bold'} width={17} aria-hidden /> {vencido ? 'Prazo da empresa vencido' : 'Aguardando a empresa'}
      </p>
      <p className="mt-1 text-[12.5px] leading-snug text-ink">
        {vencido
          ? `O prazo terminou em ${fmtData(prazo)} sem a empresa. O profissional foi avisado por e-mail e não consegue mais enviá-la. Prorrogue o prazo, se ele pediu, ou encerre o cadastro.`
          : `Cadastro e entrevista aprovados. O profissional tem até ${fmtData(prazo)}${faltam !== undefined ? ` (${faltam} ${faltam === 1 ? 'dia' : 'dias'})` : ''} para enviar o cartão CNPJ e a conta no nome da empresa. A conferência fica disponível quando ele enviar.`}
      </p>
      <div className="mt-3 flex flex-col gap-2">
        {pode('processo.editar') && <Button size="sm" fullWidth variant={vencido ? 'primary' : 'secondary'} iconLeft="ph:calendar-plus-bold" onClick={onProrrogar}>Prorrogar prazo</Button>}
        {pode('processo.decidir') && vencido && <Button size="sm" fullWidth variant="ghost" iconLeft="ph:x-bold" onClick={onEncerrar}>Encerrar cadastro</Button>}
      </div>
    </section>
  )
}

function ProrrogarModal({ open, d, onClose, onFeito }: { open: boolean; d: MngProfissionalDetalhe; onClose: () => void; onFeito: () => Promise<void> }) {
  const [dias, setDias] = useState('30')
  const [motivo, setMotivo] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const [salvando, setSalvando] = useState(false)
  const n = Number(dias)
  const atual = d.analise.prazoEmpresa
  const base = atual && atual > HOJE ? atual : HOJE
  const novo = Number.isInteger(n) && n > 0 ? somaDias(base, n) : undefined
  const confirmar = async () => {
    setSalvando(true)
    const r = await mngProfissionalService.prorrogarEmpresa(d.id, n, motivo)
    setSalvando(false)
    if (!r.ok) { setErro(r.erro); return }
    setMotivo(''); setErro(null)
    await onFeito()
  }
  return (
    <Modal open={open} title="Prorrogar o prazo da empresa" onClose={onClose}>
      <div className="flex flex-col gap-4">
        <p className="text-[13.5px] leading-relaxed text-ink-secondary">
          {atual && atual < HOJE ? <>O prazo venceu em {fmtData(atual)}. O novo prazo conta a partir de hoje.</> : <>O prazo atual vai até {fmtData(atual)}. Os dias são somados a ele.</>}
          {' '}{d.nome} recebe um e-mail com o novo prazo, e um lembrete sai 7 dias antes do fim.
        </p>
        <label className="block">
          <span className="mb-1.5 block text-[13px] font-semibold text-ink">Mais quantos dias?</span>
          <div className="flex items-center gap-3">
            <input type="number" min={1} max={180} value={dias} onChange={(e) => { setDias(e.target.value); setErro(null) }} className={`${inputCls} w-28`} />
            {novo && <span className="text-[13px] text-ink-secondary">Novo prazo: <strong className="text-ink">{fmtData(novo)}</strong></span>}
          </div>
        </label>
        <label className="block">
          <span className="mb-1.5 block text-[13px] font-semibold text-ink">Observação <span className="font-normal text-ink-muted">(opcional · fica no histórico)</span></span>
          <textarea rows={2} value={motivo} onChange={(e) => setMotivo(e.target.value)} className={inputCls} placeholder="Ex.: pediu mais prazo pelo WhatsApp; empresa em abertura na Junta." />
        </label>
        {erro && <p role="alert" className="text-[12.5px] font-medium text-danger-ink">{erro}</p>}
        <div className="flex gap-2">
          <Button variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button fullWidth iconLeft="ph:calendar-plus-bold" disabled={salvando || !novo} onClick={() => void confirmar()}>{salvando ? 'Salvando…' : 'Prorrogar e avisar'}</Button>
        </div>
      </div>
    </Modal>
  )
}

/* Confirmação da decisão, com a prévia do e-mail. O texto vem da observação
   geral (coluna) e pode ser ajustado aqui. Devolver envia as pendências em
   rascunho numa rodada de 15 dias; reprovar exige motivo. */
function DecisaoModal({ tipo, d, texto, onClose, onDecidido }: { tipo: TipoDecisao | null; d: MngProfissionalDetalhe; texto: string; onClose: () => void; onDecidido: () => Promise<void> }) {
  const [motivo, setMotivo] = useState<string | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const [salvando, setSalvando] = useState(false)
  const [previa, setPrevia] = useState(false)
  // Fim da análise: avançar para a entrevista ou deixar em espera (sem opção pré-marcada).
  const [destino, setDestino] = useState<'aprovar-cadastro' | 'aprovar-espera' | null>(null)
  if (!tipo) return null
  const m = motivo ?? texto
  const ajuste = tipo === 'ajuste'
  const comTexto = tipo !== 'aprovar' && tipo !== 'reabrir'
  const daEmpresa = d.fase === 'empresa'
  const titulo = { 'aprovar-cadastro': 'Aprovar cadastro', aprovar: daEmpresa ? 'Habilitar profissional' : 'Aprovar profissional', ajuste: 'Devolver para ajuste', reprovar: d.status === 'empresa-expirada' ? 'Encerrar cadastro' : daEmpresa ? 'Reprovar profissional' : 'Reprovar cadastro', reabrir: reprovadoPorFaltas(d) ? 'Reativar cadastro' : 'Reabrir análise' }[tipo]
  const fechar = () => { setMotivo(null); setErro(null); setPrevia(false); setDestino(null); onClose() }
  const confirmar = async () => {
    if (tipo === 'aprovar-cadastro' && !destino) return
    setSalvando(true)
    const r = await mngProfissionalService.decidir(d.id, tipo === 'aprovar-cadastro' ? destino! : tipo, m, d.fase)
    setSalvando(false)
    if (!r.ok) { setErro(r.erro); return }
    setMotivo(null); setPrevia(false); setDestino(null)
    await onDecidido()
  }
  const rascunhos = d.analise.pendencias.filter((p) => p.status === 'rascunho')
  const numero = d.analise.rodadas.length + 1
  const prazo = somaDias(HOJE, PRAZO_AJUSTE_DIAS)
  const emailPrevia = ajuste
    ? emailDe({ ...d, analise: { ...d.analise, rodadas: [...d.analise.rodadas, { numero, enviadaEm: HOJE, prazo, mensagem: m.trim() || undefined, por: '' }], pendencias: d.analise.pendencias.map((p) => (p.status === 'rascunho' ? { ...p, rodada: numero, status: 'aberta' as const } : p)) } }, { template: 'ajuste-solicitado', rodada: numero, em: HOJE })
    : tipo === 'aprovar' ? emailDe(d, { template: daEmpresa ? 'empresa-validada' : d.cadastro.temCnpj ? 'cadastro-aprovado' : 'aguardando-empresa', em: HOJE, prazo: somaDias(HOJE, mngConfigCadastro.prazoEmpresaDias) })
    : tipo === 'aprovar-cadastro' && destino === 'aprovar-espera' ? emailDe(d, { template: 'cadastro-em-espera', em: HOJE })
    : tipo === 'reprovar' ? emailDe(d, { template: 'cadastro-reprovado', em: HOJE, prazo: somaDias(HOJE, PRAZO_ESCOLHA_BASE_DIAS) })
    : tipo === 'reabrir' ? emailDe(d, { template: reprovadoPorFaltas(d) ? 'entrevista-reaberta' : 'cadastro-reaberto', em: HOJE })
    : null

  return (
    <Modal open title={titulo} onClose={fechar} size={ajuste || previa ? 'lg' : 'default'}>
      <div className="flex flex-col gap-4">
        <p className="text-[13.5px] leading-relaxed text-ink-secondary">
          {tipo === 'aprovar-cadastro' && <>A análise do cadastro de {d.nome} termina sem pendências. O que fazer com o cadastro aprovado?</>}
          {tipo === 'aprovar' && daEmpresa && <>A empresa e a conta foram conferidas e {d.nome} fica habilitado(a) para atender. Como a plataforma ainda não foi liberada para os atendimentos, o e-mail avisa que ele(a) será comunicado(a) quando ela abrir.</>}
          {tipo === 'aprovar' && !daEmpresa && (d.cadastro.temCnpj
            ? <>{d.nome} fica habilitado(a) para atender e a conta fica ativa. Como a plataforma ainda não foi liberada para os atendimentos, o e-mail avisa que ele(a) será comunicado(a) quando ela abrir.</>
            : <>{d.nome} é aprovado(a), mas <strong className="text-ink">só fica habilitado(a) depois de enviar a empresa e a conta no nome dela</strong>, em até <strong className="text-ink">{mngConfigCadastro.prazoEmpresaDias} dias, até {fmtData(somaDias(HOJE, mngConfigCadastro.prazoEmpresaDias))}</strong>. O e-mail explica o próximo passo e indica o parceiro contábil; os lembretes saem na metade do prazo e 7 dias antes do fim.</>)}
          {ajuste && <>{d.nome} recebe um e-mail com {rascunhos.length === 1 ? 'o campo pendenciado' : `os ${rascunhos.length} campos pendenciados`} e tem <strong className="text-ink">{PRAZO_AJUSTE_DIAS} dias, até {fmtData(prazo)}</strong>, para corrigir. Na tela de ajustes, ele vê só esses campos. Sem resposta no prazo, o cadastro expira.</>}
          {tipo === 'reprovar' && <>{d.status === 'empresa-expirada' && <>O prazo para enviar a empresa venceu e o cadastro será encerrado. </>}O profissional recebe um e-mail neutro: neste momento não será possível incluí-lo no quadro de profissionais. <strong className="text-ink">O e-mail não traz o motivo nem fala em reprovação.</strong> Ele escolhe se mantém os dados na base de talentos ou se pede a exclusão; sem escolha em {PRAZO_ESCOLHA_BASE_DIAS} dias, os dados são excluídos. Você pode reabrir a análise depois, enquanto os dados existirem.</>}
          {tipo === 'reabrir' && (reprovadoPorFaltas(d)
            ? <>O cadastro volta para a etapa de entrevista, com as faltas zeradas, para agendar uma nova data. {d.nome} recebe um e-mail avisando, sem promessa de aprovação.</>
            : <>O cadastro volta para “Em análise”, com o checklist como está. {d.nome} recebe um e-mail avisando, sem promessa de resultado.</>)}
        </p>
        {tipo === 'aprovar-cadastro' && (
          <div role="radiogroup" aria-label="Destino do cadastro aprovado" className="flex flex-col gap-2">
            {([
              ['aprovar-cadastro', 'ph:video-camera-bold', 'Avançar para a entrevista', 'Há demanda por profissionais. Na próxima tela, você registra a data e o link, e o profissional é avisado por e-mail.'],
              ['aprovar-espera', 'ph:seal-check-bold', 'Aprovar e deixar em Validados', 'Sem demanda agora. O cadastro fica na aba Validados e o profissional recebe um e-mail. A entrevista pode ser agendada quando você quiser.'],
            ] as const).map(([v, icon, l, desc]) => {
              const on = destino === v
              return (
                <button key={v} type="button" role="radio" aria-checked={on} onClick={() => { setDestino(v); setPrevia(false); setErro(null) }}
                  className={`flex items-start gap-3 rounded-lg border-[1.5px] px-3.5 py-3 text-left transition-colors ${on ? 'border-primary bg-primary-50' : 'border-border bg-surface hover:border-border-strong'}`}>
                  <span className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-[1.5px] ${on ? 'border-primary' : 'border-border-strong'}`}>{on && <span className="h-2 w-2 rounded-full bg-primary" />}</span>
                  <span className="min-w-0">
                    <span className="flex items-center gap-1.5 text-[13.5px] font-semibold text-ink"><Icon icon={icon} width={15} aria-hidden /> {l}</span>
                    <span className="mt-0.5 block text-[12.5px] leading-snug text-ink-secondary">{desc}</span>
                  </span>
                </button>
              )
            })}
          </div>
        )}
        {ajuste && (
          <div className="rounded-lg border border-border">
            <p className="border-b border-border bg-surface-2/60 px-3 py-2 text-[12px] font-semibold text-ink">Rodada {numero} · {plural(rascunhos.length, 'campo', 'campos')}</p>
            <ul className="divide-y divide-border">
              {rascunhos.map((p) => (
                <li key={p.id} className="px-3 py-2 text-[12.5px] leading-snug">
                  <span className="font-semibold text-ink">{p.campo.label}</span><span className="text-ink-muted"> · {SECAO_LABEL[p.secao]}</span>
                  <p className="mt-0.5 text-ink-secondary">{p.pedido}</p>
                </li>
              ))}
            </ul>
          </div>
        )}
        {comTexto && (
          <label className="block">
            <span className="mb-1.5 block text-[13px] font-semibold text-ink">
              {tipo === 'reprovar' ? <>Motivo <span className="font-normal text-ink-muted">(registro interno · não vai para o profissional)</span></>
                : ajuste ? <>Observação geral <span className="font-normal text-ink-muted">(opcional · vai no e-mail e na tela de ajustes)</span></>
                : <>Observação <span className="font-normal text-ink-muted">(opcional · fica no histórico)</span></>}
            </span>
            <textarea rows={2} value={m} onChange={(e) => { setMotivo(e.target.value); setErro(null) }} className={inputCls} />
          </label>
        )}
        {emailPrevia && (
          <div>
            <button type="button" onClick={() => setPrevia((v) => !v)} aria-expanded={previa} className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-primary hover:underline dark:text-primary-300">
              <Icon icon={previa ? 'ph:caret-up-bold' : 'ph:envelope-simple-bold'} width={14} aria-hidden /> {previa ? 'Ocultar prévia do e-mail' : 'Ver prévia do e-mail'}
            </button>
            {previa && <div className="mt-2"><EmailPreview email={emailPrevia} para={d.cadastro.email} /></div>}
          </div>
        )}
        {erro && <p role="alert" className="text-[12.5px] font-medium text-danger-ink">{erro}</p>}
        <div className="flex gap-2">
          <Button variant="ghost" onClick={fechar}>Cancelar</Button>
          <Button fullWidth variant={tipo === 'reprovar' ? 'danger' : 'primary'} iconLeft={ajuste ? 'ph:paper-plane-tilt-bold' : undefined} disabled={salvando || (tipo === 'reprovar' && !m.trim()) || (tipo === 'aprovar-cadastro' && !destino)} onClick={() => void confirmar()}>
            {salvando ? 'Enviando…' : ajuste ? 'Enviar pedido de ajuste' : destino === 'aprovar-cadastro' ? 'Aprovar e ir para a entrevista' : destino === 'aprovar-espera' ? 'Aprovar e deixar em Validados' : titulo}
          </Button>
        </div>
      </div>
    </Modal>
  )
}

/** Aviso da situação na conferência da empresa. */
function Aviso({ titulo, texto, icon }: { titulo: string; texto: string; icon: string }) {
  return (
    <section className="rounded-lg border border-primary/30 bg-primary-50 p-4">
      <p className="flex items-center gap-2 font-heading text-[14px] font-semibold text-primary dark:text-primary-300"><Icon icon={icon} width={17} aria-hidden /> {titulo}</p>
      <p className="mt-1 text-[12.5px] leading-snug text-ink">{texto}</p>
    </section>
  )
}

/** Cadastro visto como histórico: quando foi aprovado e o resultado da entrevista. */
function ResumoCadastro({ d }: { d: MngProfissionalDetalhe }) {
  const aprovCad = [...d.analise.decisoes].reverse().find((x) => x.tipo === 'aprovar-cadastro' || x.tipo === 'aprovar-espera')
  const aprov = [...d.analise.decisoes].reverse().find((x) => x.tipo === 'aprovar')
  const e = d.analise.entrevista
  return (
    <section className="rounded-lg border border-border bg-surface-2/60 p-4">
      <p className="flex items-center gap-2 font-heading text-[14px] font-semibold text-ink"><Icon icon="ph:clock-counter-clockwise-bold" width={17} className="text-ink-muted" aria-hidden /> Cadastro aprovado</p>
      <p className="mt-1 text-[12.5px] leading-snug text-ink-secondary">Registro para consulta. Falta só a empresa, conferida na aba Empresa.</p>
      <dl className="mt-3 flex flex-col gap-1.5 text-[12.5px]">
        {aprovCad && <div className="flex justify-between gap-2"><dt className="text-ink-secondary">Documentos aprovados</dt><dd className="text-ink">{fmtData(aprovCad.em)} · {aprovCad.por}</dd></div>}
        {e.status === 'realizada' && <div className="flex justify-between gap-2"><dt className="text-ink-secondary">Entrevista</dt><dd className="text-ink">{fmtData(e.data)} · {e.recomendacao === 'favoravel' ? 'Favorável' : 'Desfavorável'}</dd></div>}
        {nomesEntrevistadores(e.entrevistadores) && <div className="flex justify-between gap-2"><dt className="text-ink-secondary">Entrevistado por</dt><dd className="text-right text-ink">{nomesEntrevistadores(e.entrevistadores)}</dd></div>}
        {aprov && <div className="flex justify-between gap-2"><dt className="text-ink-secondary">Profissional aprovado</dt><dd className="text-ink">{fmtData(aprov.em)} · {aprov.por}</dd></div>}
      </dl>
      {e.parecer && <p className="mt-2 border-t border-border pt-2 text-[12px] leading-snug text-ink-secondary">“{e.parecer}”</p>}
    </section>
  )
}
