import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Icon } from '@iconify/react'
import { Button } from '../../components/Button'
import { Input } from '../../components/Input'
import { FlowCabecalho, FlowCard } from '../../components/CardFlow'
import { usePro } from '../../contexts/ProContext'
import { proContaService, type ContaProfissional } from '../../data/contasProfissional'
import { CONTATO_YNA, fmtData } from '../../data/ajustesCadastro'
import { ContatoYna } from '../../components/AjudaYna'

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
  const { updateCadastro, setRascunho, setAjuste, setEtapa, setEmpresaDepois, setEntrevista, setEnviadoEm, setPrazoEmpresa, setAbertura } = usePro()
  // Saiu do cadastro por "Salvar e sair" · veio pelo QR Code de uma etapa com câmera.
  const salvo = params.get('salvo') === '1'
  const continuar = params.get('continuar')
  const [passo, setPasso] = useState<'email' | 'senha'>('email')
  const [email, setEmail] = useState(params.get('email') ?? '')
  const [nome, setNome] = useState<string | undefined>()
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const [carregando, setCarregando] = useState(false)
  const [reprovado, setReprovado] = useState<ContaProfissional | null>(null)
  const [inativo, setInativo] = useState<'inativo' | 'suspenso' | null>(null)
  const [redefinir, setRedefinir] = useState(false)

  const identificar = async (e = email) => {
    setCarregando(true); setErro(null)
    const r = await proContaService.identificar(e)
    setCarregando(false)
    if (!r.existe) { setErro('nao-encontrado'); setPasso('email'); return }
    setNome(r.nome); setPasso('senha')
  }
  // Vindo do link do e-mail: o e-mail já vem preenchido, vai direto para a senha.
  useEffect(() => { if (params.get('email') && !salvo) void identificar(params.get('email')!) }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const seguir = (c: ContaProfissional) => {
    updateCadastro({ nomeCompleto: c.nome, email: c.email })
    setEntrevista(c.entrevista ?? null); setEnviadoEm(c.enviadoEm ?? null); setPrazoEmpresa(c.prazoEmpresa ?? null)
    const s = c.situacao
    // Pelo QR Code: volta direto para a etapa em que estava no computador.
    if (s.tipo === 'rascunho' && continuar) { setRascunho({ etapa: Number(continuar), em: s.em }); navigate('/pro/cadastro/etapas', { state: { retomar: true } }); return }
    if (s.tipo === 'rascunho') { setRascunho({ etapa: s.etapa, em: s.em }); navigate('/pro/cadastro/intro'); return }
    if (s.tipo === 'ajuste' || s.tipo === 'expirado') { setAjuste(s.ajuste); navigate('/pro/cadastro/ajustes'); return }
    if (s.tipo === 'em-espera') { setEtapa('em-espera'); navigate('/pro/cadastro/processo'); return }
    if (s.tipo === 'analise') { setEtapa('analise'); navigate('/pro/cadastro/processo'); return }
    if (s.tipo === 'empresa-pendente') { setEtapa('empresa-pendente'); setEmpresaDepois(true); updateCadastro({ temCnpj: false }); navigate('/pro/cadastro/processo'); return }
    if (s.tipo === 'empresa-validacao') { setEtapa('empresa-validacao'); setEmpresaDepois(true); navigate('/pro/cadastro/processo'); return }
    if (s.tipo === 'ajuste-empresa') { setEtapa('empresa-validacao'); setEmpresaDepois(true); setAjuste(s.ajuste); navigate('/pro/cadastro/ajustes'); return }
    if (s.tipo === 'habilitado') { setEtapa('habilitado'); if (c.confirmarAgenda) { setAbertura('confirmar'); navigate('/pro/confirmar-agenda') } else navigate('/pro/home'); return }
    if (s.tipo === 'inativo' || s.tipo === 'suspenso') { setInativo(s.tipo); return }
    setReprovado(c)
  }
  const entrar = async () => {
    setCarregando(true); setErro(null)
    const r = await proContaService.entrar(email, senha)
    setCarregando(false)
    if (!r.ok) { setErro(r.erro); return }
    seguir(r.conta)
  }

  if (reprovado) return <Reprovado conta={reprovado} onVoltar={() => { setReprovado(null); setPasso('email'); setSenha('') }} />
  if (inativo) {
    return (
      <FlowCard>
        {inativo === 'suspenso'
          ? <FlowCabecalho rotulo="Seu cadastro" titulo="Seu processo está suspenso" desc="A YNA suspendeu, por enquanto, a entrada de novos profissionais da sua área. O seu cadastro continua guardado e nenhum prazo corre nesse período. Se o processo for retomado, avisamos você por e-mail." />
          : <FlowCabecalho rotulo="Sua conta" titulo="Sua conta está inativa" desc="Neste momento, você não aparece para os beneficiários nem recebe novos atendimentos. Se tiver dúvidas ou quiser voltar a atender, fale com a equipe da YNA." />}
        <div className="rounded-lg border border-border"><ContatoYna /></div>
        <Button variant="secondary" fullWidth className="mt-4" onClick={() => { setInativo(null); setPasso('email'); setSenha('') }}>Voltar</Button>
      </FlowCard>
    )
  }

  return (
    <FlowCard key={passo}>
      {passo === 'email' ? (
        <>
          <FlowCabecalho rotulo="Entrar" titulo="Continue de onde parou" desc="Informe o e-mail que você usou para criar a sua conta na YNA." />
          {salvo && (
            <p role="status" className="mb-4 flex items-start gap-2 rounded-lg bg-success-bg px-3.5 py-2.5 text-[13px] leading-snug text-success-ink">
              <Icon icon="ph:check-circle-bold" width={17} className="mt-px shrink-0" aria-hidden />
              Seu cadastro está salvo. Quando quiser continuar, entre com o seu e-mail e a sua senha.
            </p>
          )}
          {continuar && <p className="mb-4 rounded-lg bg-primary-50 px-3.5 py-2.5 text-[13px] leading-snug text-ink">Entre para continuar o cadastro neste aparelho, na mesma etapa em que você estava.</p>}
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

/* Reprovado: mensagem neutra e a escolha sobre os dados (base de talentos ou exclusão). */
function Reprovado({ conta, onVoltar }: { conta: ContaProfissional; onVoltar: () => void }) {
  const s = conta.situacao.tipo === 'reprovado' ? conta.situacao : null
  const [escolha, setEscolha] = useState<'manter' | 'excluir' | undefined>(s?.escolha)
  const [confirmarExclusao, setConfirmarExclusao] = useState(false)
  const [salvando, setSalvando] = useState(false)
  const escolher = async (e: 'manter' | 'excluir') => {
    setSalvando(true)
    await proContaService.escolherBaseTalentos(conta.id, e)
    setSalvando(false); setConfirmarExclusao(false); setEscolha(e)
  }
  if (escolha === 'excluir') {
    return (
      <FlowCard>
        <FlowCabecalho rotulo="Seus dados" titulo="Seus dados foram excluídos" desc="Excluímos o seu cadastro e os documentos enviados, e a sua conta foi encerrada. Guardamos só o que a lei exige. Obrigado pelo seu interesse na YNA." />
      </FlowCard>
    )
  }
  return (
    <FlowCard>
      <FlowCabecalho rotulo="Sua candidatura" titulo="Obrigado pelo seu interesse"
        desc="Neste momento, não será possível incluir você no quadro de profissionais da YNA." />
      {escolha === 'manter' ? (
        <p className="flex items-start gap-2 rounded-lg bg-success-bg px-3.5 py-3 text-[13px] leading-snug text-success-ink">
          <Icon icon="ph:check-circle-bold" width={17} className="mt-px shrink-0" aria-hidden />
          Seus dados ficam na nossa base de talentos. Se surgir uma nova oportunidade, entramos em contato. Você pode pedir a exclusão a qualquer momento, pelo e-mail {CONTATO_YNA.email}.
        </p>
      ) : (
        <>
          <p className="mb-3 text-[14px] leading-relaxed text-ink-secondary">O que você prefere que a gente faça com os seus dados?{s?.prazoEscolha && <> Se não escolher até {fmtData(s.prazoEscolha)}, eles serão excluídos.</>}</p>
          <div className="flex flex-col gap-2.5">
            <button type="button" disabled={salvando} onClick={() => void escolher('manter')} className="flex items-start gap-3 rounded-lg border-[1.5px] border-border bg-surface p-4 text-left transition-colors hover:border-primary">
              <Icon icon="ph:archive-box-bold" width={22} className="mt-0.5 shrink-0 text-primary dark:text-primary-300" aria-hidden />
              <span><span className="block font-heading text-[14px] font-semibold text-ink">Manter na base de talentos</span><span className="text-[12.5px] text-ink-secondary">A YNA guarda o seu cadastro e pode chamar você numa nova oportunidade.</span></span>
            </button>
            <button type="button" disabled={salvando} onClick={() => setConfirmarExclusao(true)} className="flex items-start gap-3 rounded-lg border-[1.5px] border-border bg-surface p-4 text-left transition-colors hover:border-danger">
              <Icon icon="ph:trash-bold" width={22} className="mt-0.5 shrink-0 text-danger-ink" aria-hidden />
              <span><span className="block font-heading text-[14px] font-semibold text-ink">Excluir os meus dados</span><span className="text-[12.5px] text-ink-secondary">Apagamos o cadastro e os documentos, e a sua conta é encerrada.</span></span>
            </button>
          </div>
          {confirmarExclusao && (
            <div role="alertdialog" className="mt-3 rounded-lg border border-danger/30 bg-danger-bg p-3.5">
              <p className="text-[13px] leading-snug text-ink">A exclusão não pode ser desfeita. Para voltar à YNA no futuro, você precisará de um novo convite.</p>
              <div className="mt-3 flex gap-2">
                <Button size="sm" variant="ghost" onClick={() => setConfirmarExclusao(false)}>Cancelar</Button>
                <Button size="sm" variant="danger" fullWidth disabled={salvando} onClick={() => void escolher('excluir')}>{salvando ? 'Excluindo…' : 'Excluir os meus dados'}</Button>
              </div>
            </div>
          )}
        </>
      )}
      <Button variant="secondary" fullWidth className="mt-4" onClick={onVoltar}>Voltar</Button>
    </FlowCard>
  )
}
