import { useMemo, useState } from 'react'
import { Icon } from '@iconify/react'
import { Badge } from '../../components/Badge'
import { Button } from '../../components/Button'
import { FiltrosBar } from '../../components/FiltrosBar'
import { Skeleton } from '../../components/Skeleton'
import { ErrorState } from '../../components/ErrorState'
import { Toast } from '../../components/Toast'
import { mngConviteProfissionalService } from '../../services/mng'
import { ETAPAS_CADASTRO } from '../pro/ProCad01Wizard'
import type { MngConviteProfissional, MngConviteStatus } from '../../types'
import type { ServiceState } from '../../hooks/useService'
import { CardsStatus, type CardStatusDef } from './CardsStatus'
import { SelectFiltro } from '../../components/SelectFiltro'

/** Status visíveis na aba Convidados: quem ainda não enviou o cadastro. Quem
   enviou ("cadastrado") passa para a aba Em habilitação. */
export type ConviteAberto = Exclude<MngConviteStatus, 'cadastrado'>
export const CONVITE_STATUS_LABEL: Record<MngConviteStatus, string> = {
  pendente: 'Não iniciou', 'em-cadastro': 'Preenchendo', cadastrado: 'Cadastro enviado', expirado: 'Convite expirado', cancelado: 'Cancelado',
}
const STATUS_TONE: Record<MngConviteStatus, 'warning' | 'success' | 'danger' | 'neutral' | 'primary'> = {
  pendente: 'warning', 'em-cadastro': 'primary', cadastrado: 'success', expirado: 'danger', cancelado: 'neutral',
}
const CARDS: CardStatusDef<ConviteAberto>[] = [
  { valor: 'pendente', label: 'Não iniciaram', titulo: 'Receberam o convite e ainda não criaram a conta', icon: 'ph:envelope-simple-bold', tom: 'warning' },
  { valor: 'em-cadastro', label: 'Preenchendo', titulo: 'Criaram a conta e não enviaram o cadastro', icon: 'ph:note-pencil-bold', tom: 'primary' },
  { valor: 'expirado', label: 'Expirados', titulo: 'O convite venceu sem a conta ser criada', icon: 'ph:clock-countdown-bold', tom: 'danger' },
  { valor: 'cancelado', label: 'Cancelados', icon: 'ph:prohibit-bold', tom: 'neutral' },
]

const norm = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
const fmtData = (iso?: string) => { if (!iso) return '—'; const [y, m, d] = iso.split('-'); return `${d}/${m}/${y}` }
/** Só os convites de quem ainda não enviou o cadastro. */
export const conviteAberto = (c: MngConviteProfissional): c is MngConviteProfissional & { status: ConviteAberto } => c.status !== 'cadastrado'

/* Aba Convidados — quem foi convidado e ainda não enviou o cadastro: não
   iniciou (sem conta), está preenchendo (com a etapa), convite expirado ou
   cancelado. Pendentes e expirados podem ser reenviados; pendentes,
   cancelados; quem está preenchendo recebe um lembrete. */
export function ConvitesProfissionais({ convites, tipoSel }: {
  convites: ServiceState<MngConviteProfissional[]> & { reload: () => void }
  /** Tipo selecionado nos chips acima das abas. */
  tipoSel: string
}) {
  const [statusF, setStatusF] = useState<'todos' | ConviteAberto>('todos')
  const [busca, setBusca] = useState('')
  const [convidante, setConvidante] = useState('todos')
  const [acao, setAcao] = useState<string | null>(null) // id do convite em ação
  const [toast, setToast] = useState<string | null>(null)

  const todos = useMemo(() => (convites.status === 'success' ? convites.data : []).filter(conviteAberto).filter((c) => c.tipo === tipoSel), [convites, tipoSel])
  const counts = useMemo(() => {
    const c: Partial<Record<ConviteAberto, number>> = {}
    for (const x of todos) c[x.status] = (c[x.status] ?? 0) + 1
    return c
  }, [todos])
  const convidantes = useMemo(() => [...new Set(todos.map((c) => c.convidadoPor))].sort(), [todos])
  const lista = useMemo(() => todos.filter((c) =>
    (statusF === 'todos' || c.status === statusF) &&
    (convidante === 'todos' || c.convidadoPor === convidante) &&
    (!busca.trim() || norm(c.nome).includes(norm(busca.trim())) || norm(c.email).includes(norm(busca.trim())))
  ), [todos, statusF, convidante, busca])
  const ativosFiltro = [busca.trim() !== '', convidante !== 'todos'].filter(Boolean).length

  const executar = async (c: MngConviteProfissional, tipo: 'reenviar' | 'cancelar' | 'lembrar') => {
    setAcao(c.id)
    const r = tipo === 'reenviar' ? await mngConviteProfissionalService.reenviar(c.id)
      : tipo === 'lembrar' ? await mngConviteProfissionalService.lembrar(c.id)
      : await mngConviteProfissionalService.cancelar(c.id)
    setAcao(null)
    if (r.ok) {
      setToast(tipo === 'reenviar' ? `Convite reenviado para ${c.email}.` : tipo === 'lembrar' ? `Lembrete enviado para ${c.email}.` : `Convite de ${c.nome} cancelado.`)
      convites.reload()
    }
  }

  return (
    <>
      <CardsStatus cards={CARDS} contagem={counts} selecionado={statusF} onSelecionar={setStatusF} />

      <div className="mb-4">
        <FiltrosBar ativos={ativosFiltro} onLimpar={() => { setBusca(''); setConvidante('todos') }}>
          <div className="relative lg:flex-1">
            <Icon icon="ph:magnifying-glass-bold" width={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted" aria-hidden />
            <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar por nome ou e-mail…"
              className="w-full rounded border-[1.5px] border-border bg-surface py-2.5 pl-9 pr-4 text-sm text-ink outline-none focus:border-primary" />
          </div>
          <SelectFiltro value={convidante} onChange={setConvidante} className="lg:w-52" rotulo="Convidado por">
            <option value="todos">Convidados por todos</option>
            {convidantes.map((n) => <option key={n} value={n}>Por {n}</option>)}
          </SelectFiltro>
        </FiltrosBar>
      </div>

      {convites.status === 'loading' && <div className="flex flex-col gap-2">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-16 w-full rounded-lg" />)}</div>}
      {convites.status === 'error' && <ErrorState message={convites.message} onRetry={convites.reload} />}
      {convites.status === 'success' && (
        <>
          <div className="mb-2 flex items-center justify-between px-1">
            <span className="text-[12.5px] text-ink-secondary">{lista.length} convidado(s)</span>
            {statusF !== 'todos' && <button onClick={() => setStatusF('todos')} className="text-[12.5px] font-medium text-primary hover:underline dark:text-primary-300">Limpar filtro de status</button>}
          </div>
          {lista.length > 0 ? (
            <div className="flex flex-col gap-2">
              {lista.map((c) => {
                const ocupado = acao === c.id
                const etapa = c.etapaCadastro ?? 0
                return (
                  <div key={c.id} className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-3 lg:flex-row lg:items-center">
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface-2 text-ink-secondary">
                        <Icon icon={c.status === 'em-cadastro' ? 'ph:note-pencil-bold' : 'ph:envelope-simple-bold'} width={18} aria-hidden />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-heading text-sm font-semibold text-ink">{c.nome}</p>
                        <p className="truncate text-[12.5px] text-ink-secondary">{c.tipoLabel} · {c.email}</p>
                        <p className="truncate text-[11.5px] text-ink-muted">
                          {c.status === 'em-cadastro'
                            ? `Conta criada em ${fmtData(c.contaCriadaEm)} · último acesso ${fmtData(c.ultimoAcessoEm)}${c.lembreteEm ? ` · lembrete em ${fmtData(c.lembreteEm)}` : ''}`
                            : c.status === 'pendente'
                              ? `Enviado em ${fmtData(c.enviadoEm)} · expira em ${fmtData(c.expiraEm)} · por ${c.convidadoPor}`
                              : c.status === 'expirado'
                                ? `Expirou em ${fmtData(c.expiraEm)} · enviado por ${c.convidadoPor}`
                                : `Enviado em ${fmtData(c.enviadoEm)} · por ${c.convidadoPor}`}
                        </p>
                      </div>
                      {/* Quem está preenchendo: em que etapa parou. */}
                      {c.status === 'em-cadastro' && (
                        <div className="hidden w-44 shrink-0 sm:block" title={`Etapa ${etapa + 1} de ${ETAPAS_CADASTRO.length}: ${ETAPAS_CADASTRO[etapa]}`}>
                          <p className="mb-1 flex justify-between text-[11.5px]"><span className="truncate text-ink-secondary">{ETAPAS_CADASTRO[etapa]}</span><span className="shrink-0 font-mono text-ink-muted">{etapa + 1}/{ETAPAS_CADASTRO.length}</span></p>
                          <div className="h-1.5 overflow-hidden rounded-pill bg-surface-2"><div className="h-full rounded-pill bg-primary" style={{ width: `${((etapa + 1) / ETAPAS_CADASTRO.length) * 100}%` }} /></div>
                        </div>
                      )}
                      <Badge tone={STATUS_TONE[c.status]}>{CONVITE_STATUS_LABEL[c.status]}</Badge>
                    </div>
                    <div className="flex shrink-0 justify-end gap-2">
                      {c.status === 'pendente' && (
                        <Button size="sm" variant="ghost" disabled={ocupado} onClick={() => executar(c, 'cancelar')}>Cancelar</Button>
                      )}
                      {(c.status === 'pendente' || c.status === 'expirado' || c.status === 'cancelado') && (
                        <Button size="sm" variant="secondary" iconLeft="ph:paper-plane-tilt-bold" disabled={ocupado} onClick={() => executar(c, 'reenviar')}>{ocupado ? 'Enviando…' : 'Reenviar'}</Button>
                      )}
                      {c.status === 'em-cadastro' && (
                        <Button size="sm" variant="secondary" iconLeft="ph:bell-ringing-bold" disabled={ocupado || c.lembreteEm === c.ultimoAcessoEm} onClick={() => executar(c, 'lembrar')}>{ocupado ? 'Enviando…' : 'Enviar lembrete'}</Button>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          ) : (
            <div className="rounded-lg border border-border bg-surface px-4 py-10 text-center text-sm text-ink-secondary">
              {todos.length === 0 ? 'Nenhum convidado com cadastro em aberto.' : 'Nenhum convidado para os filtros selecionados.'}
            </div>
          )}
        </>
      )}
      <Toast message={toast} onClose={() => setToast(null)} />
    </>
  )
}
