import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Icon } from '@iconify/react'
import { Badge } from '../../components/Badge'
import { Button } from '../../components/Button'
import { FiltrosBar } from '../../components/FiltrosBar'
import { Skeleton } from '../../components/Skeleton'
import { ErrorState } from '../../components/ErrorState'
import { Toast } from '../../components/Toast'
import { mngConviteProfissionalService } from '../../services/mng'
import type { MngConviteProfissional, MngConviteStatus } from '../../types'
import type { ServiceState } from '../../hooks/useService'

type CardTone = 'warning' | 'success' | 'danger' | 'neutral'
export const CONVITE_STATUS_LABEL: Record<MngConviteStatus, string> = {
  pendente: 'Aguardando cadastro', cadastrado: 'Cadastro criado', expirado: 'Expirado', cancelado: 'Cancelado',
}
const STATUS_TONE: Record<MngConviteStatus, 'warning' | 'success' | 'danger' | 'neutral'> = {
  pendente: 'warning', cadastrado: 'success', expirado: 'danger', cancelado: 'neutral',
}
const CARDS: { status: MngConviteStatus; label: string; icon: string; tone: CardTone }[] = [
  { status: 'pendente', label: 'Aguardando cadastro', icon: 'ph:hourglass-medium-bold', tone: 'warning' },
  { status: 'cadastrado', label: 'Cadastro criado', icon: 'ph:user-check-bold', tone: 'success' },
  { status: 'expirado', label: 'Expirados', icon: 'ph:clock-countdown-bold', tone: 'danger' },
  { status: 'cancelado', label: 'Cancelados', icon: 'ph:prohibit-bold', tone: 'neutral' },
]
const CARD_ICON: Record<CardTone, string> = {
  warning: 'bg-warning-bg text-warning-ink', success: 'bg-success-bg text-success-ink',
  danger: 'bg-danger-bg text-danger-ink', neutral: 'bg-surface-2 text-ink-secondary',
}
const CARD_ACTIVE: Record<CardTone, string> = {
  warning: 'border-warning bg-warning-bg', success: 'border-success bg-success-bg',
  danger: 'border-danger bg-danger-bg', neutral: 'border-border-strong bg-surface-2',
}

const norm = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
const fmtData = (iso?: string) => { if (!iso) return '—'; const [y, m, d] = iso.split('-'); return `${d}/${m}/${y}` }
const selectCls = 'rounded border-[1.5px] border-border bg-surface px-3 py-2.5 text-sm text-ink outline-none focus:border-primary'

/* Lista de profissionais convidados — controle de quem recebeu o convite e
   de quem já criou o cadastro. Pendentes e expirados podem ser reenviados;
   pendentes podem ser cancelados. Cadastro criado leva ao profissional. */
export function ConvitesProfissionais({ convites, tipos }: {
  convites: ServiceState<MngConviteProfissional[]> & { reload: () => void }
  tipos: { id: string; nome: string }[]
}) {
  const navigate = useNavigate()
  const [statusF, setStatusF] = useState<'todos' | MngConviteStatus>('todos')
  const [busca, setBusca] = useState('')
  const [tipoF, setTipoF] = useState('todos')
  const [acao, setAcao] = useState<string | null>(null) // id do convite em ação
  const [toast, setToast] = useState<string | null>(null)

  const todos = convites.status === 'success' ? convites.data : []
  const counts = useMemo(() => {
    const c: Record<MngConviteStatus, number> = { pendente: 0, cadastrado: 0, expirado: 0, cancelado: 0 }
    for (const x of todos) c[x.status]++
    return c
  }, [todos])
  const lista = useMemo(() => todos.filter((c) =>
    (statusF === 'todos' || c.status === statusF) &&
    (tipoF === 'todos' || c.tipo === tipoF) &&
    (!busca.trim() || norm(c.nome).includes(norm(busca.trim())) || norm(c.email).includes(norm(busca.trim())))
  ), [todos, statusF, tipoF, busca])
  const ativosFiltro = [busca.trim() !== '', tipoF !== 'todos'].filter(Boolean).length

  const executar = async (c: MngConviteProfissional, tipo: 'reenviar' | 'cancelar') => {
    setAcao(c.id)
    const r = tipo === 'reenviar' ? await mngConviteProfissionalService.reenviar(c.id) : await mngConviteProfissionalService.cancelar(c.id)
    setAcao(null)
    if (r.ok) {
      setToast(tipo === 'reenviar' ? `Convite reenviado para ${c.email}.` : `Convite de ${c.nome} cancelado.`)
      convites.reload()
    }
  }

  return (
    <>
      <div className="mb-4 grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        {CARDS.map((c) => {
          const sel = statusF === c.status
          return (
            <button key={c.status} onClick={() => setStatusF((cur) => (cur === c.status ? 'todos' : c.status))} aria-pressed={sel}
              className={`flex items-center gap-3 rounded-lg border p-4 text-left transition-colors ${sel ? CARD_ACTIVE[c.tone] : 'border-border bg-surface hover:bg-surface-hover'}`}>
              <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${CARD_ICON[c.tone]}`}><Icon icon={c.icon} width={20} aria-hidden /></div>
              <div className="min-w-0">
                <p className="font-heading text-2xl font-bold leading-none text-ink">{counts[c.status]}</p>
                <p className="mt-1 text-[12px] leading-tight text-ink-secondary">{c.label}</p>
              </div>
            </button>
          )
        })}
      </div>

      <div className="mb-4">
        <FiltrosBar ativos={ativosFiltro} onLimpar={() => { setBusca(''); setTipoF('todos') }}>
          <div className="relative lg:flex-1">
            <Icon icon="ph:magnifying-glass-bold" width={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted" aria-hidden />
            <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar por nome ou e-mail…"
              className="w-full rounded border-[1.5px] border-border bg-surface py-2.5 pl-9 pr-4 text-sm text-ink outline-none focus:border-primary" />
          </div>
          <select value={tipoF} onChange={(e) => setTipoF(e.target.value)} className={`${selectCls} lg:w-52`}>
            <option value="todos">Todos os tipos</option>
            {tipos.map((t) => <option key={t.id} value={t.id}>{t.nome}</option>)}
          </select>
        </FiltrosBar>
      </div>

      {convites.status === 'loading' && <div className="flex flex-col gap-2">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-16 w-full rounded-lg" />)}</div>}
      {convites.status === 'error' && <ErrorState message={convites.message} onRetry={convites.reload} />}
      {convites.status === 'success' && (
        <>
          <div className="mb-2 flex items-center justify-between px-1">
            <span className="text-[12.5px] text-ink-secondary">{lista.length} convite(s)</span>
            {statusF !== 'todos' && <button onClick={() => setStatusF('todos')} className="text-[12.5px] font-medium text-primary hover:underline dark:text-primary-300">Limpar filtro de status</button>}
          </div>
          {lista.length > 0 ? (
            <div className="flex flex-col gap-2">
              {lista.map((c) => {
                const ocupado = acao === c.id
                return (
                  <div key={c.id} className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-3 lg:flex-row lg:items-center">
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface-2 text-ink-secondary"><Icon icon="ph:envelope-simple-bold" width={18} aria-hidden /></div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-heading text-sm font-semibold text-ink">{c.nome}</p>
                        <p className="truncate text-[12.5px] text-ink-secondary">{c.tipoLabel} · {c.email}</p>
                        <p className="truncate text-[11.5px] text-ink-muted">
                          {c.status === 'cadastrado'
                            ? `Cadastro criado em ${fmtData(c.cadastradoEm)} · convidado por ${c.convidadoPor}`
                            : c.status === 'pendente'
                              ? `Enviado em ${fmtData(c.enviadoEm)} · expira em ${fmtData(c.expiraEm)} · por ${c.convidadoPor}`
                              : c.status === 'expirado'
                                ? `Expirou em ${fmtData(c.expiraEm)} · enviado por ${c.convidadoPor}`
                                : `Enviado em ${fmtData(c.enviadoEm)} · por ${c.convidadoPor}`}
                        </p>
                      </div>
                      <Badge tone={STATUS_TONE[c.status]}>{CONVITE_STATUS_LABEL[c.status]}</Badge>
                    </div>
                    <div className="flex shrink-0 justify-end gap-2">
                      {c.status === 'cadastrado' && c.profissionalId && (
                        <Button size="sm" variant="secondary" iconLeft="ph:user-bold" onClick={() => navigate(`/mng/profissionais/${c.profissionalId}`)}>Ver cadastro</Button>
                      )}
                      {c.status === 'pendente' && (
                        <Button size="sm" variant="ghost" disabled={ocupado} onClick={() => executar(c, 'cancelar')}>Cancelar</Button>
                      )}
                      {(c.status === 'pendente' || c.status === 'expirado' || c.status === 'cancelado') && (
                        <Button size="sm" variant="secondary" iconLeft="ph:paper-plane-tilt-bold" disabled={ocupado} onClick={() => executar(c, 'reenviar')}>{ocupado ? 'Enviando…' : 'Reenviar'}</Button>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          ) : (
            <div className="rounded-lg border border-border bg-surface px-4 py-10 text-center text-sm text-ink-secondary">
              {todos.length === 0 ? 'Nenhum convite enviado ainda.' : 'Nenhum convite para os filtros selecionados.'}
            </div>
          )}
        </>
      )}
      <Toast message={toast} onClose={() => setToast(null)} />
    </>
  )
}
