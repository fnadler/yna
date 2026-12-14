import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Icon } from '@iconify/react'
import { Button } from '../../components/Button'
import { Modal } from '../../components/Modal'
import { EmailPreview } from '../../components/EmailPreview'
import { usePro } from '../../contexts/ProContext'
import { HOJE, SLA_ANALISE_DIAS_UTEIS, ajusteDemo, ajusteDemoEmpresa, diasEntre, fmtData, somaDias, somaDiasUteis } from '../../data/ajustesCadastro'
import { mngConfigCadastro } from '../../data/mngMock'
import { AjudaYna } from '../../components/AjudaYna'
import { montarEmail } from '../../data/emailsProfissional'
import { tipoProfissionalAtivo } from '../../data/tiposProfissional'
import { CadastroExistente, useCadastroExistente } from './CadastroExistente'
import { GravarVideo, ParceiroContabil } from './CadastroPartes'

/* PRO-CAD-02 — Andamento do processo, numa aprovação só: cadastro →
   análise e entrevista (com possíveis ajustes) → habilitado. Quem foi
   aprovado sem empresa passa por mais uma etapa: envia a empresa e a YNA
   confere (com possíveis ajustes). Mesmo modelo do "Conta criada":
   transição comemorativa → card com as etapas. Os botões de simulação só
   existem para percorrer o fluxo. */
type EtapaStatus = 'concluido' | 'atual' | 'aguardando' | 'acao' | 'nao-iniciado'
type Situacao =
  | 'enviado-inicial' | 'aguardando' | 'enviado' | 'expirado'                        // análise do cadastro
  | 'em-espera'                                                                      // aprovado, sem demanda para a entrevista
  | 'empresa-pendente' | 'empresa-expirada' | 'empresa-validacao' | 'ajuste-empresa' | 'empresa-reenviado' // empresa depois da aprovação
  | 'habilitado'

export function ProCad02Processo() {
  const [phase, setPhase] = useState<'celebrating' | 'leaving' | 'content'>('celebrating')
  const [email, setEmail] = useState(false)
  const [video, setVideo] = useState(false)
  const navigate = useNavigate()
  const { cadastro, updateCadastro, ajuste, setAjuste, etapa, setEtapa, empresaDepois, setEmpresaDepois, entrevista, setEntrevista, enviadoEm, prazoEmpresa, setPrazoEmpresa, abertura, setAbertura } = usePro()
  // Prazo da YNA para responder: SLA_ANALISE_DIAS_UTEIS dias úteis do envio.
  const respostaAte = somaDiasUteis(enviadoEm ?? HOJE, SLA_ANALISE_DIAS_UTEIS)
  const empresaVencida = etapa === 'empresa-pendente' && !!prazoEmpresa && HOJE > prazoEmpresa
  const existente = useCadastroExistente()

  useEffect(() => {
    const t1 = setTimeout(() => setPhase('leaving'), 1700)
    const t2 = setTimeout(() => setPhase('content'), 2200)
    return () => { clearTimeout(t1); clearTimeout(t2) }
  }, [])

  const daEmpresa = ajuste?.fase === 'empresa'
  const situacao: Situacao = etapa === 'habilitado' ? 'habilitado'
    : etapa === 'em-espera' ? 'em-espera'
    : etapa === 'empresa-validacao'
      ? (daEmpresa && ajuste?.situacao === 'aguardando' ? 'ajuste-empresa'
        : daEmpresa && ajuste?.situacao === 'enviado' ? 'empresa-reenviado'
        : daEmpresa && ajuste?.situacao === 'expirado' ? 'expirado'
        : 'empresa-validacao')
    : etapa === 'empresa-pendente' ? (empresaVencida ? 'empresa-expirada' : 'empresa-pendente')
    : ajuste?.situacao ?? 'enviado-inicial'
  const n = ajuste?.pendencias.length ?? 0
  const ajustes = n === 1 ? '1 ajuste' : `${n} ajustes`
  // Aprovado na análise e na entrevista (em espera, falta a entrevista).
  const aprovado = etapa !== 'analise' && etapa !== 'em-espera'
  // A etapa "Empresa" aparece para quem não tem empresa (ou foi aprovado sem ela).
  const comEtapaEmpresa = empresaDepois || (!aprovado && cadastro.temCnpj === false)

  const analise: { desc: string; status: EtapaStatus; rotulo?: string } = aprovado ? { desc: 'Cadastro e entrevista aprovados pela equipe.', status: 'concluido' }
    : situacao === 'em-espera' ? { desc: 'Cadastro aprovado. A entrevista é agendada quando houver demanda por novos profissionais.', status: 'aguardando', rotulo: 'Em espera' }
    : situacao === 'aguardando' ? { desc: `A equipe pediu ${ajustes} no seu cadastro. Prazo até ${fmtData(ajuste?.rodada.prazo)}.`, status: 'acao' }
    : situacao === 'enviado' ? { desc: `Você enviou os ajustes em ${fmtData(ajuste?.rodada.respondidaEm)}. A equipe confere em até ${SLA_ANALISE_DIAS_UTEIS} dias úteis e avisa você por e-mail.`, status: 'aguardando' }
    : entrevista?.faltou ? { desc: 'Você não compareceu à entrevista. Fale com a equipe da YNA para combinar uma nova data.', status: 'acao', rotulo: 'Remarcar' }
    : entrevista ? { desc: `Entrevista por vídeo em ${fmtData(entrevista.data)}, às ${entrevista.hora}.`, status: 'atual' }
    : { desc: `Nossa equipe confere os seus dados e documentos em até ${SLA_ANALISE_DIAS_UTEIS} dias úteis (até ${fmtData(respostaAte)}). Se o cadastro for aprovado, a entrevista é agendada quando houver demanda por novos profissionais.`, status: 'aguardando' }
  const empresa: { desc: string; status: EtapaStatus; rotulo?: string } = situacao === 'habilitado' ? { desc: 'Empresa e conta conferidas pela equipe.', status: 'concluido' }
    : situacao === 'empresa-pendente' ? { desc: `Envie o cartão CNPJ e a conta no nome da empresa${prazoEmpresa ? ` até ${fmtData(prazoEmpresa)} (${diasEntre(HOJE, prazoEmpresa)} dias)` : ''}.`, status: 'atual' }
    : situacao === 'empresa-expirada' ? { desc: `O prazo para enviar a empresa terminou em ${fmtData(prazoEmpresa ?? undefined)}.`, status: 'acao', rotulo: 'Prazo vencido' }
    : situacao === 'empresa-validacao' ? { desc: 'A equipe confere o cartão CNPJ e a conta da empresa.', status: 'aguardando' }
    : situacao === 'ajuste-empresa' ? { desc: `A equipe pediu ${ajustes} na empresa. Prazo até ${fmtData(ajuste?.rodada.prazo)}.`, status: 'acao' }
    : situacao === 'empresa-reenviado' ? { desc: `Você enviou os ajustes em ${fmtData(ajuste?.rodada.respondidaEm)}. A equipe vai conferir e avisa você por e-mail.`, status: 'aguardando' }
    : { desc: 'Depois da aprovação, informe a empresa e a conta no nome dela.', status: 'nao-iniciado' }

  const etapas: { titulo: string; desc: string; status: EtapaStatus; rotulo?: string }[] = [
    { titulo: 'Cadastro', desc: 'Seus dados foram enviados.', status: 'concluido' },
    { titulo: 'Análise e entrevista', ...analise },
    ...(comEtapaEmpresa ? [{ titulo: 'Empresa', ...empresa }] : []),
    { titulo: 'Habilitado', desc: situacao === 'habilitado' ? 'Você será avisado por e-mail quando a plataforma abrir para os atendimentos.' : 'Você fica habilitado para atender na YNA.', status: situacao === 'habilitado' ? 'concluido' : 'nao-iniciado' },
  ]

  const ICON: Record<EtapaStatus, { icon: string; cls: string }> = {
    concluido: { icon: 'ph:check-bold', cls: 'bg-success text-white' },
    atual: { icon: 'ph:dot-outline-fill', cls: 'bg-primary text-white' },
    aguardando: { icon: 'ph:hourglass-medium-bold', cls: 'bg-warning-bg text-warning-ink' },
    acao: { icon: 'ph:flag-bold', cls: 'bg-warning text-white' },
    'nao-iniciado': { icon: 'ph:circle-bold', cls: 'bg-surface-2 text-ink-muted' },
  }
  const LABEL: Record<EtapaStatus, string> = { concluido: 'Concluído', atual: 'Em andamento', aguardando: 'Aguardando', acao: 'Ajuste pedido', 'nao-iniciado': 'Não iniciado' }
  const CHIP: Record<EtapaStatus, string> = {
    concluido: 'bg-success-bg text-success-ink', aguardando: 'bg-warning-bg text-warning-ink', acao: 'bg-warning text-white',
    atual: 'bg-primary-50 text-primary dark:text-primary-300', 'nao-iniciado': 'bg-surface-2 text-ink-muted',
  }

  // Empresa pendente: o destaque do parceiro contábil ganha uma coluna no desktop.
  const comParceiro = situacao === 'empresa-pendente'
  const textos: Record<Exclude<Situacao, 'expirado'>, { rot: string; h1: React.ReactNode; p: string; icon: string }> = {
    'enviado-inicial': { rot: 'Cadastro enviado', icon: 'ph:paper-plane-tilt-bold', h1: <>Recebemos o seu<br /><span className="font-extrabold text-primary">cadastro.</span></>,
      p: cadastro.temCnpj === false
        ? 'Nossa equipe vai revisar as suas informações. Se o cadastro for aprovado, a próxima etapa é uma entrevista, agendada quando houver demanda por novos profissionais. A empresa fica para depois.'
        : 'Nossa equipe vai revisar as suas informações. Se o cadastro for aprovado, a próxima etapa é uma entrevista, agendada quando houver demanda por novos profissionais.' },
    'em-espera': { rot: 'Cadastro aprovado', icon: 'ph:hourglass-medium-bold', h1: <>Seu cadastro foi<br /><span className="font-extrabold text-primary">aprovado.</span></>,
      p: 'A próxima etapa é uma entrevista por vídeo. No momento, não temos demanda aberta para novos profissionais. Quando houver, entramos em contato por e-mail para agendar. Até lá, você não precisa fazer nada.' },
    aguardando: { rot: 'Ajustes pendentes', icon: 'ph:flag-bold', h1: <>Falta pouco<br /><span className="font-extrabold text-primary">para concluir.</span></>, p: `A equipe da YNA revisou o seu cadastro e precisa de ${ajustes}. Você tem até ${fmtData(ajuste?.rodada.prazo)} para enviar.` },
    enviado: { rot: 'Ajustes enviados', icon: 'ph:paper-plane-tilt-bold', h1: <>Recebemos os<br /><span className="font-extrabold text-primary">seus ajustes.</span></>, p: 'Seu cadastro voltou para a análise da equipe. Se estiver tudo certo, a próxima etapa é a entrevista, agendada quando houver demanda por novos profissionais.' },
    'empresa-expirada': { rot: 'Prazo vencido', icon: 'ph:timer-bold', h1: <>O prazo da<br /><span className="font-extrabold text-primary">empresa terminou.</span></>,
      p: 'O seu cadastro ficou parado porque a empresa não foi enviada no prazo. Se ainda quiser atender na YNA, fale com a equipe: podemos combinar um novo prazo.' },
    'empresa-pendente': { rot: 'Cadastro aprovado', icon: 'ph:check-circle-bold', h1: <>Seu cadastro foi<br /><span className="font-extrabold text-primary">aprovado.</span></>, p: 'Falta só a empresa. Quando ela estiver aberta, envie o cartão CNPJ e a conta no nome dela para começar a atender.' },
    'empresa-validacao': { rot: 'Empresa enviada', icon: 'ph:buildings-bold', h1: <>Falta só conferir<br /><span className="font-extrabold text-primary">a empresa.</span></>, p: 'A equipe da YNA vai conferir o cartão CNPJ e a conta. Se estiver tudo certo, você fica habilitado para atender. Se precisar de algum ajuste, avisamos por e-mail.' },
    'ajuste-empresa': { rot: 'Ajustes na empresa', icon: 'ph:flag-bold', h1: <>Falta pouco<br /><span className="font-extrabold text-primary">para começar.</span></>, p: `A equipe da YNA conferiu a sua empresa e precisa de ${ajustes}. Você tem até ${fmtData(ajuste?.rodada.prazo)} para enviar.` },
    'empresa-reenviado': { rot: 'Ajustes enviados', icon: 'ph:paper-plane-tilt-bold', h1: <>Recebemos os<br /><span className="font-extrabold text-primary">seus ajustes.</span></>, p: 'A equipe vai conferir a empresa de novo. Se estiver tudo certo, você fica habilitado para atender.' },
    habilitado: { rot: 'Conta ativa', icon: 'ph:rocket-launch-bold', h1: <>Sua conta está<br /><span className="font-extrabold text-primary">ativa.</span></>, p: 'A YNA aprovou o seu cadastro e você está habilitado(a) para atender. A plataforma ainda está sendo preparada para os atendimentos: assim que for liberada, avisamos você por e-mail.' },
  }
  const pend = ajuste?.pendencias.map((p) => ({ campo: p.campo.label, pedido: p.pedido })) ?? []
  const emailAtual = (situacao === 'aguardando' || situacao === 'ajuste-empresa') && ajuste
    ? montarEmail('ajuste-solicitado', { nome: cadastro.nomeCompleto, pendencias: pend, prazo: ajuste.rodada.prazo, mensagem: ajuste.rodada.mensagem })
    : (situacao === 'enviado' || situacao === 'empresa-reenviado') && ajuste ? montarEmail('ajustes-recebidos', { nome: cadastro.nomeCompleto, pendencias: pend })
    : situacao === 'em-espera' ? montarEmail('cadastro-em-espera', { nome: cadastro.nomeCompleto })
    : situacao === 'empresa-pendente' ? montarEmail('aguardando-empresa', { nome: cadastro.nomeCompleto, prazo: prazoEmpresa ?? undefined })
    : situacao === 'empresa-expirada' ? montarEmail('prazo-empresa-expirado', { nome: cadastro.nomeCompleto, prazo: prazoEmpresa ?? undefined })
    : situacao === 'habilitado' && abertura !== 'fechada' ? montarEmail('plataforma-aberta', { nome: cadastro.nomeCompleto })
    : situacao === 'habilitado' ? montarEmail(empresaDepois ? 'empresa-validada' : 'cadastro-aprovado', { nome: cadastro.nomeCompleto })
    : entrevista && !entrevista.faltou && situacao === 'enviado-inicial' ? montarEmail('entrevista-agendada', { nome: cadastro.nomeCompleto, entrevista })
    : entrevista?.faltou ? montarEmail('entrevista-falta', { nome: cadastro.nomeCompleto })
    : null

  const simularAjuste = () => setAjuste({ ...ajusteDemo(cadastro, tipoProfissionalAtivo), situacao: 'aguardando', fase: 'habilitacao' })
  const simularAjusteEmpresa = () => setAjuste({ ...ajusteDemoEmpresa(cadastro), situacao: 'aguardando', fase: 'empresa' })
  // Como se o pedido tivesse sido enviado há 16 dias: o prazo venceu ontem.
  const simularExpirar = () => ajuste && setAjuste({ ...ajuste, situacao: 'expirado', rodada: { ...ajuste.rodada, enviadaEm: somaDias(HOJE, -16), prazo: somaDias(HOJE, -1) } })
  // Aprovação depois da entrevista: com empresa, habilita; sem empresa, falta só ela.
  const simularAprovar = () => {
    setAjuste(null)
    setEntrevista(null)
    if (cadastro.temCnpj) setEtapa('habilitado')
    else { setEtapa('empresa-pendente'); setEmpresaDepois(true); setPrazoEmpresa(somaDias(HOJE, mngConfigCadastro.prazoEmpresaDias)) }
  }
  const simularEntrevista = () => setEntrevista({ data: somaDiasUteis(HOJE, 2), hora: '10:00', link: 'https://meet.google.com/yna-ent-2026' })
  // Sem demanda: cadastro aprovado, aguardando a YNA chamar para a entrevista.
  const simularEspera = () => { setAjuste(null); setEntrevista(null); setEtapa('em-espera') }
  const simularLiberar = () => { setAjuste(null); setEtapa('habilitado') }
  // Plataforma aberta: antes de aparecer, ele confirma a agenda e o perfil.
  if (abertura === 'confirmar') textos.habilitado = { rot: 'Plataforma aberta', icon: 'ph:rocket-launch-bold', h1: <>A YNA abriu para os<br /><span className="font-extrabold text-primary">atendimentos.</span></>,
    p: 'Antes de aparecer para os beneficiários, confirme os horários em que pode atender e revise o seu perfil. Leva poucos minutos.' }
  const t = situacao !== 'expirado' ? textos[situacao] : null

  return (
    <div className="relative flex min-h-dvh flex-col items-center justify-center overflow-x-hidden px-7 py-10 text-center bg-yna-gradient">
      {(phase === 'celebrating' || phase === 'leaving') && (
        <div className={`relative flex h-28 w-28 items-center justify-center transition-opacity duration-500 ${phase === 'leaving' ? 'opacity-0' : 'opacity-100'}`}>
          <div className="absolute inset-0 animate-ping rounded-full bg-primary/20" />
          <div className="absolute inset-4 animate-ping rounded-full bg-primary/25" style={{ animationDelay: '0.3s' }} />
          <div className="relative flex h-16 w-16 items-center justify-center rounded-full bg-primary/20">
            <Icon icon={t?.icon ?? 'ph:paper-plane-tilt-bold'} width={30} className="text-primary" aria-hidden />
          </div>
        </div>
      )}

      {phase === 'content' && situacao === 'expirado' && existente.situacao && (
        <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-7 text-left shadow animate-yna-slide-up md:p-9">
          <CadastroExistente situacao={existente.situacao} onContinuar={existente.continuar} onDoZero={existente.doZero} />
        </div>
      )}

      {phase === 'content' && t && (
        <div className={`flex w-full max-w-xs flex-col items-center gap-5 md:max-w-md ${comParceiro ? 'lg:max-w-[880px]' : ''}`}>
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/20 animate-yna-logo">
            <Icon icon={t.icon} width={28} className="text-primary" aria-hidden />
          </div>

          <div className="w-full rounded-2xl bg-surface border border-border shadow p-7 md:p-9 flex flex-col items-center gap-6 animate-yna-slide-up">
            <div className="flex flex-col gap-3">
              <p className="font-mono text-[10.5px] font-medium uppercase tracking-[0.14em] text-ink">{t.rot}</p>
              <h1 className="text-[34px] font-heading font-extralight leading-[1.08] tracking-[-0.03em] text-ink">{t.h1}</h1>
              <p className="mx-auto max-w-xl text-[15px] leading-relaxed text-ink-secondary">{t.p}</p>
            </div>

            {/* Com o parceiro (empresa pendente), no desktop: andamento e ações à
               esquerda, destaque do parceiro na coluna da direita. */}
            <div className={`w-full ${comParceiro ? 'grid gap-y-5 lg:grid-cols-2 lg:items-start lg:gap-x-10 lg:gap-y-0' : 'flex flex-col'}`}>
            <div className="flex flex-col gap-6">
            {/* Andamento do processo */}
            <ol className="w-full text-left">
              {etapas.map((e, i) => {
                const ic = ICON[e.status]
                return (
                  <li key={e.titulo} className="flex gap-3">
                    <div className="flex flex-col items-center">
                      <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${ic.cls}`}><Icon icon={ic.icon} width={16} aria-hidden /></span>
                      {i < etapas.length - 1 && <span className={`w-px flex-1 ${e.status === 'concluido' ? 'bg-success/40' : 'bg-border'}`} />}
                    </div>
                    <div className="pb-5">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-heading text-[14px] font-semibold text-ink">{e.titulo}</p>
                        <span className={`rounded-pill px-2 py-0.5 text-[10.5px] font-medium ${CHIP[e.status]}`}>{e.rotulo ?? LABEL[e.status]}</span>
                      </div>
                      <p className="mt-0.5 text-[12.5px] text-ink-secondary">{e.desc}</p>
                    </div>
                  </li>
                )
              })}
            </ol>

            <div className="w-full animate-yna-slide-up animate-yna-delay-250">
              {situacao === 'aguardando' && <Button variant="gradient" size="lg" fullWidth iconRight="ph:arrow-right-bold" onClick={() => navigate('/pro/cadastro/ajustes')}>Corrigir meu cadastro</Button>}
              {situacao === 'ajuste-empresa' && <Button variant="gradient" size="lg" fullWidth iconRight="ph:arrow-right-bold" onClick={() => navigate('/pro/cadastro/ajustes')}>Corrigir os dados da empresa</Button>}
              {situacao === 'empresa-pendente' && <Button variant="gradient" size="lg" fullWidth iconRight="ph:arrow-right-bold" onClick={() => navigate('/pro/empresa')}>Informar a minha empresa</Button>}
              {situacao === 'empresa-expirada' && <Button variant="gradient" size="lg" fullWidth iconLeft="ph:whatsapp-logo-bold" onClick={() => window.open('https://wa.me/551140002026', '_blank')}>Falar com a equipe da YNA</Button>}
              {situacao === 'habilitado' && abertura === 'confirmar' && <Button variant="gradient" size="lg" fullWidth iconRight="ph:arrow-right-bold" onClick={() => navigate('/pro/confirmar-agenda')}>Confirmar minha agenda</Button>}
              {situacao === 'habilitado' && abertura !== 'confirmar' && <Button variant="gradient" size="lg" fullWidth iconRight="ph:arrow-right-bold" onClick={() => navigate('/pro/home')}>Acessar minha conta</Button>}
              {/* Vídeo deixado para depois: envia daqui. Sem ele, o perfil não vai ao ar. */}
              {!cadastro.videoApresentacao && situacao !== 'empresa-expirada' && (
                <div className="mt-3 rounded-lg border border-warning/40 bg-warning-bg p-4 text-left">
                  <p className="flex items-center gap-2 font-heading text-[14px] font-semibold text-ink"><Icon icon="ph:video-camera-bold" width={17} className="text-warning-ink" aria-hidden /> Falta o seu vídeo de apresentação</p>
                  <p className="mt-1 text-[12.5px] leading-snug text-ink-secondary">O seu cadastro segue normalmente, mas o seu perfil só aparece para os beneficiários depois que a YNA conferir o vídeo.</p>
                  <Button variant="secondary" size="sm" className="mt-3" iconLeft="ph:upload-simple-bold" onClick={() => setVideo(true)}>Enviar o vídeo</Button>
                </div>
              )}
              {cadastro.videoApresentacao && video && (
                <p role="status" className="mt-3 rounded-lg bg-success-bg px-3.5 py-2.5 text-left text-[12.5px] text-success-ink">Recebemos o seu vídeo. A equipe da YNA confere antes de publicar no seu perfil.</p>
              )}
              {/* Entrevista agendada: link da chamada e como remarcar. */}
              {entrevista && !entrevista.faltou && (situacao === 'enviado-inicial' || situacao === 'enviado') && (
                <div className="rounded-lg border border-primary/30 bg-primary-50 p-4 text-left">
                  <p className="flex items-center gap-2 font-heading text-[14px] font-semibold text-ink"><Icon icon="ph:video-camera-bold" width={17} className="text-primary dark:text-primary-300" aria-hidden /> Entrevista em {fmtData(entrevista.data)}, às {entrevista.hora}</p>
                  <p className="mt-1 text-[12.5px] leading-snug text-ink-secondary">Por vídeo, cerca de 30 minutos. Use um lugar reservado, com câmera e microfone. Precisa remarcar? Fale com a equipe com antecedência.</p>
                  <a href={entrevista.link} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1.5 text-[13px] font-semibold text-primary no-underline hover:underline dark:text-primary-300"><Icon icon="ph:arrow-square-out-bold" width={15} aria-hidden /> Entrar na chamada</a>
                </div>
              )}
            </div>
            </div>
            {comParceiro && <div className="text-left lg:col-start-2 lg:row-span-2 lg:row-start-1"><ParceiroContabil semEmpresa /></div>}
            <div className={comParceiro ? 'lg:col-start-1' : ''}>
              <div className="mt-3"><AjudaYna className="text-[13px]" /></div>
              {emailAtual && (
                <button type="button" onClick={() => setEmail(true)} className="mt-3 inline-flex items-center gap-1.5 text-[13px] font-medium text-primary hover:underline dark:text-primary-300">
                  <Icon icon="ph:envelope-simple-bold" width={15} aria-hidden /> Ver o e-mail que você recebeu
                </button>
              )}

              {/* Simulação — só para percorrer o fluxo no protótipo */}
              {(situacao !== 'habilitado' || abertura === 'fechada') && (
                <div className="mt-5 rounded-lg border border-dashed border-border-strong px-3 py-3">
                  <p className="mb-2 text-[11px] font-medium uppercase tracking-wide text-ink-muted">Simulação do protótipo</p>
                  <div className="flex flex-col gap-2">
                    {situacao === 'habilitado' && <Button variant="secondary" size="sm" fullWidth iconLeft="ph:megaphone-bold" onClick={() => setAbertura('confirmar')}>Abertura da plataforma</Button>}
                    {(situacao === 'enviado-inicial' || situacao === 'enviado') && (
                      <>
                        {!entrevista && <Button variant="secondary" size="sm" fullWidth iconLeft="ph:calendar-check-bold" onClick={simularEntrevista}>Entrevista agendada pela YNA</Button>}
                        {entrevista && !entrevista.faltou && <Button variant="secondary" size="sm" fullWidth iconLeft="ph:user-minus-bold" onClick={() => setEntrevista({ ...entrevista, faltou: true })}>Falta na entrevista</Button>}
                        <Button variant="secondary" size="sm" fullWidth iconLeft="ph:fast-forward-bold" onClick={simularAprovar}>{cadastro.temCnpj ? 'Aprovação da YNA' : 'Aprovação da YNA (sem empresa)'}</Button>
                        {situacao === 'enviado-inicial' && !entrevista && <Button variant="secondary" size="sm" fullWidth iconLeft="ph:flag-bold" onClick={simularAjuste}>Pedido de ajuste da YNA</Button>}
                      </>
                    )}
                    {(situacao === 'enviado-inicial' || situacao === 'enviado') && !entrevista && <Button variant="secondary" size="sm" fullWidth iconLeft="ph:hourglass-medium-bold" onClick={simularEspera}>Cadastro aprovado, em espera</Button>}
                    {situacao === 'em-espera' && <Button variant="secondary" size="sm" fullWidth iconLeft="ph:calendar-check-bold" onClick={() => { setEtapa('analise'); simularEntrevista() }}>Entrevista agendada pela YNA</Button>}
                    {(situacao === 'aguardando' || situacao === 'ajuste-empresa') && <Button variant="secondary" size="sm" fullWidth iconLeft="ph:timer-bold" onClick={simularExpirar}>Fim do prazo de 15 dias</Button>}
                    {situacao === 'empresa-pendente' && <Button variant="secondary" size="sm" fullWidth iconLeft="ph:timer-bold" onClick={() => setPrazoEmpresa(somaDias(HOJE, -1))}>Fim do prazo da empresa</Button>}
                    {situacao === 'empresa-expirada' && <Button variant="secondary" size="sm" fullWidth iconLeft="ph:calendar-plus-bold" onClick={() => setPrazoEmpresa(somaDias(HOJE, 30))}>YNA prorroga o prazo (30 dias)</Button>}
                    {situacao === 'empresa-pendente' && <Button variant="ghost" size="sm" fullWidth onClick={() => { setEtapa('analise'); setEmpresaDepois(false) }}>Voltar ao estado anterior</Button>}
                    {(situacao === 'empresa-validacao' || situacao === 'empresa-reenviado') && (
                      <>
                        <Button variant="secondary" size="sm" fullWidth iconLeft="ph:fast-forward-bold" onClick={simularLiberar}>Empresa conferida pela YNA</Button>
                        {situacao === 'empresa-validacao' && <Button variant="secondary" size="sm" fullWidth iconLeft="ph:flag-bold" onClick={simularAjusteEmpresa}>Pedido de ajuste na empresa</Button>}
                      </>
                    )}
                  </div>
                </div>
              )}
            </div>
            </div>
          </div>
        </div>
      )}

      <Modal open={video && !cadastro.videoApresentacao} title="Vídeo de apresentação" onClose={() => setVideo(false)} size="lg">
        <div className="text-left"><GravarVideo cadastro={cadastro} atualizar={updateCadastro} /></div>
      </Modal>

      <Modal open={email && !!emailAtual} title="E-mail recebido" onClose={() => setEmail(false)} size="lg">
        {emailAtual && <div className="text-left"><EmailPreview email={emailAtual} para={cadastro.email} em={ajuste?.rodada.respondidaEm ?? ajuste?.rodada.enviadaEm} /></div>}
      </Modal>
    </div>
  )
}
