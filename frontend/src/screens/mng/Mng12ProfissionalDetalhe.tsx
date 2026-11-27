import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Icon } from '@iconify/react'
import { MngTopBar } from '../../components/MngTopBar'
import { Avatar } from '../../components/Avatar'
import { Badge } from '../../components/Badge'
import { Button } from '../../components/Button'
import { Sheet } from '../../components/Sheet'
import { MatchCard } from '../../components/MatchCard'
import { ProfessionalProfileView } from '../../components/ProfessionalProfileView'
import { Skeleton } from '../../components/Skeleton'
import { ErrorState } from '../../components/ErrorState'
import { PAGE_MAX_W } from '../../lib/layout'
import { useService } from '../../hooks/useService'
import { mngProfissionalService } from '../../services/mng'
import { PROF_STATUS_LABEL, PROF_STATUS_TONE, mngTiposProfissional } from '../../data/mngMock'
import { CamposTipoView, CampoTipoValor } from '../../components/CamposTipo'
import { camposAtuacao, camposDiplomaExtra, camposDocumentoIdentidade, camposExperiencia, camposGraduacao, camposHabilitacao, camposIdentidade, declaracoesCadastro, diplomaTemVerso, documentoTemVerso } from '../../data/tiposProfissional'
import { PRO_DIAS_SEMANA } from '../../data/proMock'
import { totalSlots } from '../../components/GradeDisponibilidade'
import type { MngCampoCadastro, MngProfissionalDetalhe, MngVerifItem, MngVerifStatus, Professional } from '../../types'
import { PainelAnalise, VerificacaoSecao, ancoraItem } from './AnaliseCadastro'
import { ConferenciaDocumentos } from './ConferenciaDocumentos'

/* Mapeia o profissional do backoffice para o formato que os componentes do
   beneficiário (MatchCard / ProfessionalProfileView) esperam — mesma prévia da
   jornada do profissional. Campos não modelados aqui usam valores ilustrativos. */
function toProfessional(p: MngProfissionalDetalhe): Professional {
  return {
    id: p.id,
    name: p.nome,
    crp: p.conselho,
    approach: p.linhasTeoricas[0] ?? 'Abordagem clínica',
    approachLong: p.linhasTeoricas.join(' · ') || 'Abordagem clínica',
    specialties: p.linhasTeoricas.length ? p.linhasTeoricas : ['Saúde mental'],
    nextSlot: 'Ter, 30/06 · 14h00',
    videoLength: '1:30',
    whyThisMatch: p.bio,
    initials: p.initials,
    palette: p.palette,
    bio: p.bio,
    formation: p.formacao,
    yearsExp: 8,
    sessionDuration: 50,
  }
}

const STATUS_TONE = PROF_STATUS_TONE
/* MNG-12b — Detalhe do profissional (tela): análise do cadastro (aprovar /
   devolver / reprovar) e, em operação, os dados e indicadores de qualidade.
   Na fase 2, as abas Sessões e Financeiro (histórico de sessões, extrato e
   conferência de notas fiscais) ficam de fora: dependem das áreas de
   sessões e pagamentos, que ainda não fazem parte desta fase. */
export function Mng12ProfissionalDetalhe() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const q = useService(() => mngProfissionalService.get(id), [id])

  return (
    <div className="min-h-full bg-yna-gradient-soft dark:[background-image:var(--yna-gradient-dark)]">
      <div className={`mx-auto ${PAGE_MAX_W} px-5 lg:px-8 pt-0 lg:pt-9 pb-10`}>
        <MngTopBar />
        <button onClick={() => navigate('/mng/profissionais')} className="mb-4 mt-2 inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-secondary transition-colors hover:text-ink lg:mt-0">
          <Icon icon="ph:arrow-left-bold" width={15} aria-hidden /> Profissionais
        </button>

        {q.status === 'loading' && <Skeleton className="h-40 w-full rounded-lg" />}
        {q.status === 'error' && <ErrorState message={q.message} onRetry={q.reload} />}
        {q.status === 'success' && !q.data && (
          <div className="rounded-lg border border-border bg-surface px-4 py-10 text-center text-sm text-ink-secondary">Profissional não encontrado.</div>
        )}
        {q.status === 'success' && q.data && <Conteudo p={q.data} />}
      </div>
    </div>
  )
}

function Conteudo({ p: inicial }: { p: MngProfissionalDetalhe }) {
  const [preview, setPreview] = useState(false)
  // Estado local + recarga silenciosa, para a análise não piscar a cada ação.
  const [p, setP] = useState(inicial)
  const recarregar = async () => { const n = await mngProfissionalService.get(p.id); if (n) setP(n) }
  // Fluxo de análise: mostra o cadastro (triagem) com o checklist de verificação,
  // em vez dos dados de operação.
  const emAnalise = (['para-analise', 'em-analise', 'requer-ajuste', 'aprovado', 'reprovado'] as const).some((s) => s === p.status)
  const editavel = p.status === 'para-analise' || p.status === 'em-analise'
  const verificar = async (item: MngVerifItem, status: MngVerifStatus, obs?: string) => {
    await mngProfissionalService.verificar(p.id, item, status, obs)
    await recarregar()
  }
  // Conferência de documentos em tela cheia (por seção, com comparação lado a lado).
  const [conferir, setConferir] = useState<{ secao: MngVerifItem; doc?: string } | null>(null)

  return (
    <>
      {/* Cabeçalho */}
      <div className="mb-4 flex flex-col gap-4 rounded-lg border border-border bg-surface p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-3.5">
          {p.fotoUrl ? <img src={p.fotoUrl} alt="" className="h-14 w-14 shrink-0 rounded-full object-cover" /> : <Avatar initials={p.initials} size={56} palette={p.palette} />}
          <div className="min-w-0">
            <h1 className="truncate font-heading text-xl font-semibold text-ink">{p.nome}</h1>
            <p className="truncate text-[13px] text-ink-secondary">{p.tipoLabel} · {p.conselho} · {p.uf}</p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2 self-start sm:self-auto">
          {!emAnalise && <Button size="sm" variant="secondary" iconLeft="ph:eye-bold" onClick={() => setPreview(true)}>Ver perfil</Button>}
          <Badge tone={STATUS_TONE[p.status]}>{PROF_STATUS_LABEL[p.status]}</Badge>
        </div>
      </div>

      {/* Métricas rápidas — apenas para profissionais em operação */}
      {!emAnalise && (
        <div className="mb-4 grid grid-cols-3 gap-2.5">
          <Metric icon="ph:users-three-bold" value={String(p.clientesRecorrentes)} label="Clientes recorrentes" />
          <Metric icon="ph:calendar-check-bold" value={String(p.sessoesRealizadas)} label="Sessões realizadas" />
          <Metric icon="ph:seal-check-bold" value={p.qualidadeGeral > 0 ? String(p.qualidadeGeral) : '—'} label="Qualidade geral" />
        </div>
      )}

      {/* Análise do cadastro: triagem + verificação (esquerda) e painel de decisão (direita) */}
      {emAnalise && (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
          <div className="order-2 lg:order-1"><CadastroReview p={p} editavel={editavel} onVerificar={verificar} onAbrir={(secao, doc) => setConferir({ secao, doc })} /></div>
          <aside className="order-1 lg:sticky lg:top-6 lg:order-2"><PainelAnalise key={p.status} d={p} onMudou={recarregar} /></aside>
        </div>
      )}

      {!emAnalise && (
        <div className="flex flex-col gap-4">
          <p className="text-[13.5px] leading-relaxed text-ink">{p.bio}</p>
          <div className="flex flex-wrap gap-1.5">
            {p.linhasTeoricas.map((l) => <Badge key={l} tone="neutral">{l}</Badge>)}
          </div>
          <div>
            <h4 className="mb-1.5 text-[13px] font-semibold text-ink">Formação</h4>
            <ul className="flex flex-col gap-1">{p.formacao.map((f, i) => <li key={i} className="flex items-center gap-2 text-[13px] text-ink-secondary"><Icon icon="ph:graduation-cap-bold" width={14} className="text-ink-muted" aria-hidden />{f}</li>)}</ul>
          </div>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-3 rounded-lg border border-border bg-surface p-4 text-[13px]">
            <div><dt className="text-[11px] uppercase tracking-wide text-ink-muted">Conselho</dt><dd className="text-ink">{p.conselho} · {p.uf}</dd></div>
            <div><dt className="text-[11px] uppercase tracking-wide text-ink-muted">E-mail</dt><dd className="truncate text-ink">{p.email}</dd></div>
            <div><dt className="text-[11px] uppercase tracking-wide text-ink-muted">CNPJ (PJ)</dt><dd className="text-ink">{p.cnpj}</dd></div>
            <div><dt className="text-[11px] uppercase tracking-wide text-ink-muted">Dados bancários</dt><dd className="text-ink">{p.banco}</dd></div>
          </dl>
          <div>
            <h4 className="mb-2 text-[13px] font-semibold text-ink">Indicadores de qualidade</h4>
            <div className="flex flex-col gap-2.5 rounded-lg border border-border bg-surface p-4">
              {p.qualidade.map((qi) => (
                <div key={qi.criterio}>
                  <div className="flex justify-between text-[12.5px]"><span className="text-ink">{qi.criterio}</span><span className="font-mono text-ink-secondary">{qi.score}</span></div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-pill bg-surface-2"><div className={`h-full rounded-pill ${qi.score >= 80 ? 'bg-success' : qi.score >= 60 ? 'bg-warning' : 'bg-danger'}`} style={{ width: `${qi.score}%` }} /></div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {emAnalise && <ConferenciaDocumentos d={p} abrir={conferir} editavel={editavel} onFechar={() => setConferir(null)} onVerificar={verificar} />}

      {/* Prévia do perfil na plataforma (como o beneficiário vê) */}
      <Sheet open={preview} onClose={() => setPreview(false)} title="Perfil na plataforma" icon="ph:eye-bold" size="lg">
        {preview && <PerfilPreview pro={toProfessional(p)} />}
      </Sheet>
    </>
  )
}

/* Prévia: primeiro o card da triagem + botão para o detalhe do perfil. */
function PerfilPreview({ pro }: { pro: Professional }) {
  const [view, setView] = useState<'card' | 'detalhe'>('card')

  if (view === 'detalhe') {
    return (
      <div>
        <button onClick={() => setView('card')} className="mx-5 mb-1 mt-4 inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-secondary transition-colors hover:text-ink lg:mx-6">
          <Icon icon="ph:arrow-left-bold" width={14} aria-hidden /> Voltar ao card
        </button>
        <ProfessionalProfileView pro={pro} variant="preview" />
      </div>
    )
  }

  return (
    <div className="px-5 py-6 lg:px-6">
      <p className="mb-4 text-[12.5px] text-ink-secondary">É assim que o profissional aparece na indicação (triagem) para o beneficiário.</p>
      <div className="mx-auto max-w-md">
        <MatchCard pro={pro} disabled />
      </div>
      <div className="mx-auto mt-5 max-w-md">
        <Button fullWidth iconRight="ph:arrow-right-bold" onClick={() => setView('detalhe')}>Ver detalhe do perfil</Button>
      </div>
    </div>
  )
}

const fmtMesAno = (s: string) => (s ? s.split('-').reverse().join('/') : '')
const periodo = (ini: string, fim: string, andamento: boolean) => `${fmtMesAno(ini)} — ${andamento ? 'em andamento' : fmtMesAno(fim) || '—'}`

/* Revisão do cadastro (triagem) — o que o candidato enviou para a YNA
   decidir: identidade, habilitação, experiência, atuação, empresa e
   disponibilidade. Dados bancários e perfil público só entram na ativação.
   No MVP toda a verificação é manual (ver roadmap PRO-RM-01 a 07). */
/** Campo de arquivo → seção e documento no visualizador de conferência. */
const DOC_DO_CAMPO: Record<string, [MngVerifItem, string]> = {
  'id-documento': ['identidade', 'doc-frente'], 'id-documento-verso': ['identidade', 'doc-verso'], 'id-selfie': ['identidade', 'selfie'], 'foto-perfil': ['identidade', 'foto-perfil'],
  'conselho-certidao': ['habilitacao', 'certidao'], 'grad-diploma': ['habilitacao', 'diploma-frente'], 'grad-diploma-verso': ['habilitacao', 'diploma-verso'],
  'exp-curriculo': ['experiencia', 'curriculo'],
}

function CadastroReview({ p, editavel, onVerificar, onAbrir }: {
  p: MngProfissionalDetalhe; editavel: boolean; onVerificar: (item: MngVerifItem, status: MngVerifStatus, obs?: string) => Promise<void>
  onAbrir: (secao: MngVerifItem, doc?: string) => void
}) {
  const abrirCampo = (id: string) => { const m = DOC_DO_CAMPO[id]; return m ? () => onAbrir(m[0], m[1]) : undefined }
  const conferir = (secao: MngVerifItem) => (
    <button type="button" onClick={() => onAbrir(secao)} className="inline-flex items-center gap-1.5 rounded-pill border border-primary/40 px-3 py-1 text-[12.5px] font-semibold text-primary transition-colors hover:bg-primary-50 dark:text-primary-300">
      <Icon icon="ph:arrows-out-bold" width={14} aria-hidden /> Conferir em tela cheia
    </button>
  )
  const c = p.cadastro
  const verif = (item: MngVerifItem) => <VerificacaoSecao key={`${item}-${p.analise.itens[item].status}`} v={p.analise.itens[item]} editavel={editavel} onSalvar={(st, obs) => onVerificar(item, st, obs)} />
  const tipo = mngTiposProfissional.find((x) => x.id === p.tipo)
  const habilitacao = tipo ? camposHabilitacao(tipo) : []
  const graduacao = tipo ? camposGraduacao(tipo) : []
  const declaracoes = tipo ? declaracoesCadastro(tipo) : []

  return (
    <div className="mt-1 flex flex-col gap-4">
      {/* Identidade */}
      <Secao id={ancoraItem('identidade')} acao={conferir('identidade')} rodape={verif('identidade')} titulo="Dados pessoais e identidade" icon="ph:user-focus-bold" hint="Confira se a selfie e a foto do documento são da mesma pessoa e se nome, CPF e nascimento batem com o documento.">
        <div className="grid grid-cols-2 gap-x-4 gap-y-3">
          <CampoLinha label="Nome completo" value={c.nomeCompleto} span />
          <CampoLinha label="CPF" value={c.cpf} />
          <CampoLinha label="WhatsApp" value={c.telefone || '—'} />
          <CampoLinha label="E-mail" value={c.email} span />
          {tipo && camposIdentidade(tipo).map((x) => <CampoTipoItem key={x.id} c={x} perfil={c.perfil} />)}
        </div>
        <div className="mt-4"><Subtitulo>Documento, selfie e foto de perfil</Subtitulo></div>
        <div className="grid grid-cols-2 gap-x-4 gap-y-3">
          {camposDocumentoIdentidade().filter((x) => x.id !== 'id-documento-verso' || documentoTemVerso(c.perfil['id-documento-tipo'])).map((x) => (
            <CampoTipoItem key={x.id} c={x} perfil={c.perfil} span={x.id === 'id-documento-tipo'} onAbrir={abrirCampo(x.id)} />
          ))}
        </div>
      </Secao>

      {/* Habilitação */}
      <Secao id={ancoraItem('habilitacao')} acao={conferir('habilitacao')} rodape={verif('habilitacao')} titulo="Habilitação" icon="ph:seal-check-bold" hint={tipo?.exigeConselho
        ? `Consulte o registro no site do ${tipo.conselho} e confira a certidão e o diploma.`
        : 'Este tipo não exige conselho de classe. Confira o diploma.'}>
        {habilitacao.length > 0 && (
          <>
            <Subtitulo>Registro no conselho</Subtitulo>
            <div className="mb-4 grid grid-cols-2 gap-x-4 gap-y-3">
              {habilitacao.map((x) => <CampoTipoItem key={x.id} c={x} perfil={c.perfil} span={x.tipo === 'file'} onAbrir={abrirCampo(x.id)} />)}
            </div>
          </>
        )}
        <Subtitulo>Graduação na área</Subtitulo>
        <div className="grid grid-cols-2 gap-x-4 gap-y-3">
          {graduacao.filter((x) => x.id !== 'grad-diploma').map((x) => <CampoTipoItem key={x.id} c={x} perfil={c.perfil} />)}
          {(() => {
            const [formato, verso] = camposDiplomaExtra()
            const frente = graduacao.find((x) => x.id === 'grad-diploma')
            const temVerso = diplomaTemVerso(c.perfil['grad-diploma-tipo'])
            return (
              <>
                <CampoTipoItem c={formato} perfil={c.perfil} span />
                {frente && <CampoTipoItem c={{ ...frente, label: temVerso ? 'Diploma · frente' : 'Diploma' }} perfil={c.perfil} span={!temVerso} onAbrir={abrirCampo('grad-diploma')} />}
                {temVerso && <CampoTipoItem c={verso} perfil={c.perfil} onAbrir={abrirCampo('grad-diploma-verso')} />}
              </>
            )
          })()}
        </div>
        {tipo && (() => {
          const curso = c.perfil['grad-curso']
          const aceitas = graduacao.find((x) => x.id === 'grad-curso')?.opcoes ?? []
          return typeof curso === 'string' && curso && !aceitas.includes(curso) ? (
            <p className="mt-3 flex items-center gap-1.5 text-[12.5px] text-warning-ink"><Icon icon="ph:warning-bold" width={14} aria-hidden /> “{curso}” não está entre as graduações aceitas para {tipo.nome}.</p>
          ) : null
        })()}
      </Secao>

      {/* Experiência */}
      <Secao id={ancoraItem('experiencia')} acao={conferir('experiencia')} rodape={verif('experiencia')} titulo="Experiência" icon="ph:briefcase-bold" hint="Confira se o currículo e os certificados sustentam o tempo de experiência informado.">
        <div className="grid grid-cols-2 gap-x-4 gap-y-3">
          {camposExperiencia().map((x) => <CampoTipoItem key={x.id} c={x} perfil={c.perfil} span={x.tipo === 'file' || x.tipo === 'url'} onAbrir={abrirCampo(x.id)} />)}
        </div>
        <div className="mt-4">
          <Subtitulo>Pós-graduações e especializações</Subtitulo>
          {c.formacoes.length === 0 ? <p className="text-[13px] text-ink-muted">Nenhuma informada.</p> : (
            <div className="flex flex-col gap-2">
              {c.formacoes.map((f) => (
                <div key={f.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-surface-2/40 p-3">
                  <div className="min-w-0">
                    <p className="text-[13px] font-medium text-ink">{f.nivel} · {f.curso}</p>
                    <p className="text-[12px] text-ink-muted">{f.instituicao} · {periodo(f.inicio, f.fim, f.emAndamento)}</p>
                  </div>
                  {f.comprovante
                    ? <button type="button" onClick={() => onAbrir('experiencia', `cert-${f.id}`)} className="inline-flex shrink-0 items-center gap-1 text-[12.5px] font-medium text-primary hover:underline dark:text-primary-300"><Icon icon="ph:arrows-out-bold" width={14} aria-hidden /> Abrir certificado</button>
                    : <Badge tone="neutral">Sem comprovante</Badge>}
                </div>
              ))}
            </div>
          )}
        </div>
      </Secao>

      {/* Atuação */}
      <Secao titulo="Atuação" icon="ph:identification-card-bold" hint="Usado para avaliar o encaixe com a demanda e, depois, para indicar o profissional.">
        <CamposTipoView campos={tipo ? camposAtuacao(tipo) : []} perfil={c.perfil} visibilidade />
      </Secao>

      {/* Empresa */}
      <Secao id={ancoraItem('empresa')} acao={c.temCnpj ? conferir('empresa') : undefined} rodape={c.temCnpj ? verif('empresa') : undefined} titulo="Empresa (PJ)" icon="ph:buildings-bold" hint={c.temCnpj ? 'Confira no cartão CNPJ: situação ativa, atividade compatível, o candidato como sócio e que não é MEI.' : undefined}>
        {c.temCnpj ? (
          <div className="grid grid-cols-2 gap-x-4 gap-y-3">
            <CampoLinha label="CNPJ" value={c.cnpj} />
            <CampoLinha label="Razão social" value={c.razaoSocial} />
            <div className="col-span-2">
              <p className="mb-1 text-[11px] uppercase tracking-wide text-ink-muted">Cartão CNPJ</p>
              <CampoTipoValor c={{ id: 'cartao', label: 'Cartão CNPJ', tipo: 'file', obrigatorio: true, visibilidade: 'interno' }} v={c.cartaoCnpj} onAbrir={() => onAbrir('empresa', 'cartao')} />
            </div>
          </div>
        ) : (
          <p className="flex items-start gap-2 rounded-lg border border-warning/30 bg-warning-bg px-3.5 py-2.5 text-[12.5px] leading-snug text-warning-ink">
            <Icon icon="ph:hourglass-medium-bold" width={15} className="mt-px shrink-0" aria-hidden />
            Ainda sem CNPJ — indicado ao parceiro contábil. Pode ser aprovado, mas só começa a atender depois que a empresa for confirmada.
          </p>
        )}
      </Secao>

      {/* Requisitos e disponibilidade */}
      <Secao titulo="Requisitos e disponibilidade" icon="ph:calendar-check-bold">
        <Subtitulo>Declarações do candidato</Subtitulo>
        <ul className="mb-4 flex flex-col gap-1.5">
          {declaracoes.map((d) => {
            const ok = c.declaracoes.includes(d.id)
            return (
              <li key={d.id} className="flex items-start gap-2 text-[13px] text-ink">
                <Icon icon={ok ? 'ph:check-circle-bold' : 'ph:x-circle-bold'} width={16} className={`mt-px shrink-0 ${ok ? 'text-success-ink' : 'text-danger-ink'}`} aria-hidden />{d.texto}
              </li>
            )
          })}
        </ul>
        {(() => {
          const total = totalSlots(c.disponibilidade.atendimento)
          const min = tipo?.horasMinSemana ?? 0
          const ok = total >= min
          const dias = PRO_DIAS_SEMANA.filter((d) => c.disponibilidade.atendimento[d]?.active && c.disponibilidade.atendimento[d].times.length).length
          return (
            <div className={`mb-4 flex flex-wrap items-center gap-x-5 gap-y-2 rounded-lg border p-4 ${min > 0 && !ok ? 'border-danger/30 bg-danger-bg' : 'border-success/30 bg-success-bg'}`}>
              <div>
                <p className="font-heading text-[34px] font-bold leading-none text-ink">{total}<span className="ml-1 text-[16px] font-semibold text-ink-secondary">h por semana</span></p>
                <p className="mt-1 text-[12.5px] text-ink-secondary">disponíveis para atendimento, em {dias} dia{dias === 1 ? '' : 's'}</p>
              </div>
              {min > 0 && (
                <p className={`flex items-center gap-1.5 text-[13px] font-semibold ${ok ? 'text-success-ink' : 'text-danger-ink'}`}>
                  <Icon icon={ok ? 'ph:check-circle-bold' : 'ph:warning-circle-bold'} width={17} aria-hidden />
                  {ok ? `Atende o mínimo de ${min} h` : `Abaixo do mínimo de ${min} h (faltam ${min - total} h)`}
                </p>
              )}
            </div>
          )
        })()}
        <p className="mb-2 text-[11px] uppercase tracking-wide text-ink-muted">Horários por dia</p>
        <div className="mb-4 flex flex-col gap-1.5">
          {PRO_DIAS_SEMANA.map((d) => {
            const dia = c.disponibilidade.atendimento[d]
            const ts = dia?.active ? dia.times : []
            return (
              <div key={d} className="flex items-start gap-3">
                <span className={`w-9 shrink-0 pt-0.5 font-heading text-[13px] font-semibold ${ts.length ? 'text-ink' : 'text-ink-muted'}`}>{d}</span>
                <div className="flex flex-1 flex-wrap gap-1">
                  {ts.length
                    ? ts.map((t) => <span key={t} className="rounded-pill bg-primary-50 px-2 py-0.5 font-mono text-[11.5px] font-medium text-primary dark:text-primary-300">{t}</span>)
                    : <span className="text-[13px] text-ink-muted">—</span>}
                </div>
              </div>
            )
          })}
        </div>
        <Campos>
          <CampoLinha label="Plantão (emergências)" value={c.disponibilidade.plantao ? 'Aceita' : 'Não aceita'} />
        </Campos>
      </Secao>
    </div>
  )
}

function CampoTipoItem({ c, perfil, span, onAbrir }: { c: MngCampoCadastro; perfil: MngProfissionalDetalhe['cadastro']['perfil']; span?: boolean; onAbrir?: () => void }) {
  return (
    <div className={span ? 'col-span-2' : undefined}>
      {/* Documento que abre no visualizador já traz o nome no próprio cartão. */}
      {!(onAbrir && perfil[c.id]) && (
        <p className="mb-1 flex items-center gap-1.5 text-[11px] uppercase tracking-wide text-ink-muted">
          {c.label}
        </p>
      )}
      <CampoTipoValor c={c} v={perfil[c.id]} onAbrir={onAbrir} />
    </div>
  )
}
function Subtitulo({ children }: { children: React.ReactNode }) {
  return <p className="mb-2 text-[12px] font-semibold text-ink">{children}</p>
}

function Secao({ id, titulo, icon, hint, acao, rodape, children }: { id?: string; titulo: string; icon: string; hint?: string; acao?: React.ReactNode; rodape?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-6 rounded-lg border border-border bg-surface p-4">
      <div className={`flex flex-wrap items-center justify-between gap-2 ${hint ? 'mb-0.5' : 'mb-3'}`}>
        <h4 className="flex items-center gap-2 font-heading text-[14px] font-semibold text-ink">
          <Icon icon={icon} width={17} className="text-primary dark:text-primary-300" aria-hidden /> {titulo}
        </h4>
        {acao}
      </div>
      {hint && <p className="mb-3 pl-[25px] text-[12px] text-ink-secondary">{hint}</p>}
      {children}
      {rodape}
    </section>
  )
}
function Campos({ children }: { children: React.ReactNode }) {
  return <dl className="grid grid-cols-2 gap-x-4 gap-y-3">{children}</dl>
}
function CampoLinha({ label, value, span }: { label: string; value: string; span?: boolean }) {
  return (
    <div className={span ? 'col-span-2' : undefined}>
      <dt className="text-[11px] uppercase tracking-wide text-ink-muted">{label}</dt>
      <dd className="break-words text-[13.5px] text-ink">{value}</dd>
    </div>
  )
}

function Metric({ icon, value, label }: { icon: string; value: string; label: string }) {
  return (
    <div className="flex items-center gap-3 rounded-lg border border-border bg-surface p-3">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary dark:text-primary-300"><Icon icon={icon} width={20} aria-hidden /></div>
      <div className="min-w-0">
        <p className="font-heading text-lg font-bold leading-none text-ink">{value}</p>
        <p className="mt-0.5 text-[11.5px] leading-tight text-ink-secondary">{label}</p>
      </div>
    </div>
  )
}
