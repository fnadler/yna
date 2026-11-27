import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Icon } from '@iconify/react'
import { Button } from '../../components/Button'
import { CardPagina, FlowCard, FlowNav, FlowProgresso } from '../../components/CardFlow'
import { Pro11AgendaContent } from './Pro11Agenda'
import { CamposTipoEditor, CamposTipoView, CampoTipoInput, perfilValido } from '../../components/CamposTipo'
import { usePro } from '../../contexts/ProContext'
import { proOnboardingVideos, PRO_IDIOMAS, PRO_NIVEIS_IDIOMA } from '../../data/proMock'
import { camposApresentacao, camposAtuacao, tipoProfissionalAtivo } from '../../data/tiposProfissional'
import type { ProOnboardingVideo } from '../../data/proMock'
import type { ProCadastro, ProIdioma } from '../../types'

const inputCls = 'w-full rounded border-[1.5px] border-border bg-surface px-3.5 py-2.5 text-sm text-ink outline-none focus:border-primary'
const STEPS = ['Perfil', 'Dados bancários', 'Disponibilidade', 'Vídeo', 'Onboarding']
const coverClass: Record<ProOnboardingVideo['cover'], string> = {
  lavender: 'from-lavender to-primary-200', pink: 'from-pink to-yellow', blue: 'from-primary-200 to-primary',
  yellow: 'from-yellow to-pink', teal: 'from-primary-100 to-primary-300',
}

/* PRO-ATIVACAO — ativação da conta após aprovação: revisar perfil, confirmar
   disponibilidade, gravar vídeo e assistir aos vídeos de onboarding. */
export function ProAtivacao() {
  const { cadastro, updateCadastro } = usePro()
  const [step, setStep] = useState(0)
  const [vistos, setVistos] = useState<string[]>([])
  const [concluido, setConcluido] = useState(false)
  const marcarVisto = (id: string) => setVistos((v) => (v.includes(id) ? v : [...v, id]))
  const todosVistos = vistos.length === proOnboardingVideos.length
  const passoOk = step === 0 ? perfilAtivacaoOk(cadastro) : step === 1 ? financeiroOk(cadastro) : true

  if (concluido) return <AtivacaoSucesso />

  return (
    <CardPagina exitTo="/pro/home">
      <FlowCard key={step}>
        <FlowProgresso passo={step + 1} total={STEPS.length} rotulo={`Ativação da conta · ${STEPS[step]}`} />
        {step === 0 && <ConfigurarPerfil cadastro={cadastro} updateCadastro={updateCadastro} />}
        {step === 1 && <DadosBancarios cadastro={cadastro} updateCadastro={updateCadastro} />}
        {step === 2 && <ConfirmarDisponibilidade />}
        {step === 3 && <GravarVideo />}
        {step === 4 && <Onboarding vistos={vistos} onConcluirVideo={marcarVisto} />}

        {step < STEPS.length - 1
          ? <FlowNav onAnterior={() => setStep((s) => s - 1)} anteriorDesabilitado={step === 0} onProximo={() => setStep((s) => s + 1)} desabilitado={!passoOk} />
          : <FlowNav onAnterior={() => setStep((s) => s - 1)} onProximo={() => setConcluido(true)} proximo="Concluir ativação" proximoIconLeft="ph:check-circle-bold" desabilitado={!todosVistos} />}
      </FlowCard>
    </CardPagina>
  )
}

/* Tela de sucesso ao ativar a conta (mesmo modelo do "Conta criada"). */
function AtivacaoSucesso() {
  const navigate = useNavigate()
  const [phase, setPhase] = useState<'celebrating' | 'leaving' | 'content'>('celebrating')
  useEffect(() => {
    const t1 = setTimeout(() => setPhase('leaving'), 1700)
    const t2 = setTimeout(() => setPhase('content'), 2200)
    return () => { clearTimeout(t1); clearTimeout(t2) }
  }, [])

  return (
    <div className="relative flex h-dvh flex-col items-center justify-center overflow-hidden px-7 text-center bg-yna-gradient">
      {(phase === 'celebrating' || phase === 'leaving') && (
        <div className={`relative flex h-28 w-28 items-center justify-center transition-opacity duration-500 ${phase === 'leaving' ? 'opacity-0' : 'opacity-100'}`}>
          <div className="absolute inset-0 animate-ping rounded-full bg-primary/20" />
          <div className="absolute inset-4 animate-ping rounded-full bg-primary/25" style={{ animationDelay: '0.3s' }} />
          <div className="relative flex h-16 w-16 items-center justify-center rounded-full bg-primary/20">
            <Icon icon="ph:rocket-launch-bold" width={30} className="text-primary" aria-hidden />
          </div>
        </div>
      )}

      {phase === 'content' && (
        <div className="flex w-full max-w-xs md:max-w-md flex-col items-center gap-5">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/20 animate-yna-logo">
            <Icon icon="ph:rocket-launch-bold" width={28} className="text-primary" aria-hidden />
          </div>

          <div className="w-full rounded-2xl bg-surface border border-border shadow p-7 md:p-10 flex flex-col items-center gap-6 animate-yna-slide-up">
            <div className="flex flex-col gap-3">
              <p className="font-mono text-[10.5px] font-medium uppercase tracking-[0.14em] text-ink">Conta ativada</p>
              <h1 className="text-[34px] font-heading font-extralight leading-[1.08] tracking-[-0.03em] text-ink">
                Tudo pronto para<br />
                <span className="font-extrabold text-primary">atender.</span>
              </h1>
              <p className="text-[15px] leading-relaxed text-ink-secondary">
                Sua conta está ativa e o seu perfil já pode entrar nos matches dos beneficiários.
                Bem-vindo(a) à YNA.
              </p>
            </div>

            <div className="w-full animate-yna-slide-up animate-yna-delay-250">
              <Button variant="gradient" size="lg" fullWidth iconRight="ph:arrow-right-bold" onClick={() => navigate('/pro/home')}>
                Acessar a plataforma
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

/* ── Step 1 — Perfil público (apresentação, Instagram e idiomas) ──
   A atuação (gênero, linhas, áreas, público) veio do cadastro e foi
   analisada pela YNA; aqui o profissional completa o que o beneficiário lê. */
export const perfilAtivacaoOk = (c: ProCadastro) => perfilValido(camposApresentacao(tipoProfissionalAtivo), c.perfil)
function ConfigurarPerfil({ cadastro, updateCadastro }: { cadastro: ProCadastro; updateCadastro: (p: Partial<ProCadastro>) => void }) {
  const c = cadastro
  const setPerfil = (id: string, v: string | string[]) => updateCadastro({ perfil: { ...c.perfil, [id]: v } })
  const setIdiomas = (idiomas: ProIdioma[]) => updateCadastro({ idiomas })

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h2 className="font-heading text-lg font-semibold text-ink">Monte o seu perfil</h2>
        <p className="mt-1 text-[13px] text-ink-secondary">É o que o beneficiário lê antes de escolher você. Escreva como se estivesse conversando com ele.</p>
      </div>
      <CamposTipoEditor campos={camposApresentacao(tipoProfissionalAtivo)} perfil={c.perfil} onChange={setPerfil} />
      <Campo label="Instagram (opcional)"><input className={inputCls} value={c.instagram} onChange={(e) => updateCadastro({ instagram: e.target.value })} placeholder="@seuperfil" /></Campo>
      <div>
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-[13px] font-semibold text-ink">Idiomas em que você atende</h3>
          <button onClick={() => setIdiomas([...c.idiomas, { id: Math.random().toString(36).slice(2, 9), idioma: 'Inglês', nivel: 'Fluente' }])} className="inline-flex items-center gap-1 text-[12.5px] font-medium text-primary hover:underline dark:text-primary-300"><Icon icon="ph:plus-bold" width={13} aria-hidden /> Adicionar</button>
        </div>
        <div className="flex flex-col gap-2">
          {c.idiomas.map((it) => {
            const up = (patch: Partial<ProIdioma>) => setIdiomas(c.idiomas.map((x) => (x.id === it.id ? { ...x, ...patch } : x)))
            return (
              <div key={it.id} className="flex items-center gap-2">
                <select className={inputCls} value={it.idioma} onChange={(e) => up({ idioma: e.target.value })}>{PRO_IDIOMAS.map((i) => <option key={i}>{i}</option>)}</select>
                <select className={inputCls} value={it.nivel} onChange={(e) => up({ nivel: e.target.value })}>{PRO_NIVEIS_IDIOMA.map((n) => <option key={n}>{n}</option>)}</select>
                <button onClick={() => setIdiomas(c.idiomas.filter((x) => x.id !== it.id))} className="shrink-0 text-ink-muted hover:text-danger-ink" aria-label="Remover idioma"><Icon icon="ph:trash-bold" width={15} aria-hidden /></button>
              </div>
            )
          })}
        </div>
      </div>
      <Bloco titulo="Atuação (do seu cadastro)">
        <CamposTipoView campos={camposAtuacao(tipoProfissionalAtivo)} perfil={c.perfil} />
        <p className="mt-3 text-[12px] text-ink-muted">Para mudar estes dados, fale com a equipe da YNA. Eles fizeram parte da análise do seu cadastro.</p>
      </Bloco>
    </div>
  )
}

/* ── Step 2 — Dados bancários (conta da PJ) ── */
export const financeiroOk = (c: ProCadastro) => !c.temCnpj || Boolean(c.banco.trim() && c.agencia.trim() && c.conta.trim() && c.pixChave.trim() && c.contratoSocial)
function DadosBancarios({ cadastro, updateCadastro }: { cadastro: ProCadastro; updateCadastro: (p: Partial<ProCadastro>) => void }) {
  const c = cadastro
  if (!c.temCnpj) {
    return (
      <div>
        <h2 className="font-heading text-lg font-semibold text-ink">Dados bancários</h2>
        <div className="mt-3 rounded-lg border border-warning/30 bg-warning-bg p-4">
          <p className="flex items-center gap-2 text-[13.5px] font-semibold text-warning-ink"><Icon icon="ph:hourglass-medium-bold" width={16} aria-hidden /> Sua empresa ainda não foi registrada</p>
          <p className="mt-1.5 text-[13px] leading-relaxed text-ink-secondary">Você pode concluir a ativação agora. Quando o CNPJ estiver aberto, envie o cartão CNPJ para a equipe da YNA. Depois da confirmação, você informa a conta da empresa e passa a receber indicações.</p>
        </div>
      </div>
    )
  }
  return (
    <div className="flex flex-col gap-4">
      <div>
        <h2 className="font-heading text-lg font-semibold text-ink">Dados bancários</h2>
        <p className="mt-1 text-[13px] text-ink-secondary">A conta precisa estar no nome da empresa ({c.razaoSocial || 'sua PJ'} · {c.cnpj}). É para ela que a YNA faz os pagamentos.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo label="Banco"><input className={inputCls} value={c.banco} onChange={(e) => updateCadastro({ banco: e.target.value })} /></Campo>
        <Campo label="Agência"><input className={inputCls} value={c.agencia} onChange={(e) => updateCadastro({ agencia: e.target.value })} /></Campo>
        <Campo label="Conta"><input className={inputCls} value={c.conta} onChange={(e) => updateCadastro({ conta: e.target.value })} /></Campo>
        <Campo label="Chave PIX"><input className={inputCls} value={c.pixChave} onChange={(e) => updateCadastro({ pixChave: e.target.value })} /></Campo>
      </div>
      <CampoTipoInput c={{ id: 'contrato-social', label: 'Contrato social', tipo: 'file', obrigatorio: true, visibilidade: 'interno', ajuda: 'Ou o requerimento de empresário, em PDF.' }} valor={c.contratoSocial} onChange={(v) => updateCadastro({ contratoSocial: (v as string) || undefined })} />
    </div>
  )
}

/* ── Step 2 — Confirmar disponibilidade (reusa a config da agenda) ── */
function ConfirmarDisponibilidade() {
  return (
    <div>
      <h2 className="font-heading text-lg font-semibold text-ink">Confirme sua disponibilidade</h2>
      <p className="mt-1 text-[13px] text-ink-secondary">Revise os horários de atendimento e o plantão. Você poderá ajustar quando quiser na Agenda.</p>
      <div className="-mx-6 mt-3 md:-mx-9">
        <Pro11AgendaContent onClose={() => { /* navegação pelo rodapé do wizard */ }} hideBloqueios hideSave />
      </div>
    </div>
  )
}

/* ── Step 3 — Gravar vídeo de apresentação ── */
function GravarVideo() {
  const [enviado, setEnviado] = useState(false)
  const orientacoes = [
    { icon: 'ph:frame-corners-bold', t: 'Enquadramento', d: 'Rosto centralizado, do peito para cima, com espaço acima da cabeça.' },
    { icon: 'ph:sun-bold', t: 'Iluminação', d: 'Luz natural de frente; evite janelas atrás de você.' },
    { icon: 'ph:device-mobile-bold', t: 'Orientação', d: 'Grave na horizontal (deitado), em boa resolução.' },
    { icon: 'ph:armchair-bold', t: 'Cenário', d: 'Fundo neutro e organizado, sem ruído.' },
    { icon: 'ph:timer-bold', t: 'Duração', d: 'Entre 60 e 90 segundos.' },
  ]
  const roteiro = ['Seu nome e formação', 'Suas áreas de atuação e abordagem', 'Como são as suas sessões', 'Uma mensagem de acolhimento para quem procura ajuda']
  return (
    <div>
      <h2 className="font-heading text-lg font-semibold text-ink">Grave seu vídeo de apresentação</h2>
      <p className="mt-1 text-[13px] text-ink-secondary">É o primeiro contato do beneficiário com você. Siga as orientações abaixo.</p>

      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        {orientacoes.map((o) => (
          <div key={o.t} className="flex items-start gap-2.5 rounded-lg border border-border bg-surface-2/40 p-3">
            <Icon icon={o.icon} width={18} className="mt-0.5 shrink-0 text-primary dark:text-primary-300" aria-hidden />
            <div><p className="text-[13px] font-semibold text-ink">{o.t}</p><p className="text-[12px] text-ink-secondary">{o.d}</p></div>
          </div>
        ))}
      </div>

      <div className="mt-4 rounded-lg border border-border bg-surface p-4">
        <p className="mb-2 flex items-center gap-1.5 text-[13px] font-semibold text-ink"><Icon icon="ph:list-checks-bold" width={16} className="text-primary dark:text-primary-300" aria-hidden /> O que dizer no vídeo</p>
        <ul className="flex flex-col gap-1.5">{roteiro.map((r, i) => <li key={i} className="flex items-center gap-2 text-[13px] text-ink"><span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary-50 font-mono text-[10px] font-bold text-primary dark:text-primary-300">{i + 1}</span>{r}</li>)}</ul>
      </div>

      {enviado ? (
        <div className="mt-4 flex items-center gap-2 rounded-lg border border-success/30 bg-success-bg px-4 py-3 text-[13px] text-success"><Icon icon="ph:check-circle-bold" width={16} aria-hidden /> Vídeo enviado — nossa equipe fará a curadoria.</div>
      ) : (
        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <Button variant="secondary" iconLeft="ph:video-camera-bold" className="flex-1" onClick={() => setEnviado(true)}>Gravar agora</Button>
          <Button variant="secondary" iconLeft="ph:upload-simple-bold" className="flex-1" onClick={() => setEnviado(true)}>Enviar arquivo</Button>
        </div>
      )}
    </div>
  )
}

/* ── Step 4 — Vídeos de onboarding (modelo de curso, com conclusão sequencial) ──
   Cada vídeo só libera o próximo depois de concluído; a ativação só pode ser
   concluída após todos serem assistidos. */
function Onboarding({ vistos, onConcluirVideo }: { vistos: string[]; onConcluirVideo: (id: string) => void }) {
  const total = proOnboardingVideos.length
  const [ativoId, setAtivoId] = useState(proOnboardingVideos[0].id)
  const ativoIdx = proOnboardingVideos.findIndex((v) => v.id === ativoId)
  const ativo = proOnboardingVideos[ativoIdx]
  const isVisto = (id: string) => vistos.includes(id)
  const desbloqueado = (i: number) => i === 0 || isVisto(proOnboardingVideos[i - 1].id)
  const proximo = proOnboardingVideos[ativoIdx + 1]
  const todos = vistos.length === total

  const concluirAtivo = () => {
    onConcluirVideo(ativo.id)
    if (proximo) setAtivoId(proximo.id)
  }

  return (
    <div>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-heading text-lg font-semibold text-ink">Vídeos de onboarding</h2>
          <p className="mt-1 text-[13px] text-ink-secondary">Assista a todos os vídeos para conhecer a plataforma antes de começar a atender.</p>
        </div>
        <span className="shrink-0 rounded-pill bg-surface-2 px-2.5 py-1 font-mono text-[11.5px] font-medium text-ink-secondary">{vistos.length}/{total}</span>
      </div>

      {/* Vídeo em destaque */}
      <div className="mt-4">
        <div className={`relative flex aspect-video items-center justify-center rounded-lg bg-gradient-to-br ${coverClass[ativo.cover]}`}>
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-white/25 text-white"><Icon icon="ph:play-fill" width={26} aria-hidden /></span>
          {isVisto(ativo.id) && (
            <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-pill bg-black/35 px-2 py-0.5 text-[11px] font-medium text-white"><Icon icon="ph:check-bold" width={12} aria-hidden /> Assistido</span>
          )}
        </div>
        <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="font-heading text-[15px] font-semibold text-ink">{ativo.titulo}</p>
            <p className="text-[12.5px] text-ink-secondary">{ativo.descricao} · {ativo.duracao}</p>
          </div>
          {!isVisto(ativo.id) ? (
            <Button size="sm" variant="secondary" className="w-full shrink-0 sm:w-auto" iconLeft="ph:check-bold" onClick={concluirAtivo}>Marcar como assistido</Button>
          ) : proximo && !isVisto(proximo.id) ? (
            <Button size="sm" variant="secondary" className="w-full shrink-0 sm:w-auto" iconRight="ph:arrow-right-bold" onClick={() => setAtivoId(proximo.id)}>Próximo vídeo</Button>
          ) : null}
        </div>
      </div>

      {/* Playlist */}
      <div className="mt-4">
        <p className="mb-2 font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-ink-muted">Playlist do onboarding</p>
        <ul className="flex flex-col divide-y divide-border overflow-hidden rounded-lg border border-border">
          {proOnboardingVideos.map((v, i) => {
            const visto = isVisto(v.id)
            const livre = desbloqueado(i)
            const ativoAqui = ativoId === v.id
            return (
              <li key={v.id}>
                <button
                  disabled={!livre}
                  onClick={() => livre && setAtivoId(v.id)}
                  className={`flex w-full items-center gap-3 px-3 py-2.5 text-left transition-colors ${ativoAqui ? 'bg-primary-50' : livre ? 'hover:bg-surface-hover' : 'cursor-not-allowed opacity-60'}`}
                >
                  <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white ${visto ? 'bg-success' : `bg-gradient-to-br ${coverClass[v.cover]}`}`}>
                    <Icon icon={visto ? 'ph:check-bold' : livre ? (ativoAqui ? 'ph:play-fill' : 'ph:play-bold') : 'ph:lock-simple-bold'} width={14} aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1"><span className="block truncate text-[13px] font-medium text-ink">{i + 1}. {v.titulo}</span><span className="block text-[11.5px] text-ink-muted">{visto ? 'Concluído' : livre ? v.duracao : 'Bloqueado'}</span></span>
                </button>
              </li>
            )
          })}
        </ul>
      </div>

      <div className={`mt-4 flex items-center gap-2 rounded-lg border px-4 py-3 text-[13px] ${todos ? 'border-success/30 bg-success-bg text-success' : 'border-border bg-surface-2/40 text-ink-secondary'}`}>
        <Icon icon={todos ? 'ph:check-circle-bold' : 'ph:info-bold'} width={16} className="shrink-0" aria-hidden />
        {todos ? 'Você concluiu todos os vídeos. Já pode ativar a sua conta.' : 'Assista a todos os vídeos para liberar a conclusão da ativação.'}
      </div>
    </div>
  )
}

/* ── Helpers ── */
function Bloco({ titulo, onEdit, children }: { titulo: string; onEdit?: () => void; children: React.ReactNode }) {
  return (
    <section className="rounded-lg border border-border bg-surface p-4">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="font-heading text-[14px] font-semibold text-ink">{titulo}</h3>
        {onEdit && <button onClick={onEdit} className="inline-flex items-center gap-1 text-[12.5px] font-medium text-primary hover:underline dark:text-primary-300"><Icon icon="ph:pencil-simple-bold" width={13} aria-hidden /> Editar</button>}
      </div>
      {children}
    </section>
  )
}
function Campo({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block"><span className="mb-1.5 block text-[13px] font-semibold text-ink">{label}</span>{children}</label>
}
