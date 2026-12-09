import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Icon } from '@iconify/react'
import { FlowCabecalho, FlowCard, FlowNav } from '../../components/CardFlow'
import { usePro } from '../../contexts/ProContext'
import { declaracoesCadastro, tipoProfissionalAtivo } from '../../data/tiposProfissional'
import { CadastroExistente, useCadastroExistente } from './CadastroExistente'
import { ParceiroContabil } from './CadastroPartes'
import { ETAPAS_CADASTRO } from './ProCad01Wizard'

/* PRO-CAD-00 — Introdução do cadastro. Explica o que ter em mãos, as etapas
   e o que vem depois (análise + entrevista). O candidato confirma os
   requisitos mínimos (declarações) antes de começar. Quem não tem empresa
   pode enviar o cadastro e abrir o CNPJ depois, com o parceiro contábil. */
const tipo = tipoProfissionalAtivo
const PRECISA = [
  { icon: 'ph:identification-card-bold', txt: 'Documento com foto (RG ou CNH)' },
  { icon: 'ph:camera-bold', txt: 'Um celular ou computador com câmera, para tirar a selfie e as fotos dos documentos' },
  ...(tipo.exigeConselho ? [{ icon: 'ph:seal-check-bold', txt: `Registro no ${tipo.conselho} e certidão de regularidade` }] : []),
  { icon: 'ph:graduation-cap-bold', txt: 'Diploma (impresso ou digital), currículo e certificados' },
  { icon: 'ph:video-camera-bold', txt: 'Um lugar silencioso e com boa luz, para gravar um vídeo de apresentação de 1 minuto (se preferir, grave depois, antes de enviar o cadastro)' },
  { icon: 'ph:buildings-bold', txt: 'Se já tiver empresa: cartão CNPJ e os dados da conta bancária dela' },
]

export function ProCad00Intro() {
  const navigate = useNavigate()
  const { cadastro, updateCadastro } = usePro()
  const [ajuda, setAjuda] = useState(false)
  const declaracoes = declaracoesCadastro(tipo)
  const marcadas = cadastro.declaracoes
  const toggle = (id: string) => updateCadastro({ declaracoes: marcadas.includes(id) ? marcadas.filter((x) => x !== id) : [...marcadas, id] })
  const podeComecar = declaracoes.every((d) => marcadas.includes(d.id))
  // Cadastro já iniciado (ou com ajuste/expirado): pergunta se continua ou começa do zero.
  const existente = useCadastroExistente()
  if (existente.situacao) {
    return <FlowCard><CadastroExistente situacao={existente.situacao} onContinuar={existente.continuar} onDoZero={existente.doZero} /></FlowCard>
  }

  return (
    <FlowCard>
      <FlowCabecalho
        rotulo="Cadastro do profissional"
        titulo="Vamos começar o seu cadastro"
        desc={`A YNA precisa conhecer você, conferir a sua habilitação e montar o seu perfil. São ${ETAPAS_CADASTRO.length} etapas curtas, cerca de 20 minutos. Tenha em mãos:`}
      />

        <ul className="flex flex-col gap-2.5">
          {PRECISA.map((p) => (
            <li key={p.txt} className="flex items-start gap-2.5 text-[13.5px] text-ink">
              <Icon icon={p.icon} width={18} className="mt-0.5 shrink-0 text-primary dark:text-primary-300" aria-hidden />
              {p.txt}
            </li>
          ))}
        </ul>

        {/* Não tem empresa? */}
        <div className="mt-5 rounded-lg border border-border bg-surface p-4">
          <button onClick={() => setAjuda((v) => !v)} className="flex w-full items-center justify-between gap-2 text-left">
            <span className="flex items-center gap-2 text-[13.5px] font-semibold text-ink"><Icon icon="ph:question-bold" width={16} className="text-primary dark:text-primary-300" aria-hidden /> Ainda não tenho empresa</span>
            <Icon icon={ajuda ? 'ph:caret-up-bold' : 'ph:caret-down-bold'} width={14} className="text-ink-secondary" aria-hidden />
          </button>
          {ajuda && (
            <div className="mt-3 border-t border-border pt-3">
              <p className="mb-3 text-[13px] leading-relaxed text-ink-secondary">Tudo bem: você pode fazer o cadastro e ser aprovado sem empresa. Para começar a atender, a empresa precisa estar aberta e com conta no nome dela.</p>
              <ParceiroContabil semEmpresa />
            </div>
          )}
        </div>

        {/* Requisitos mínimos */}
        <fieldset className="mt-6 rounded-lg border border-border bg-surface p-4">
          <legend className="px-1 text-[13.5px] font-semibold text-ink">Antes de começar, confirme</legend>
          <div className="mt-1 flex flex-col gap-2">
            {declaracoes.map((d) => {
              const on = marcadas.includes(d.id)
              return (
                <button key={d.id} type="button" role="checkbox" aria-checked={on} onClick={() => toggle(d.id)} className="flex items-start gap-3 rounded-lg px-1 py-1 text-left">
                  <span className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-[6px] border-[1.5px] transition-colors ${on ? 'border-primary bg-primary text-white' : 'border-border-strong bg-surface'}`}>
                    {on && <Icon icon="ph:check-bold" width={12} aria-hidden />}
                  </span>
                  <span className="text-[13.5px] leading-snug text-ink">{d.texto}</span>
                </button>
              )
            })}
          </div>
          {!podeComecar && <p className="mt-2 text-[12px] text-ink-muted">Esses são os requisitos mínimos para atender na YNA.</p>}
        </fieldset>
      <FlowNav onAnterior={() => navigate('/pro/conta-criada')} onProximo={() => navigate('/pro/cadastro/etapas')} proximo="Começar cadastro" desabilitado={!podeComecar} />
    </FlowCard>
  )
}
