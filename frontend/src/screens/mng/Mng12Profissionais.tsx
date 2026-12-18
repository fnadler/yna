import { useEffect, useMemo, useRef, useState } from 'react'
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom'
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
import { useMng } from '../../contexts/MngContext'
import { mngConviteProfissionalService, mngProfissionalService, slaAnalise } from '../../services/mng'
import { MNG_TODAY, PROF_STATUS_LABEL, PROF_STATUS_TONE } from '../../data/mngMock'
import { SLA_ANALISE_DIAS_UTEIS, diasEntre, fmtData } from '../../data/ajustesCadastro'
import { montarEmail } from '../../data/emailsProfissional'
import { Modal } from '../../components/Modal'
import { EmailPreview } from '../../components/EmailPreview'
import { SEP_SUBITEM } from '../../components/CamposTipo'
import type { MngAcaoGrupo, MngCampoCadastro, MngProfissional, MngProfStatus } from '../../types'
import { ConvidarProfissionalModal } from './ConvidarProfissionalModal'
import { ConvitesProfissionais, conviteAberto } from './ConvitesProfissionais'
import { CadastrosEmAndamento } from './CadastrosEmAndamento'
import { CardsStatus, type CardStatusDef } from './CardsStatus'

/* Dois módulos sobre a mesma base de profissionais:
   - Profissionais: quem já foi habilitado, atendendo (ativos) ou fora de
     atendimento (inativos);
   - Processo seletivo: do convite à habilitação. A primeira aba, Ações
     pendentes, junta o que depende do Manager em qualquer etapa; as seguintes
     são as etapas, na ordem do fluxo, e os reprovados ficam no fim:
     1. Convidados: receberam o convite e ainda não criaram a conta;
     2. Em cadastro: criaram a conta e ainda não enviaram o cadastro;
     3. Em habilitação: análise do cadastro e ajustes;
     4. Validados: cadastro aprovado, sem demanda aberta para a entrevista;
     5. Em entrevista: cadastro aprovado, chamado para a entrevista;
     6. Aguardando empresa: aprovados sem empresa, que ainda vão enviá-la (a
        YNA confere a empresa e a conta antes de habilitar);
     Reprovados: saíram do processo, em qualquer etapa. */
type Modulo = 'profissionais' | 'processo'
type AbaProcesso = 'pendentes' | 'convidados' | 'em-cadastro' | 'habilitacao' | 'espera' | 'entrevista' | 'empresa' | 'reprovados'
type Aba = 'habilitados' | AbaProcesso
/** Abas de quem já enviou o cadastro (as demais vêm dos convites). */
type AbaProf = Exclude<Aba, 'em-cadastro' | 'convidados'>
/** `label`: nome curto, para as abas caberem em uma linha; `nome`: o completo,
   usado no tooltip da aba e no ícone da etapa em Ações pendentes. */
const ABAS_PROCESSO: { valor: AbaProcesso; label: string; nome: string; icon: string }[] = [
  { valor: 'pendentes', label: 'Pendentes', nome: 'Ações pendentes', icon: 'ph:bell-ringing-bold' },
  { valor: 'convidados', label: 'Convidados', nome: 'Convidados', icon: 'ph:envelope-simple-bold' },
  { valor: 'em-cadastro', label: 'Cadastro', nome: 'Em cadastro', icon: 'ph:note-pencil-bold' },
  { valor: 'habilitacao', label: 'Habilitação', nome: 'Em habilitação', icon: 'ph:clipboard-text-bold' },
  { valor: 'espera', label: 'Validados', nome: 'Validados', icon: 'ph:seal-check-bold' },
  { valor: 'entrevista', label: 'Entrevista', nome: 'Em entrevista', icon: 'ph:video-camera-bold' },
  { valor: 'empresa', label: 'Empresa', nome: 'Aguardando empresa', icon: 'ph:buildings-bold' },
  { valor: 'reprovados', label: 'Reprovados', nome: 'Reprovados', icon: 'ph:x-circle-bold' },
]
const ABA_INICIAL: AbaProcesso = 'pendentes'
const ABA_DO_STATUS: Record<MngProfStatus, Exclude<AbaProf, 'pendentes'>> = {
  ativo: 'habilitados', inativo: 'habilitados',
  'para-analise': 'habilitacao', 'em-analise': 'habilitacao', 'requer-ajuste': 'habilitacao', expirado: 'habilitacao', reprovado: 'reprovados',
  'em-espera': 'espera', entrevista: 'entrevista',
  aprovado: 'empresa', 'empresa-expirada': 'empresa', validacao: 'empresa', 'validacao-ajuste': 'empresa',
}
/** Módulo do profissional conforme o status: nome, rota e lista para onde voltar. */
export function moduloDoStatus(status: MngProfStatus): { label: string; base: string; lista: string } {
  const aba = ABA_DO_STATUS[status]
  return aba === 'habilitados'
    ? { label: 'Profissionais', base: '/mng/profissionais', lista: '/mng/profissionais' }
    : { label: 'Processo seletivo', base: '/mng/processo-seletivo', lista: `/mng/processo-seletivo?aba=${aba}` }
}
const estaNaAba = (p: MngProfissional, aba: Aba) => (aba === 'pendentes' ? !!p.acao : ABA_DO_STATUS[p.status] === aba)
const dataEntrevista = (p: MngProfissional) => `${p.entrevista?.data ?? ''}${p.entrevista?.hora ?? ''}`
/** Cartão em que o profissional conta: o grupo da ação, em Ações pendentes; nas
   demais abas, o status (o prazo expirado conta como "Em ajuste"). */
type ChaveCard = MngProfStatus | MngAcaoGrupo
const chaveCard = (p: MngProfissional, aba: Aba): ChaveCard => (aba === 'pendentes' && p.acao ? p.acao.grupo : p.status === 'expirado' ? 'requer-ajuste' : p.status)

/** Opções de filtro de um campo personalizado. Em "Itens e subitens", os
   subitens vêm recuados sob o item. Opção oculta ou retirada do tipo só
   aparece se alguém da lista a tiver marcado. */
function opcoesFiltro(c: MngCampoCadastro, usadas: Set<string>): { valor: string; label: string }[] {
  if (c.tipo === 'boolean') return ['Sim', 'Não'].map((o) => ({ valor: o, label: `${c.label}: ${o}` }))
  const base = c.tipo === 'hierarquia'
    ? (c.itens ?? []).filter((i) => !i.oculto || usadas.has(i.nome)).flatMap((i) => [
        { valor: i.nome, label: i.nome },
        ...i.subitens.map((x) => ({ valor: `${i.nome}${SEP_SUBITEM}${x}`, label: `\u00A0\u00A0\u00A0${x}` })),
      ])
    : (c.opcoes ?? []).map((o) => ({ valor: o, label: o }))
  const conhecidas = new Set(base.map((o) => o.valor))
  return [...base, ...[...usadas].filter((u) => !conhecidas.has(u) && !u.includes(SEP_SUBITEM)).sort().map((o) => ({ valor: o, label: o }))]
}

const CARDS: Record<AbaProf, CardStatusDef<ChaveCard>[]> = {
  pendentes: [
    { valor: 'analise', label: 'Analisar cadastro', titulo: 'Cadastros para analisar ou com análise em andamento', icon: 'ph:clipboard-text-bold', tom: 'primary' },
    { valor: 'ajustes', label: 'Conferir ajustes', titulo: 'O profissional reenviou os campos pedidos', icon: 'ph:arrow-u-up-left-bold', tom: 'warning' },
    { valor: 'entrevista', label: 'Entrevista', titulo: 'Entrevista para agendar, registrar ou decidir', icon: 'ph:video-camera-bold', tom: 'primary' },
    { valor: 'empresa', label: 'Empresa', titulo: 'Empresa para conferir ou prazo vencido', icon: 'ph:buildings-bold', tom: 'warning' },
  ],
  habilitados: [
    { valor: 'ativo', label: 'Ativos', titulo: 'Atendendo na plataforma', icon: 'ph:check-circle-bold', tom: 'success' },
    { valor: 'inativo', label: 'Inativos', titulo: 'Habilitados, fora de atendimento', icon: 'ph:pause-circle-bold', tom: 'neutral' },
  ],
  habilitacao: [
    { valor: 'para-analise', label: 'Para análise', titulo: 'Cadastro enviado, análise não iniciada', icon: 'ph:tray-bold', tom: 'primary' },
    { valor: 'em-analise', label: 'Em análise', icon: 'ph:hourglass-medium-bold', tom: 'warning' },
    { valor: 'requer-ajuste', label: 'Em ajuste', titulo: 'Aguardando ajuste do profissional (inclui prazo expirado)', icon: 'ph:arrow-u-up-left-bold', tom: 'warning' },
  ],
  // Uma situação só: sem cartões de filtro.
  entrevista: [],
  espera: [],
  reprovados: [],
  empresa: [
    { valor: 'aprovado', label: 'Sem empresa', titulo: 'Aprovados que ainda não enviaram a empresa', icon: 'ph:hourglass-medium-bold', tom: 'neutral' },
    { valor: 'validacao', label: 'Para conferir', titulo: 'Empresa enviada, aguardando a conferência da YNA', icon: 'ph:buildings-bold', tom: 'primary' },
    { valor: 'validacao-ajuste', label: 'Em ajuste', titulo: 'A YNA pediu ajustes na empresa', icon: 'ph:arrow-u-up-left-bold', tom: 'warning' },
    { valor: 'empresa-expirada', label: 'Prazo vencido', titulo: 'O prazo para enviar a empresa terminou', icon: 'ph:timer-bold', tom: 'danger' },
  ],
}


/* MNG-12 — Profissionais habilitados, ativos e inativos (§8.5). */
export function Mng12Profissionais() {
  // Links antigos das etapas (?aba=…) levam ao Processo seletivo.
  const [params] = useSearchParams()
  const aba = params.get('aba')
  if (ABAS_PROCESSO.some((a) => a.valor === aba)) return <Navigate to={`/mng/processo-seletivo?aba=${aba}`} replace />
  return <ListaProfissionais modulo="profissionais" />
}

/* MNG-12c — Processo seletivo: do convite à habilitação, por etapa (§8.5). */
export function Mng12ProcessoSeletivo() {
  return <ListaProfissionais modulo="processo" />
}

function ListaProfissionais({ modulo }: { modulo: Modulo }) {
  const processo = modulo === 'processo'
  const { gestor, isSuperAdmin, pode } = useMng()
  // Conduz entrevistas e não tem acesso ao processo: vê só os candidatos que vai entrevistar.
  const soEntrevistas = processo && !pode('processo.ver')
  const tipos = useService(() => mngProfissionalService.tipos(), [])
  const profs = useService(() => mngProfissionalService.list(), [])
  const convites = useService(() => mngConviteProfissionalService.list(), [])
  const config = useService(() => mngProfissionalService.config(), [])
  const [editarPrazo, setEditarPrazo] = useState(false)
  const [abertura, setAbertura] = useState(false)
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const aba: Aba = !processo ? 'habilitados' : soEntrevistas ? 'entrevista' : ABAS_PROCESSO.find((a) => a.valor === params.get('aba'))?.valor ?? ABA_INICIAL
  const [convidar, setConvidar] = useState(false)
  const [tipoSel, setTipoSel] = useState('psicologo')
  const [statusFiltro, setStatusFiltro] = useState<ChaveCard | 'todos'>('todos')
  const [nome, setNome] = useState('')
  const [uf, setUf] = useState('todos')
  // Campos personalizados do tipo marcados como filtro: id do campo → opção.
  const [camposSel, setCamposSel] = useState<Record<string, string>>({})
  const limparFiltros = () => { setNome(''); setUf('todos'); setCamposSel({}) }
  const setAba = (a: AbaProcesso) => { setParams(a === ABA_INICIAL ? {} : { aba: a }, { replace: true }); setStatusFiltro('todos'); limparFiltros() }

  // Aba escolhida sempre visível quando as abas rolam na horizontal.
  const abasRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const lista = abasRef.current
    const ativa = lista?.querySelector<HTMLElement>('[aria-selected="true"]')
    if (lista && ativa) lista.scrollLeft = ativa.offsetLeft - lista.offsetLeft - (lista.clientWidth - ativa.offsetWidth) / 2
  }, [aba, profs.status, convites.status])

  const all = (profs.status === 'success' ? profs.data : []).filter((p) => !soEntrevistas || p.entrevista?.entrevistadores?.includes(gestor.id))
  const todosConvites = convites.status === 'success' ? convites.data : []
  const abertos = todosConvites.filter(conviteAberto)
  const preenchendo = todosConvites.filter((c) => c.status === 'em-cadastro')
  const naAba = (a: Aba, tipo?: string) => (a === 'convidados' || a === 'em-cadastro'
    ? (a === 'convidados' ? abertos : preenchendo).filter((c) => !tipo || c.tipo === tipo).length
    : all.filter((p) => estaNaAba(p, a) && (!tipo || p.tipo === tipo)).length)
  const daAba = useMemo(() => all.filter((p) => p.tipo === tipoSel && estaNaAba(p, aba)), [profs, soEntrevistas, gestor.id, tipoSel, aba])

  const counts = useMemo(() => {
    const c: Partial<Record<ChaveCard, number>> = {}
    for (const p of daAba) { const k = chaveCard(p, aba); c[k] = (c[k] ?? 0) + 1 }
    return c
  }, [daAba, aba])
  const ufs = useMemo(() => [...new Set(daAba.map((p) => p.uf))].sort(), [daAba])
  const filtrosCampo = useMemo(() => (tipos.status === 'success' ? tipos.data.find((t) => t.id === tipoSel)?.campos ?? [] : [])
    .filter((c) => c.filtroManager)
    .map((c) => ({ id: c.id, label: c.label, opcoes: opcoesFiltro(c, new Set(daAba.flatMap((p) => p.respostas?.[c.id] ?? []))) })), [tipos, tipoSel, daAba])

  const lista = useMemo(() => daAba.filter((p) =>
    (statusFiltro === 'todos' || chaveCard(p, aba) === statusFiltro) &&
    (uf === 'todos' || p.uf === uf) &&
    Object.entries(camposSel).every(([id, v]) => p.respostas?.[id]?.includes(v)) &&
    (nome === '' || p.nome.toLowerCase().includes(nome.toLowerCase()) || p.conselho.toLowerCase().includes(nome.toLowerCase()))
  ).sort((a, b) => (
    // Ações pendentes: primeiro as atrasadas, depois quem está há mais tempo na etapa.
    aba === 'pendentes' ? Number(!!b.acao?.atrasada) - Number(!!a.acao?.atrasada) || (a.etapaDesde ?? '9').localeCompare(b.etapaDesde ?? '9')
    : aba === 'habilitacao' || aba === 'espera' ? (a.etapaDesde ?? '9').localeCompare(b.etapaDesde ?? '9')
    : aba === 'reprovados' ? (b.etapaDesde ?? '').localeCompare(a.etapaDesde ?? '')
    // Entrevista: primeiro quem ainda não tem data, depois pela data marcada.
    : aba === 'entrevista' ? dataEntrevista(a).localeCompare(dataEntrevista(b))
    : aba === 'empresa' ? (a.prazoEmpresa ?? '9').localeCompare(b.prazoEmpresa ?? '9') : 0)), [daAba, statusFiltro, uf, camposSel, nome, aba])
  const ativosFiltro = [nome !== '', uf !== 'todos', ...Object.keys(camposSel)].filter(Boolean).length

  return (
    <div className="min-h-full bg-yna-gradient-soft dark:[background-image:var(--yna-gradient-dark)]">
      <div className={`mx-auto ${PAGE_MAX_W} px-5 lg:px-8 pt-0 lg:pt-9 pb-10`}>
        <MngTopBar />
        <PageHeader
          title={processo ? 'Processo seletivo' : 'Profissionais'}
          subtitle={soEntrevistas ? 'Os candidatos que você vai entrevistar.' : processo ? 'Do convite à habilitação: as ações que dependem da YNA e cada etapa, na ordem do processo.' : 'Profissionais habilitados, ativos e inativos.'}
          className="mt-2 lg:mt-0"
          action={processo && pode('processo.editar') && <Button iconLeft="ph:paper-plane-tilt-bold" disabled={tipos.status !== 'success'} onClick={() => setConvidar(true)}><span className="hidden sm:inline">Convidar profissional</span></Button>}
        />

        {/* Abas por etapa, sempre em uma linha: em telas estreitas, rolam na horizontal */}
        {processo && !soEntrevistas && <div ref={abasRef} className="mb-5 flex gap-1 overflow-x-auto rounded-lg bg-surface-2 p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" role="tablist" aria-label="Etapas">
          {ABAS_PROCESSO.map((t) => {
            const n = naAba(t.valor)
            return (
              <button key={t.valor} role="tab" aria-selected={aba === t.valor} title={t.nome} aria-label={n > 0 ? `${t.nome}: ${n}` : t.nome} onClick={() => setAba(t.valor)}
                className={`flex shrink-0 flex-auto items-center justify-center gap-1.5 rounded-lg px-2 py-2.5 font-heading text-[13px] font-semibold transition-all ${aba === t.valor ? 'bg-surface text-ink shadow-xs' : 'text-ink-secondary hover:text-ink'}`}>
                <Icon icon={t.icon} width={15} aria-hidden className="shrink-0 lg:hidden min-[1400px]:block" />
                <span className="whitespace-nowrap">{t.label}</span>
                {n > 0 && <span className="rounded-pill bg-surface px-1.5 py-0.5 font-mono text-[10px] font-semibold text-ink-secondary">{n}</span>}
              </button>
            )
          })}
        </div>}

        {/* Tipo de profissional (no processo seletivo, vale para todas as abas) */}
        <div className="mb-5 flex flex-wrap items-center gap-2">
          {tipos.status === 'success' ? tipos.data.map((t) => {
            const ativo = tipoSel === t.id
            const n = naAba(aba, t.id)
            return (
              <button key={t.id} onClick={() => { setTipoSel(t.id); setStatusFiltro('todos'); limparFiltros() }} aria-pressed={ativo}
                className={`flex items-center gap-2 rounded-pill border-[1.5px] px-4 py-2 font-heading text-sm font-medium transition-colors ${ativo ? 'border-primary bg-primary-50 text-primary dark:text-primary-300' : 'border-border bg-surface text-ink-secondary hover:border-border-strong hover:text-ink'}`}>
                {t.nome}
                <span className={`rounded-pill px-1.5 text-[11px] font-semibold ${ativo ? 'bg-primary/15' : 'bg-surface-2 text-ink-muted'}`}>{n}</span>
                {t.status !== 'ativo' && <span className="text-[10px] font-normal text-ink-muted">{t.status === 'inativo' ? 'inativo' : 'roadmap'}</span>}
              </button>
            )
          }) : <Skeleton className="h-10 w-64 rounded-pill" />}
          {pode('tipos.ver') && <Button size="sm" variant="secondary" iconLeft="ph:gear-bold" onClick={() => navigate('/mng/tipos-profissional')}>{pode('tipos.editar') ? 'Gerenciar tipos' : 'Ver tipos'}</Button>}
        </div>

        {aba === 'convidados' ? (
          <ConvitesProfissionais convites={convites} tipoSel={tipoSel} />
        ) : aba === 'em-cadastro' ? (
          <CadastrosEmAndamento key={tipoSel} convites={convites} tipoSel={tipoSel} />
        ) : (<>
          {CARDS[aba].length > 0 && <CardsStatus cards={CARDS[aba]} contagem={counts} selecionado={statusFiltro} onSelecionar={setStatusFiltro} />}
          {tipos.status === 'success' && tipos.data.find((t) => t.id === tipoSel)?.status === 'inativo' && aba !== 'habilitados' && aba !== 'reprovados' && (
            <p className="mb-4 flex items-start gap-1.5 rounded-lg border border-warning/30 bg-warning-bg px-3.5 py-2.5 text-[12.5px] leading-snug text-warning-ink">
              <Icon icon="ph:pause-circle-bold" width={15} className="mt-px shrink-0" aria-hidden />
              Tipo inativado: os candidatos ficam suspensos na etapa em que estão, com os prazos pausados. Só as entrevistas já marcadas pedem uma ação.
            </p>
          )}
          {aba === 'pendentes' && (
            <p className="-mt-1 mb-4 flex items-start gap-1.5 text-[12.5px] leading-snug text-ink-secondary">
              <Icon icon="ph:info-bold" width={14} className="mt-0.5 shrink-0 text-ink-muted" aria-hidden />
              Cadastros de todas as etapas que dependem de uma ação da YNA. A lista começa pelos atrasados e segue por quem está há mais tempo na etapa.
            </p>
          )}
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
              {isSuperAdmin && <button type="button" onClick={() => setEditarPrazo(true)} className="font-medium text-primary hover:underline dark:text-primary-300">Alterar</button>}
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
              {isSuperAdmin && !config.data.plataformaAberta && <Button size="sm" variant="secondary" iconLeft="ph:megaphone-bold" onClick={() => setAbertura(true)}>Avisar abertura</Button>}
            </div>
          )}

          <div className="mb-4">
            <FiltrosBar ativos={ativosFiltro} onLimpar={limparFiltros} desktopClassName="flex-wrap">
              <div className="relative lg:min-w-[260px] lg:flex-1">
                <Icon icon="ph:magnifying-glass-bold" width={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted" aria-hidden />
                <input value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Buscar por nome ou conselho…"
                  className="w-full rounded border-[1.5px] border-border bg-surface py-2.5 pl-9 pr-4 text-sm text-ink outline-none focus:border-primary" />
              </div>
              <SelectFiltro value={uf} onChange={setUf} className="lg:w-44" rotulo="Estado do conselho">
                <option value="todos">Todos os estados</option>
                {ufs.map((u) => <option key={u} value={u}>{u}</option>)}
              </SelectFiltro>
              {/* Campos personalizados do tipo marcados como "Filtro na lista de profissionais" */}
              {filtrosCampo.map((c) => (
                <SelectFiltro key={c.id} value={camposSel[c.id] ?? ''} className="lg:w-52" rotulo={c.label}
                  onChange={(v) => setCamposSel(({ [c.id]: _, ...resto }) => (v ? { ...resto, [c.id]: v } : resto))}>
                  <option value="">{c.label}</option>
                  {c.opcoes.map((o) => <option key={o.valor} value={o.valor}>{o.label}</option>)}
                </SelectFiltro>
              ))}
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
                    <button key={p.id} onClick={() => navigate(`${moduloDoStatus(p.status).base}/${p.id}`, aba === 'pendentes' ? { state: { voltar: '/mng/processo-seletivo' } } : undefined)} className="group/linha flex items-center gap-3 rounded-lg border border-border bg-surface p-3 text-left transition-colors hover:bg-surface-hover">
                      {aba === 'pendentes' && <IconeEtapa status={p.status} />}
                      {p.fotoUrl
                        ? <img src={p.fotoUrl} alt="" className="h-10 w-10 shrink-0 rounded-full object-cover" />
                        : <Avatar initials={p.initials} size={40} palette={p.palette} />}
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-heading text-sm font-semibold text-ink">{p.nome}</p>
                        <p className="truncate text-[12.5px] text-ink-secondary">{p.tipoLabel} · {p.conselho} · {p.uf}</p>
                        {aba === 'pendentes' && p.acao && <p className={`text-[12.5px] font-medium sm:hidden ${p.acao.atrasada ? 'text-danger-ink' : 'text-ink'}`}>{p.acao.label}</p>}
                      </div>
                      <InfoEtapa p={p} aba={aba} plataformaAberta={config.status === 'success' && config.data.plataformaAberta} />
                      {/* Em Ações pendentes, no celular, a etapa e a ação já dizem a situação: o selo tiraria o espaço do nome. */}
                      <span className={aba === 'pendentes' ? 'hidden shrink-0 sm:inline-flex' : 'inline-flex shrink-0'}>{p.suspenso ? <Badge tone="warning">Suspenso</Badge> : <Badge tone={PROF_STATUS_TONE[p.status]}>{PROF_STATUS_LABEL[p.status]}</Badge>}</span>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="rounded-lg border border-border bg-surface px-4 py-10 text-center text-sm text-ink-secondary">
                  {daAba.length === 0 && aba === 'pendentes' ? 'Nenhuma ação pendente neste tipo.' : daAba.length === 0 ? `Nenhum profissional ${({ habilitados: 'habilitado', habilitacao: 'em habilitação', entrevista: 'em entrevista', espera: 'validado', empresa: 'aguardando empresa', reprovados: 'reprovado', pendentes: '' } as const)[aba]} neste tipo.` : 'Nenhum profissional para os filtros selecionados.'}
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

/** Etapa do candidato em Ações pendentes: o mesmo ícone da aba, com o nome num
   tooltip (mouse ou foco na linha). No toque não há tooltip: o nome aparece
   embaixo do ícone. */
function IconeEtapa({ status }: { status: MngProfStatus }) {
  const etapa = ABAS_PROCESSO.find((a) => a.valor === ABA_DO_STATUS[status])
  if (!etapa) return null
  return (
    <span className="group/etapa relative flex w-16 shrink-0 flex-col items-center gap-1 sm:w-9">
      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-50 text-primary transition-colors group-hover/linha:bg-surface dark:text-primary-300">
        <Icon icon={etapa.icon} width={18} aria-hidden />
      </span>
      <span className="text-center text-[10.5px] leading-tight text-ink-secondary sm:hidden" aria-hidden>{etapa.label}</span>
      <span className="sr-only">Etapa: {etapa.nome}.</span>
      <span aria-hidden className="pointer-events-none absolute bottom-full left-0 z-30 mb-2 hidden whitespace-nowrap rounded-lg bg-ink px-3 py-2 text-[12px] leading-snug text-surface shadow-lg sm:group-hover/etapa:block sm:group-focus-visible/linha:block">
        Etapa: {etapa.nome}
      </span>
    </span>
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
  if (aba === 'pendentes') {
    if (!p.acao) return null
    const dias = p.etapaDesde ? diasEntre(p.etapaDesde, MNG_TODAY) : undefined
    const sub = p.suspenso ? `Processo suspenso · ${fmtData(p.entrevista?.data)}`
      : p.status === 'empresa-expirada' ? `Prazo da empresa venceu em ${fmtData(p.prazoEmpresa)}`
      : p.acao.atrasada && p.status !== 'entrevista' ? 'Fora do prazo de análise'
      : p.status === 'entrevista' && p.entrevista?.data ? `Entrevista em ${fmtData(p.entrevista.data)}`
      : dias === undefined ? undefined : dias === 0 ? 'Na etapa desde hoje' : `Na etapa há ${dias} ${dias === 1 ? 'dia' : 'dias'}`
    return linha(p.acao.label, sub, p.acao.atrasada ? 'text-danger-ink' : 'text-ink')
  }
  if (p.suspenso) return linha('Processo suspenso', 'Tipo inativado, prazos pausados')
  if (aba === 'reprovados') return p.etapaDesde ? linha(`Reprovado em ${fmtData(p.etapaDesde)}`) : null
  if (aba === 'habilitacao') {
    const sla = slaAnalise(p)
    if (!sla) return null
    const dias = sla.dias === 0 ? 'Chegou hoje' : `Há ${sla.dias} ${sla.dias === 1 ? 'dia útil' : 'dias úteis'}`
    return linha(dias, sla.atrasado ? 'Fora do prazo de análise' : `Na etapa desde ${fmtData(p.etapaDesde)}`, sla.atrasado ? 'text-danger-ink' : 'text-ink-secondary')
  }
  if (aba === 'entrevista') {
    const e = p.entrevista
    const quando = e?.data ? `${fmtData(e.data)}${e.hora ? ` às ${e.hora}` : ''}` : undefined
    if (!quando) return linha('Entrevista a agendar', undefined, 'text-warning-ink')
    return e!.status === 'realizada' ? linha('Entrevista realizada', `${quando} · aguardando a decisão`, 'text-success-ink')
      : e!.status === 'nao-compareceu' ? linha('Não compareceu', `${quando} · remarcar`, 'text-danger-ink')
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
