import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { ProProfile, ProfileStrength, ProDisponibilidade, ProCadastro, PendenciaCadastro, RodadaAjuste } from '../types'
import { gradeVazia } from '../components/GradeDisponibilidade'
import { proProfile, disponibilidadeInicial, proCadastroDemo } from '../data/proMock'
import { computeProfileStrength } from '../services/pro'

/* Estado do fluxo do Profissional (onboarding + área logada). Isolado dos
   demais perfis; ThemeContext continua compartilhado. */

interface ProContextValue {
  profile: ProProfile
  setProfile: (p: ProProfile) => void
  updateProfile: (patch: Partial<ProProfile>) => void
  /** "Perfil pronto para match" — derivado do perfil (fonte única de verdade). */
  strength: ProfileStrength
  /** Disponibilidade (atendimento, plantão, bloqueios) — editada na Agenda, resumida no Perfil. */
  disponibilidade: ProDisponibilidade
  setDisponibilidade: (d: ProDisponibilidade) => void
  /** Cadastro do profissional — preenchido no cadastro; a empresa pode vir depois. */
  cadastro: ProCadastro
  updateCadastro: (patch: Partial<ProCadastro>) => void
  setCadastro: (c: ProCadastro) => void
  /** Cadastro iniciado e não enviado: em que etapa o profissional parou. */
  rascunho: RascunhoCadastro | null
  setRascunho: (r: RascunhoCadastro | null) => void
  /** Pedido de ajuste da YNA sobre o cadastro enviado (idas e vindas). */
  ajuste: AjustePro | null
  setAjuste: (a: AjustePro | null) => void
  /** "Começar do zero": apaga o cadastro (mantém os dados da conta). */
  reiniciarCadastro: () => void
  /** Conta criada pelo convite nesta sessão do protótipo (reconhecida no login). */
  contaCriada: ContaCriada | null
  setContaCriada: (c: ContaCriada | null) => void
  /** O cadastro já foi enviado para a análise da YNA. */
  cadastroEnviado: boolean
  setCadastroEnviado: (v: boolean) => void
  /** Depois do envio: em análise, aprovado aguardando a empresa, empresa em validação ou habilitado. */
  etapa: EtapaPro
  setEtapa: (e: EtapaPro) => void
  /** Foi aprovado sem empresa (a empresa veio depois): mostra a etapa "Empresa" no andamento. */
  empresaDepois: boolean
  setEmpresaDepois: (v: boolean) => void
  /** Convite aberto nesta sessão: nome e e-mail vêm dele para a criação da conta. */
  convite: ConvitePro | null
  setConvite: (c: ConvitePro | null) => void
  /** Entrevista agendada pela YNA (data, hora e link), mostrada no andamento. */
  entrevista: EntrevistaPro | null
  setEntrevista: (e: EntrevistaPro | null) => void
  /** Quando o cadastro foi enviado (prazo de análise, SLA_ANALISE_DIAS_UTEIS). */
  enviadoEm: string | null
  setEnviadoEm: (d: string | null) => void
  /** Aprovado sem empresa: até quando pode enviá-la. */
  prazoEmpresa: string | null
  setPrazoEmpresa: (d: string | null) => void
  /** Habilitado: a plataforma abriu e ele ainda precisa confirmar a agenda e o perfil. */
  abertura: 'fechada' | 'confirmar' | 'confirmada'
  setAbertura: (a: 'fechada' | 'confirmar' | 'confirmada') => void
}

/** id: convite do Manager (para marcá-lo como usado); sem id, convite de demonstração. */
export interface ConvitePro { id?: string; nome: string; email: string }
export interface EntrevistaPro { data: string; hora: string; link: string; faltou?: boolean }

export interface ContaCriada { nome: string; email: string }

/* Sessão do profissional guardada no navegador (protótipo): conta criada,
   cadastro, etapa em que parou e pedido de ajuste. Assim dá para fechar a
   aba, voltar pelo convite ou pelo login e continuar de onde parou. */
const CHAVE_SESSAO = 'yna-pro-sessao'
interface SessaoPro { conta: ContaCriada | null; cadastro?: ProCadastro; rascunho: RascunhoCadastro | null; ajuste: AjustePro | null; enviado: boolean; etapa?: EtapaPro; empresaDepois?: boolean; entrevista?: EntrevistaPro | null; enviadoEm?: string | null; prazoEmpresa?: string | null; abertura?: 'fechada' | 'confirmar' | 'confirmada' }
const CHAVE_CONVITE = 'yna-pro-convite'
export function lerSessaoPro(): SessaoPro | null {
  try { const t = localStorage.getItem(CHAVE_SESSAO); return t ? JSON.parse(t) as SessaoPro : null } catch { return null }
}

export interface RascunhoCadastro { etapa: number; em: string }
/** aguardando: com o profissional · enviado: reenviado, em análise ·
   expirado: prazo de 15 dias vencido sem resposta. */
export interface AjustePro {
  rodada: RodadaAjuste; pendencias: PendenciaCadastro[]; situacao: 'aguardando' | 'enviado' | 'expirado'
  /** De onde vêm as pendências: análise do cadastro ou da empresa enviada depois. */
  fase?: 'habilitacao' | 'empresa'
}
/** analise: cadastro enviado, com a YNA · em-espera: cadastro aprovado, sem
   demanda aberta para a entrevista · empresa-pendente: aprovado, falta
   enviar a empresa · empresa-validacao: empresa enviada, a YNA confere ·
   habilitado: pode atender (quando a plataforma abrir). */
export type EtapaPro = 'analise' | 'em-espera' | 'empresa-pendente' | 'empresa-validacao' | 'habilitado'

/** Cadastro em branco; só os dados da conta são mantidos. */
const cadastroVazio = (conta: Pick<ProCadastro, 'nomeCompleto' | 'cpf' | 'email' | 'telefone'>): ProCadastro => ({
  nomeCompleto: conta.nomeCompleto, cpf: conta.cpf, email: conta.email, telefone: conta.telefone,
  declaracoes: [], perfil: {}, formacoes: [], temCnpj: null, cnpj: '', razaoSocial: '', cartaoCnpj: undefined,
  disponibilidade: { atendimento: gradeVazia(), plantao: false },
  contratoSocial: undefined, banco: '', agencia: '', conta: '', pixChave: '', instagram: '', cursos: [], idiomas: [],
  videoApresentacao: undefined,
})

/* Protótipo: abrir qualquer link /pro com ?zerar=1 apaga a sessão guardada no
   navegador e começa com o cadastro em branco. Roda antes da primeira
   renderização e tira o parâmetro do endereço, para recarregar a página não
   apagar o que for preenchido depois. */
function zerarPeloLink() {
  const url = new URL(window.location.href)
  if (!url.pathname.startsWith('/pro/') || url.searchParams.get('zerar') !== '1') return
  try {
    localStorage.removeItem(CHAVE_CONVITE)
    const vazia: SessaoPro = { conta: null, cadastro: cadastroVazio({ nomeCompleto: '', cpf: '', email: '', telefone: '' }), rascunho: null, ajuste: null, enviado: false }
    localStorage.setItem(CHAVE_SESSAO, JSON.stringify(vazia))
  } catch { /* sem armazenamento */ }
  url.searchParams.delete('zerar')
  window.history.replaceState(null, '', url.pathname + url.search + url.hash)
}
zerarPeloLink()

const ProContext = createContext<ProContextValue | null>(null)

export function ProProvider({ children }: { children: ReactNode }) {
  const [profile, setProfileState] = useState<ProProfile>(proProfile)
  const setProfile = (p: ProProfile) => setProfileState(p)
  const updateProfile = (patch: Partial<ProProfile>) => setProfileState((prev) => ({ ...prev, ...patch }))
  const strength = useMemo(() => computeProfileStrength(profile), [profile])
  const [disponibilidade, setDisponibilidade] = useState<ProDisponibilidade>(disponibilidadeInicial)
  const [salva] = useState(lerSessaoPro)
  const [cadastro, setCadastro] = useState<ProCadastro>(() => {
    if (salva?.cadastro) return salva.cadastro
    // Declarações, documento, selfie e diploma começam vazios: são as etapas
    // que o protótipo precisa mostrar (câmera/upload). O resto vem preenchido.
    const capturas = ['id-documento-tipo', 'id-documento', 'id-documento-verso', 'id-selfie', 'grad-diploma-tipo', 'grad-diploma', 'grad-diploma-verso']
    const perfil = Object.fromEntries(Object.entries(proCadastroDemo.perfil).filter(([k]) => !capturas.includes(k)))
    return { ...proCadastroDemo, declaracoes: [], perfil, idiomas: [] }
  }) // declarações começam desmarcadas (intro do cadastro)
  const updateCadastro = (patch: Partial<ProCadastro>) => setCadastro((prev) => ({ ...prev, ...patch }))
  const [rascunho, setRascunho] = useState<RascunhoCadastro | null>(salva?.rascunho ?? null)
  const [ajuste, setAjuste] = useState<AjustePro | null>(salva?.ajuste ?? null)
  const [contaCriada, setContaCriada] = useState<ContaCriada | null>(salva?.conta ?? null)
  const [cadastroEnviado, setCadastroEnviado] = useState(salva?.enviado ?? false)
  const [etapa, setEtapa] = useState<EtapaPro>(salva?.etapa ?? 'analise')
  const [empresaDepois, setEmpresaDepois] = useState(salva?.empresaDepois ?? false)
  const [convite, setConviteState] = useState<ConvitePro | null>(() => { try { const t = localStorage.getItem(CHAVE_CONVITE); return t ? JSON.parse(t) as ConvitePro : null } catch { return null } })
  const setConvite = (c: ConvitePro | null) => { setConviteState(c); try { if (c) localStorage.setItem(CHAVE_CONVITE, JSON.stringify(c)); else localStorage.removeItem(CHAVE_CONVITE) } catch { /* sem armazenamento */ } }
  const [entrevista, setEntrevista] = useState<EntrevistaPro | null>(salva?.entrevista ?? null)
  const [enviadoEm, setEnviadoEm] = useState<string | null>(salva?.enviadoEm ?? null)
  const [prazoEmpresa, setPrazoEmpresa] = useState<string | null>(salva?.prazoEmpresa ?? null)
  const [abertura, setAbertura] = useState<'fechada' | 'confirmar' | 'confirmada'>(salva?.abertura ?? 'fechada')
  useEffect(() => {
    // Só guarda quando há uma conta criada no protótipo (os demais fluxos são demonstração).
    if (!contaCriada) return
    const sessao: SessaoPro = { conta: contaCriada, cadastro, rascunho, ajuste, enviado: cadastroEnviado, etapa, empresaDepois, entrevista, enviadoEm, prazoEmpresa, abertura }
    try { localStorage.setItem(CHAVE_SESSAO, JSON.stringify(sessao)) }
    catch { try { localStorage.setItem(CHAVE_SESSAO, JSON.stringify({ ...sessao, cadastro: undefined })) } catch { /* sem armazenamento */ } }
  }, [contaCriada, cadastro, rascunho, ajuste, cadastroEnviado, etapa, empresaDepois, entrevista, enviadoEm, prazoEmpresa, abertura])
  const reiniciarCadastro = () => {
    setCadastro(cadastroVazio)
    setRascunho(null)
    setAjuste(null)
    setCadastroEnviado(false)
    setEtapa('analise')
    setEmpresaDepois(false)
    setEntrevista(null)
    setEnviadoEm(null)
    setPrazoEmpresa(null)
    setAbertura('fechada')
  }

  return (
    <ProContext.Provider value={{ profile, setProfile, updateProfile, strength, disponibilidade, setDisponibilidade, cadastro, updateCadastro, setCadastro, rascunho, setRascunho, ajuste, setAjuste, reiniciarCadastro, contaCriada, setContaCriada, cadastroEnviado, setCadastroEnviado, etapa, setEtapa, empresaDepois, setEmpresaDepois , convite, setConvite, entrevista, setEntrevista, enviadoEm, setEnviadoEm, prazoEmpresa, setPrazoEmpresa, abertura, setAbertura }}>
      {children}
    </ProContext.Provider>
  )
}

export function usePro() {
  const ctx = useContext(ProContext)
  if (!ctx) throw new Error('usePro must be inside ProProvider')
  return ctx
}
