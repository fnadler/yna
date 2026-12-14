import { useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Icon } from '@iconify/react'
import { MngTopBar } from '../../components/MngTopBar'
import { PageHeader } from '../../components/PageHeader'
import { Avatar } from '../../components/Avatar'
import { Badge } from '../../components/Badge'
import { Button } from '../../components/Button'
import { FiltrosBar } from '../../components/FiltrosBar'
import { SelectFiltro } from '../../components/SelectFiltro'
import { Skeleton } from '../../components/Skeleton'
import { ErrorState } from '../../components/ErrorState'
import { PAGE_MAX_W } from '../../lib/layout'
import { useService } from '../../hooks/useService'
import { mngConviteProfissionalService, mngProfissionalService, slaAnalise } from '../../services/mng'
import { MNG_TODAY, PROF_STATUS_LABEL, PROF_STATUS_TONE } from '../../data/mngMock'
import { SLA_ANALISE_DIAS_UTEIS, diasEntre, fmtData } from '../../data/ajustesCadastro'
import { montarEmail } from '../../data/emailsProfissional'
import { Modal } from '../../components/Modal'
import { EmailPreview } from '../../components/EmailPreview'
import type { MngProfissional, MngProfStatus } from '../../types'
import { ConvidarProfissionalModal } from './ConvidarProfissionalModal'
import { ConvitesProfissionais, conviteAberto } from './ConvitesProfissionais'
import { CadastrosEmAndamento } from './CadastrosEmAndamento'
import { CardsStatus, type CardStatusDef } from './CardsStatus'

/* Etapas do profissional, uma por aba, da última para a primeira:
   - Habilitados: atendendo (ativos) ou fora de atendimento (inativos);
   - Aguardando empresa: aprovados sem empresa, que ainda vão enviá-la (a
     YNA confere a empresa e a conta antes de habilitar);
   - Em entrevista: cadastro aprovado, chamado para a entrevista;
   - Validados: cadastro aprovado, sem demanda aberta para a entrevista;
   - Em habilitação: análise do cadastro, ajustes ou reprovados;
   - Em cadastro: criaram a conta e ainda não enviaram o cadastro;
   - Convidados: receberam o convite e ainda não criaram a conta. */
type Aba = 'habilitados' | 'empresa' | 'entrevista' | 'espera' | 'habilitacao' | 'em-cadastro' | 'convidados'
/** Abas de quem já enviou o cadastro (as demais vêm dos convites). */
type AbaProf = Exclude<Aba, 'em-cadastro' | 'convidados'>
const ABAS: { valor: Aba; label: string; icon: string }[] = [
  { valor: 'habilitados', label: 'Habilitados', icon: 'ph:user-check-bold' },
  { valor: 'empresa', label: 'Aguardando empresa', icon: 'ph:buildings-bold' },
  { valor: 'entrevista', label: 'Em entrevista', icon: 'ph:video-camera-bold' },
  { valor: 'espera', label: 'Validados', icon: 'ph:seal-check-bold' },
  { valor: 'habilitacao', label: 'Em habilitação', icon: 'ph:clipboard-text-bold' },
  { valor: 'em-cadastro', label: 'Em cadastro', icon: 'ph:note-pencil-bold' },
  { valor: 'convidados', label: 'Convidados', icon: 'ph:envelope-simple-bold' },
]
export const ABA_DO_STATUS: Record<MngProfStatus, AbaProf> = {
  ativo: 'habilitados', inativo: 'habilitados',
  'para-analise': 'habilitacao', 'em-analise': 'habilitacao', 'requer-ajuste': 'habilitacao', expirado: 'habilitacao', reprovado: 'habilitacao',
  'em-espera': 'espera', entrevista: 'entrevista',
  aprovado: 'empresa', 'empresa-expirada': 'empresa', validacao: 'empresa', 'validacao-ajuste': 'empresa',
}
const dataEntrevista = (p: MngProfissional) => `${p.entrevista?.data ?? ''}${p.entrevista?.hora ?? ''}`
/** Chave de filtro do status (o prazo expirado conta como "Em ajuste"). */
const chaveStatus = (s: MngProfStatus): MngProfStatus => (s === 'expirado' ? 'requer-ajuste' : s)

const CARDS: Record<AbaProf, CardStatusDef<MngProfStatus>[]> = {
  habilitados: [
    { valor: 'ativo', label: 'Ativos', titulo: 'Atendendo na plataforma', icon: 'ph:check-circle-bold', tom: 'success' },
    { valor: 'inativo', label: 'Inativos', titulo: 'Habilitados, fora de atendimento', icon: 'ph:pause-circle-bold', tom: 'neutral' },
  ],
  habilitacao: [
    { valor: 'para-analise', label: 'Para análise', titulo: 'Cadastro enviado, análise não iniciada', icon: 'ph:tray-bold', tom: 'primary' },
    { valor: 'em-analise', label: 'Em análise', icon: 'ph:hourglass-medium-bold', tom: 'warning' },
    { valor: 'requer-ajuste', label: 'Em ajuste', titulo: 'Aguardando ajuste do profissional (inclui prazo expirado)', icon: 'ph:arrow-u-up-left-bold', tom: 'warning' },
    { valor: 'reprovado', label: 'Reprovados', icon: 'ph:x-circle-bold', tom: 'danger' },
  ],
  // Uma situação só: sem cartões de filtro.
  entrevista: [],
  espera: [],
  empresa: [
    { valor: 'aprovado', label: 'Sem empresa', titulo: 'Aprovados que ainda não enviaram a empresa', icon: 'ph:hourglass-medium-bold', tom: 'neutral' },
    { valor: 'validacao', label: 'Para conferir', titulo: 'Empresa enviada, aguardando a conferência da YNA', icon: 'ph:buildings-bold', tom: 'primary' },
    { valor: 'validacao-ajuste', label: 'Em ajuste', titulo: 'A YNA pediu ajustes na empresa', icon: 'ph:arrow-u-up-left-bold', tom: 'warning' },
    { valor: 'empresa-expirada', label: 'Prazo vencido', titulo: 'O prazo para enviar a empresa terminou', icon: 'ph:timer-bold', tom: 'danger' },
  ],
}


/* MNG-12 — Profissionais por etapa (§8.5). */
export function Mng12Profissionais() {
  const tipos = useService(() => mngProfissionalService.tipos(), [])
  const profs = useService(() => mngProfissionalService.list(), [])
  const convites = useService(() => mngConviteProfissionalService.list(), [])
  const config = useService(() => mngProfissionalService.config(), [])
  const [editarPrazo, setEditarPrazo] = useState(false)
  const [abertura, setAbertura] = useState(false)
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const aba: Aba = ABAS.some((a) => a.valor === params.get('aba')) ? (params.get('aba') as Aba) : 'habilitados'
  const [convidar, setConvidar] = useState(false)
  const [tipoSel, setTipoSel] = useState('psicologo')
  const [statusFiltro, setStatusFiltro] = useState<MngProfStatus | 'todos'>('todos')
  const [nome, setNome] = useState('')
  const [uf, setUf] = useState('todos')
  const [linha, setLinha] = useState('todos')
  const limparFiltros = () => { setNome(''); setUf('todos'); setLinha('todos') }
  const setAba = (a: Aba) => { setParams(a === 'habilitados' ? {} : { aba: a }, { replace: true }); setStatusFiltro('todos'); limparFiltros() }

  const all = profs.status === 'success' ? profs.data : []
  const todosConvites = convites.status === 'success' ? convites.data : []
  const abertos = todosConvites.filter(conviteAberto)
  const preenchendo = todosConvites.filter((c) => c.status === 'em-cadastro')
  const naAba = (a: Aba, tipo?: string) => (a === 'convidados' || a === 'em-cadastro'
    ? (a === 'convidados' ? abertos : preenchendo).filter((c) => !tipo || c.tipo === tipo).length
    : all.filter((p) => ABA_DO_STATUS[p.status] === a && (!tipo || p.tipo === tipo)).length)
  const daAba = useMemo(() => all.filter((p) => p.tipo === tipoSel && ABA_DO_STATUS[p.status] === aba), [all, tipoSel, aba])

  const counts = useMemo(() => {
    const c: Partial<Record<MngProfStatus, number>> = {}
    for (const p of daAba) { const k = chaveStatus(p.status); c[k] = (c[k] ?? 0) + 1 }
    return c
  }, [daAba])
  const ufs = useMemo(() => [...new Set(daAba.map((p) => p.uf))].sort(), [daAba])
  const linhas = useMemo(() => [...new Set(daAba.flatMap((p) => p.linhasTeoricas))].sort(), [daAba])
  const comLinha = aba === 'habilitados' // linha teórica: filtro de quem já atende

  const lista = useMemo(() => daAba.filter((p) =>
    (statusFiltro === 'todos' || chaveStatus(p.status) === statusFiltro) &&
    (uf === 'todos' || p.uf === uf) &&
    (!comLinha || linha === 'todos' || p.linhasTeoricas.includes(linha)) &&
    (nome === '' || p.nome.toLowerCase().includes(nome.toLowerCase()) || p.conselho.toLowerCase().includes(nome.toLowerCase()))
  ).sort((a, b) => (aba === 'habilitacao'
      // Reprovados saem da fila: vão para o fim; o resto, do mais antigo na etapa.
      ? Number(a.status === 'reprovado') - Number(b.status === 'reprovado') || (a.etapaDesde ?? '9').localeCompare(b.etapaDesde ?? '9')
    // Entrevista: primeiro quem ainda não tem data, depois pela data marcada.
    : aba === 'entrevista' ? dataEntrevista(a).localeCompare(dataEntrevista(b))
    : aba === 'espera' ? (a.etapaDesde ?? '9').localeCompare(b.etapaDesde ?? '9')
    : aba === 'empresa' ? (a.prazoEmpresa ?? '9').localeCompare(b.prazoEmpresa ?? '9') : 0)), [daAba, statusFiltro, uf, linha, nome, comLinha, aba])
  const ativosFiltro = [nome !== '', uf !== 'todos', comLinha && linha !== 'todos'].filter(Boolean).length

  return (
    <div className="min-h-full bg-yna-gradient-soft dark:[background-image:var(--yna-gradient-dark)]">
      <div className={`mx-auto ${PAGE_MAX_W} px-5 lg:px-8 pt-0 lg:pt-9 pb-10`}>
        <MngTopBar />
        <PageHeader
          title="Profissionais" subtitle="Do convite à habilitação: cada etapa numa aba." className="mt-2 lg:mt-0"
          action={<Button iconLeft="ph:paper-plane-tilt-bold" disabled={tipos.status !== 'success'} onClick={() => setConvidar(true)}><span className="hidden sm:inline">Convidar profissional</span></Button>}
        />

        {/* Abas por etapa — mesmo padrão de abas de Fatores de risco */}
        <div className="mb-5 grid grid-cols-2 gap-1 rounded-lg bg-surface-2 p-1 sm:grid-cols-3 xl:grid-cols-4 min-[1340px]:flex" role="tablist" aria-label="Etapas">
          {ABAS.map((t) => {
            const n = naAba(t.valor)
            return (
              <button key={t.valor} role="tab" aria-selected={aba === t.valor} onClick={() => setAba(t.valor)}
                className={`flex min-w-0 flex-auto items-center justify-center gap-1.5 rounded-lg px-2 py-2.5 font-heading text-[13px] font-semibold min-[1340px]:px-1.5 transition-all ${aba === t.valor ? 'bg-surface text-ink shadow-xs' : 'text-ink-secondary hover:text-ink'}`}>
                <Icon icon={t.icon} width={15} aria-hidden className="hidden shrink-0 sm:block min-[1340px]:hidden" />
                <span className="truncate">{t.label}</span>
                {n > 0 && <span className="rounded-pill bg-surface px-1.5 py-0.5 font-mono text-[10px] font-semibold text-ink-secondary">{n}</span>}
              </button>
            )
          })}
        </div>

        {/* Tipo de profissional (vale para todas as abas) */}
        <div className="mb-5 flex flex-wrap items-center gap-2">
          {tipos.status === 'success' ? tipos.data.map((t) => {
            const ativo = tipoSel === t.id
            const n = naAba(aba, t.id)
            return (
              <button key={t.id} onClick={() => { setTipoSel(t.id); setStatusFiltro('todos'); limparFiltros() }} aria-pressed={ativo}
                className={`flex items-center gap-2 rounded-pill border-[1.5px] px-4 py-2 font-heading text-sm font-medium transition-colors ${ativo ? 'border-primary bg-primary-50 text-primary dark:text-primary-300' : 'border-border bg-surface text-ink-secondary hover:border-border-strong hover:text-ink'}`}>
                {t.nome}
                <span className={`rounded-pill px-1.5 text-[11px] font-semibold ${ativo ? 'bg-primary/15' : 'bg-surface-2 text-ink-muted'}`}>{n}</span>
                {t.status !== 'ativo' && <span className="text-[10px] font-normal text-ink-muted">roadmap</span>}
              </button>
            )
          }) : <Skeleton className="h-10 w-64 rounded-pill" />}
          <Button size="sm" variant="secondary" iconLeft="ph:gear-bold" onClick={() => navigate('/mng/tipos-profissional')}>Gerenciar tipos</Button>
        </div>

        {aba === 'convidados' ? (
          <ConvitesProfissionais convites={convites} tipoSel={tipoSel} />
        ) : aba === 'em-cadastro' ? (
          <CadastrosEmAndamento key={tipoSel} convites={convites} tipoSel={tipoSel} />
        ) : (<>
          {CARDS[aba].length > 0 && <CardsStatus cards={CARDS[aba]} contagem={counts} selecionado={statusFiltro} onSelecionar={setStatusFiltro} />}
          {aba === 'entrevista' && (
            <p className="mb-4 flex items-start gap-1.5 text-[12.5px] leading-snug text-ink-secondary">
              <Icon icon="ph:info-bold" width={14} className="mt-0.5 shrink-0 text-ink-muted" aria-hidden />
              Cadastros aprovados, na etapa de entrevista. A lista começa por quem ainda não tem data e segue pela data marcada.
            </p>
          )}
          {aba === 'espera' && (
            <p className="mb-4 flex items-start gap-1.5 text-[12.5px] leading-snug text-ink-secondary">
              <Icon icon="ph:info-bold" width={14} className="mt-0.5 shrink-0 text-ink-muted" aria-hidden />
              Cadastros aprovados sem demanda aberta para novos profissionais. Abra o profissional para agendar a entrevista. A lista começa por quem foi aprovado há mais tempo.
            </p>
          )}
          {aba === 'habilitacao' && (
            <p className="-mt-1 mb-4 flex items-center gap-1.5 text-[12.5px] text-ink-secondary">
              <Icon icon="ph:timer-bold" width={14} className="text-ink-muted" aria-hidden />
              Prazo da YNA para analisar um cadastro (ou os ajustes recebidos): {SLA_ANALISE_DIAS_UTEIS} dias úteis. A lista começa pelos mais antigos na etapa.
            </p>
          )}
          {aba === 'empresa' && config.status === 'success' && (
            <div className="-mt-1 mb-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] text-ink-secondary">
              <span className="flex items-center gap-1.5"><Icon icon="ph:calendar-check-bold" width={14} className="text-ink-muted" aria-hidden />
                Prazo para enviar a empresa: <strong className="font-semibold text-ink">{config.data.prazoEmpresaDias} dias</strong> após a aprovação, com lembretes na metade do prazo e 7 dias antes do fim.</span>
              <button type="button" onClick={() => setEditarPrazo(true)} className="font-medium text-primary hover:underline dark:text-primary-300">Alterar</button>
            </div>
          )}
          {aba === 'habilitados' && config.status === 'success' && (
            <div className="-mt-1 mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-surface px-4 py-3">
              <p className="flex items-start gap-2 text-[12.5px] leading-snug text-ink-secondary">
                <Icon icon={config.data.plataformaAberta ? 'ph:rocket-launch-bold' : 'ph:hourglass-medium-bold'} width={16} className="mt-px shrink-0 text-primary dark:text-primary-300" aria-hidden />
                {config.data.plataformaAberta
                  ? 'Plataforma aberta: os habilitados foram avisados e só aparecem para os beneficiários depois de confirmar a agenda e o perfil.'
                  : 'A plataforma ainda não abriu para os atendimentos. Na abertura, os habilitados ativos recebem um e-mail para confirmar a agenda e o perfil.'}
              </p>
              {!config.data.plataformaAberta && <Button size="sm" variant="secondary" iconLeft="ph:megaphone-bold" onClick={() => setAbertura(true)}>Avisar abertura</Button>}
            </div>
          )}

          <div className="mb-4">
            <FiltrosBar ativos={ativosFiltro} onLimpar={limparFiltros}>
              <div className="relative lg:flex-1">
                <Icon icon="ph:magnifying-glass-bold" width={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted" aria-hidden />
                <input value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Buscar por nome ou conselho…"
                  className="w-full rounded border-[1.5px] border-border bg-surface py-2.5 pl-9 pr-4 text-sm text-ink outline-none focus:border-primary" />
              </div>
              <SelectFiltro value={uf} onChange={setUf} className="lg:w-44" rotulo="Estado do conselho">
                <option value="todos">Todos os estados</option>
                {ufs.map((u) => <option key={u} value={u}>{u}</option>)}
              </SelectFiltro>
              {comLinha && (
                <SelectFiltro value={linha} onChange={setLinha} className="lg:w-52" rotulo="Linha teórica">
                  <option value="todos">Todas as linhas</option>
                  {linhas.map((l) => <option key={l} value={l}>{l}</option>)}
                </SelectFiltro>
              )}
            </FiltrosBar>
          </div>

          {profs.status === 'loading' && <div className="flex flex-col gap-2">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-16 w-full rounded-lg" />)}</div>}
          {profs.status === 'error' && <ErrorState message={profs.message} onRetry={profs.reload} />}
          {profs.status === 'success' && (
            <>
              <div className="mb-2 flex items-center justify-between px-1">
                <span className="text-[12.5px] text-ink-secondary">{lista.length} profissional(is)</span>
                {statusFiltro !== 'todos' && <button onClick={() => setStatusFiltro('todos')} className="text-[12.5px] font-medium text-primary hover:underline dark:text-primary-300">Limpar filtro de status</button>}
              </div>
              {lista.length > 0 ? (
                <div className="flex flex-col gap-2">
                  {lista.map((p) => (
                    <button key={p.id} onClick={() => navigate(`/mng/profissionais/${p.id}`)} className="flex items-center gap-3 rounded-lg border border-border bg-surface p-3 text-left transition-colors hover:bg-surface-hover">
                      {p.fotoUrl
                        ? <img src={p.fotoUrl} alt="" className="h-10 w-10 shrink-0 rounded-full object-cover" />
                        : <Avatar initials={p.initials} size={40} palette={p.palette} />}
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-heading text-sm font-semibold text-ink">{p.nome}</p>
                        <p className="truncate text-[12.5px] text-ink-secondary">{p.tipoLabel} · {p.conselho} · {p.uf}</p>
                      </div>
                      <InfoEtapa p={p} aba={aba} plataformaAberta={config.status === 'success' && config.data.plataformaAberta} />
                      <Badge tone={PROF_STATUS_TONE[p.status]}>{PROF_STATUS_LABEL[p.status]}</Badge>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="rounded-lg border border-border bg-surface px-4 py-10 text-center text-sm text-ink-secondary">
                  {daAba.length === 0 ? `Nenhum profissional ${({ habilitados: 'habilitado', habilitacao: 'em habilitação', entrevista: 'em entrevista', espera: 'validado', empresa: 'aguardando empresa' } as const)[aba]} neste tipo.` : 'Nenhum profissional para os filtros selecionados.'}
                </div>
              )}
            </>
          )}
        </>)}
      </div>

      <PrazoEmpresaModal open={editarPrazo} atual={config.status === 'success' ? config.data.prazoEmpresaDias : 60} onClose={() => setEditarPrazo(false)} onSalvo={() => { setEditarPrazo(false); config.reload() }} />
      <AberturaModal open={abertura} ativos={all.filter((p) => p.status === 'ativo').length} onClose={() => setAbertura(false)} onFeito={() => { setAbertura(false); config.reload() }} />

      <ConvidarProfissionalModal
        open={convidar} tipos={tipos.status === 'success' ? tipos.data : []}
        onClose={() => setConvidar(false)}
        onEnviado={() => { convites.reload(); setAba('convidados') }}
      />
    </div>
  )
}

/** Informação da etapa na linha: dias na análise (prazo de SLA_ANALISE_DIAS_UTEIS dias úteis),
   prazo da empresa ou data de habilitação e confirmação da agenda. */
function InfoEtapa({ p, aba, plataformaAberta }: { p: MngProfissional; aba: AbaProf; plataformaAberta: boolean }) {
  const linha = (texto: string, sub?: string, cls = 'text-ink-secondary') => (
    <div className="hidden shrink-0 text-right sm:block">
      <p className={`text-[12.5px] font-medium ${cls}`}>{texto}</p>
      {sub && <p className="text-[11px] text-ink-muted">{sub}</p>}
    </div>
  )
  if (aba === 'habilitacao') {
    const sla = slaAnalise(p)
    if (!sla || p.status === 'reprovado') return null
    const dias = sla.dias === 0 ? 'Chegou hoje' : `Há ${sla.dias} ${sla.dias === 1 ? 'dia útil' : 'dias úteis'}`
    return linha(dias, sla.atrasado ? 'Fora do prazo de análise' : `Na etapa desde ${fmtData(p.etapaDesde)}`, sla.atrasado ? 'text-danger-ink' : 'text-ink-secondary')
  }
  if (aba === 'entrevista') {
    const e = p.entrevista
    const quando = e?.data ? `${fmtData(e.data)}${e.hora ? ` às ${e.hora}` : ''}` : undefined
    if (!quando) return linha('Entrevista a agendar', undefined, 'text-warning-ink')
    return e!.status === 'realizada' ? linha('Entrevista realizada', `${quando} · aguardando a decisão`, 'text-success-ink')
      : e!.status === 'nao-compareceu' ? linha('Não compareceu', quando, 'text-danger-ink')
      : linha(quando, 'Entrevista agendada')
  }
  if (aba === 'espera') {
    if (!p.etapaDesde) return null
    const dias = diasEntre(p.etapaDesde, MNG_TODAY)
    return linha(dias === 0 ? 'Desde hoje' : `Há ${dias} ${dias === 1 ? 'dia' : 'dias'}`, `Aprovado em ${fmtData(p.etapaDesde)}`)
  }
  if (aba === 'empresa') {
    if (!p.prazoEmpresa || (p.status !== 'aprovado' && p.status !== 'empresa-expirada')) return null
    const faltam = diasEntre(MNG_TODAY, p.prazoEmpresa)
    return p.status === 'empresa-expirada'
      ? linha(`Venceu em ${fmtData(p.prazoEmpresa)}`, `Há ${-faltam} dias`, 'text-danger-ink')
      : linha(`Prazo até ${fmtData(p.prazoEmpresa)}`, `${faltam} ${faltam === 1 ? 'dia' : 'dias'}`, faltam <= 7 ? 'text-warning-ink' : 'text-ink-secondary')
  }
  if (!p.habilitadoEm) return null
  const agenda = p.status !== 'ativo' ? undefined
    : p.agendaConfirmadaEm ? `Agenda confirmada em ${fmtData(p.agendaConfirmadaEm)}`
    : plataformaAberta ? 'Aguardando confirmar a agenda' : undefined
  return linha(`Habilitado em ${fmtData(p.habilitadoEm)}`, agenda)
}

function PrazoEmpresaModal({ open, atual, onClose, onSalvo }: { open: boolean; atual: number; onClose: () => void; onSalvo: () => void }) {
  const [dias, setDias] = useState<string | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const [salvando, setSalvando] = useState(false)
  const v = dias ?? String(atual)
  const fechar = () => { setDias(null); setErro(null); onClose() }
  const salvar = async () => {
    setSalvando(true)
    const r = await mngProfissionalService.salvarPrazoEmpresa(Number(v))
    setSalvando(false)
    if (!r.ok) { setErro(r.erro); return }
    setDias(null); onSalvo()
  }
  return (
    <Modal open={open} title="Prazo para enviar a empresa" onClose={fechar}>
      <div className="flex flex-col gap-4">
        <p className="text-[13.5px] leading-relaxed text-ink-secondary">
          Quem é aprovado sem empresa tem este prazo, contado da aprovação, para enviar o cartão CNPJ e a conta no nome dela. Os lembretes saem na metade do prazo e 7 dias antes do fim. Se vencer, o profissional não consegue mais enviar: a YNA prorroga ou encerra o cadastro.
        </p>
        <label className="block">
          <span className="mb-1.5 block text-[13px] font-semibold text-ink">Prazo, em dias</span>
          <input type="number" min={15} max={180} value={v} onChange={(e) => { setDias(e.target.value); setErro(null) }} className="w-28 rounded border-[1.5px] border-border bg-surface px-3 py-2 text-sm text-ink outline-none focus:border-primary" />
          <span className="mt-1 block text-[12px] text-ink-muted">De 15 a 180 dias. Vale para as próximas aprovações; os prazos já dados não mudam (use Prorrogar no profissional).</span>
        </label>
        {erro && <p role="alert" className="text-[12.5px] font-medium text-danger-ink">{erro}</p>}
        <div className="flex gap-2">
          <Button variant="ghost" onClick={fechar}>Cancelar</Button>
          <Button fullWidth disabled={salvando} onClick={() => void salvar()}>{salvando ? 'Salvando…' : 'Salvar prazo'}</Button>
        </div>
      </div>
    </Modal>
  )
}

function AberturaModal({ open, ativos, onClose, onFeito }: { open: boolean; ativos: number; onClose: () => void; onFeito: () => void }) {
  const [salvando, setSalvando] = useState(false)
  const [previa, setPrevia] = useState(false)
  const enviar = async () => { setSalvando(true); await mngProfissionalService.avisarAbertura(); setSalvando(false); onFeito() }
  return (
    <Modal open={open} title="Avisar a abertura da plataforma" onClose={onClose} size={previa ? 'lg' : 'default'}>
      <div className="flex flex-col gap-4">
        <p className="text-[13.5px] leading-relaxed text-ink-secondary">
          {ativos === 1 ? 'O profissional habilitado ativo recebe' : `Os ${ativos} profissionais habilitados ativos recebem`} um e-mail avisando que a plataforma abriu. Cada um só aparece para os beneficiários depois de confirmar a agenda e revisar o perfil.
        </p>
        <div>
          <button type="button" onClick={() => setPrevia((x) => !x)} className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-primary hover:underline dark:text-primary-300">
            <Icon icon={previa ? 'ph:caret-up-bold' : 'ph:envelope-simple-bold'} width={14} aria-hidden /> {previa ? 'Ocultar prévia do e-mail' : 'Ver prévia do e-mail'}
          </button>
          {previa && <div className="mt-2"><EmailPreview email={montarEmail('plataforma-aberta', { nome: 'Mariana Lopes' })} para="mariana@ex.com" /></div>}
        </div>
        <div className="flex gap-2">
          <Button variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button fullWidth iconLeft="ph:megaphone-bold" disabled={salvando} onClick={() => void enviar()}>{salvando ? 'Enviando…' : 'Avisar os habilitados'}</Button>
        </div>
      </div>
    </Modal>
  )
}
