import { createContext, useContext, useState } from 'react'
import { Navigate, useLocation, useNavigate, useParams } from 'react-router-dom'
import { Icon } from '@iconify/react'
import { MngTopBar } from '../../components/MngTopBar'
import { Avatar } from '../../components/Avatar'
import { Badge } from '../../components/Badge'
import { Button } from '../../components/Button'
import { Sheet } from '../../components/Sheet'
import { Modal } from '../../components/Modal'
import { MatchCard } from '../../components/MatchCard'
import { ProfessionalProfileView } from '../../components/ProfessionalProfileView'
import { Skeleton } from '../../components/Skeleton'
import { ErrorState } from '../../components/ErrorState'
import { PAGE_MAX_W } from '../../lib/layout'
import { useService } from '../../hooks/useService'
import { useMng } from '../../contexts/MngContext'
import { SemAcesso } from '../../components/MngAcesso'
import { comFase, empresaDepois, mngProfissionalService, VERIF_ITEM_LABEL } from '../../services/mng'
import { PROF_STATUS_LABEL, PROF_STATUS_TONE, mngTiposProfissional } from '../../data/mngMock'
import { CamposTipoView, CampoTipoValor } from '../../components/CamposTipo'
import { camposApresentacao, camposAtuacao, camposDiplomaExtra, diplomaDoExterior, rotuloDiploma, camposDocumentoIdentidade, camposExperiencia, camposGraduacao, camposHabilitacao, camposIdentidade, declaracoesCadastro, diplomaTemVerso, documentoTemVerso } from '../../data/tiposProfissional'
import { PRO_DIAS_SEMANA, rotuloLibras } from '../../data/proMock'
import { totalSlots } from '../../components/GradeDisponibilidade'
import type { GrupoVerif, MngCampoCadastro, MngProfissionalDetalhe, MngVerifItem, MngVerifStatus, PendenciaSecao, Professional } from '../../types'
import { PendenciaCampo } from './PendenciasCadastro'
import { DECISAO_LABEL, PainelAnalise, VerificacaoSecao, ancoraItem, ancoraSecao, pendenciasDoGrupo } from './AnaliseCadastro'
import { EmailPreview } from '../../components/EmailPreview'
import { montarEmail } from '../../data/emailsProfissional'
import { fmtData } from '../../data/ajustesCadastro'
import { ConferenciaDocumentos } from './ConferenciaDocumentos'
import { moduloDoStatus } from './Mng12Profissionais'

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
  const { pathname, state } = useLocation()
  const { gestor, pode } = useMng()
  const q = useService(() => mngProfissionalService.get(id), [id])
  // O detalhe abre no módulo do status (Profissionais ou Processo seletivo).
  const carregado = q.status === 'success' ? q.data : undefined
  const modulo = moduloDoStatus(carregado ? carregado.status : pathname.startsWith('/mng/processo-seletivo') ? 'para-analise' : 'ativo')
  // Sem a consulta do módulo, quem conduz entrevistas abre só os candidatos que vai entrevistar.
  const vaiEntrevistar = carregado?.status === 'entrevista' && !!gestor.conduzEntrevistas && !!carregado.analise.entrevista.entrevistadores?.includes(gestor.id)
  const processo = modulo.base === '/mng/processo-seletivo'
  if (carregado ? !(pode(processo ? 'processo.ver' : 'profissionais.ver') || vaiEntrevistar) : !pode(processo ? 'processo.ver' : 'profissionais.ver') && !gestor.conduzEntrevistas) return <SemAcesso />
  if (carregado && !pathname.startsWith(`${modulo.base}/`)) return <Navigate to={`${modulo.base}/${id}`} replace />

  return (
    <div className="min-h-full bg-yna-gradient-soft dark:[background-image:var(--yna-gradient-dark)]">
      <div className={`mx-auto ${PAGE_MAX_W} px-5 lg:px-8 pt-0 lg:pt-9 pb-10`}>
        <MngTopBar />
        <button onClick={() => navigate((state as { voltar?: string } | null)?.voltar ?? modulo.lista)} className="mb-4 mt-2 inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-secondary transition-colors hover:text-ink lg:mt-0">
          <Icon icon="ph:arrow-left-bold" width={15} aria-hidden /> {modulo.label}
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
  const { pode } = useMng()
  const [preview, setPreview] = useState(false)
  const [fotoAberta, setFotoAberta] = useState(false)
  const [conta, setConta] = useState<'inativar' | 'reativar' | null>(null)
  // Habilitado: a atuação na plataforma é a aba padrão; o cadastro fica ao lado.
  const [abaAtivo, setAbaAtivo] = useState<'atuacao' | 'dados'>('atuacao')
  // Estado local + recarga silenciosa, para a análise não piscar a cada ação.
  const [p, setP] = useState(inicial)
  const recarregar = async () => { const n = await mngProfissionalService.get(p.id); if (n) setP(n) }
  // Fluxo de análise: mostra o cadastro (triagem) com o checklist de verificação,
  // em vez dos dados de operação.
  const emAnalise = (['para-analise', 'em-analise', 'requer-ajuste', 'expirado', 'em-espera', 'entrevista', 'aprovado', 'empresa-expirada', 'validacao', 'validacao-ajuste', 'reprovado'] as const).some((s) => s === p.status)
  // Aprovado sem empresa: a conferência da empresa é a aba principal; o cadastro fica como histórico.
  const faseEmpresa = (['aprovado', 'empresa-expirada', 'validacao', 'validacao-ajuste'] as const).some((s) => s === p.status)
  const [aba, setAba] = useState<'empresa' | 'cadastro'>('empresa')
  const fase = faseEmpresa && aba === 'empresa' ? 'empresa' : 'habilitacao'
  const editavel = !p.suspenso && pode('processo.editar') && (fase === 'empresa' ? p.status === 'validacao' : p.status === 'para-analise' || p.status === 'em-analise')
  const verificar = async (item: GrupoVerif, status: MngVerifStatus, obs?: string) => {
    await mngProfissionalService.verificar(p.id, item, status, obs, fase)
    await recarregar()
  }
  // Conferência de documentos em tela cheia (por seção, com comparação lado a lado).
  const [conferir, setConferir] = useState<{ secao: MngVerifItem; doc?: string } | null>(null)

  return (
    <>
      {/* Cabeçalho */}
      <div className="mb-4 flex flex-col gap-4 rounded-lg border border-border bg-surface p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-3.5">
          {p.fotoUrl
            ? (
              <button type="button" onClick={() => setFotoAberta(true)} aria-label="Ver foto de perfil ampliada" title="Ver foto ampliada"
                className="shrink-0 rounded-full outline-none ring-primary/40 ring-offset-2 ring-offset-surface transition-shadow hover:ring-2 focus-visible:ring-2">
                <img src={p.fotoUrl} alt="" className="h-14 w-14 rounded-full object-cover" />
              </button>
            )
            : <Avatar initials={p.initials} size={56} palette={p.palette} />}
          <div className="min-w-0">
            <h1 className="truncate font-heading text-xl font-semibold text-ink">{p.nome}</h1>
            <p className="truncate text-[13px] text-ink-secondary">{p.tipoLabel} · {p.conselho} · {p.uf}</p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2 self-start sm:self-auto">
          {!emAnalise && <Button size="sm" variant="secondary" iconLeft="ph:eye-bold" onClick={() => setPreview(true)}>Ver perfil</Button>}
          {pode('profissionais.editar') && p.status === 'ativo' && <Button size="sm" variant="ghost" iconLeft="ph:pause-circle-bold" onClick={() => setConta('inativar')}>Inativar</Button>}
          {pode('profissionais.editar') && p.status === 'inativo' && <Button size="sm" variant="secondary" iconLeft="ph:play-circle-bold" onClick={() => setConta('reativar')}>Reativar</Button>}
          {p.suspenso && <Badge tone="warning">Suspenso</Badge>}
          <Badge tone={STATUS_TONE[p.status]}>{PROF_STATUS_LABEL[p.status]}</Badge>
        </div>
      </div>

      {/* Análise do cadastro: triagem + verificação (esquerda) e painel de decisão (direita) */}
      {faseEmpresa && (
        <div className="mb-4 flex gap-1 rounded-lg bg-surface-2 p-1" role="tablist" aria-label="Etapas do profissional">
          {([['empresa', 'Empresa', 'ph:buildings-bold'], ['cadastro', 'Cadastro aprovado (histórico)', 'ph:clock-counter-clockwise-bold']] as const).map(([v, l, i]) => (
            <button key={v} role="tab" aria-selected={aba === v} onClick={() => setAba(v)}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2.5 font-heading text-sm font-semibold transition-all ${aba === v ? 'bg-surface text-ink shadow-xs' : 'text-ink-secondary hover:text-ink'}`}>
              <Icon icon={i} width={15} aria-hidden /> {l}
            </button>
          ))}
        </div>
      )}

      {emAnalise && fase === 'empresa' && (() => {
        const d = comFase(p, 'empresa')
        return (
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
            <div className="order-2 lg:order-1"><EmpresaReview d={d} editavel={editavel} onVerificar={verificar} onMudou={recarregar} /></div>
            <aside className="order-1 lg:sticky lg:top-6 lg:order-2"><PainelAnalise key={`emp-${p.status}`} d={d} onMudou={recarregar} /></aside>
          </div>
        )
      })()}

      {emAnalise && fase === 'habilitacao' && (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
          <div className="order-2 lg:order-1"><CadastroReview p={p} editavel={editavel} onVerificar={verificar} onMudou={recarregar} onAbrir={(secao, doc) => setConferir({ secao, doc })} /></div>
          <aside className="order-1 lg:sticky lg:top-6 lg:order-2"><PainelAnalise key={p.status} d={comFase(p, 'habilitacao')} onMudou={recarregar} /></aside>
        </div>
      )}

      {/* Habilitado: atuação na plataforma (padrão) e dados cadastrados */}
      {!emAnalise && (
        <>
          <div className="mb-4 flex gap-1 rounded-lg bg-surface-2 p-1" role="tablist" aria-label="Informações do profissional">
            {([['atuacao', 'Atuação na plataforma', 'ph:chart-line-up-bold'], ['dados', 'Dados cadastrados', 'ph:identification-card-bold']] as const).map(([v, l, i]) => (
              <button key={v} role="tab" aria-selected={abaAtivo === v} onClick={() => setAbaAtivo(v)}
                className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2.5 font-heading text-sm font-semibold transition-all ${abaAtivo === v ? 'bg-surface text-ink shadow-xs' : 'text-ink-secondary hover:text-ink'}`}>
                <Icon icon={i} width={15} aria-hidden /> {l}
              </button>
            ))}
          </div>
          {abaAtivo === 'atuacao' ? (
            <div className="flex flex-col items-center gap-3 rounded-lg border border-border bg-surface px-6 py-14 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary-50 text-primary dark:text-primary-300">
                <Icon icon="ph:calendar-blank-bold" width={22} aria-hidden />
              </div>
              <div className="max-w-sm">
                <p className="font-heading text-[15px] font-semibold text-ink">Ainda sem atuação na plataforma</p>
                <p className="mt-1 text-[13px] leading-relaxed text-ink-secondary">
                  {p.status === 'inativo'
                    ? 'Este profissional está inativo e não atuou na plataforma.'
                    : 'O profissional está habilitado, mas ainda não atuou na plataforma. Os atendimentos, sessões e indicadores de qualidade aparecem aqui quando ele começar a atender.'}
                </p>
              </div>
            </div>
          ) : null}
          {abaAtivo === 'atuacao' && <div className="mt-4"><HistoricoConta d={p} /></div>}
          {abaAtivo === 'dados' && (
            <Leitura.Provider value>
              <CadastroReview p={p} editavel={false} onVerificar={verificar} onMudou={recarregar} onAbrir={(secao, doc) => setConferir({ secao, doc })} />
            </Leitura.Provider>
          )}
        </>
      )}

      {fase === 'habilitacao' && <ConferenciaDocumentos d={p} abrir={conferir} editavel={editavel && emAnalise} onFechar={() => setConferir(null)} onVerificar={verificar} onMudou={recarregar} />}

      <ContaModal acao={conta} d={p} onClose={() => setConta(null)} onFeito={async () => { setConta(null); await recarregar() }} />

      {/* Foto de perfil ampliada */}
      <Modal open={fotoAberta} title={`Foto de perfil — ${p.nome}`} onClose={() => setFotoAberta(false)}>
        {p.fotoUrl && <img src={p.fotoUrl} alt={`Foto de perfil de ${p.nome}`} className="mx-auto aspect-square w-full max-w-md rounded-lg object-cover" />}
      </Modal>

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

/* Revisão do cadastro — tudo o que o candidato enviou, numa análise só:
   identidade, habilitação, experiência, atuação, perfil público,
   disponibilidade, vídeo e, para quem já tem CNPJ, empresa e conta.
   No MVP toda a verificação é manual (ver roadmap PRO-RM-01 a 07). */
/** Campo de arquivo → seção e documento no visualizador de conferência. */
const DOC_DO_CAMPO: Record<string, [MngVerifItem, string]> = {
  'id-documento': ['identidade', 'doc-frente'], 'id-documento-verso': ['identidade', 'doc-verso'], 'id-selfie': ['identidade', 'selfie'], 'foto-perfil': ['identidade', 'foto-perfil'],
  'conselho-carteira': ['habilitacao', 'carteira'], 'conselho-certidao': ['habilitacao', 'certidao'], 'grad-diploma': ['habilitacao', 'diploma-frente'], 'grad-diploma-verso': ['habilitacao', 'diploma-verso'], 'grad-revalidacao': ['habilitacao', 'revalidacao'],
  'exp-curriculo': ['experiencia', 'curriculo'],
}

function CadastroReview({ p, editavel, onVerificar, onMudou, onAbrir }: {
  p: MngProfissionalDetalhe; editavel: boolean; onVerificar: (item: GrupoVerif, status: MngVerifStatus, obs?: string) => Promise<void>
  onMudou: () => Promise<void>
  onAbrir: (secao: MngVerifItem, doc?: string) => void
}) {
  const abrirCampo = (id: string) => { const m = DOC_DO_CAMPO[id]; return m ? () => onAbrir(m[0], m[1]) : undefined }
  const conferir = (secao: MngVerifItem) => (
    <button type="button" onClick={() => onAbrir(secao)} className="inline-flex items-center gap-1.5 rounded-pill border border-primary/40 px-3 py-1 text-[12.5px] font-semibold text-primary transition-colors hover:bg-primary-50 dark:text-primary-300">
      <Icon icon="ph:arrows-out-bold" width={14} aria-hidden /> {leitura ? 'Ver em tela cheia' : 'Conferir em tela cheia'}
    </button>
  )
  const c = p.cadastro
  const verif = (item: MngVerifItem) => (
    <VerificacaoSecao key={`${item}-${p.analise.itens[item].status}`} grupo={VERIF_ITEM_LABEL[item]} v={p.analise.itens[item]} editavel={editavel}
      pendencias={pendenciasDoGrupo(p, item)} onSalvar={(st, obs) => onVerificar(item, st, obs)} />
  )
  // Campo do cadastro com "Pendenciar" (o valor mora em cadastro.perfil).
  const campo = (secao: PendenciaSecao, x: MngCampoCadastro, o: { span?: boolean; onAbrir?: () => void } = {}) => (
    <PendenciaCampo key={x.id} d={p} secao={secao} alvo={`perfil:${x.id}`} campo={x} valor={c.perfil[x.id]} editavel={editavel} onMudou={onMudou}
      span={o.span} rotulo={!(o.onAbrir && c.perfil[x.id])}>
      <CampoTipoValor c={x} v={c.perfil[x.id]} onAbrir={o.onAbrir} />
    </PendenciaCampo>
  )
  // Dado fora do perfil (conta, empresa), com "Pendenciar".
  const dado = (secao: PendenciaSecao, alvo: string, label: string, valor: string, o: { span?: boolean; tipo?: MngCampoCadastro['tipo'] } = {}) => (
    <PendenciaCampo key={alvo} d={p} secao={secao} alvo={alvo} campo={{ id: alvo.split(':')[1], label, tipo: o.tipo ?? 'text', obrigatorio: true, visibilidade: 'interno' }}
      valor={valor} editavel={editavel} onMudou={onMudou} span={o.span}>
      <p className="break-words text-[13.5px] text-ink">{valor || '—'}</p>
    </PendenciaCampo>
  )
  const leitura = useContext(Leitura)
  const tipo = mngTiposProfissional.find((x) => x.id === p.tipo)
  const habilitacao = tipo ? camposHabilitacao(tipo) : []
  const graduacao = tipo ? camposGraduacao(tipo) : []

  return (
    <div className="mt-1 flex flex-col gap-4">
      {/* Identidade */}
      <Secao id={ancoraItem('identidade')} acao={conferir('identidade')} rodape={verif('identidade')} titulo="Dados pessoais e identidade" icon="ph:user-focus-bold" hint="Confira se a selfie e a foto do documento são da mesma pessoa e se nome, CPF e nascimento batem com o documento.">
        <div className="grid grid-cols-2 gap-x-4 gap-y-3">
          {dado('identidade', 'conta:nomeCompleto', 'Nome completo', c.nomeCompleto, { span: true })}
          {dado('identidade', 'conta:cpf', 'CPF', c.cpf)}
          {dado('identidade', 'conta:telefone', 'WhatsApp', c.telefone)}
          <CampoLinha label="E-mail (login)" value={c.email} span />
          {tipo && camposIdentidade(tipo).map((x) => campo('identidade', x))}
        </div>
        <div className="mt-4"><Subtitulo>Documento, selfie e foto de perfil</Subtitulo></div>
        <div className="grid grid-cols-2 gap-x-4 gap-y-3">
          {camposDocumentoIdentidade().filter((x) => x.id !== 'id-documento-verso' || documentoTemVerso(c.perfil['id-documento-tipo'])).map((x) => (
            campo('identidade', x, { span: x.id === 'id-documento-tipo', onAbrir: abrirCampo(x.id) })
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
              {habilitacao.map((x) => campo('habilitacao', x, { span: x.tipo === 'file', onAbrir: abrirCampo(x.id) }))}
            </div>
          </>
        )}
        <Subtitulo>Graduação na área</Subtitulo>
        <div className="grid grid-cols-2 gap-x-4 gap-y-3">
          {graduacao.filter((x) => x.id !== 'grad-diploma').map((x) => campo('habilitacao', x))}
          {(() => {
            const [formato, verso, revalidacao] = camposDiplomaExtra()
            const frente = graduacao.find((x) => x.id === 'grad-diploma')
            const temVerso = diplomaTemVerso(c.perfil['grad-diploma-tipo'])
            const exterior = diplomaDoExterior(c.perfil['grad-diploma-tipo'])
            const rotulo = rotuloDiploma(c.perfil['grad-diploma-tipo'])
            return (
              <>
                {campo('habilitacao', formato, { span: true })}
                {frente && campo('habilitacao', { ...frente, label: temVerso ? `${rotulo} · frente` : rotulo }, { span: !temVerso && !exterior, onAbrir: abrirCampo('grad-diploma') })}
                {temVerso && campo('habilitacao', verso, { onAbrir: abrirCampo('grad-diploma-verso') })}
                {exterior && campo('habilitacao', revalidacao, { onAbrir: abrirCampo('grad-revalidacao') })}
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
          {camposExperiencia().map((x) => campo('experiencia', x, { span: x.tipo === 'file' || x.tipo === 'url', onAbrir: abrirCampo(x.id) }))}
        </div>
        <div className="mt-4">
          <Subtitulo>Pós-graduações e especializações</Subtitulo>
          {c.formacoes.length === 0 ? <p className="text-[13px] text-ink-muted">Nenhuma informada.</p> : (
            <div className="flex flex-col gap-2">
              {c.formacoes.map((f) => (
                <PendenciaCampo key={f.id} d={p} secao="experiencia" alvo={`formacao:${f.id}`} rotulo={false} editavel={editavel && !!f.comprovante} onMudou={onMudou}
                  campo={{ id: `cert-${f.id}`, label: `Certificado · ${f.curso}`, tipo: 'file', obrigatorio: true, visibilidade: 'interno' }} valor={f.comprovante}>
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-surface-2/40 p-3">
                  <div className="min-w-0">
                    <p className="text-[13px] font-medium text-ink">{f.nivel} · {f.curso}</p>
                    <p className="text-[12px] text-ink-muted">{f.instituicao} · {periodo(f.inicio, f.fim, f.emAndamento)}</p>
                  </div>
                  {f.comprovante
                    ? <button type="button" onClick={() => onAbrir('experiencia', `cert-${f.id}`)} className="inline-flex shrink-0 items-center gap-1 text-[12.5px] font-medium text-primary hover:underline dark:text-primary-300"><Icon icon="ph:arrows-out-bold" width={14} aria-hidden /> Abrir certificado</button>
                    : <Badge tone="neutral">Sem comprovante</Badge>}
                </div>
                </PendenciaCampo>
              ))}
            </div>
          )}
        </div>
      </Secao>

      {/* Atuação */}
      <Secao id={ancoraSecao('atuacao')} titulo="Atuação" icon="ph:identification-card-bold" hint="Usado para avaliar o encaixe com a demanda e, depois, para indicar o profissional.">
        {/* A atuação não tem verificação própria, por isso não é pendenciável. */}
        <CamposTipoView campos={tipo ? camposAtuacao(tipo) : []} perfil={c.perfil} visibilidade />
      </Secao>

      <SecoesPerfil d={p} editavel={editavel} onVerificar={onVerificar} onMudou={onMudou} onAbrirVideo={() => onAbrir('video', 'video')} />

      {/* Empresa e dados bancários: só entra na análise do cadastro para quem já tinha CNPJ */}
      {c.temCnpj && (leitura || !empresaDepois(p))
        ? <SecaoEmpresa d={p} editavel={editavel} onVerificar={onVerificar} onMudou={onMudou} onAbrirCartao={() => onAbrir('empresa', 'cartao')} />
        : (
          <Secao id={ancoraItem('empresa')} titulo="Empresa e dados bancários" icon="ph:buildings-bold">
            <p className="flex items-start gap-2 rounded-lg border border-warning/30 bg-warning-bg px-3.5 py-2.5 text-[12.5px] leading-snug text-warning-ink">
              <Icon icon="ph:hourglass-medium-bold" width={15} className="mt-px shrink-0" aria-hidden />
              {empresaDepois(p)
                ? 'Sem empresa no envio do cadastro. A empresa e a conta são conferidas à parte, na aba Empresa.'
                : 'Ainda sem empresa (indicado ao parceiro contábil). Pode ser aprovado; só fica habilitado depois de enviar a empresa e a YNA conferir.'}
            </p>
          </Secao>
        )}
    </div>
  )
}

type Verificar = (item: GrupoVerif, status: MngVerifStatus, obs?: string) => Promise<void>

/* Perfil público, disponibilidade e vídeo — parte do cadastro, com pendência
   por campo e verificação por grupo. */
function SecoesPerfil({ d, editavel, onVerificar, onMudou, onAbrirVideo }: { d: MngProfissionalDetalhe; editavel: boolean; onVerificar: Verificar; onMudou: () => Promise<void>; onAbrirVideo?: () => void }) {
  const c = d.cadastro
  const tipo = mngTiposProfissional.find((x) => x.id === d.tipo)
  const verif = (item: MngVerifItem) => (
    <VerificacaoSecao key={`${item}-${d.analise.itens[item]?.status}`} grupo={VERIF_ITEM_LABEL[item]} v={d.analise.itens[item] ?? { status: 'pendente' }} editavel={editavel}
      pendencias={pendenciasDoGrupo(d, item)} onSalvar={(st, obs) => onVerificar(item, st, obs)} />
  )
  const total = totalSlots(c.disponibilidade.atendimento)
  const min = tipo?.horasMinSemana ?? 0
  const dias = PRO_DIAS_SEMANA.filter((x) => c.disponibilidade.atendimento[x]?.active && c.disponibilidade.atendimento[x].times.length).length
  const declaracoes = tipo ? declaracoesCadastro(tipo) : []
  const video = d.cadastro.videoApresentacao

  return (
    <>
      {/* Perfil público */}
      <Secao id={ancoraItem('perfil-publico')} rodape={verif('perfil-publico')} titulo="Perfil público" icon="ph:user-circle-bold" hint="É o que o beneficiário lê antes de escolher o profissional. Confira o tom, a clareza e se não há contatos fora da plataforma.">
        <div className="grid grid-cols-2 gap-x-4 gap-y-3">
          {tipo && camposApresentacao(tipo).map((x) => (
            <PendenciaCampo key={x.id} d={d} secao="perfil-publico" alvo={`perfil:${x.id}`} campo={x} valor={c.perfil[x.id]} editavel={editavel} onMudou={onMudou} span>
              <CampoTipoValor c={x} v={c.perfil[x.id]} />
            </PendenciaCampo>
          ))}
          <PendenciaCampo d={d} secao="perfil-publico" alvo="conta:instagram" campo={{ id: 'instagram', label: 'Instagram', tipo: 'text', obrigatorio: false, visibilidade: 'publico' }}
            valor={c.instagram} editavel={editavel} onMudou={onMudou}>
            <p className="break-words text-[13.5px] text-ink">{c.instagram || '—'}</p>
          </PendenciaCampo>
          <div>
            <p className="mb-1 text-[11px] uppercase tracking-wide text-ink-muted">Libras</p>
            <p className="text-[13.5px] text-ink">{rotuloLibras(c.libras)}</p>
          </div>
          <div>
            <p className="mb-1 text-[11px] uppercase tracking-wide text-ink-muted">Idiomas</p>
            <div className="flex flex-wrap gap-1.5">{c.idiomas.length ? c.idiomas.map((i) => <span key={i.id} className="rounded-pill bg-surface-2 px-2.5 py-0.5 text-[11.5px] text-ink-secondary">{i.idioma} · {i.nivel}</span>) : <span className="text-[13px] text-ink-muted">—</span>}</div>
          </div>
        </div>
      </Secao>

      {/* Requisitos e disponibilidade */}
      <Secao id={ancoraItem('disponibilidade')} rodape={verif('disponibilidade')} titulo="Requisitos e disponibilidade" icon="ph:calendar-check-bold" hint="A disponibilidade precisa atender ao mínimo semanal do tipo.">
        <Subtitulo>Declarações do candidato</Subtitulo>
        <ul className="mb-4 flex flex-col gap-1.5">
          {declaracoes.map((x) => {
            const ok = c.declaracoes.includes(x.id)
            return (
              <li key={x.id} className="flex items-start gap-2 text-[13px] text-ink">
                <Icon icon={ok ? 'ph:check-circle-bold' : 'ph:x-circle-bold'} width={16} className={`mt-px shrink-0 ${ok ? 'text-success-ink' : 'text-danger-ink'}`} aria-hidden />{x.texto}
              </li>
            )
          })}
        </ul>
        <PendenciaCampo d={d} secao="disponibilidade" alvo="disponibilidade" editavel={editavel} onMudou={onMudou}
          campo={{ id: 'disponibilidade', label: 'Disponibilidade semanal', tipo: 'text', obrigatorio: true, visibilidade: 'interno' }} valor={c.disponibilidade.atendimento}>
          <div className={`mb-3 flex flex-wrap items-center gap-x-5 gap-y-1 rounded-lg border p-3.5 ${min > 0 && total < min ? 'border-danger/30 bg-danger-bg' : 'border-success/30 bg-success-bg'}`}>
            <div>
              <p className="font-heading text-[28px] font-bold leading-none text-ink">{total}<span className="ml-1 text-[14px] font-semibold text-ink-secondary">h por semana</span></p>
              <p className="mt-1 text-[12px] text-ink-secondary">em {dias} dia{dias === 1 ? '' : 's'}</p>
            </div>
            {min > 0 && <p className={`text-[13px] font-semibold ${total >= min ? 'text-success-ink' : 'text-danger-ink'}`}>{total >= min ? `Atende o mínimo de ${min} h` : `Abaixo do mínimo de ${min} h`}</p>}
          </div>
          <div className="flex flex-col gap-1.5">
            {PRO_DIAS_SEMANA.map((dia) => {
              const x = c.disponibilidade.atendimento[dia]
              const ts = x?.active ? x.times : []
              return (
                <div key={dia} className="flex items-start gap-3">
                  <span className={`w-9 shrink-0 pt-0.5 font-heading text-[13px] font-semibold ${ts.length ? 'text-ink' : 'text-ink-muted'}`}>{dia}</span>
                  <div className="flex flex-1 flex-wrap gap-1">{ts.length ? ts.map((t) => <span key={t} className="rounded-pill bg-primary-50 px-2 py-0.5 font-mono text-[11.5px] font-medium text-primary dark:text-primary-300">{t}</span>) : <span className="text-[13px] text-ink-muted">—</span>}</div>
                </div>
              )
            })}
          </div>
        </PendenciaCampo>
      </Secao>

      {/* Vídeo de apresentação */}
      <Secao id={ancoraItem('video')} rodape={video ? verif('video') : undefined} acao={video && onAbrirVideo ? (
        <button type="button" onClick={onAbrirVideo} className="inline-flex items-center gap-1.5 rounded-pill border border-primary/40 px-3 py-1 text-[12.5px] font-semibold text-primary transition-colors hover:bg-primary-50 dark:text-primary-300">
          <Icon icon="ph:arrows-out-bold" width={14} aria-hidden /> Conferir em tela cheia
        </button>
      ) : undefined} titulo="Vídeo de apresentação" icon="ph:video-camera-bold" hint="Confira áudio, luz, enquadramento, duração (1 a 1min30) e se o roteiro foi seguido.">
        <PendenciaCampo d={d} secao="video" alvo="video" editavel={editavel} onMudou={onMudou}
          campo={{ id: 'video', label: 'Vídeo de apresentação', tipo: 'file', obrigatorio: true, visibilidade: 'publico' }} valor={video?.nome}>
          {video ? (
            <button type="button" onClick={onAbrirVideo} disabled={!onAbrirVideo} aria-label="Abrir o vídeo na conferência em tela cheia" className="relative block aspect-video w-full max-w-lg overflow-hidden rounded-lg bg-ink text-left">
              {d.fotoUrl && <img src={d.fotoUrl} alt="" className="h-full w-full object-cover opacity-70" />}
              <span className="absolute left-1/2 top-1/2 flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-primary"><Icon icon="ph:play-fill" width={24} aria-hidden /></span>
              <span className="absolute bottom-0 inset-x-0 flex items-center justify-between bg-gradient-to-t from-black/70 to-transparent px-3 pb-2.5 pt-6 text-[12.5px] text-white">
                <span className="truncate">{video.nome}</span>
                {video.duracao !== undefined && <span className="font-mono">{Math.floor(video.duracao / 60)}:{String(Math.round(video.duracao % 60)).padStart(2, '0')}</span>}
              </span>
            </button>
          ) : <p className="text-[13px] text-ink-muted">Nenhum vídeo enviado.</p>}
        </PendenciaCampo>
      </Secao>
    </>
  )
}

/* Empresa e dados bancários — no cadastro (quem já tinha CNPJ) ou na
   conferência à parte (quem foi aprovado sem empresa e a enviou depois). */
function SecaoEmpresa({ d, editavel, onVerificar, onMudou, onAbrirCartao }: {
  d: MngProfissionalDetalhe; editavel: boolean; onVerificar: Verificar; onMudou: () => Promise<void>; onAbrirCartao?: () => void
}) {
  const c = d.cadastro
  // Dados bancários: fora do alcance de quem só conduz a entrevista.
  const { pode } = useMng()
  const verConta = pode('processo.ver') || pode('profissionais.ver')
  const dado = (chave: string, label: string, valor: string, span?: boolean) => (
    <PendenciaCampo key={chave} d={d} secao="empresa" alvo={`empresa:${chave}`} campo={{ id: chave, label, tipo: 'text', obrigatorio: true, visibilidade: 'interno' }}
      valor={valor} editavel={editavel} onMudou={onMudou} span={span}>
      <p className="break-words text-[13.5px] text-ink">{valor || '—'}</p>
    </PendenciaCampo>
  )
  return (
    <Secao id={ancoraItem('empresa')} titulo="Empresa e dados bancários" icon="ph:buildings-bold"
      hint="Confira no cartão CNPJ: situação ativa, atividade compatível, o profissional como sócio e que não é MEI. A conta precisa estar no nome da empresa."
      rodape={<VerificacaoSecao key={`empresa-${d.analise.itens.empresa?.status}`} grupo={VERIF_ITEM_LABEL.empresa} v={d.analise.itens.empresa ?? { status: 'pendente' }} editavel={editavel}
        pendencias={pendenciasDoGrupo(d, 'empresa')} onSalvar={(st, obs) => onVerificar('empresa', st, obs)} />}>
      <Subtitulo>Empresa</Subtitulo>
      <div className="mb-4 grid grid-cols-2 gap-x-4 gap-y-3">
        {dado('cnpj', 'CNPJ', c.cnpj)}
        {dado('razaoSocial', 'Razão social', c.razaoSocial)}
        <PendenciaCampo d={d} secao="empresa" alvo="empresa:cartaoCnpj" span rotulo={!(onAbrirCartao && c.cartaoCnpj)} editavel={editavel} onMudou={onMudou}
          campo={{ id: 'cartaoCnpj', label: 'Cartão CNPJ', tipo: 'file', obrigatorio: true, visibilidade: 'interno' }} valor={c.cartaoCnpj}>
          <CampoTipoValor c={{ id: 'cartao', label: 'Cartão CNPJ', tipo: 'file', obrigatorio: true, visibilidade: 'interno' }} v={c.cartaoCnpj} onAbrir={onAbrirCartao} />
        </PendenciaCampo>
      </div>
      <Subtitulo>Conta para os pagamentos</Subtitulo>
      {!verConta ? <p className="text-[13px] text-ink-secondary">Visível só para quem tem acesso ao Processo seletivo.</p> : <div className="grid grid-cols-2 gap-x-4 gap-y-3">
        {dado('banco', 'Banco', c.banco, true)}
        {dado('agencia', 'Agência', c.agencia)}
        {dado('conta', 'Conta com dígito', c.conta)}
        {dado('pixChave', 'Chave PIX', c.pixChave, true)}
      </div>}
      <CienciaParceiro em={c.cienciaParceiroEm} />
    </Secao>
  )
}

/* Conferência da empresa enviada depois da aprovação. */
function EmpresaReview({ d, editavel, onVerificar, onMudou }: { d: MngProfissionalDetalhe; editavel: boolean; onVerificar: Verificar; onMudou: () => Promise<void> }) {
  if (d.status === 'aprovado' || d.status === 'empresa-expirada') {
    return (
      <Secao titulo="Empresa e dados bancários" icon="ph:buildings-bold">
        <p className="flex items-start gap-2 rounded-lg border border-border bg-surface-2/60 px-3.5 py-3 text-[13px] leading-snug text-ink-secondary">
          <Icon icon="ph:hourglass-medium-bold" width={16} className="mt-px shrink-0 text-ink-muted" aria-hidden />
          {d.status === 'empresa-expirada'
            ? `O prazo para enviar a empresa terminou em ${fmtData(d.analise.prazoEmpresa)} sem o envio.`
            : `O profissional ainda não enviou a empresa (prazo até ${fmtData(d.analise.prazoEmpresa)}). Ele foi indicado ao parceiro contábil (Dr. Finanças) para abrir o CNPJ.`}
        </p>
        <CienciaParceiro em={d.cadastro.cienciaParceiroEm} />
      </Secao>
    )
  }
  return <div className="mt-1 flex flex-col gap-4"><SecaoEmpresa d={d} editavel={editavel} onVerificar={onVerificar} onMudou={onMudou} /></div>
}

/** Ciência dada antes de ver a oferta do parceiro contábil: abrir empresa não garante a contratação. */
function CienciaParceiro({ em }: { em?: string }) {
  if (!em) return null
  return (
    <p className="mt-3 flex items-start gap-2 text-[12.5px] leading-snug text-ink-secondary">
      <Icon icon="ph:check-square-bold" width={15} className="mt-px shrink-0 text-success-ink" aria-hidden />
      Em {fmtData(em)}, antes de ver a oferta do Dr. Finanças, declarou ciência de que abrir empresa não garante a contratação pela YNA.
    </p>
  )
}

function Subtitulo({ children }: { children: React.ReactNode }) {
  return <p className="mb-2 text-[12px] font-semibold text-ink">{children}</p>
}

/* Inativar (motivo obrigatório, sai dos atendimentos) ou reativar, com prévia do e-mail. */
function ContaModal({ acao, d, onClose, onFeito }: { acao: 'inativar' | 'reativar' | null; d: MngProfissionalDetalhe; onClose: () => void; onFeito: () => Promise<void> }) {
  const [motivo, setMotivo] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const [salvando, setSalvando] = useState(false)
  const [previa, setPrevia] = useState(false)
  if (!acao) return null
  const inativar = acao === 'inativar'
  const fechar = () => { setMotivo(''); setErro(null); setPrevia(false); onClose() }
  const confirmar = async () => {
    setSalvando(true)
    const r = await mngProfissionalService.mudarConta(d.id, acao, motivo)
    setSalvando(false)
    if (!r.ok) { setErro(r.erro); return }
    setMotivo(''); setPrevia(false)
    await onFeito()
  }
  return (
    <Modal open title={inativar ? `Inativar ${d.nome}` : `Reativar ${d.nome}`} onClose={fechar} size={previa ? 'lg' : 'default'}>
      <div className="flex flex-col gap-4">
        <p className="text-[13.5px] leading-relaxed text-ink-secondary">
          {inativar
            ? 'O profissional deixa de aparecer para os beneficiários e não recebe novos atendimentos. Ele recebe um e-mail avisando e continua conseguindo entrar na conta. Você pode reativá-lo depois.'
            : 'O profissional volta a aparecer para os beneficiários e recebe um e-mail para conferir a agenda e o perfil antes de voltar a atender.'}
        </p>
        <label className="block">
          <span className="mb-1.5 block text-[13px] font-semibold text-ink">
            {inativar ? <>Motivo <span className="font-normal text-ink-muted">(vai no e-mail como recado da equipe e fica no histórico)</span></> : <>Observação <span className="font-normal text-ink-muted">(opcional · fica no histórico)</span></>}
          </span>
          <textarea rows={2} value={motivo} onChange={(e) => { setMotivo(e.target.value); setErro(null) }} className="w-full rounded border-[1.5px] border-border bg-surface px-3 py-2 text-sm text-ink outline-none focus:border-primary"
            placeholder={inativar ? 'Ex.: a pedido do profissional, por licença até março.' : undefined} />
        </label>
        <div>
          <button type="button" onClick={() => setPrevia((v) => !v)} className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-primary hover:underline dark:text-primary-300">
            <Icon icon={previa ? 'ph:caret-up-bold' : 'ph:envelope-simple-bold'} width={14} aria-hidden /> {previa ? 'Ocultar prévia do e-mail' : 'Ver prévia do e-mail'}
          </button>
          {previa && <div className="mt-2"><EmailPreview email={montarEmail(inativar ? 'conta-inativada' : 'conta-reativada', { nome: d.nome, mensagem: motivo.trim() || undefined })} para={d.cadastro.email} /></div>}
        </div>
        {erro && <p role="alert" className="text-[12.5px] font-medium text-danger-ink">{erro}</p>}
        <div className="flex gap-2">
          <Button variant="ghost" onClick={fechar}>Cancelar</Button>
          <Button fullWidth variant={inativar ? 'danger' : 'primary'} disabled={salvando || (inativar && !motivo.trim())} onClick={() => void confirmar()}>
            {salvando ? 'Salvando…' : inativar ? 'Inativar profissional' : 'Reativar profissional'}
          </Button>
        </div>
      </div>
    </Modal>
  )
}

/* Histórico da conta do habilitado: habilitação, inativações e reativações. */
function HistoricoConta({ d }: { d: MngProfissionalDetalhe }) {
  const eventos = d.analise.decisoes.filter((x) => x.tipo === 'inativar' || x.tipo === 'reativar')
  return (
    <section className="rounded-lg border border-border bg-surface p-4">
      <h3 className="mb-2 font-heading text-[14px] font-semibold text-ink">Histórico da conta</h3>
      <ol className="flex flex-col gap-2.5">
        {[...eventos].reverse().map((x, i) => (
          <li key={i} className="text-[12.5px] leading-snug">
            <p className="font-medium text-ink">{DECISAO_LABEL[x.tipo]} <span className="font-normal text-ink-muted">· {fmtData(x.em)} · {x.por}</span></p>
            {x.motivo && <p className="mt-0.5 text-ink-secondary">{x.motivo}</p>}
          </li>
        ))}
        {d.habilitadoEm && <li className="text-[12.5px] font-medium text-ink">Habilitado <span className="font-normal text-ink-muted">· {fmtData(d.habilitadoEm)}</span></li>}
      </ol>
    </section>
  )
}

/* Dados cadastrados de quem já está habilitado: só leitura, sem as
   orientações de conferência nem a verificação por grupo. */
const Leitura = createContext(false)

function Secao({ id, titulo, icon, hint: dica, acao, rodape: verificacao, children }: { id?: string; titulo: string; icon: string; hint?: string; acao?: React.ReactNode; rodape?: React.ReactNode; children: React.ReactNode }) {
  const leitura = useContext(Leitura)
  const hint = leitura ? undefined : dica
  const rodape = leitura ? undefined : verificacao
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
function CampoLinha({ label, value, span }: { label: string; value: string; span?: boolean }) {
  return (
    <div className={span ? 'col-span-2' : undefined}>
      <dt className="text-[11px] uppercase tracking-wide text-ink-muted">{label}</dt>
      <dd className="break-words text-[13.5px] text-ink">{value}</dd>
    </div>
  )
}
