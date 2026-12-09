import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Icon } from '@iconify/react'
import { Button } from '../../components/Button'
import { FlowCard } from '../../components/CardFlow'
import { proInviteService } from '../../services/pro'
import { contaPorEmail } from '../../data/contasProfissional'
import { usePro } from '../../contexts/ProContext'
import { CadastroExistente, useCadastroExistente } from './CadastroExistente'

type State = 'loading' | 'valid' | 'usado' | 'invalid'

export function Pro01Convite() {
  const { token } = useParams<{ token: string }>()
  const navigate = useNavigate()
  const [state, setState] = useState<State>('loading')
  // Quem já tem cadastro (em andamento, com ajuste ou expirado) não recomeça pelo convite.
  const existente = useCadastroExistente()
  const { setConvite, convite } = usePro()

  useEffect(() => {
    let active = true
    proInviteService.validate(token ?? '').then((res) => {
      if (!active) return
      if (res.valid) {
        // Nome e e-mail do convite vão para a criação da conta.
        if (res.convite) setConvite(res.convite)
        // Já existe conta com o e-mail do convite (criada antes, neste navegador ou
        // na base): o convite conta como usado e leva ao login.
        setState(res.usado || (res.convite && contaPorEmail(res.convite.email)) ? 'usado' : 'valid')
      } else {
        setState('invalid')
        navigate('/pro/convite/invalido', { replace: true })
      }
    })
    return () => { active = false }
  }, [token, navigate]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <FlowCard>

      {state === 'loading' && (
        <div className="flex items-center gap-3 text-ink-secondary">
          <Icon icon="ph:spinner-gap-bold" width={20} className="animate-spin" aria-hidden />
          <span className="text-sm">Validando seu convite…</span>
        </div>
      )}

      {/* Convite já usado para criar uma conta: entra com ela, não cria outra. */}
      {state === 'usado' && !existente.situacao && (
        <div>
          <span className="flex h-12 w-12 items-center justify-center rounded-pill bg-primary-50 text-primary dark:text-primary-300">
            <Icon icon="ph:user-circle-check-bold" width={24} aria-hidden />
          </span>
          <h1 className="mt-5 font-heading text-[24px] font-medium leading-[1.15] tracking-[-0.02em] text-ink">Você já criou a sua conta com este convite</h1>
          <p className="mt-3 text-[15px] leading-relaxed text-ink-secondary">Entre com o seu e-mail e a sua senha para continuar o cadastro de onde parou.</p>
          <div className="mt-8">
            <Button size="lg" fullWidth iconRight="ph:arrow-right-bold" onClick={() => navigate(`/pro/entrar${convite ? `?email=${encodeURIComponent(convite.email)}` : ''}`)}>Entrar</Button>
          </div>
        </div>
      )}
      {(state === 'valid' || state === 'usado') && existente.situacao && (
        <CadastroExistente situacao={existente.situacao} onContinuar={existente.continuar} onDoZero={existente.doZero} />
      )}

      {state === 'valid' && !existente.situacao && (
        <div>
          <span className="flex h-12 w-12 items-center justify-center rounded-pill bg-primary-50 text-primary dark:text-primary-300">
            <Icon icon="ph:hand-waving-bold" width={24} aria-hidden />
          </span>
          <p className="mt-5 font-mono text-[10.5px] font-medium uppercase tracking-[0.14em] text-primary dark:text-primary-300">
            Convite · Indicação YNA
          </p>
          <h1 className="mt-2 font-heading text-[28px] font-medium leading-[1.1] tracking-[-0.02em] text-ink">
            {convite ? `${convite.nome.split(' ')[0]}, você foi indicado(a) para fazer parte da YNA` : 'Você foi indicado(a) para fazer parte da YNA'}
          </h1>
          <p className="mt-4 text-[15px] leading-relaxed text-ink-secondary">
            A YNA reconhece o seu trabalho e quer construir esse cuidado com você.
            Aqui você atende com autonomia, responsabilidade ética, suporte clínico e uma estrutura que respeita o seu ofício.
          </p>

          <div className="mt-8 flex flex-col gap-3">
            <Button size="lg" fullWidth iconRight="ph:arrow-right-bold" onClick={() => navigate('/pro/bem-vindo')}>
              Conhecer a YNA
            </Button>
            <Button variant="ghost" fullWidth onClick={() => navigate('/pro/entrar')}>
              Já tenho conta
            </Button>
          </div>
        </div>
      )}
    </FlowCard>
  )
}
