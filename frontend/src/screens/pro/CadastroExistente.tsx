import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Icon } from '@iconify/react'
import { Button } from '../../components/Button'
import { FlowCabecalho } from '../../components/CardFlow'
import { HOJE, PRAZO_AJUSTE_DIAS, fmtData, somaDias } from '../../data/ajustesCadastro'
import { usePro } from '../../contexts/ProContext'
import { ETAPAS_CADASTRO } from './ProCad01Wizard'
import type { AjustePro, RascunhoCadastro } from '../../contexts/ProContext'

/* Aviso de cadastro existente, quando o profissional volta (pelo convite ou
   ao entrar no cadastro):
   - em andamento: parou no meio; continuar de onde parou ou começar do zero;
   - ajuste: a YNA pediu ajustes e o prazo ainda corre;
   - expirado: o prazo dos ajustes venceu; retomar (novo prazo) ou do zero.
   "Começar do zero" pede confirmação: apaga o cadastro, mantém a conta. */
export type SituacaoExistente =
  | { tipo: 'andamento'; rascunho: RascunhoCadastro }
  | { tipo: 'ajuste' | 'expirado'; ajuste: AjustePro }

export function CadastroExistente({ situacao, onContinuar, onDoZero }: { situacao: SituacaoExistente; onContinuar: () => void; onDoZero: () => void }) {
  const [confirmar, setConfirmar] = useState(false)
  const s = situacao
  const n = s.tipo === 'andamento' ? 0 : s.ajuste.pendencias.length
  const ajustes = n === 1 ? '1 ajuste' : `${n} ajustes`

  const cab = s.tipo === 'andamento'
    ? {
        icon: 'ph:note-pencil-bold', rotulo: 'Cadastro em andamento', titulo: 'Você já começou o seu cadastro',
        desc: <>Você parou na etapa {s.rascunho.etapa + 1} de {ETAPAS_CADASTRO.length}, <strong className="font-semibold text-ink">{ETAPAS_CADASTRO[s.rascunho.etapa]}</strong>, em {fmtData(s.rascunho.em)}. O que você já preencheu está guardado.</>,
        continuar: 'Continuar de onde parei',
      }
    : s.tipo === 'ajuste'
    ? {
        icon: 'ph:arrow-u-up-left-bold', rotulo: 'Ajustes pendentes', titulo: 'Seu cadastro está aguardando ajustes',
        desc: <>A equipe da YNA pediu {ajustes} em {fmtData(s.ajuste.rodada.enviadaEm)}. Você tem até <strong className="font-semibold text-ink">{fmtData(s.ajuste.rodada.prazo)}</strong> para enviar.</>,
        continuar: 'Corrigir meu cadastro',
      }
    : {
        icon: 'ph:timer-bold', rotulo: 'Cadastro expirado', titulo: 'O prazo do seu cadastro terminou',
        desc: <>Pedimos {ajustes} em {fmtData(s.ajuste.rodada.enviadaEm)}, e o prazo terminou em {fmtData(s.ajuste.rodada.prazo)}. Seus dados continuam guardados: você pode retomar o cadastro, com um novo prazo de 15 dias, ou começar do zero.</>,
        continuar: 'Retomar o cadastro',
      }

  return (
    <div>
      <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-pill bg-primary-50 text-primary dark:text-primary-300">
        <Icon icon={cab.icon} width={24} aria-hidden />
      </span>
      <FlowCabecalho rotulo={cab.rotulo} titulo={cab.titulo} desc={cab.desc} />

      {!confirmar ? (
        <div className="flex flex-col gap-2.5">
          <Button size="lg" fullWidth iconRight="ph:arrow-right-bold" onClick={onContinuar}>{cab.continuar}</Button>
          <Button variant="ghost" fullWidth iconLeft="ph:arrow-counter-clockwise-bold" onClick={() => setConfirmar(true)}>Começar do zero</Button>
        </div>
      ) : (
        <div role="alertdialog" aria-label="Começar do zero" className="rounded-lg border border-danger/25 bg-danger-bg p-4">
          <p className="flex items-center gap-2 text-[14px] font-semibold text-danger-ink"><Icon icon="ph:warning-bold" width={17} aria-hidden /> Apagar o que você já preencheu?</p>
          <p className="mt-1.5 text-[13px] leading-relaxed text-ink">
            O cadastro começa de novo, desde a primeira etapa. Os dados, documentos e fotos que você enviou serão apagados. Os dados da sua conta (nome, CPF, e-mail e WhatsApp) continuam.
          </p>
          <div className="mt-3 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="ghost" onClick={() => setConfirmar(false)}>Voltar</Button>
            <Button variant="danger" iconLeft="ph:trash-bold" onClick={onDoZero}>Apagar e começar do zero</Button>
          </div>
        </div>
      )}
    </div>
  )
}

/** Situação do cadastro do profissional ao voltar, e as ações do aviso. */
export function useCadastroExistente() {
  const navigate = useNavigate()
  const { rascunho, ajuste, setAjuste, reiniciarCadastro } = usePro()
  const situacao: SituacaoExistente | null = ajuste?.situacao === 'expirado' ? { tipo: 'expirado', ajuste }
    : ajuste?.situacao === 'aguardando' ? { tipo: 'ajuste', ajuste }
    : rascunho && rascunho.etapa > 0 ? { tipo: 'andamento', rascunho }
    : null
  const continuar = () => {
    if (!situacao) return
    if (situacao.tipo === 'andamento') { navigate('/pro/cadastro/etapas', { state: { retomar: true } }); return }
    if (situacao.tipo === 'expirado') {
      // Retomar: os mesmos ajustes, com um novo prazo de 15 dias a partir de hoje.
      setAjuste({ ...situacao.ajuste, situacao: 'aguardando', rodada: { ...situacao.ajuste.rodada, prazo: somaDias(HOJE, PRAZO_AJUSTE_DIAS) } })
    }
    navigate('/pro/cadastro/ajustes')
  }
  const doZero = () => { reiniciarCadastro(); navigate('/pro/cadastro/intro', { replace: true }) }
  return { situacao, continuar, doZero }
}
