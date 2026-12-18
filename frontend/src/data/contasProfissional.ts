import { lerSessaoPro, type AjustePro, type EntrevistaPro } from '../contexts/ProContext'
import { analiseDe, analiseEmpresaDe, mngConfigCadastro, mngConvitesProfissional, mngProfissionais, MNG_TODAY } from './mngMock'
import { rodadaAtual, rodadaExpirada } from './ajustesCadastro'
import { processoSuspenso } from './tiposProfissional'

/* Contas de profissionais (protótipo). A conta existe para quem já criou o
   acesso pelo convite: quem está preenchendo o cadastro (convite "em
   cadastro") e quem já enviou (profissional no Manager). O login leva cada um
   de volta para onde parou. Senha: qualquer uma com 8 caracteres ou mais. */

export type SituacaoConta =
  | { tipo: 'rascunho'; etapa: number; em: string }
  | { tipo: 'ajuste'; ajuste: AjustePro }
  | { tipo: 'expirado'; ajuste: AjustePro }
  | { tipo: 'analise' }
  | { tipo: 'em-espera' }
  | { tipo: 'empresa-pendente' }
  | { tipo: 'empresa-validacao' }
  | { tipo: 'ajuste-empresa'; ajuste: AjustePro }
  | { tipo: 'habilitado' }
  | { tipo: 'inativo' }
  /** O tipo de profissional foi inativado: processo parado, com os prazos pausados. */
  | { tipo: 'suspenso' }
  | { tipo: 'reprovado'; escolha?: 'manter' | 'excluir'; prazoEscolha?: string }

/** id: profissional no Manager · entrevista, enviadoEm e prazoEmpresa: o que o andamento mostra. */
export interface ContaProfissional {
  nome: string; email: string; situacao: SituacaoConta; id?: string
  entrevista?: EntrevistaPro; enviadoEm?: string; prazoEmpresa?: string
  /** A plataforma abriu e ele ainda não confirmou a agenda e o perfil. */
  confirmarAgenda?: boolean
}

const norm = (e: string) => e.trim().toLowerCase()

/** Pedido de ajuste em aberto de um profissional do Manager (rodada atual). */
export function ajusteDoProfissional(id: string, fase: 'habilitacao' | 'empresa' = 'habilitacao'): AjustePro | null {
  const a = fase === 'empresa' ? analiseEmpresaDe(id) : analiseDe(id)
  const rodada = rodadaAtual(a.rodadas)
  const pendencias = rodada ? a.pendencias.filter((p) => p.rodada === rodada.numero && p.status === 'aberta') : []
  if (!rodada || !pendencias.length) return null
  return { rodada, pendencias, situacao: rodadaExpirada(rodada, MNG_TODAY) ? 'expirado' : 'aguardando', fase }
}

export function contaPorEmail(email: string): ContaProfissional | undefined {
  const e = norm(email)
  // Conta criada no próprio protótipo (convite → criar conta), guardada no navegador.
  const sessao = lerSessaoPro()
  if (sessao?.conta && norm(sessao.conta.email) === e) {
    const base = { nome: sessao.conta.nome, email: sessao.conta.email, confirmarAgenda: sessao.abertura === 'confirmar', entrevista: sessao.entrevista ?? undefined, enviadoEm: sessao.enviadoEm ?? undefined, prazoEmpresa: sessao.prazoEmpresa ?? undefined }
    const a = sessao.ajuste
    if (a?.situacao === 'aguardando') return { ...base, situacao: { tipo: 'ajuste', ajuste: a } }
    if (a?.situacao === 'expirado') return { ...base, situacao: { tipo: 'expirado', ajuste: a } }
    if (sessao.etapa === 'habilitado') return { ...base, situacao: { tipo: 'habilitado' } }
    if (sessao.etapa === 'em-espera') return { ...base, situacao: { tipo: 'em-espera' } }
    if (sessao.etapa === 'empresa-pendente') return { ...base, situacao: { tipo: 'empresa-pendente' } }
    if (sessao.etapa === 'empresa-validacao') return { ...base, situacao: { tipo: 'empresa-validacao' } }
    if (a?.situacao === 'enviado' || sessao.enviado) return { ...base, situacao: { tipo: 'analise' } }
    return { ...base, situacao: { tipo: 'rascunho', etapa: sessao.rascunho?.etapa ?? 0, em: sessao.rascunho?.em ?? MNG_TODAY } }
  }
  const p = mngProfissionais.find((x) => norm(x.email) === e)
  if (p) {
    const ent = analiseDe(p.id).entrevista
    const entrevista = (ent.status === 'agendada' || ent.status === 'nao-compareceu') && ent.data && ent.hora && ent.link
      ? { data: ent.data, hora: ent.hora, link: ent.link, faltou: ent.status === 'nao-compareceu' || undefined } : undefined
    const base = { nome: p.nome, email: p.email, id: p.id, confirmarAgenda: mngConfigCadastro.plataformaAberta && p.status === 'ativo' && !p.agendaConfirmadaEm, entrevista, enviadoEm: p.etapaDesde, prazoEmpresa: analiseEmpresaDe(p.id).prazoEmpresa }
    if (processoSuspenso(p.id)) return { ...base, situacao: { tipo: 'suspenso' } }
    if (p.status === 'requer-ajuste' || p.status === 'expirado') {
      const ajuste = ajusteDoProfissional(p.id)
      if (ajuste) return { ...base, situacao: ajuste.situacao === 'expirado' ? { tipo: 'expirado', ajuste } : { tipo: 'ajuste', ajuste } }
    }
    if (p.status === 'em-espera') return { ...base, situacao: { tipo: 'em-espera' } }
    if (p.status === 'aprovado') return { ...base, situacao: { tipo: 'empresa-pendente' } }
    if (p.status === 'validacao') return { ...base, situacao: { tipo: 'empresa-validacao' } }
    if (p.status === 'validacao-ajuste') {
      const ajuste = ajusteDoProfissional(p.id, 'empresa')
      if (ajuste) return { ...base, situacao: { tipo: 'ajuste-empresa', ajuste } }
      return { ...base, situacao: { tipo: 'empresa-validacao' } }
    }
    if (p.status === 'ativo') return { ...base, situacao: { tipo: 'habilitado' } }
    if (p.status === 'inativo') return { ...base, situacao: { tipo: 'inativo' } }
    if (p.status === 'reprovado') {
      // Dados excluídos (a pedido ou sem escolha no prazo): a conta deixa de existir.
      const b = analiseDe(p.id).baseTalentos
      if (b?.escolha === 'excluir' || (b && !b.escolha && MNG_TODAY > b.prazoEscolha)) return undefined
      return { ...base, situacao: { tipo: 'reprovado', escolha: b?.escolha, prazoEscolha: b?.prazoEscolha } }
    }
    return { ...base, situacao: { tipo: 'analise' } }
  }
  const c = mngConvitesProfissional.find((x) => norm(x.email) === e && x.status === 'em-cadastro')
  if (c) return { nome: c.nome, email: c.email, situacao: { tipo: 'rascunho', etapa: c.etapaCadastro ?? 0, em: c.ultimoAcessoEm ?? MNG_TODAY } }
  return undefined
}

/** Conta que já usa este CPF (o mesmo profissional não pode ter duas contas). */
export function contaPorCpf(cpf: string): { email: string } | undefined {
  const d = cpf.replace(/\D/g, '')
  if (d.length !== 11) return undefined
  const sessao = lerSessaoPro()
  if (sessao?.conta && sessao.cadastro?.cpf.replace(/\D/g, '') === d) return { email: sessao.conta.email }
  // Contas de exemplo: o CPF do cadastro de demonstração é o da Mariana (profissional ativa).
  if (d === '12345678909') return { email: 'mariana@ex.com' }
  return undefined
}

const delay = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))

export const proContaService = {
  /** Abertura da plataforma: agenda e perfil confirmados (o Manager passa a mostrar a data). */
  confirmarAgenda: async (email: string): Promise<{ ok: true }> => {
    await delay(500)
    const p = mngProfissionais.find((x) => norm(x.email) === norm(email))
    if (p) p.agendaConfirmadaEm = MNG_TODAY
    return { ok: true }
  },
  /** Reprovado: manter os dados na base de talentos ou excluí-los (LGPD). */
  escolherBaseTalentos: async (id: string | undefined, escolha: 'manter' | 'excluir'): Promise<{ ok: true }> => {
    await delay(500)
    if (id) { const a = analiseDe(id); a.baseTalentos = { ...(a.baseTalentos ?? { prazoEscolha: MNG_TODAY }), escolha, em: MNG_TODAY } }
    return { ok: true }
  },
  /** Primeiro passo do login: o e-mail tem conta? Devolve só o primeiro nome. */
  identificar: async (email: string): Promise<{ existe: boolean; nome?: string }> => {
    await delay(500)
    const c = contaPorEmail(email)
    return c ? { existe: true, nome: c.nome.split(' ')[0] } : { existe: false }
  },
  entrar: async (email: string, senha: string): Promise<{ ok: true; conta: ContaProfissional } | { ok: false; erro: string }> => {
    await delay(600)
    const c = contaPorEmail(email)
    if (!c || senha.length < 8) return { ok: false, erro: 'E-mail ou senha incorretos.' }
    return { ok: true, conta: c }
  },
}
