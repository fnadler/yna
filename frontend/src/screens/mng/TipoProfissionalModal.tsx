import { useMng } from '../../contexts/MngContext'
import { useState } from 'react'
import { Icon } from '@iconify/react'
import { Button } from '../../components/Button'
import { Sheet } from '../../components/Sheet'
import { mngProfissionalService, temVinculos, type MngTipoComVinculos } from '../../services/mng'
import { DIA_NOME, HORARIOS_CONFIGURAVEIS, diasAtendimentoPadrao, diasPermitidos, fimDoUltimo, horariosDoDia, resumoDias } from '../../data/diasAtendimento'
import { PRO_DIAS_SEMANA } from '../../data/proMock'
import { nomesGraduacoes, pendenciasTipo, type EtapaTipo } from '../../data/tiposProfissional'
import type { MngCampoCadastro, MngDiasAtendimento, MngTipoProfissional, MngTipoVinculos } from '../../types'
import {
  AREA_LABEL, CAMPO_TIPO_LABEL, CAMPO_TIPO_ICON, CAMPO_COM_OPCOES,
  Campo, Interruptor, OpcoesRadio, AcoesLinha, SelectNativo, inputCls, mover, uid,
} from './tipoProfissionalUi'
import { BotaoAdicionar, CampoForm, GraduacoesAceitas, type Subtela } from './tipoProfissionalPartes'

const ETAPAS: { v: EtapaTipo; l: string }[] = [
  { v: 'identificacao', l: 'Identificação' },
  { v: 'conselho', l: 'Conselho de classe' },
  { v: 'graduacao', l: 'Graduação' },
  { v: 'campos', l: 'Campos específicos' },
]

const SEM_VINCULOS: MngTipoVinculos = { ativos: 0, emAnalise: 0, outros: 0, beneficiarios: 0, sessoesAgendadas: 0, sessoesRealizadas: 0 }

const novoTipo = (): MngTipoComVinculos => ({
  id: '', nome: '', descricao: '', area: 'mente', status: 'rascunho', exigeConselho: true, conselho: '',
  duracaoMin: 50, horasMinSemana: 0, horasMaxDia: 10, diasAtendimento: diasAtendimentoPadrao(), graduacoesAceitas: [], campos: [], triagem: [], vinculos: SEM_VINCULOS,
})

/** Campos que só mudam por ação de situação (com confirmação e auditoria) — fora do "há alterações". */
const semSituacao = ({ status: _s, historico: _h, cadastrosSuspensos: _c, vinculos: _v, ...resto }: MngTipoComVinculos | MngTipoProfissional & { vinculos?: unknown }) => resto
const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`

type Confirmacao = 'inativar' | 'excluir' | null

/* MNG-20b — Cadastro do tipo de profissional em modal, por etapas, no mesmo
   padrão do cadastro de empresas (NovaEmpresaModal): Identificação →
   Conselho de classe → Graduação → Campos específicos. Serve para criar e
   para editar. A triagem fica fora por ora (ver TriagemTipoProfissional.tsx).

   Regras de situação e exclusão (documento de decisões, pontos 1–25):
   - situação muda na hora, por ação própria, com confirmação e auditoria;
   - inativar = saída gradual (impacto e motivo na confirmação);
   - excluir = físico só sem vínculos; com vínculos, inativa e depois arquiva. */
export function TipoProfissionalModal({ tipo, onClose, onSaved, onDeleted }: {
  /** null = fechado; 'novo' = criar; objeto = editar. */
  tipo: MngTipoComVinculos | 'novo' | null
  onClose: () => void
  onSaved: (t: MngTipoProfissional, msg: string) => void
  onDeleted: (t: MngTipoProfissional, msg: string) => void
}) {
  const { isSuperAdmin } = useMng()
  const novo = tipo === 'novo'
  // Versão salva do tipo (atualiza quando a situação muda dentro do modal).
  const [salvo, setSalvo] = useState<MngTipoComVinculos | null>(null)
  const atual = tipo === null ? null : novo ? null : salvo?.id === tipo.id ? salvo : tipo
  // Formulário interno aberto (campo, catálogo): cabeçalho com voltar e o nome do item.
  const [sub, setSub] = useState<Subtela | null>(null)
  // Confirmações trocam o conteúdo sem desmontar o assistente (preserva o rascunho se cancelar).
  const [confirmacao, setConfirmacao] = useState<Confirmacao>(null)
  const [aviso, setAviso] = useState('')
  const fechar = () => { setSub(null); setConfirmacao(null); setSalvo(null); setAviso(''); onClose() }

  const cabecalho: Subtela | null = confirmacao && atual
    ? { titulo: `${confirmacao === 'inativar' ? 'Inativar' : 'Excluir'} ${atual.nome}`, voltar: () => setConfirmacao(null) }
    : sub

  const ativar = async () => {
    if (!atual) return
    const r = await mngProfissionalService.mudarSituacao(atual.id, 'ativar')
    if (!r.ok) { setAviso(r.erro); return }
    setSalvo(r.tipo)
    setAviso(r.retomados ? `Tipo ativado. ${plural(r.retomados, 'cadastro suspenso voltou', 'cadastros suspensos voltaram')} à etapa em que ${r.retomados === 1 ? 'estava' : 'estavam'}.` : 'Tipo ativado.')
  }

  return (
    <Sheet open={tipo !== null} onClose={cabecalho ? cabecalho.voltar : fechar} onBack={cabecalho?.voltar} size="lg" icon="ph:identification-card-bold"
      title={cabecalho ? cabecalho.titulo : novo ? 'Novo tipo de profissional' : `Editar ${atual?.nome ?? 'tipo'}`}
      headerActions={isSuperAdmin && !novo && !cabecalho && (
        <button type="button" onClick={() => setConfirmacao('excluir')} aria-label="Excluir tipo" title="Excluir tipo"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-ink-secondary transition-colors hover:bg-surface-hover hover:text-danger-ink">
          <Icon icon="ph:trash-bold" width={16} aria-hidden />
        </button>
      )}>
      {tipo !== null && (
        <div className={confirmacao ? 'hidden' : undefined}>
          <Assistente key={novo ? 'novo' : tipo.id} inicial={novo ? novoTipo() : tipo} situacao={atual} novo={novo} onClose={fechar}
            aviso={aviso} onAtivar={() => void ativar()} onInativar={() => setConfirmacao('inativar')}
            onSaved={(t, msg) => { setSub(null); onSaved(t, msg) }} onSubtela={setSub} />
        </div>
      )}
      {confirmacao === 'inativar' && atual && (
        <ConfirmarInativacao tipo={atual} onCancel={() => setConfirmacao(null)}
          onFeito={(t) => { setSalvo(t); setConfirmacao(null); setAviso(temVinculos(t.vinculos) ? 'Tipo inativado. Os profissionais do tipo foram avisados.' : 'Tipo inativado.') }} />
      )}
      {confirmacao === 'excluir' && atual && (
        <ConfirmarExclusao tipo={atual} onCancel={() => setConfirmacao(null)} onInativar={() => setConfirmacao('inativar')}
          onFeito={(msg) => { const t = atual; fechar(); onDeleted(t, msg) }} />
      )}
    </Sheet>
  )
}

/* ── Confirmações ── */

/** Números do impacto, mostrados antes de inativar ou arquivar (ponto 12). */
function ImpactoVinculos({ v }: { v: MngTipoVinculos }) {
  const itens = [
    { n: v.ativos, l: 'profissionais ativos', icon: 'ph:user-check-bold' },
    { n: v.emAnalise, l: 'candidatos no processo seletivo', icon: 'ph:hourglass-medium-bold' },
    { n: v.beneficiarios, l: 'beneficiários em acompanhamento', icon: 'ph:heartbeat-bold' },
    { n: v.sessoesAgendadas, l: 'sessões agendadas', icon: 'ph:calendar-check-bold' },
  ]
  return (
    <ul className="grid grid-cols-2 gap-2" aria-label="Vínculos do tipo">
      {itens.map((i) => (
        <li key={i.l} className="rounded-lg border border-border bg-surface-2 px-3 py-2.5">
          <span className="flex items-center gap-1.5 font-heading text-lg font-semibold text-ink"><Icon icon={i.icon} width={16} className="text-ink-muted" aria-hidden />{i.n}</span>
          <span className="block text-[12px] leading-snug text-ink-secondary">{i.l}</span>
        </li>
      ))}
    </ul>
  )
}

function CampoMotivo({ valor, onChange }: { valor: string; onChange: (v: string) => void }) {
  return (
    <Campo label="Motivo" ajuda="Fica registrado no histórico do tipo, com seu nome e a data.">
      {(p) => <textarea {...p} rows={2} className={inputCls} value={valor} onChange={(e) => onChange(e.target.value)} />}
    </Campo>
  )
}

function RodapeConfirmacao({ children }: { children: React.ReactNode }) {
  return <div className="sticky bottom-0 z-10 -mx-5 mt-1 flex items-center justify-end gap-2 border-t border-border bg-surface px-5 py-4 lg:-mx-6 lg:px-6">{children}</div>
}

/** Inativação = saída gradual (pontos 4–11). Com vínculos, mostra o impacto e exige motivo. */
function ConfirmarInativacao({ tipo, onCancel, onFeito }: { tipo: MngTipoComVinculos; onCancel: () => void; onFeito: (t: MngTipoComVinculos) => void }) {
  const v = tipo.vinculos
  const comVinculos = temVinculos(v)
  const [motivo, setMotivo] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState('')
  const confirmar = async () => {
    setSalvando(true)
    const r = await mngProfissionalService.mudarSituacao(tipo.id, 'inativar', motivo)
    setSalvando(false)
    if (!r.ok) { setErro(r.erro); return }
    onFeito(r.tipo)
  }
  return (
    <div className="flex flex-col gap-4 px-5 pt-6 lg:px-6">
      {comVinculos
        ? (
          <>
            <p className="text-[13.5px] leading-relaxed text-ink-secondary">
              <strong className="font-semibold text-ink">{tipo.nome}</strong> tem profissionais e atendimentos em andamento. Confira o impacto antes de inativar.
            </p>
            <ImpactoVinculos v={v} />
            <div className="rounded-lg border border-border px-3.5 py-3">
              <p className="mb-1.5 text-[13px] font-semibold text-ink">O que acontece</p>
              <ul className="flex flex-col gap-1.5 text-[12.5px] leading-snug text-ink-secondary">
                <Consequencia icon="ph:eye-slash-bold">O tipo deixa de aparecer no cadastro de novos profissionais e na triagem dos beneficiários.</Consequencia>
                {v.ativos > 0 && <Consequencia icon="ph:user-check-bold">{v.ativos === 1 ? '1 profissional ativo continua atendendo quem já acompanha, mas não recebe novos beneficiários.' : `${v.ativos} profissionais ativos continuam atendendo quem já acompanham, mas não recebem novos beneficiários.`}</Consequencia>}
                {v.sessoesAgendadas > 0 && <Consequencia icon="ph:calendar-check-bold">{plural(v.sessoesAgendadas, 'sessão agendada é mantida', 'sessões agendadas são mantidas')}.</Consequencia>}
                {v.emAnalise > 0 && <Consequencia icon="ph:pause-circle-bold">{v.emAnalise === 1 ? '1 candidato fica suspenso na etapa em que está, com os prazos pausados, e volta ao mesmo ponto se o tipo for reativado.' : `${v.emAnalise} candidatos ficam suspensos na etapa em que estão, com os prazos pausados, e voltam ao mesmo ponto se o tipo for reativado.`} Entrevistas já marcadas aparecem em Ações pendentes, para a equipe resolver.</Consequencia>}
                <Consequencia icon="ph:bell-bold">Os profissionais do tipo são avisados por e-mail e no app.</Consequencia>
              </ul>
            </div>
            <CampoMotivo valor={motivo} onChange={setMotivo} />
          </>
        )
        : (
          <p className="text-[13.5px] leading-relaxed text-ink-secondary">
            Inativar <strong className="font-semibold text-ink">{tipo.nome}</strong>? O tipo deixa de aparecer no cadastro de profissionais e na triagem.
            Não há profissionais nem atendimentos ligados a ele. Você pode reativá-lo quando quiser.
          </p>
        )}
      {erro && <p role="alert" className="text-[12.5px] font-medium text-danger-ink">{erro}</p>}
      <RodapeConfirmacao>
        <Button variant="ghost" onClick={onCancel}>Cancelar</Button>
        <Button variant="danger" iconLeft="ph:pause-circle-bold" disabled={salvando || (comVinculos && motivo.trim().length < 5)} onClick={() => void confirmar()}>
          {salvando ? 'Inativando…' : 'Inativar tipo'}
        </Button>
      </RodapeConfirmacao>
    </div>
  )
}

function Consequencia({ icon, children }: { icon: string; children: React.ReactNode }) {
  return <li className="flex items-start gap-2"><Icon icon={icon} width={14} className="mt-0.5 shrink-0 text-ink-muted" aria-hidden /><span>{children}</span></li>
}

/** Excluir (pontos 1–3): sem vínculos, apaga; com vínculos e ativo, pede inativar antes; com vínculos e inativo, arquiva. */
function ConfirmarExclusao({ tipo, onCancel, onInativar, onFeito }: { tipo: MngTipoComVinculos; onCancel: () => void; onInativar: () => void; onFeito: (msg: string) => void }) {
  const v = tipo.vinculos
  const caso = !temVinculos(v) ? 'apagar' : tipo.status === 'ativo' ? 'inativar-antes' : 'arquivar'
  const [motivo, setMotivo] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState('')

  const confirmar = async () => {
    setSalvando(true)
    const r = caso === 'apagar'
      ? await mngProfissionalService.excluirTipo(tipo.id)
      : await mngProfissionalService.mudarSituacao(tipo.id, 'arquivar', motivo)
    setSalvando(false)
    if (!r.ok) { setErro(r.erro ?? 'Não foi possível concluir.'); return }
    onFeito(caso === 'apagar' ? `Tipo “${tipo.nome}” excluído.` : `Tipo “${tipo.nome}” arquivado. Ele fica em “Arquivados”, na lista.`)
  }

  const profissionais = v.ativos + v.emAnalise + v.outros
  const resumoVinculos = [
    profissionais && plural(profissionais, 'profissional cadastrado', 'profissionais cadastrados'),
    v.sessoesRealizadas && plural(v.sessoesRealizadas, 'sessão realizada no histórico', 'sessões realizadas no histórico'),
  ].filter(Boolean).join(' e ')

  return (
    <div className="flex flex-col gap-4 px-5 pt-6 lg:px-6">
      <div className="flex items-start gap-3">
        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${caso === 'apagar' ? 'bg-danger-bg text-danger-ink' : 'bg-warning-bg text-warning-ink'}`}>
          <Icon icon={caso === 'apagar' ? 'ph:trash-bold' : caso === 'arquivar' ? 'ph:archive-bold' : 'ph:warning-bold'} width={20} aria-hidden />
        </span>
        <div className="min-w-0 text-[13.5px] leading-relaxed text-ink-secondary">
          {caso === 'apagar' && (
            <p>Excluir o tipo <strong className="font-semibold text-ink">{tipo.nome}</strong>? Ele não tem profissionais nem histórico, então será apagado de vez,
              com o conselho, as graduações vinculadas e os campos específicos. As graduações continuam no catálogo. <strong className="font-semibold text-ink">Esta ação não pode ser desfeita.</strong></p>
          )}
          {caso === 'inativar-antes' && (
            <p><strong className="font-semibold text-ink">{tipo.nome} está ativo e tem {resumoVinculos}.</strong> Para excluir, inative o tipo primeiro:
              assim os profissionais e os atendimentos em andamento são tratados antes.</p>
          )}
          {caso === 'arquivar' && (
            <p><strong className="font-semibold text-ink">{tipo.nome} tem {resumoVinculos}</strong>, por isso não é apagado: ele é <strong className="font-semibold text-ink">arquivado</strong>.
              Sai da lista e não pode mais ser usado, mas os cadastros e o histórico de atendimentos ficam preservados, incluindo prontuários, que têm guarda obrigatória.
              Você pode restaurá-lo em “Arquivados”, na lista.</p>
          )}
        </div>
      </div>
      {caso === 'arquivar' && <CampoMotivo valor={motivo} onChange={setMotivo} />}
      {erro && <p role="alert" className="text-[12.5px] font-medium text-danger-ink">{erro}</p>}
      <RodapeConfirmacao>
        <Button variant="ghost" onClick={onCancel}>Cancelar</Button>
        {caso === 'inativar-antes'
          ? <Button iconLeft="ph:pause-circle-bold" onClick={onInativar}>Inativar tipo</Button>
          : <Button variant="danger" iconLeft={caso === 'apagar' ? 'ph:trash-bold' : 'ph:archive-bold'}
              disabled={salvando || (caso === 'arquivar' && motivo.trim().length < 5)} onClick={() => void confirmar()}>
              {salvando ? 'Aguarde…' : caso === 'apagar' ? 'Excluir tipo' : 'Arquivar tipo'}
            </Button>}
      </RodapeConfirmacao>
    </div>
  )
}

/* ── Assistente (criar / editar) ── */

function Assistente({ inicial, situacao, novo, aviso, onClose, onSaved, onSubtela, onAtivar, onInativar }: {
  inicial: MngTipoComVinculos; situacao: MngTipoComVinculos | null; novo: boolean; aviso: string
  onClose: () => void; onSaved: (t: MngTipoProfissional, msg: string) => void; onSubtela: (s: Subtela | null) => void
  onAtivar: () => void; onInativar: () => void
}) {
  const { isSuperAdmin } = useMng()
  const [step, setStep] = useState(0)
  const [t, setT] = useState<MngTipoComVinculos>(() => structuredClone(inicial))
  const set = (p: Partial<MngTipoProfissional>) => setT((prev) => ({ ...prev, ...p }))
  const [subtela, setSubtelaState] = useState(false) // campo / catálogo abertos: só o formulário do item
  const setSubtela = (s: Subtela | null) => { setSubtelaState(s !== null); onSubtela(s) }
  const [salvando, setSalvando] = useState(false)
  const [erroSalvar, setErroSalvar] = useState('')
  const [criado, setCriado] = useState<MngTipoComVinculos | null>(null)
  const [tentou, setTentou] = useState(false) // mostra o que falta depois de tentar avançar

  const statusSalvo = situacao?.status ?? t.status
  const v = situacao?.vinculos ?? inicial.vinculos
  // Profissionais que sentem a edição: ativos e cadastros em análise (pontos 13–20).
  const afetados = v.ativos + v.emAnalise
  const pendencias = pendenciasTipo(t)
  // Cada etapa só bloqueia pelo que é dela; "campos" não bloqueia (só a ativação).
  const etapaOk = (i: number) => ETAPAS[i].v === 'campos' || !pendencias.some((p) => p.etapa === ETAPAS[i].v)
  const tudoOk = ETAPAS.every((_, i) => etapaOk(i))
  const ultimo = step === ETAPAS.length - 1
  const mudou = JSON.stringify(semSituacao(t)) !== JSON.stringify(semSituacao(inicial))
  const faltando = pendencias.filter((p) => p.etapa === ETAPAS[step].v && p.etapa !== 'campos').map((p) => p.texto)
  const irPara = (i: number) => { setStep(i); setTentou(false) }
  const continuar = () => { if (!etapaOk(step)) { setTentou(true); return } irPara(step + 1) }
  // Edição: um único "Salvar"; se faltar algo, leva à primeira etapa pendente e mostra o quê.
  const salvarEdicao = () => {
    const i = ETAPAS.findIndex((_, k) => !etapaOk(k))
    if (i >= 0) { setStep(i); setTentou(true); return }
    void salvar()
  }

  const salvar = async () => {
    if (!tudoOk) return
    setSalvando(true); setErroSalvar('')
    const r = await mngProfissionalService.salvarTipo({ ...t, nome: t.nome.trim(), descricao: t.descricao.trim(), conselho: t.conselho.trim().toUpperCase() })
    setSalvando(false)
    if (!r.ok) { setErroSalvar(r.erro); return }
    if (novo) setCriado(r.tipo)
    else onSaved(r.tipo, 'Tipo de profissional atualizado.')
  }

  if (criado) return <ResumoCriado criado={criado} onAtualizado={setCriado} onConcluir={() => onSaved(criado, 'Tipo de profissional cadastrado.')} />

  // Faixa de situação (edição): muda na hora; ativar exige o tipo salvo e completo.
  const pendSalvo = situacao ? pendenciasTipo(situacao) : []
  const ativo = statusSalvo === 'ativo'
  const suspensos = situacao?.cadastrosSuspensos?.length ?? 0
  const descSituacao = ativo
    ? `Aparece no cadastro de profissionais e na triagem.${isSuperAdmin ? '' : ' Só um Super-Admin pode inativar.'}`
    : mudou ? 'Salve as alterações antes de ativar.'
    : pendSalvo.length ? `Para ativar, falta: ${pendSalvo[0].texto.toLowerCase()}.`
    : suspensos ? `Não aparece para profissionais nem beneficiários. Ao reativar, ${plural(suspensos, 'cadastro suspenso volta', 'cadastros suspensos voltam')} à etapa em que ${suspensos === 1 ? 'estava' : 'estavam'}.`
    : 'Não aparece para profissionais nem beneficiários.'

  return (
    <div className="flex flex-col gap-5 px-5 pt-6 lg:px-6">
      {/* Situação do tipo — na edição, sempre visível (fixa no topo ao rolar). */}
      {!novo && !subtela && (
        <div className="sticky top-0 z-10 -mx-5 -mt-6 border-b border-border bg-surface-2 px-5 py-2.5 lg:-mx-6 lg:px-6">
          <ChaveSituacao compacta on={ativo} disabled={ativo ? !isSuperAdmin : (mudou || pendSalvo.length > 0)}
            onChange={(on) => (on ? onAtivar() : onInativar())} desc={descSituacao} />
          {aviso && <p role="status" className="mt-1 text-[12px] font-medium text-success-ink">{aviso}</p>}
        </div>
      )}

      {/* Indicador de etapas — na edição, dá para pular direto para qualquer etapa. */}
      {!subtela && <>
      <ol className="flex items-center gap-2" aria-label="Etapas do cadastro">
        {ETAPAS.map((e, i) => {
          const atual = i === step
          const feito = novo ? i < step : etapaOk(i) && !(e.v === 'campos' && pendencias.some((p) => p.etapa === 'campos'))
          const clicavel = !subtela && (novo ? i < step : true)
          return (
            <li key={e.v} className="flex flex-1 items-center gap-2">
              <button type="button" disabled={!clicavel} onClick={() => irPara(i)} aria-current={atual ? 'step' : undefined}
                className="flex min-w-0 items-center gap-2 rounded-lg disabled:cursor-default">
                <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${atual ? 'bg-primary text-white' : feito ? 'bg-primary-50 text-primary dark:text-primary-300' : 'bg-surface-2 text-ink-muted'}`}>
                  {feito && !atual ? <Icon icon="ph:check-bold" width={12} aria-hidden /> : i + 1}
                </span>
                <span className={`hidden truncate text-[12.5px] font-medium sm:inline ${atual ? 'text-ink' : 'text-ink-muted'}`}>{e.l}</span>
              </button>
              {i < ETAPAS.length - 1 && <span className="h-px min-w-3 flex-1 bg-border" />}
            </li>
          )
        })}
      </ol>
      <p className="-mt-2 text-[13px] font-semibold text-ink sm:hidden">{ETAPAS[step].l}</p>
      </>}

      {ETAPAS[step].v === 'identificacao' && <EtapaIdentificacao t={t} set={set} base={inicial} afetados={novo ? 0 : afetados} />}
      {ETAPAS[step].v === 'conselho' && <EtapaConselho t={t} set={set} base={inicial} afetados={novo ? 0 : afetados} />}
      {ETAPAS[step].v === 'graduacao' && (
        <div className="flex flex-col gap-4">
          <GraduacoesAceitas tipoId={t.id} valor={t.graduacoesAceitas} onChange={(graduacoesAceitas) => set({ graduacoesAceitas })} onGerenciando={setSubtela} />
          {!subtela && !novo && afetados > 0 && (() => {
            const removidas = nomesGraduacoes(inicial.graduacoesAceitas.filter((g) => !t.graduacoesAceitas.includes(g)))
            return removidas.length > 0 && (
              <AvisoEdicao>Profissionais já aprovados com {removidas.join(', ')} continuam no tipo. A mudança vale só para novos cadastros.</AvisoEdicao>
            )
          })()}
        </div>
      )}
      {ETAPAS[step].v === 'campos' && <EtapaCampos t={t} set={set} base={inicial} afetados={novo ? 0 : afetados} onSubtela={setSubtela} />}

      {tentou && faltando.length > 0 && !subtela && (
        <div role="alert" className="rounded-lg border border-warning/30 bg-warning-bg px-3.5 py-2.5 text-[12.5px] text-warning-ink">
          <p className="font-semibold">{novo ? 'Para continuar, falta:' : 'Para salvar, falta:'}</p>
          <ul className="list-disc pl-5">{faltando.map((f) => <li key={f}>{f}</li>)}</ul>
        </div>
      )}
      {erroSalvar && !subtela && <p role="alert" className="rounded-lg bg-danger-bg px-3.5 py-2.5 text-[12.5px] font-medium text-danger-ink">{erroSalvar}</p>}

      {/* Navegação */}
      {!subtela && (
        <div className="sticky bottom-0 z-10 -mx-5 mt-1 flex flex-wrap items-center justify-between gap-2 border-t border-border bg-surface px-5 py-4 lg:-mx-6 lg:px-6">
          {/* Na edição, a navegação entre etapas é pelo indicador; o rodapé só cancela ou salva. */}
          <Button variant="ghost" onClick={!novo || step === 0 ? onClose : () => irPara(step - 1)}>{!novo || step === 0 ? 'Cancelar' : 'Voltar'}</Button>
          <div className="flex flex-wrap items-center justify-end gap-2">
            {!novo
              ? <Button iconLeft="ph:check-bold" disabled={!mudou || salvando} onClick={salvarEdicao}>{salvando ? 'Salvando…' : 'Salvar'}</Button>
              : !ultimo
              ? <Button iconRight="ph:arrow-right-bold" onClick={continuar}>Continuar</Button>
              : <Button iconLeft="ph:check-bold" disabled={!tudoOk || salvando} onClick={() => void salvar()}>
                  {salvando ? 'Salvando…' : 'Criar tipo'}
                </Button>}
          </div>
        </div>
      )}
    </div>
  )
}

/** Resumo depois de criar — aqui o administrador decide se o tipo já entra ativo. */
function ResumoCriado({ criado, onAtualizado, onConcluir }: { criado: MngTipoComVinculos; onAtualizado: (t: MngTipoComVinculos) => void; onConcluir: () => void }) {
  const { isSuperAdmin } = useMng()
  const [salvando, setSalvando] = useState(false)
  const pend = pendenciasTipo(criado)
  const mudar = async (on: boolean) => {
    setSalvando(true)
    const r = await mngProfissionalService.mudarSituacao(criado.id, on ? 'ativar' : 'inativar')
    setSalvando(false)
    if (r.ok) onAtualizado(r.tipo)
  }
  return (
    <div className="px-5 py-8 text-center lg:px-6">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-success-bg">
        <Icon icon="ph:check-circle-bold" width={30} className="text-success" aria-hidden />
      </div>
      <p className="mt-3 font-heading text-lg font-semibold text-ink">Tipo cadastrado</p>
      <p className="mt-1 text-[13px] text-ink-secondary">
        <span className="font-medium text-ink">{criado.nome}</span> {criado.status === 'ativo'
          ? 'está ativo e já aparece no cadastro de profissionais.'
          : 'foi salvo sem aparecer para profissionais e beneficiários. Ative quando quiser.'}
      </p>
      <div className="mx-auto mt-5 max-w-sm rounded-lg border border-border bg-surface px-4 text-left">
        <Resumo label="Área" value={AREA_LABEL[criado.area]} />
        <Resumo label="Duração do atendimento" value={`${criado.duracaoMin} min`} />
        <Resumo label="Mínimo semanal" value={`${criado.horasMinSemana} h`} />
        <Resumo label="Máximo por dia" value={`${criado.horasMaxDia} atendimentos`} />
        <Resumo label="Dias e horários" value={resumoDias(criado.diasAtendimento)} />
        <Resumo label="Conselho" value={criado.exigeConselho ? criado.conselho : 'Não exige'} />
        <Resumo label="Graduações aceitas" value={nomesGraduacoes(criado.graduacoesAceitas).join(', ')} />
        <Resumo label="Campos específicos" value={String(criado.campos.length)} />
      </div>
      <div className="mx-auto mt-4 max-w-sm text-left">
        <ChaveSituacao on={criado.status === 'ativo'} disabled={salvando || (!isSuperAdmin && criado.status === 'ativo') || (pend.length > 0 && criado.status !== 'ativo')}
          onChange={(on) => void mudar(on)}
          desc={criado.status === 'ativo' ? 'Aparece no cadastro de profissionais.'
            : pend.length ? `Para ativar, falta: ${pend.map((p) => p.texto.toLowerCase()).join('; ')}. Edite o tipo pela lista.`
            : 'Ligue para o tipo aparecer no cadastro de profissionais.'} />
      </div>
      <div className="mt-6 flex justify-end">
        <Button onClick={onConcluir}>Concluir</Button>
      </div>
    </div>
  )
}

/** Aviso do impacto de uma edição em quem já está cadastrado (pontos 13–20). */
function AvisoEdicao({ children }: { children: React.ReactNode }) {
  return (
    <p className="flex items-start gap-2 rounded-lg border border-warning/30 bg-warning-bg px-3.5 py-2.5 text-[12.5px] leading-snug text-warning-ink">
      <Icon icon="ph:info-bold" width={15} className="mt-px shrink-0" aria-hidden />
      <span>{children}</span>
    </p>
  )
}

type PropsEtapa = { t: MngTipoProfissional; set: (p: Partial<MngTipoProfissional>) => void; base: MngTipoProfissional; afetados: number }

/* ── Etapa 1 — Identificação ── */

function EtapaIdentificacao({ t, set, base, afetados }: PropsEtapa) {
  return (
    <div className="flex flex-col gap-4">
      <Campo label="Nome do tipo" ajuda="No singular, como aparece para o beneficiário. Ex.: Nutricionista.">
        {(p) => <input {...p} autoFocus className={inputCls} value={t.nome} onChange={(e) => set({ nome: e.target.value })} />}
      </Campo>
      <OpcoesRadio legenda="Área" valor={t.area} onChange={(area) => set({ area })} colunas={2} opcoes={[
        { v: 'mente', l: 'Mente', icon: 'ph:brain-bold', desc: 'Saúde emocional e mental.' },
        { v: 'corpo', l: 'Corpo', icon: 'ph:person-simple-run-bold', desc: 'Nutrição, movimento e cuidado físico.' },
      ]} />
      {afetados > 0 && t.area !== base.area && (
        <AvisoEdicao>Os profissionais deste tipo passam a aparecer para os beneficiários na área {AREA_LABEL[t.area]}.</AvisoEdicao>
      )}
      <Campo label="Descrição" ajuda="Aparece para o beneficiário quando ele escolhe o tipo de atendimento. Uma ou duas frases.">
        {(p) => <textarea {...p} rows={3} className={inputCls} value={t.descricao} onChange={(e) => set({ descricao: e.target.value })} />}
      </Campo>
      <Campo label="Duração padrão do atendimento" ajuda="Tempo de cada atendimento na agenda do profissional e do beneficiário.">
        {(p) => (
          <div className="flex items-center gap-2">
            <div className="w-28"><input {...p} type="number" min={10} step={5} className={inputCls} value={t.duracaoMin || ''} onChange={(e) => set({ duracaoMin: Number(e.target.value) })} /></div>
            <span className="text-sm text-ink-secondary">minutos</span>
          </div>
        )}
      </Campo>
      {afetados > 0 && t.duracaoMin > 0 && t.duracaoMin !== base.duracaoMin && (
        <AvisoEdicao>As sessões já marcadas mantêm {base.duracaoMin} minutos. A nova duração vale para as próximas marcações.</AvisoEdicao>
      )}
      <Campo label="Mínimo de horas semanais" ajuda="Disponibilidade mínima que o profissional precisa oferecer para se habilitar. Cada horário marcado na agenda conta 1 hora.">
        {(p) => (
          <div className="flex items-center gap-2">
            <div className="w-28"><input {...p} type="number" min={1} step={1} className={inputCls} value={t.horasMinSemana || ''} onChange={(e) => set({ horasMinSemana: Number(e.target.value) })} /></div>
            <span className="text-sm text-ink-secondary">horas por semana</span>
          </div>
        )}
      </Campo>
      {afetados > 0 && t.horasMinSemana > base.horasMinSemana && (
        <AvisoEdicao>Quem já está habilitado continua atendendo. O novo mínimo vale para os próximos cadastros.</AvisoEdicao>
      )}
      <Campo label="Máximo de atendimentos por dia" ajuda="Quantos atendimentos podem ser agendados com o profissional em um mesmo dia. Ele pode abrir mais horários na agenda: o limite vale na hora do agendamento.">
        {(p) => (
          <div className="flex items-center gap-2">
            <div className="w-28"><input {...p} type="number" min={1} max={15} step={1} className={inputCls} value={t.horasMaxDia || ''} onChange={(e) => set({ horasMaxDia: Number(e.target.value) })} /></div>
            <span className="text-sm text-ink-secondary">por dia</span>
          </div>
        )}
      </Campo>
      {afetados > 0 && t.horasMaxDia > 0 && t.horasMaxDia < base.horasMaxDia && (
        <AvisoEdicao>Os atendimentos já agendados continuam valendo. O novo limite vale para os próximos agendamentos.</AvisoEdicao>
      )}
      <DiasAtendimento valor={t.diasAtendimento} onChange={(diasAtendimento) => set({ diasAtendimento })} />
      {afetados > 0 && reduziuDias(base.diasAtendimento, t.diasAtendimento) && (
        <AvisoEdicao>Os atendimentos já agendados continuam valendo. Os dias e horários retirados deixam de aparecer na disponibilidade dos profissionais.</AvisoEdicao>
      )}
    </div>
  )
}

/** Algum horário que era permitido deixou de ser? */
const reduziuDias = (antes: MngDiasAtendimento, depois: MngDiasAtendimento) =>
  PRO_DIAS_SEMANA.some((d) => { const agora = horariosDoDia(depois, d); return horariosDoDia(antes, d).some((h) => !agora.includes(h)) })

/** Dias da semana em que os profissionais do tipo podem se cadastrar, com o
    primeiro e o último horário de início de cada dia. */
function DiasAtendimento({ valor, onChange }: { valor: MngDiasAtendimento; onChange: (v: MngDiasAtendimento) => void }) {
  const setDia = (d: string, patch: Partial<MngDiasAtendimento[string]>) => onChange({ ...valor, [d]: { ...valor[d], ...patch } })
  const ativos = PRO_DIAS_SEMANA.filter((d) => valor[d].ativo)
  const primeiro = ativos[0]
  const iguais = ativos.every((d) => valor[d].inicio === valor[primeiro].inicio && valor[d].fim === valor[primeiro].fim)
  const repetir = () => onChange(Object.fromEntries(PRO_DIAS_SEMANA.map((d) => [d, valor[d].ativo ? { ...valor[d], inicio: valor[primeiro].inicio, fim: valor[primeiro].fim } : valor[d]])))
  const total = diasPermitidos(valor).reduce((n, d) => n + horariosDoDia(valor, d).length, 0)
  const horas = HORARIOS_CONFIGURAVEIS.map((h) => ({ v: h, l: h }))
  return (
    <fieldset>
      <legend className="text-[13px] font-semibold text-ink">Dias e horários de atendimento</legend>
      <p className="mb-2 mt-0.5 text-[12px] leading-snug text-ink-secondary">No cadastro, o profissional só consegue marcar disponibilidade nestes dias, entre o primeiro e o último horário. O último horário é o de início: às 21:00, o atendimento vai até as 22h.</p>
      <ul className="divide-y divide-border rounded-lg border border-border bg-surface">
        {PRO_DIAS_SEMANA.map((d) => {
          const x = valor[d]
          const invalido = x.ativo && x.inicio > x.fim
          return (
            <li key={d} className="flex flex-wrap items-center gap-x-3 gap-y-2 px-3.5 py-2.5">
              <label className="flex w-28 shrink-0 cursor-pointer items-center gap-2.5 py-1.5 text-[13.5px] font-medium text-ink">
                <input type="checkbox" checked={x.ativo} onChange={(e) => setDia(d, { ativo: e.target.checked })} className="h-4 w-4 accent-primary" />
                {DIA_NOME[d]}
              </label>
              {x.ativo ? (
                <div className="flex flex-wrap items-center gap-2 text-[12.5px] text-ink-secondary">
                  <span className="flex items-center gap-2"><span className="w-[68px] sm:w-auto">Primeiro às</span>
                  <span className="block w-[104px]"><SelectNativo aria-label={`${DIA_NOME[d]}: primeiro horário`} value={x.inicio} onChange={(inicio) => setDia(d, { inicio })} opcoes={horas} /></span></span>
                  <span className="flex items-center gap-2"><span className="w-[68px] sm:w-auto">último às</span>
                  <span className="block w-[104px]"><SelectNativo aria-label={`${DIA_NOME[d]}: último horário`} value={x.fim} onChange={(fim) => setDia(d, { fim })} opcoes={horas} /></span></span>
                  {invalido
                    ? <span role="alert" className="font-medium text-danger-ink">O último precisa ser depois do primeiro.</span>
                    : <span className="text-ink-muted">até as {fimDoUltimo(x.fim)}</span>}
                </div>
              ) : <span className="text-[12.5px] text-ink-muted">Sem atendimento</span>}
            </li>
          )
        })}
      </ul>
      <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-[12px] text-ink-secondary">
        <span>{total} {total === 1 ? 'horário liberado' : 'horários liberados'} por semana.</span>
        {ativos.length > 1 && !iguais && (
          <button type="button" onClick={repetir} className="inline-flex items-center gap-1 font-medium text-primary hover:underline dark:text-primary-300">
            <Icon icon="ph:copy-bold" width={13} aria-hidden /> Usar o horário de {DIA_NOME[primeiro].toLowerCase()} em todos os dias marcados
          </button>
        )}
      </div>
    </fieldset>
  )
}

/* ── Etapa 2 — Registro no conselho de classe ── */

function EtapaConselho({ t, set, base, afetados }: PropsEtapa) {
  const sigla = t.conselho.trim().toUpperCase() || 'conselho'
  const passouAExigir = t.exigeConselho && !base.exigeConselho
  const trocouSigla = t.exigeConselho && base.exigeConselho && t.conselho.trim().toUpperCase() !== base.conselho.trim().toUpperCase() && t.conselho.trim().length >= 2
  return (
    <div className="flex flex-col gap-4">
      <Interruptor on={t.exigeConselho} onChange={(exigeConselho) => set({ exigeConselho })} label="Exige registro em conselho de classe"
        desc="Desligue para profissões sem conselho. Quando ligado, a YNA confere o registro antes de aprovar o profissional." />
      {t.exigeConselho && (
        <>
          <div className="grid gap-4 sm:grid-cols-[180px_1fr]">
            <Campo label="Sigla do conselho" ajuda="Ex.: CRP, CRN, CREFITO.">
              {(p) => <input {...p} className={`${inputCls} uppercase`} value={t.conselho} onChange={(e) => set({ conselho: e.target.value })} />}
            </Campo>
            <Campo label="Exemplo de número de registro" opcional ajuda="Mostrado ao profissional como referência do formato.">
              {(p) => <input {...p} className={inputCls} value={t.formatoRegistro ?? ''} onChange={(e) => set({ formatoRegistro: e.target.value })} />}
            </Campo>
          </div>
          <div className="rounded-lg bg-surface-2 px-3.5 py-3">
            <p className="flex items-center gap-1.5 text-[12.5px] font-semibold text-ink"><Icon icon="ph:lock-simple-bold" width={13} aria-hidden /> O profissional informa</p>
            <ul className="mt-2 flex flex-wrap gap-1.5">
              <li className="rounded-pill bg-surface px-2.5 py-1 text-[12px] text-ink-secondary">Número do {sigla}</li>
              <li className="rounded-pill bg-surface px-2.5 py-1 text-[12px] text-ink-secondary">UF do {sigla}</li>
            </ul>
          </div>
        </>
      )}
      {afetados > 0 && (passouAExigir || trocouSigla) && (
        <AvisoEdicao>
          Os profissionais já cadastrados terão 30 dias para informar o registro no {sigla}. Até lá, ficam com uma pendência no perfil e continuam atendendo.
        </AvisoEdicao>
      )}
    </div>
  )
}

/* ── Etapa 4 — Campos específicos ── */

type SubtelaCampos = { tipo: 'campo'; campo: MngCampoCadastro; novo: boolean } | null

function EtapaCampos({ t, set, base, afetados, onSubtela }: PropsEtapa & { onSubtela: (s: Subtela | null) => void }) {
  const [sub, setSubState] = useState<SubtelaCampos>(null)
  const setSub = (v: SubtelaCampos) => {
    setSubState(v)
    onSubtela(v ? { titulo: v.novo ? 'Novo campo' : v.campo.label || 'Campo', voltar: () => setSub(null) } : null)
  }

  const salvarCampo = (c: MngCampoCadastro) => {
    const existe = t.campos.some((x) => x.id === c.id)
    set({ campos: existe ? t.campos.map((x) => (x.id === c.id ? c : x)) : [...t.campos, c] })
    setSub(null)
  }

  if (sub?.tipo === 'campo') {
    // Campo que já existia, num tipo com profissionais: já há respostas (pontos 18–20).
    const original = base.campos.find((c) => c.id === sub.campo.id)
    return (
      <div>
        <CampoForm key={sub.campo.id} inicial={sub.campo} novo={sub.novo} perguntas={[]}
          emUso={afetados > 0 && original ? { opcoesFixas: (original.tipo === 'hierarquia' ? original.itens?.length : original.opcoes?.length) ?? 0 } : undefined}
          onCancel={() => setSub(null)} onSave={salvarCampo}
          onRemove={() => { set({ campos: t.campos.filter((x) => x.id !== sub.campo.id) }); setSub(null) }} />
      </div>
    )
  }
  return (
    <div className="flex flex-col gap-4">
      <p className="text-[13px] leading-relaxed text-ink-secondary">
        O que só {t.nome.trim() || 'este tipo'} precisa informar no perfil profissional. Ex.: abordagens, áreas de atuação, público atendido.
      </p>
      {afetados > 0 && (
        <AvisoEdicao>
          {plural(afetados, 'profissional já cadastrado', 'profissionais já cadastrados')}. Um campo obrigatório novo aparece como pendência no perfil deles, que continuam recebendo beneficiários.
        </AvisoEdicao>
      )}

      {t.campos.length === 0
        ? <p className="rounded-lg border border-dashed border-border px-4 py-5 text-center text-[12.5px] text-ink-muted">Nenhum campo específico. Esta etapa é opcional.</p>
        : (
          <ul className="flex flex-col divide-y divide-border rounded-lg border border-border" aria-label="Campos específicos">
            {t.campos.map((c, i) => (
              <li key={c.id} className="flex items-center gap-3 px-3 py-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-surface-2 text-ink-secondary"><Icon icon={CAMPO_TIPO_ICON[c.tipo]} width={16} aria-hidden /></span>
                <button type="button" onClick={() => setSub({ tipo: 'campo', campo: c, novo: false })} className="min-w-0 flex-1 text-left">
                  <span className="block truncate text-[13.5px] font-semibold text-ink">{c.label || <span className="italic text-ink-muted">Campo sem nome</span>}</span>
                  <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11.5px] text-ink-secondary">
                    <span>{CAMPO_TIPO_LABEL[c.tipo]}{CAMPO_COM_OPCOES.includes(c.tipo) && ` · ${(c.opcoes ?? []).filter(Boolean).length} opções`}{c.tipo === 'hierarquia' && ` · ${(c.itens ?? []).length} itens`}</span>
                    <span>· {c.obrigatorio ? 'Obrigatório' : 'Opcional'}</span>
                    <span>· {c.visibilidade === 'publico' ? 'Perfil público' : 'Só a YNA vê'}</span>
                    {c.filtroManager && <span>· Filtro no Manager</span>}
                  </span>
                </button>
                <AcoesLinha index={i} total={t.campos.length} nome={c.label || 'campo'} onMove={(d) => set({ campos: mover(t.campos, i, d) })} onEdit={() => setSub({ tipo: 'campo', campo: c, novo: false })} />
              </li>
            ))}
          </ul>
        )}
      <BotaoAdicionar label="Adicionar campo" onClick={() => setSub({ tipo: 'campo', campo: { id: uid(), label: '', tipo: 'multiselect', obrigatorio: true, visibilidade: 'publico', opcoes: [] }, novo: true })} />
    </div>
  )
}

/** Liga/desliga a situação do tipo (ativo × fora do ar), com o motivo quando não dá para ativar. */
function ChaveSituacao({ on, disabled, onChange, desc, compacta }: { on: boolean; disabled?: boolean; onChange: (v: boolean) => void; desc: string; compacta?: boolean }) {
  return (
    <div className={`flex items-center gap-3 ${compacta ? '' : 'rounded-lg border border-border bg-surface px-3.5 py-3'}`}>
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-2 text-[13px] font-semibold text-ink">
          Tipo ativo
          <span className={`rounded-pill px-2 py-px text-[11px] font-semibold ${on ? 'bg-success-bg text-success-ink' : 'bg-surface text-ink-muted ring-1 ring-inset ring-border'}`}>{on ? 'Ativo' : 'Inativo'}</span>
        </p>
        <p className="text-[12px] leading-snug text-ink-secondary">{desc}</p>
      </div>
      <button type="button" role="switch" aria-checked={on} aria-label="Tipo ativo" disabled={disabled} onClick={() => onChange(!on)}
        className="flex h-11 w-12 shrink-0 items-center justify-center rounded-lg transition-colors hover:bg-surface-hover disabled:cursor-not-allowed disabled:opacity-45">
        <span className={`flex h-6 w-11 items-center rounded-pill p-0.5 transition-colors ${on ? 'bg-primary' : 'bg-border-strong'}`}>
          <span className={`h-5 w-5 rounded-full bg-white shadow-xs transition-transform ${on ? 'translate-x-5' : ''}`} />
        </span>
      </button>
    </div>
  )
}

function Resumo({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-border py-2.5 last:border-0">
      <span className="text-[13px] text-ink-secondary">{label}</span>
      <span className="text-right text-[13px] font-medium text-ink">{value}</span>
    </div>
  )
}
