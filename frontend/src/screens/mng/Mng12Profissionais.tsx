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
import { mngConviteProfissionalService, mngProfissionalService } from '../../services/mng'
import { PROF_STATUS_LABEL, PROF_STATUS_TONE } from '../../data/mngMock'
import type { MngProfStatus } from '../../types'
import { ConvidarProfissionalModal } from './ConvidarProfissionalModal'
import { ConvitesProfissionais, conviteAberto } from './ConvitesProfissionais'
import { CardsStatus, type CardStatusDef } from './CardsStatus'

/* Etapas do profissional, uma por aba:
   - Habilitados: atendendo (ativos) ou fora de atendimento (inativos);
   - Em habilitação: análise do cadastro, ajustes, entrevista ou reprovados;
   - Aguardando empresa: aprovados sem empresa, que ainda vão enviá-la (a
     YNA confere a empresa e a conta antes de habilitar);
   - Convidados: receberam o convite e ainda não enviaram o cadastro. */
type Aba = 'habilitados' | 'habilitacao' | 'empresa' | 'convidados'
const ABAS: { valor: Aba; label: string; icon: string }[] = [
  { valor: 'habilitados', label: 'Habilitados', icon: 'ph:user-check-bold' },
  { valor: 'habilitacao', label: 'Em habilitação', icon: 'ph:clipboard-text-bold' },
  { valor: 'empresa', label: 'Aguardando empresa', icon: 'ph:buildings-bold' },
  { valor: 'convidados', label: 'Convidados', icon: 'ph:envelope-simple-bold' },
]
export const ABA_DO_STATUS: Record<MngProfStatus, Exclude<Aba, 'convidados'>> = {
  ativo: 'habilitados', inativo: 'habilitados',
  'para-analise': 'habilitacao', 'em-analise': 'habilitacao', 'requer-ajuste': 'habilitacao', expirado: 'habilitacao', entrevista: 'habilitacao', reprovado: 'habilitacao',
  aprovado: 'empresa', validacao: 'empresa', 'validacao-ajuste': 'empresa',
}
/** Chave de filtro do status (o prazo expirado conta como "Em ajuste"). */
const chaveStatus = (s: MngProfStatus): MngProfStatus => (s === 'expirado' ? 'requer-ajuste' : s)

const CARDS: Record<Exclude<Aba, 'convidados'>, CardStatusDef<MngProfStatus>[]> = {
  habilitados: [
    { valor: 'ativo', label: 'Ativos', titulo: 'Atendendo na plataforma', icon: 'ph:check-circle-bold', tom: 'success' },
    { valor: 'inativo', label: 'Inativos', titulo: 'Habilitados, fora de atendimento', icon: 'ph:pause-circle-bold', tom: 'neutral' },
  ],
  habilitacao: [
    { valor: 'para-analise', label: 'Para análise', titulo: 'Cadastro enviado, análise não iniciada', icon: 'ph:tray-bold', tom: 'primary' },
    { valor: 'em-analise', label: 'Em análise', icon: 'ph:hourglass-medium-bold', tom: 'warning' },
    { valor: 'requer-ajuste', label: 'Em ajuste', titulo: 'Aguardando ajuste do profissional (inclui prazo expirado)', icon: 'ph:arrow-u-up-left-bold', tom: 'warning' },
    { valor: 'entrevista', label: 'Em entrevista', titulo: 'Cadastro aprovado, na etapa de entrevista', icon: 'ph:video-camera-bold', tom: 'primary' },
    { valor: 'reprovado', label: 'Reprovados', icon: 'ph:x-circle-bold', tom: 'danger' },
  ],
  empresa: [
    { valor: 'aprovado', label: 'Sem empresa', titulo: 'Aprovados que ainda não enviaram a empresa', icon: 'ph:hourglass-medium-bold', tom: 'neutral' },
    { valor: 'validacao', label: 'Para conferir', titulo: 'Empresa enviada, aguardando a conferência da YNA', icon: 'ph:buildings-bold', tom: 'primary' },
    { valor: 'validacao-ajuste', label: 'Em ajuste', titulo: 'A YNA pediu ajustes na empresa', icon: 'ph:arrow-u-up-left-bold', tom: 'warning' },
  ],
}


/* MNG-12 — Profissionais por etapa (§8.5). */
export function Mng12Profissionais() {
  const tipos = useService(() => mngProfissionalService.tipos(), [])
  const profs = useService(() => mngProfissionalService.list(), [])
  const convites = useService(() => mngConviteProfissionalService.list(), [])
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
  const abertos = (convites.status === 'success' ? convites.data : []).filter(conviteAberto)
  const naAba = (a: Aba, tipo?: string) => (a === 'convidados'
    ? abertos.filter((c) => !tipo || c.tipo === tipo).length
    : all.filter((p) => ABA_DO_STATUS[p.status] === a && (!tipo || p.tipo === tipo)).length)
  const daAba = useMemo(() => all.filter((p) => p.tipo === tipoSel && aba !== 'convidados' && ABA_DO_STATUS[p.status] === aba), [all, tipoSel, aba])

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
  ), [daAba, statusFiltro, uf, linha, nome, comLinha])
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
        <div className="mb-5 grid grid-cols-2 gap-1 rounded-lg bg-surface-2 p-1 sm:flex" role="tablist" aria-label="Etapas">
          {ABAS.map((t) => {
            const n = naAba(t.valor)
            return (
              <button key={t.valor} role="tab" aria-selected={aba === t.valor} onClick={() => setAba(t.valor)}
                className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2.5 font-heading text-sm font-semibold transition-all ${aba === t.valor ? 'bg-surface text-ink shadow-xs' : 'text-ink-secondary hover:text-ink'}`}>
                <Icon icon={t.icon} width={15} aria-hidden className="shrink-0" />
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
        ) : (<>
          <CardsStatus cards={CARDS[aba]} contagem={counts} selecionado={statusFiltro} onSelecionar={setStatusFiltro} />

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
                      <Badge tone={PROF_STATUS_TONE[p.status]}>{PROF_STATUS_LABEL[p.status]}</Badge>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="rounded-lg border border-border bg-surface px-4 py-10 text-center text-sm text-ink-secondary">
                  {daAba.length === 0 ? `Nenhum profissional ${({ habilitados: 'habilitado', habilitacao: 'em habilitação', empresa: 'aguardando empresa' } as const)[aba]} neste tipo.` : 'Nenhum profissional para os filtros selecionados.'}
                </div>
              )}
            </>
          )}
        </>)}
      </div>

      <ConvidarProfissionalModal
        open={convidar} tipos={tipos.status === 'success' ? tipos.data : []}
        onClose={() => setConvidar(false)}
        onEnviado={() => { convites.reload(); setAba('convidados') }}
      />
    </div>
  )
}
