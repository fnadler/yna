import { useNavigate } from 'react-router-dom'
import { Button } from '../../components/Button'
import { FlowCabecalho, FlowCard } from '../../components/CardFlow'

/* PRO-LEMBRETES — Destino do link "Não quero mais receber estes lembretes",
   nos e-mails a quem não enviou o cadastro. Para só a régua de lembretes. */
export function ProPararLembretes() {
  const navigate = useNavigate()
  return (
    <FlowCard>
      <FlowCabecalho rotulo="Lembretes" titulo="Você não vai mais receber estes lembretes"
        desc="O seu cadastro continua salvo, e você pode voltar quando quiser. Só avisamos por e-mail o que for necessário, como a exclusão dos seus dados por falta de acesso." />
      <Button size="lg" fullWidth iconRight="ph:arrow-right-bold" onClick={() => navigate('/pro/entrar')}>Continuar meu cadastro</Button>
    </FlowCard>
  )
}
