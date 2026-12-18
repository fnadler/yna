import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Icon } from '@iconify/react'
import { MngTopBar } from '../../components/MngTopBar'
import { PageHeader } from '../../components/PageHeader'
import { Badge } from '../../components/Badge'
import { Button } from '../../components/Button'
import { Skeleton } from '../../components/Skeleton'
import { ErrorState } from '../../components/ErrorState'
import { Toast } from '../../components/Toast'
import { PAGE_MAX_W } from '../../lib/layout'
import { useService } from '../../hooks/useService'
import { useMng } from '../../contexts/MngContext'
import { mngProfissionalService, type MngTipoComVinculos } from '../../services/mng'
import { resumoDias } from '../../data/diasAtendimento'
import { nomesGraduacoes, pendenciasTipo } from '../../data/tiposProfissional'
import { AREA_LABEL, STATUS_TIPO_LABEL, STATUS_TIPO_TONE } from './tipoProfissionalUi'
import { TipoProfissionalModal } from './TipoProfissionalModal'
import { TipoProfissionalLeitura } from './TipoProfissionalLeitura'

const fmtData = (iso: string) => new Date(iso).toLocaleDateString('pt-BR')

/* MNG-20 — Tipos de profissional. Lista os tipos cadastrados; criar e editar
   abrem o cadastro por etapas em modal (MNG-20b, TipoProfissionalModal).
   Arquivados ficam fora da lista, num filtro próprio, com "Restaurar". */
export function Mng20TiposProfissional() {
  const { isSuperAdmin, pode } = useMng()
  const edita = pode('tipos.editar')
  const [consulta, setConsulta] = useState<MngTipoComVinculos | null>(null)
  const tipos = useService(() => mngProfissionalService.tipos(), [])
  // Protótipo: ?vazio=1 simula a lista sem tipos, para ver o estado vazio.
  const [params] = useSearchParams()
  const todos = params.get('vazio') === '1' ? [] : tipos.status === 'success' ? tipos.data : []
  const [verArquivados, setVerArquivados] = useState(false)
  const arquivados = todos.filter((t) => t.status === 'arquivado')
  const lista = verArquivados ? arquivados : todos.filter((t) => t.status !== 'arquivado')
  const [aberto, setAberto] = useState<MngTipoComVinculos | 'novo' | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [restaurando, setRestaurando] = useState<string | null>(null)

  const restaurar = async (t: MngTipoComVinculos) => {
    setRestaurando(t.id)
    const r = await mngProfissionalService.mudarSituacao(t.id, 'restaurar')
    setRestaurando(null)
    setToast(r.ok ? `“${t.nome}” restaurado como inativo. Ative-o quando quiser.` : r.erro)
    if (r.ok && arquivados.length === 1) setVerArquivados(false)
    tipos.reload()
  }

  return (
    <div className="min-h-full bg-yna-gradient-soft dark:[background-image:var(--yna-gradient-dark)]">
      <div className={`mx-auto ${PAGE_MAX_W} px-5 lg:px-8 pt-0 lg:pt-9 pb-10`}>
        <MngTopBar />
        <PageHeader
          title="Tipos de profissional" subtitle="O que cada tipo de profissional informa para se cadastrar na YNA." className="mt-2 lg:mt-0"
          action={edita && <Button variant="secondary" iconLeft="ph:plus-bold" onClick={() => setAberto('novo')}><span className="hidden sm:inline">Novo tipo</span></Button>}
        />

        {tipos.status === 'loading' && <div className="flex flex-col gap-2">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-24 w-full rounded-lg" />)}</div>}
        {tipos.status === 'error' && <ErrorState message={tipos.message} onRetry={tipos.reload} />}
        {tipos.status === 'success' && (
          <div className="flex flex-col gap-2">
            {(arquivados.length > 0 || verArquivados) && (
              <div className="mb-1 flex gap-1.5" role="group" aria-label="Filtrar tipos">
                {[{ v: false, l: 'Em uso' }, { v: true, l: `Arquivados (${arquivados.length})` }].map((f) => (
                  <button key={String(f.v)} type="button" aria-pressed={verArquivados === f.v} onClick={() => setVerArquivados(f.v)}
                    className={`rounded-pill px-3.5 py-1.5 text-[12.5px] font-medium transition-colors ${verArquivados === f.v ? 'bg-primary text-white' : 'bg-surface text-ink-secondary ring-1 ring-inset ring-border hover:text-ink'}`}>
                    {f.l}
                  </button>
                ))}
              </div>
            )}

            {lista.map((t) => t.status === 'arquivado'
              ? <CardArquivado key={t.id} t={t} restaurando={restaurando === t.id} onRestaurar={isSuperAdmin ? () => void restaurar(t) : undefined} />
              : <CardTipo key={t.id} t={t} onAbrir={() => (edita ? setAberto(t) : setConsulta(t))} />)}

            {lista.length === 0 && !verArquivados && (
              <div className="flex flex-col items-center rounded-lg border border-dashed border-border-strong bg-surface px-6 py-12 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary-50 text-primary dark:text-primary-300"><Icon icon="ph:identification-card-bold" width={28} aria-hidden /></div>
                <h2 className="mt-4 font-heading text-base font-semibold text-ink">Nenhum tipo de profissional cadastrado</h2>
                <p className="mt-1.5 max-w-md text-[13px] leading-relaxed text-ink-secondary">
                  Cada tipo define o que o profissional informa para se cadastrar na YNA: conselho de classe, graduação aceita e campos específicos. Comece pelo primeiro, como Psicólogo ou Nutricionista.
                </p>
                {edita && <Button className="mt-5" iconLeft="ph:plus-bold" onClick={() => setAberto('novo')}>Cadastrar tipo</Button>}
              </div>
            )}
          </div>
        )}
      </div>
      {/* Fechar sempre recarrega: a situação pode ter mudado dentro do modal. */}
      <TipoProfissionalModal tipo={aberto} onClose={() => { setAberto(null); tipos.reload() }}
        onSaved={(_, msg) => { setAberto(null); setToast(msg); tipos.reload() }}
        onDeleted={(_, msg) => { setAberto(null); setToast(msg); tipos.reload() }} />
      <TipoProfissionalLeitura tipo={consulta} onClose={() => setConsulta(null)} />
      <Toast message={toast} onClose={() => setToast(null)} />
    </div>
  )
}

function CardTipo({ t, onAbrir }: { t: MngTipoComVinculos; onAbrir: () => void }) {
  const pend = t.status === 'ativo' ? 0 : pendenciasTipo(t).length
  const v = t.vinculos
  const suspensos = t.cadastrosSuspensos?.length ?? 0
  // Contador (ponto 25): ativos e em análise; reprovados/inativos não entram.
  const profissionais = v.ativos + v.emAnalise === 0 ? 'Nenhum profissional'
    : [v.ativos && `${v.ativos} ativo(s)`, v.emAnalise && `${v.emAnalise} no processo seletivo`].filter(Boolean).join(' · ')
  return (
    <button onClick={onAbrir} className="rounded-lg border border-border bg-surface p-4 text-left transition-colors hover:border-border-strong">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary dark:text-primary-300"><Icon icon="ph:identification-card-bold" width={20} aria-hidden /></div>
          <div className="min-w-0">
            <p className="truncate font-heading text-sm font-semibold text-ink">{t.nome}</p>
            <p className="truncate text-[12.5px] text-ink-secondary">
              {AREA_LABEL[t.area]} · {t.exigeConselho ? `Conselho ${t.conselho}` : 'Sem conselho'} · {t.duracaoMin} min · mín. {t.horasMinSemana} h/semana · máx. {t.horasMaxDia}/dia
            </p>
            <p className="truncate text-[12px] text-ink-muted">{resumoDias(t.diasAtendimento)}</p>
          </div>
        </div>
        <Badge tone={STATUS_TIPO_TONE[t.status]}>{STATUS_TIPO_LABEL[t.status]}</Badge>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-ink-muted">
        <span><Icon icon="ph:users-bold" width={12} className="mr-1 inline" aria-hidden />{profissionais}</span>
        <span><Icon icon="ph:graduation-cap-bold" width={12} className="mr-1 inline" aria-hidden />{nomesGraduacoes(t.graduacoesAceitas).join(', ') || 'Sem graduação'}</span>
        <span><Icon icon="ph:textbox-bold" width={12} className="mr-1 inline" aria-hidden />{t.campos.length} campo(s) específico(s)</span>
        {suspensos > 0 && <span className="font-medium text-warning-ink"><Icon icon="ph:pause-circle-bold" width={12} className="mr-1 inline" aria-hidden />{suspensos} cadastro(s) suspenso(s)</span>}
        {pend > 0 && <span className="font-medium text-warning-ink"><Icon icon="ph:warning-circle-bold" width={12} className="mr-1 inline" aria-hidden />{pend} pendência(s) para ativar</span>}
      </div>
    </button>
  )
}

function CardArquivado({ t, restaurando, onRestaurar }: { t: MngTipoComVinculos; restaurando: boolean; onRestaurar?: () => void }) {
  const evento = [...(t.historico ?? [])].reverse().find((e) => e.acao === 'arquivado')
  return (
    <div className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-4 sm:flex-row sm:items-center">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-surface-2 text-ink-muted"><Icon icon="ph:archive-bold" width={20} aria-hidden /></div>
        <div className="min-w-0">
          <p className="flex items-center gap-2 font-heading text-sm font-semibold text-ink">{t.nome} <Badge tone="neutral">Arquivado</Badge></p>
          <p className="text-[12.5px] text-ink-secondary">
            {evento ? `Arquivado em ${fmtData(evento.em)} por ${evento.por}` : 'Arquivado'}{evento?.motivo && ` · Motivo: ${evento.motivo}`}
          </p>
          <p className="text-[12px] text-ink-muted">Cadastros e histórico de atendimentos preservados.</p>
        </div>
      </div>
      {onRestaurar && <Button size="sm" variant="secondary" iconLeft="ph:arrow-counter-clockwise-bold" disabled={restaurando} onClick={onRestaurar}>
        {restaurando ? 'Restaurando…' : 'Restaurar'}
      </Button>}
    </div>
  )
}
