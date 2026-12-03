import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Icon } from '@iconify/react'
import { Button } from '../../components/Button'
import { Input } from '../../components/Input'
import { FlowCabecalho, FlowCard } from '../../components/CardFlow'
import { usePro } from '../../contexts/ProContext'
import { proContaService, type ContaProfissional } from '../../data/contasProfissional'

/* PRO-ENTRAR — Login de quem já criou a conta, para voltar de onde parou.
   1) e-mail: confere se há conta; 2) senha. Vindo do e-mail de ajuste
   (?email=...), já abre na senha. Depois de entrar, cada situação leva a um
   lugar: cadastro pela metade → aviso para continuar ou recomeçar; ajuste
   pedido → tela de ajustes; prazo vencido → retomar ou recomeçar; em análise
   → andamento; aprovado sem empresa → andamento, com o envio da empresa;
   habilitado → área logada. */
export function ProEntrar() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const { updateCadastro, setRascunho, setAjuste, setEtapa, setEmpresaDepois } = usePro()
  const [passo, setPasso] = useState<'email' | 'senha'>('email')
  const [email, setEmail] = useState(params.get('email') ?? '')
  const [nome, setNome] = useState<string | undefined>()
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const [carregando, setCarregando] = useState(false)
  const [reprovado, setReprovado] = useState(false)
  const [redefinir, setRedefinir] = useState(false)

  const identificar = async (e = email) => {
    setCarregando(true); setErro(null)
    const r = await proContaService.identificar(e)
    setCarregando(false)
    if (!r.existe) { setErro('nao-encontrado'); setPasso('email'); return }
    setNome(r.nome); setPasso('senha')
  }
  // Vindo do link do e-mail: o e-mail já vem preenchido, vai direto para a senha.
  useEffect(() => { if (params.get('email')) void identificar(params.get('email')!) }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const seguir = (c: ContaProfissional) => {
    updateCadastro({ nomeCompleto: c.nome, email: c.email })
    const s = c.situacao
    if (s.tipo === 'rascunho') { setRascunho({ etapa: s.etapa, em: s.em }); navigate('/pro/cadastro/intro'); return }
    if (s.tipo === 'ajuste' || s.tipo === 'expirado') { setAjuste(s.ajuste); navigate('/pro/cadastro/ajustes'); return }
    if (s.tipo === 'analise') { navigate('/pro/cadastro/processo'); return }
    if (s.tipo === 'empresa-pendente') { setEtapa('empresa-pendente'); setEmpresaDepois(true); updateCadastro({ temCnpj: false }); navigate('/pro/cadastro/processo'); return }
    if (s.tipo === 'empresa-validacao') { setEtapa('empresa-validacao'); setEmpresaDepois(true); navigate('/pro/cadastro/processo'); return }
    if (s.tipo === 'ajuste-empresa') { setEtapa('empresa-validacao'); setEmpresaDepois(true); setAjuste(s.ajuste); navigate('/pro/cadastro/ajustes'); return }
    if (s.tipo === 'habilitado') { setEtapa('habilitado'); navigate('/pro/home'); return }
    setReprovado(true)
  }
  const entrar = async () => {
    setCarregando(true); setErro(null)
    const r = await proContaService.entrar(email, senha)
    setCarregando(false)
    if (!r.ok) { setErro(r.erro); return }
    seguir(r.conta)
  }

  if (reprovado) {
    return (
      <FlowCard>
        <FlowCabecalho rotulo="Sua candidatura" titulo="Obrigado pelo seu interesse" desc="Neste momento, não será possível incluir você no quadro de profissionais da YNA. Seus dados ficam na nossa base de talentos e, se surgir uma nova oportunidade, entraremos em contato." />
        <Button variant="secondary" fullWidth onClick={() => { setReprovado(false); setPasso('email'); setSenha('') }}>Voltar</Button>
      </FlowCard>
    )
  }

  return (
    <FlowCard key={passo}>
      {passo === 'email' ? (
        <>
          <FlowCabecalho rotulo="Entrar" titulo="Continue de onde parou" desc="Informe o e-mail que você usou para criar a sua conta na YNA." />
          <form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); if (/\S+@\S+\.\S+/.test(email)) void identificar() }}>
            <Input label="E-mail" type="email" autoComplete="email" autoFocus value={email} onChange={(e) => { setEmail(e.target.value); setErro(null) }} />
            {erro === 'nao-encontrado' && (
              <div role="alert" className="flex items-start gap-2.5 rounded-lg border border-warning/30 bg-warning-bg px-3.5 py-3 text-[13px] leading-snug text-ink">
                <Icon icon="ph:warning-circle-bold" width={17} className="mt-px shrink-0 text-warning-ink" aria-hidden />
                <span>Não encontramos uma conta com este e-mail. Para se cadastrar na YNA, você precisa de um convite: use o link do e-mail que recebeu.</span>
              </div>
            )}
            <Button type="submit" size="lg" fullWidth iconRight="ph:arrow-right-bold" disabled={carregando || !/\S+@\S+\.\S+/.test(email)}>{carregando ? 'Verificando…' : 'Continuar'}</Button>
          </form>
        </>
      ) : (
        <>
          <FlowCabecalho rotulo="Entrar" titulo={nome ? `Olá, ${nome}` : 'Digite a sua senha'} desc="Digite a sua senha para continuar o seu cadastro." />
          <div className="mb-4 flex items-center justify-between gap-2 rounded-lg bg-surface-2/70 px-3.5 py-2.5 text-[13.5px]">
            <span className="flex min-w-0 items-center gap-2 text-ink"><Icon icon="ph:envelope-simple-bold" width={16} className="shrink-0 text-ink-muted" aria-hidden /><span className="truncate">{email}</span></span>
            <button type="button" onClick={() => { setPasso('email'); setSenha(''); setErro(null) }} className="shrink-0 text-[12.5px] font-medium text-primary hover:underline dark:text-primary-300">Trocar</button>
          </div>
          <form className="flex flex-col gap-3" onSubmit={(e) => { e.preventDefault(); void entrar() }}>
            <Input label="Senha" type="password" autoComplete="current-password" autoFocus value={senha} onChange={(e) => { setSenha(e.target.value); setErro(null) }} />
            {erro && <p role="alert" className="text-[13px] font-medium text-danger-ink">{erro}</p>}
            <button type="button" onClick={() => setRedefinir(true)} className="self-start text-[13px] font-medium text-primary hover:underline dark:text-primary-300">Esqueci minha senha</button>
            {redefinir && <p role="status" className="rounded-lg bg-success-bg px-3.5 py-2.5 text-[12.5px] text-success-ink">Enviamos para {email} um link para criar uma nova senha.</p>}
            <Button type="submit" size="lg" fullWidth iconRight="ph:arrow-right-bold" disabled={carregando || senha.length < 1}>{carregando ? 'Entrando…' : 'Entrar'}</Button>
          </form>
          <p className="mt-3 text-center text-[11.5px] text-ink-muted">Protótipo: qualquer senha com 8 caracteres ou mais.</p>
        </>
      )}
    </FlowCard>
  )
}
