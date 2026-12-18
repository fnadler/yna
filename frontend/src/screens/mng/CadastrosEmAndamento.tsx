import { useMemo, useState } from 'react'
import { Icon } from '@iconify/react'
import { FiltrosBar } from '../../components/FiltrosBar'
import { Skeleton } from '../../components/Skeleton'
import { ErrorState } from '../../components/ErrorState'
import { fmtData } from '../../data/ajustesCadastro'
import { ETAPAS_CADASTRO } from '../pro/ProCad01Wizard'
import { ITENS_ADIAVEIS } from '../pro/validacaoCadastro'
import type { MngConviteProfissional } from '../../types'
import type { ServiceState } from '../../hooks/useService'

const norm = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()

/* Aba Em cadastro — criaram a conta e ainda não enviaram o cadastro. Mostra só
   o contato, em que etapa pararam e o que falta: os demais dados preenchidos ficam com o
   profissional até o envio. */
export function CadastrosEmAndamento({ convites, tipoSel }: {
  convites: ServiceState<MngConviteProfissional[]> & { reload: () => void }
  tipoSel: string
}) {
  const [busca, setBusca] = useState('')

  const todos = useMemo(() => (convites.status === 'success' ? convites.data : [])
    .filter((c) => c.status === 'em-cadastro' && c.tipo === tipoSel)
    .sort((a, b) => (a.ultimoAcessoEm ?? '').localeCompare(b.ultimoAcessoEm ?? '')), [convites, tipoSel])
  const q = norm(busca.trim())
  const lista = todos.filter((c) => !q || norm(c.nome).includes(q) || norm(c.email).includes(q))

  return (
    <>
      <p className="mb-4 flex items-start gap-1.5 text-[12.5px] leading-snug text-ink-secondary">
        <Icon icon="ph:info-bold" width={14} className="mt-0.5 shrink-0 text-ink-muted" aria-hidden />
        Profissionais que começaram o cadastro e ainda não enviaram. Além do contato, os dados preenchidos só aparecem aqui depois do envio. A lista começa por quem está há mais tempo sem acessar.
      </p>
      <div className="mb-4">
        <FiltrosBar ativos={q ? 1 : 0} onLimpar={() => setBusca('')}>
          <div className="relative lg:flex-1">
            <Icon icon="ph:magnifying-glass-bold" width={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted" aria-hidden />
            <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar por nome ou e-mail…"
              className="w-full rounded border-[1.5px] border-border bg-surface py-2.5 pl-9 pr-4 text-sm text-ink outline-none focus:border-primary" />
          </div>
        </FiltrosBar>
      </div>

      {convites.status === 'loading' && <div className="flex flex-col gap-2">{[0, 1].map((i) => <Skeleton key={i} className="h-32 w-full rounded-lg" />)}</div>}
      {convites.status === 'error' && <ErrorState message={convites.message} onRetry={convites.reload} />}
      {convites.status === 'success' && (
        <>
          <p className="mb-2 px-1 text-[12.5px] text-ink-secondary">{lista.length} profissional(is)</p>
          {lista.length > 0 ? (
            <ul className="flex flex-col gap-2">
              {lista.map((c) => <Andamento key={c.id} c={c} />)}
            </ul>
          ) : (
            <div className="rounded-lg border border-border bg-surface px-4 py-10 text-center text-sm text-ink-secondary">
              {todos.length === 0 ? 'Nenhum profissional preenchendo o cadastro neste tipo.' : 'Nenhum profissional para a busca.'}
            </div>
          )}
        </>
      )}
    </>
  )
}

function Andamento({ c }: { c: MngConviteProfissional }) {
  const etapa = c.etapaCadastro ?? 0
  const total = ETAPAS_CADASTRO.length
  const adiados = (c.itensAdiados ?? []).map((id) => ITENS_ADIAVEIS[id]?.rotulo).filter(Boolean)
  return (
    <li className="rounded-lg border border-border bg-surface p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate font-heading text-sm font-semibold text-ink">{c.nome}</p>
          <p className="flex flex-wrap items-center gap-x-1.5 text-[12.5px] text-ink-secondary">
            <span className="min-w-0 truncate">{c.tipoLabel} · {c.email}</span>
            {c.telefone && (
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <span aria-hidden className="hidden sm:inline">·</span>
                <a href={`https://wa.me/55${c.telefone.replace(/\D/g, '')}`} target="_blank" rel="noreferrer" aria-label={`Abrir conversa no WhatsApp com ${c.nome}: ${c.telefone}`}
                  className="inline-flex items-center gap-1 font-medium text-primary no-underline hover:underline dark:text-primary-300">
                  <Icon icon="ph:whatsapp-logo-bold" width={14} aria-hidden /> {c.telefone}
                </a>
              </span>
            )}
          </p>
          <p className="text-[11.5px] text-ink-muted">Conta criada em {fmtData(c.contaCriadaEm)} · último acesso em {fmtData(c.ultimoAcessoEm)}</p>
        </div>
      </div>
      <dl className="mt-3 grid gap-x-6 gap-y-3 border-t border-border pt-3 text-[13px] md:grid-cols-3">
        <div>
          <dt className="text-[12px] text-ink-muted">Parou na etapa</dt>
          <dd className="mt-0.5 font-medium text-ink">{etapa + 1} de {total}: {ETAPAS_CADASTRO[etapa]}</dd>
          <dd className="mt-2 h-1.5 overflow-hidden rounded-pill bg-surface-2" aria-hidden><div className="h-full rounded-pill bg-primary" style={{ width: `${(etapa / total) * 100}%` }} /></dd>
        </div>
        <div>
          <dt className="text-[12px] text-ink-muted">Deixou para enviar depois</dt>
          <dd className={`mt-0.5 leading-snug ${adiados.length ? 'text-warning-ink' : 'text-ink-secondary'}`}>{adiados.length ? adiados.join(', ') : 'Nada pendente até aqui'}</dd>
        </div>
        <div>
          <dt className="text-[12px] text-ink-muted">Etapas que faltam</dt>
          <dd className="mt-0.5 leading-snug text-ink-secondary">{ETAPAS_CADASTRO.slice(etapa).join(', ')}</dd>
        </div>
      </dl>
    </li>
  )
}
