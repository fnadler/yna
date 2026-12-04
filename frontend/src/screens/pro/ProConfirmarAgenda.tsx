import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Icon } from '@iconify/react'
import { CardPagina, FlowCabecalho, FlowCard, FlowNav } from '../../components/CardFlow'
import { usePro } from '../../contexts/ProContext'
import { proContaService } from '../../data/contasProfissional'
import { Disponibilidade, disponibilidadeOk } from './CadastroPartes'

/* PRO-ABERTURA — A plataforma abriu para os atendimentos. Antes de aparecer
   para os beneficiários, o habilitado confirma os horários (a rotina pode ter
   mudado desde o cadastro) e diz que revisou o perfil. */
export function ProConfirmarAgenda() {
  const navigate = useNavigate()
  const { cadastro, disponibilidade, setDisponibilidade, setAbertura } = usePro()
  const [grade, setGrade] = useState(disponibilidade.atendimento)
  const [perfilOk, setPerfilOk] = useState(false)
  const [salvando, setSalvando] = useState(false)
  const ok = disponibilidadeOk(grade) && perfilOk
  const confirmar = async () => {
    if (!ok) return
    setSalvando(true)
    await proContaService.confirmarAgenda(cadastro.email)
    setSalvando(false)
    setDisponibilidade({ ...disponibilidade, atendimento: grade })
    setAbertura('confirmada')
    navigate('/pro/perfil')
  }
  return (
    <CardPagina ajuda>
      <FlowCard>
        <FlowCabecalho rotulo="Abertura da plataforma" titulo="Confirme a sua agenda"
          desc="A YNA abriu para os atendimentos. Confira os horários em que você pode atender: eles são os que os beneficiários vão ver para agendar." />
        <Disponibilidade value={grade} onChange={setGrade} />
        <div className="mt-6 rounded-lg border border-border p-4">
          <p className="flex items-center gap-2 text-[13.5px] font-semibold text-ink"><Icon icon="ph:user-circle-bold" width={17} className="text-primary dark:text-primary-300" aria-hidden /> Seu perfil</p>
          <p className="mt-1 text-[12.5px] leading-snug text-ink-secondary">Apresentação, como você trabalha, linhas teóricas, áreas de atuação e vídeo. É o que o beneficiário lê antes de escolher você.</p>
          <button type="button" onClick={() => window.open('/pro/perfil', '_blank')} className="mt-2 inline-flex items-center gap-1.5 text-[12.5px] font-medium text-primary hover:underline dark:text-primary-300">
            <Icon icon="ph:arrow-square-out-bold" width={14} aria-hidden /> Revisar meu perfil (abre em outra aba)
          </button>
          <label className="mt-3 flex items-start gap-2.5 text-[13px] text-ink">
            <input type="checkbox" checked={perfilOk} onChange={(e) => setPerfilOk(e.target.checked)} className="mt-0.5 h-4 w-4 rounded border-border text-primary focus:ring-primary" />
            Revisei o meu perfil e ele está atualizado.
          </label>
        </div>
        <FlowNav onAnterior={() => navigate('/pro/cadastro/processo')} onProximo={() => void confirmar()} proximo={salvando ? 'Confirmando…' : 'Confirmar e aparecer'} proximoIconLeft="ph:check-bold" desabilitado={!ok || salvando} />
      </FlowCard>
    </CardPagina>
  )
}
