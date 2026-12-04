import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Icon } from '@iconify/react'
import { Button } from '../../components/Button'
import { CardPagina, FlowCabecalho, FlowCard, FlowNav } from '../../components/CardFlow'
import { usePro } from '../../contexts/ProContext'
import { DadosEmpresa, empresaCompleta } from './CadastroPartes'
import { HOJE, fmtData } from '../../data/ajustesCadastro'

/* PRO-EMPRESA — Envio da empresa por quem foi aprovado sem CNPJ. O resto do
   cadastro já foi aprovado; falta só a empresa e a conta no nome dela. Ao
   enviar, a YNA confere (pode pedir ajustes, no mesmo fluxo de pendências) e
   libera o profissional para atender. */
export function ProEmpresa() {
  const navigate = useNavigate()
  const { cadastro, updateCadastro, etapa, setEtapa, prazoEmpresa } = usePro()
  // Prazo vencido: não envia mais; o andamento explica e indica falar com a YNA.
  const vencido = !!prazoEmpresa && HOJE > prazoEmpresa
  const [enviado, setEnviado] = useState(false)
  // Abre já com "tenho empresa": é o que ele veio informar.
  useEffect(() => { if (cadastro.temCnpj !== true) updateCadastro({ temCnpj: true }) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  // Empresa já enviada: acompanha pela tela de andamento.
  useEffect(() => { if ((etapa !== 'empresa-pendente' || vencido) && !enviado) navigate('/pro/cadastro/processo', { replace: true }) }, [etapa, enviado, vencido, navigate])
  if (enviado) return <EmpresaEnviada />

  const enviar = () => { if (!empresaCompleta(cadastro)) return; setEtapa('empresa-validacao'); setEnviado(true) }

  return (
    <CardPagina exitTo="/pro/cadastro/processo" ajuda>
      <FlowCard>
        <FlowCabecalho rotulo="Empresa e dados bancários" titulo="Informe a sua empresa"
          desc={`Seu cadastro já foi aprovado. Falta só a empresa: com ela conferida, você fica habilitado para atender na YNA.${prazoEmpresa ? ` Envie até ${fmtData(prazoEmpresa)}.` : ''}`} />
        <DadosEmpresa cadastro={cadastro} atualizar={updateCadastro} comEscolha={false} />
        <FlowNav onAnterior={() => navigate('/pro/cadastro/processo')} onProximo={enviar} proximo="Enviar para a YNA" proximoIconLeft="ph:paper-plane-tilt-bold" desabilitado={!empresaCompleta(cadastro)} />
      </FlowCard>
    </CardPagina>
  )
}

/* Empresa enviada: aguarda a conferência da YNA (mesmo modelo de transição). */
function EmpresaEnviada() {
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
            <Icon icon="ph:buildings-bold" width={30} className="text-primary" aria-hidden />
          </div>
        </div>
      )}
      {phase === 'content' && (
        <div className="flex w-full max-w-xs md:max-w-md flex-col items-center gap-5">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/20 animate-yna-logo">
            <Icon icon="ph:buildings-bold" width={28} className="text-primary" aria-hidden />
          </div>
          <div className="w-full rounded-2xl bg-surface border border-border shadow p-7 md:p-10 flex flex-col items-center gap-6 animate-yna-slide-up">
            <div className="flex flex-col gap-3">
              <p className="font-mono text-[10.5px] font-medium uppercase tracking-[0.14em] text-ink">Empresa enviada</p>
              <h1 className="text-[34px] font-heading font-extralight leading-[1.08] tracking-[-0.03em] text-ink">
                Recebemos a sua<br /><span className="font-extrabold text-primary">empresa.</span>
              </h1>
              <p className="text-[15px] leading-relaxed text-ink-secondary">
                A equipe da YNA vai conferir o cartão CNPJ e a conta. Se estiver tudo certo, você fica habilitado para atender. Se precisar de algum ajuste, avisamos por e-mail.
              </p>
            </div>
            <div className="w-full animate-yna-slide-up animate-yna-delay-250">
              <Button variant="gradient" size="lg" fullWidth iconRight="ph:arrow-right-bold" onClick={() => navigate('/pro/cadastro/processo')}>Acompanhar o andamento</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
