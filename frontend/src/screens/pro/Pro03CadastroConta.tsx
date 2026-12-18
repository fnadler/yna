import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Icon } from '@iconify/react'
import { FlowCabecalho, FlowCard, FlowNav } from '../../components/CardFlow'
import { Input } from '../../components/Input'
import { usePro } from '../../contexts/ProContext'
import { contaPorCpf, contaPorEmail } from '../../data/contasProfissional'
import { cpfValido, emailOculto, mascaraCpf, soDigitos } from '../../lib/cpf'
import { mascaraTelefone, telefoneValido } from '../../lib/telefone'
import { proInviteService } from '../../services/pro'
import { emailDeOutroPortal } from '../../services/mng'
import { Button } from '../../components/Button'
import { Modal } from '../../components/Modal'
import { CriteriosSenha, senhaForte } from '../../components/CriteriosSenha'

/* PRO-03 — Criação da conta do profissional.
   1) dados e senha: nome e e-mail vêm do convite (o e-mail fica travado,
   com a opção de usar outro); CPF validado e sem conta repetida;
   2) confirmação do e-mail por código de 6 dígitos — todo o processo é
   comunicado por e-mail. Os dados da PJ, o perfil clínico e a formação são
   coletados depois, no cadastro do perfil (PRO-CAD-01). */
export function Pro03CadastroConta() {
  const { cadastro, updateCadastro, setContaCriada, convite } = usePro()
  const [passo, setPasso] = useState<'dados' | 'codigo'>('dados')
  const [outroEmail, setOutroEmail] = useState(false)
  const emailTravado = Boolean(convite?.email) && !outroEmail
  const [documento, setDocumento] = useState<'termos' | 'privacidade' | null>(null)
  const [saving, setSaving] = useState(false)
  const navigate = useNavigate()

  const [form, setForm] = useState({
    nome: convite?.nome ?? cadastro.nomeCompleto,
    cpf: '',
    email: convite?.email ?? '',
    telefone: '',
    password: '',
    confirmPassword: '',
    aceite: false,
  })
  // Erro do telefone só depois de sair do campo: enquanto digita, 10 dígitos ainda podem virar um celular.
  const [telTocado, setTelTocado] = useState(false)
  const update = (key: string, value: string | boolean) => setForm((f) => ({ ...f, [key]: value }))

  const handleBack = () => navigate('/pro/apresentacao/3')

  const jaTemConta = /\S+@\S+\.\S+/.test(form.email) && !!contaPorEmail(form.email)
  // E-mail de quem já acessa o Admin YNA ou o Portal Empresa: precisa ser outro.
  const emailOutroPortal = !jaTemConta && emailDeOutroPortal(form.email)
  const cpfCompleto = soDigitos(form.cpf).length === 11
  const cpfInvalido = cpfCompleto && !cpfValido(form.cpf)
  const cpfEmUso = cpfCompleto && !cpfInvalido ? contaPorCpf(form.cpf) : undefined
  const contaExistente = jaTemConta ? form.email.trim() : cpfEmUso?.email
  const invalid =
    saving || jaTemConta || emailOutroPortal || !!cpfEmUso ||
    form.nome.trim().length < 3 ||
    !cpfCompleto || cpfInvalido ||
    !telefoneValido(form.telefone) ||
    !/\S+@\S+\.\S+/.test(form.email) ||
    !senhaForte(form.password) ||
    form.password !== form.confirmPassword ||
    !form.aceite

  // Passo 1: envia o código de confirmação para o e-mail.
  const handleSubmit = async () => {
    if (invalid) return
    setSaving(true)
    await new Promise((r) => setTimeout(r, 600))
    setSaving(false)
    setPasso('codigo')
  }
  // Passo 2: código confirmado, a conta passa a existir.
  const criarConta = () => {
    updateCadastro({ nomeCompleto: form.nome.trim(), cpf: form.cpf, email: form.email.trim(), telefone: form.telefone, })
    // A conta passa a existir: o login reconhece este e-mail e leva de volta para onde parou.
    setContaCriada({ nome: form.nome.trim(), email: form.email.trim() })
    if (convite?.id) proInviteService.marcarUsado(convite.id, form.email.trim(), form.telefone)
    navigate('/pro/conta-criada')
  }

  const ctaLabel = saving ? 'Enviando código…' : 'Continuar'

  if (passo === 'codigo') return <ConfirmarEmail email={form.email.trim()} onVoltar={() => setPasso('dados')} onConfirmado={criarConta} />

  return (
    <>
    <FlowCard>
      <FlowCabecalho rotulo="Sua conta" titulo="Crie sua conta" desc={convite ? 'Já preenchemos o nome e o e-mail do convite. Complete os seus dados e defina uma senha de acesso.' : 'Confirme os seus dados e defina uma senha de acesso.'} />
        <div className="flex flex-col gap-5">
          <Input label="Nome completo" value={form.nome} onChange={(e) => update('nome', e.target.value)} />
          <div className="grid gap-5 sm:grid-cols-2">
            <Input label="CPF" value={form.cpf} onChange={(e) => update('cpf', mascaraCpf(e.target.value))} placeholder="000.000.000-00" inputMode="numeric" error={cpfInvalido ? 'CPF inválido. Confira os números.' : undefined} />
            <Input label="WhatsApp" type="tel" inputMode="tel" value={form.telefone} onChange={(e) => update('telefone', mascaraTelefone(e.target.value))} onBlur={() => setTelTocado(true)} placeholder="(00) 00000-0000"
              error={telTocado && soDigitos(form.telefone).length > 0 && !telefoneValido(form.telefone) ? 'Confira o número com DDD: celular com 9 dígitos ou fixo com 8.' : undefined} tooltip="A equipe da YNA usa para falar com você, inclusive para agendar a entrevista." />
          </div>
          {/* CPF que já tem conta: a mesma pessoa não cria uma segunda conta. */}
          {cpfEmUso && (
            <div role="alert" className="-mt-2 flex items-start gap-2.5 rounded-lg border border-primary/30 bg-primary-50 px-3.5 py-3 text-[13px] leading-snug text-ink">
              <Icon icon="ph:user-circle-check-bold" width={18} className="mt-px shrink-0 text-primary dark:text-primary-300" aria-hidden />
              <span>Este CPF já tem uma conta na YNA, com o e-mail {emailOculto(cpfEmUso.email)}. <button type="button" onClick={() => navigate(`/pro/entrar?email=${encodeURIComponent(cpfEmUso.email)}`)} className="font-semibold text-primary underline dark:text-primary-300">Entre com a sua senha</button>.</span>
            </div>
          )}
          {emailTravado ? (
            <div>
              <span className="mb-1.5 block text-[13px] font-semibold text-ink">E-mail</span>
              <div className="flex items-center gap-2 rounded border-[1.5px] border-border bg-surface-2/60 px-3.5 py-2.5 text-sm text-ink">
                <Icon icon="ph:lock-simple-bold" width={15} className="shrink-0 text-ink-muted" aria-hidden />
                <span className="min-w-0 flex-1 truncate">{form.email}</span>
              </div>
              <p className="mt-1.5 text-[12px] text-ink-secondary">É o e-mail do convite. <button type="button" onClick={() => setOutroEmail(true)} className="font-medium text-primary hover:underline dark:text-primary-300">Usar outro e-mail</button></p>
            </div>
          ) : (
            <div>
              <Input label="E-mail" type="email" value={form.email} onChange={(e) => update('email', e.target.value)} tooltip="Para acessar a plataforma e receber avisos."
                error={emailOutroPortal ? 'Este e-mail já é usado em outro acesso da YNA. Informe outro.' : undefined} />
              {convite?.email && <p className="mt-1.5 text-[12px] text-ink-secondary">O convite fica ligado a este e-mail, e todos os avisos do cadastro vão para ele. <button type="button" onClick={() => { setOutroEmail(false); update('email', convite.email) }} className="font-medium text-primary hover:underline dark:text-primary-300">Voltar ao e-mail do convite</button></p>}
            </div>
          )}
          {/* E-mail que já tem conta: em vez de criar outra, entra e continua de onde parou. */}
          {jaTemConta && (
            <div role="alert" className="-mt-2 flex items-start gap-2.5 rounded-lg border border-primary/30 bg-primary-50 px-3.5 py-3 text-[13px] leading-snug text-ink">
              <Icon icon="ph:user-circle-check-bold" width={18} className="mt-px shrink-0 text-primary dark:text-primary-300" aria-hidden />
              <span>Este e-mail já tem uma conta na YNA. <button type="button" onClick={() => navigate(`/pro/entrar?email=${encodeURIComponent(form.email.trim())}`)} className="font-semibold text-primary underline dark:text-primary-300">Entre com a sua senha</button> para continuar de onde parou.</span>
            </div>
          )}
          <div className="grid gap-5 sm:grid-cols-2">
            <Input label="Senha" type="password" value={form.password} onChange={(e) => update('password', e.target.value)} autoComplete="new-password" />
            <Input
              label="Confirmar senha"
              type="password"
              value={form.confirmPassword}
              onChange={(e) => update('confirmPassword', e.target.value)}
              autoComplete="new-password"
            />
          </div>
          <CriteriosSenha senha={form.password} confirmacao={form.confirmPassword} />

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
      {/* E-mail ou CPF que já têm conta: o botão principal leva ao login, em vez de ficar desabilitado. */}
      {contaExistente
        ? <FlowNav onAnterior={handleBack} onProximo={() => navigate(`/pro/entrar?email=${encodeURIComponent(contaExistente)}`)} proximo="Entrar na minha conta" proximoIcon="ph:sign-in-bold" />
        : <FlowNav onAnterior={handleBack} onProximo={handleSubmit} proximo={ctaLabel} proximoIcon="ph:check-bold" desabilitado={invalid} />}
    </FlowCard>
      <Modal open={documento !== null} title={documento === 'termos' ? 'Termos do Profissional' : 'Política de Privacidade'} onClose={() => setDocumento(null)} size="lg">
        <p className="mb-3 rounded-sm bg-surface-2 p-3 text-[13px] text-ink-secondary">
          Texto provisório. A versão final está em confirmação com a YNA e vai substituir o conteúdo abaixo.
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

/* Confirmação do e-mail: código de 6 dígitos, com reenvio depois de 30 s. */
function ConfirmarEmail({ email, onVoltar, onConfirmado }: { email: string; onVoltar: () => void; onConfirmado: () => void }) {
  const [codigo, setCodigo] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const [conferindo, setConferindo] = useState(false)
  const [espera, setEspera] = useState(30)
  const [reenviado, setReenviado] = useState(false)
  useEffect(() => {
    if (espera <= 0) return
    const t = setTimeout(() => setEspera((x) => x - 1), 1000)
    return () => clearTimeout(t)
  }, [espera])
  const confirmar = async () => {
    if (codigo.length !== 6) return
    setConferindo(true); setErro(null)
    await new Promise((r) => setTimeout(r, 500))
    setConferindo(false)
    // Protótipo: qualquer código de 6 dígitos, exceto 000000 (mostra o erro).
    if (codigo === '000000') { setErro('Código incorreto. Confira o e-mail e tente de novo.'); return }
    onConfirmado()
  }
  return (
    <FlowCard>
      <FlowCabecalho rotulo="Sua conta" titulo="Confirme o seu e-mail" desc={<>Enviamos um código de 6 dígitos para <strong className="font-semibold text-ink">{email}</strong>. Digite o código para criar a sua conta.</>} />
      <form className="flex flex-col gap-3" onSubmit={(e) => { e.preventDefault(); void confirmar() }}>
        <label className="block">
          <span className="mb-1.5 block text-[13px] font-semibold text-ink">Código</span>
          <input value={codigo} onChange={(e) => { setCodigo(soDigitos(e.target.value).slice(0, 6)); setErro(null) }} inputMode="numeric" autoComplete="one-time-code" autoFocus
            aria-invalid={!!erro} className={`w-full rounded border-[1.5px] bg-surface px-3.5 py-3 text-center font-mono text-[22px] tracking-[0.5em] text-ink outline-none focus:border-primary ${erro ? 'border-danger' : 'border-border'}`} placeholder="••••••" />
        </label>
        {erro && <p role="alert" className="text-[13px] font-medium text-danger-ink">{erro}</p>}
        <p className="text-[12.5px] leading-snug text-ink-secondary">
          Não chegou? Confira a caixa de spam.{' '}
          {espera > 0
            ? <span className="text-ink-muted">Reenviar em {espera} s</span>
            : <button type="button" onClick={() => { setEspera(30); setReenviado(true) }} className="font-medium text-primary hover:underline dark:text-primary-300">Reenviar código</button>}
          {' · '}<button type="button" onClick={onVoltar} className="font-medium text-primary hover:underline dark:text-primary-300">Corrigir o e-mail</button>
        </p>
        {reenviado && espera > 25 && <p role="status" className="rounded-lg bg-success-bg px-3.5 py-2 text-[12.5px] text-success-ink">Enviamos um novo código.</p>}
        <Button type="submit" size="lg" fullWidth iconRight="ph:check-bold" disabled={conferindo || codigo.length !== 6}>{conferindo ? 'Conferindo…' : 'Confirmar e criar conta'}</Button>
      </form>
      <p className="mt-3 text-center text-[11.5px] text-ink-muted">Protótipo: qualquer código de 6 dígitos (000000 simula um código errado).</p>
    </FlowCard>
  )
}
