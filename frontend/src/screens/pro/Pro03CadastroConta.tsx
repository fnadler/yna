import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Icon } from '@iconify/react'
import { FlowCabecalho, FlowCard, FlowNav } from '../../components/CardFlow'
import { Input } from '../../components/Input'
import { usePro } from '../../contexts/ProContext'
import { contaPorEmail } from '../../data/contasProfissional'
import { Modal } from '../../components/Modal'

/* PRO-03 — Criação da conta do profissional (tela única).
   Identidade + acesso num só passo. Os dados da PJ, o perfil clínico e a
   formação são coletados depois, no cadastro do perfil (PRO-CAD-01). */
export function Pro03CadastroConta() {
  const { cadastro, updateCadastro, setContaCriada } = usePro()
  const [documento, setDocumento] = useState<'termos' | 'privacidade' | null>(null)
  const [saving, setSaving] = useState(false)
  const navigate = useNavigate()

  const [form, setForm] = useState({
    nome: cadastro.nomeCompleto,
    cpf: '',
    email: '',
    telefone: '',
    password: '',
    confirmPassword: '',
    aceite: false,
  })
  const update = (key: string, value: string | boolean) => setForm((f) => ({ ...f, [key]: value }))

  const handleBack = () => navigate('/pro/apresentacao/3')

  const jaTemConta = /\S+@\S+\.\S+/.test(form.email) && !!contaPorEmail(form.email)
  const invalid =
    saving || jaTemConta ||
    form.nome.trim().length < 3 ||
    form.cpf.replace(/\D/g, '').length !== 11 ||
    form.telefone.replace(/\D/g, '').length < 10 ||
    !/\S+@\S+\.\S+/.test(form.email) ||
    form.password.length < 8 ||
    form.password !== form.confirmPassword ||
    !form.aceite

  const handleSubmit = async () => {
    if (invalid) return
    setSaving(true)
    await new Promise((r) => setTimeout(r, 600))
    setSaving(false)
    updateCadastro({ nomeCompleto: form.nome.trim(), cpf: form.cpf, email: form.email.trim(), telefone: form.telefone, })
    // A conta passa a existir: o login reconhece este e-mail e leva de volta para onde parou.
    setContaCriada({ nome: form.nome.trim(), email: form.email.trim() })
    navigate('/pro/conta-criada')
  }

  const ctaLabel = saving ? 'Criando conta…' : 'Criar conta'

  return (
    <>
    <FlowCard>
      <FlowCabecalho rotulo="Sua conta" titulo="Crie sua conta" desc="Já preenchemos o que recebemos da indicação. Confirme seus dados e defina uma senha de acesso." />
        <div className="flex flex-col gap-5">
          <Input label="Nome completo" value={form.nome} onChange={(e) => update('nome', e.target.value)} />
          <div className="grid gap-5 sm:grid-cols-2">
            <Input label="CPF" value={form.cpf} onChange={(e) => update('cpf', e.target.value)} placeholder="000.000.000-00" inputMode="numeric" />
            <Input label="WhatsApp" type="tel" inputMode="tel" value={form.telefone} onChange={(e) => update('telefone', e.target.value)} placeholder="(11) 90000-0000" tooltip="A equipe da YNA usa para falar com você, inclusive para agendar a entrevista." />
          </div>
          <Input label="E-mail" type="email" value={form.email} onChange={(e) => update('email', e.target.value)} tooltip="Para acessar a plataforma e receber avisos." />
          {/* E-mail que já tem conta: em vez de criar outra, entra e continua de onde parou. */}
          {jaTemConta && (
            <div role="alert" className="-mt-2 flex items-start gap-2.5 rounded-lg border border-primary/30 bg-primary-50 px-3.5 py-3 text-[13px] leading-snug text-ink">
              <Icon icon="ph:user-circle-check-bold" width={18} className="mt-px shrink-0 text-primary dark:text-primary-300" aria-hidden />
              <span>Este e-mail já tem uma conta na YNA. <button type="button" onClick={() => navigate(`/pro/entrar?email=${encodeURIComponent(form.email.trim())}`)} className="font-semibold text-primary underline dark:text-primary-300">Entre com a sua senha</button> para continuar de onde parou.</span>
            </div>
          )}
          <div className="grid gap-5 sm:grid-cols-2">
            <Input label="Senha" type="password" value={form.password} onChange={(e) => update('password', e.target.value)} placeholder="Mínimo 8 caracteres" />
            <Input
              label="Confirmar senha"
              type="password"
              value={form.confirmPassword}
              onChange={(e) => update('confirmPassword', e.target.value)}
              error={form.confirmPassword && form.password !== form.confirmPassword ? 'As senhas não coincidem' : undefined}
            />
          </div>

          {/* Só o checkbox marca o aceite; os nomes dos documentos abrem o texto. */}
          <div className="flex items-start gap-3 rounded-lg border border-border bg-surface p-4">
            <span className="relative mt-0.5 flex h-5 w-5 shrink-0">
              <input
                id="aceite-termos"
                type="checkbox"
                checked={form.aceite}
                onChange={(e) => update('aceite', e.target.checked)}
                className="peer h-5 w-5 cursor-pointer appearance-none rounded-[6px] border-[1.5px] border-border-strong bg-surface transition-colors checked:border-primary checked:bg-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              />
              <Icon icon="ph:check-bold" width={12} className="pointer-events-none absolute left-1 top-1 hidden text-white peer-checked:block" aria-hidden />
            </span>
            <p className="text-[13px] leading-relaxed text-ink-secondary">
              <label htmlFor="aceite-termos" className="cursor-pointer">Li e aceito os</label>{' '}
              <button type="button" onClick={() => setDocumento('termos')} className="font-semibold text-primary underline underline-offset-2 dark:text-primary-300">Termos do Profissional</button>
              {' '}e a{' '}
              <button type="button" onClick={() => setDocumento('privacidade')} className="font-semibold text-primary underline underline-offset-2 dark:text-primary-300">Política de Privacidade</button>
              {' '}da YNA.
            </p>
          </div>
        </div>
      <FlowNav onAnterior={handleBack} onProximo={handleSubmit} proximo={ctaLabel} proximoIcon="ph:check-bold" desabilitado={invalid} />
    </FlowCard>
      <Modal open={documento !== null} title={documento === 'termos' ? 'Termos do Profissional' : 'Política de Privacidade'} onClose={() => setDocumento(null)} size="lg">
        <p className="mb-3 rounded-sm bg-surface-2 p-3 text-[13px] text-ink-secondary">
          Documento jurídico em redação, de responsabilidade do jurídico da YNA. Esta área vai exibir o texto integral, com âncoras por seção.
        </p>
        {documento === 'termos' ? (
          <>
            <h3 className="mb-1 font-semibold text-ink">1. A relação com a YNA</h3>
            <p className="mb-3">Você presta serviço à YNA como pessoa jurídica, com autonomia técnica, seguindo o código de ética do seu conselho.</p>
            <h3 className="mb-1 font-semibold text-ink">2. Habilitação</h3>
            <p className="mb-3">Para atender, o seu cadastro passa por análise de documentos e entrevista. A YNA pode pedir documentos atualizados a qualquer momento.</p>
            <h3 className="mb-1 font-semibold text-ink">3. Sigilo</h3>
            <p>O que acontece nos atendimentos é sigiloso. A empresa do beneficiário nunca recebe informação individual.</p>
          </>
        ) : (
          <>
            <h3 className="mb-1 font-semibold text-ink">1. Que dados coletamos</h3>
            <p className="mb-3">Dados de identificação, documentos, formação, dados da empresa e bancários, usados para habilitar você e fazer os pagamentos.</p>
            <h3 className="mb-1 font-semibold text-ink">2. Seus direitos (LGPD)</h3>
            <p>Você pode acessar, corrigir e pedir a exclusão dos seus dados, respeitadas as obrigações legais de guarda.</p>
          </>
        )}
      </Modal>
    </>
  )
}
