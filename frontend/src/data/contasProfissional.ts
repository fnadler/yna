import { lerSessaoPro, type AjustePro } from '../contexts/ProContext'
import { analiseDe, analiseEmpresaDe, mngConvitesProfissional, mngProfissionais, MNG_TODAY } from './mngMock'
import { rodadaAtual, rodadaExpirada } from './ajustesCadastro'

/* Contas de profissionais (protótipo). A conta existe para quem já criou o
   acesso pelo convite: quem está preenchendo o cadastro (convite "em
   cadastro") e quem já enviou (profissional no Manager). O login leva cada um
   de volta para onde parou. Senha: qualquer uma com 8 caracteres ou mais. */

export type SituacaoConta =
  | { tipo: 'rascunho'; etapa: number; em: string }
  | { tipo: 'ajuste'; ajuste: AjustePro }
  | { tipo: 'expirado'; ajuste: AjustePro }
  | { tipo: 'analise' }
  | { tipo: 'empresa-pendente' }
  | { tipo: 'empresa-validacao' }
  | { tipo: 'ajuste-empresa'; ajuste: AjustePro }
  | { tipo: 'habilitado' }
  | { tipo: 'reprovado' }

export interface ContaProfissional { nome: string; email: string; situacao: SituacaoConta }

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
    const base = { nome: sessao.conta.nome, email: sessao.conta.email }
    const a = sessao.ajuste
    if (a?.situacao === 'aguardando') return { ...base, situacao: { tipo: 'ajuste', ajuste: a } }
    if (a?.situacao === 'expirado') return { ...base, situacao: { tipo: 'expirado', ajuste: a } }
    if (sessao.etapa === 'habilitado') return { ...base, situacao: { tipo: 'habilitado' } }
    if (sessao.etapa === 'empresa-pendente') return { ...base, situacao: { tipo: 'empresa-pendente' } }
    if (sessao.etapa === 'empresa-validacao') return { ...base, situacao: { tipo: 'empresa-validacao' } }
    if (a?.situacao === 'enviado' || sessao.enviado) return { ...base, situacao: { tipo: 'analise' } }
    return { ...base, situacao: { tipo: 'rascunho', etapa: sessao.rascunho?.etapa ?? 0, em: sessao.rascunho?.em ?? MNG_TODAY } }
  }
  const p = mngProfissionais.find((x) => norm(x.email) === e)
  if (p) {
    const base = { nome: p.nome, email: p.email }
    if (p.status === 'requer-ajuste' || p.status === 'expirado') {
      const ajuste = ajusteDoProfissional(p.id)
      if (ajuste) return { ...base, situacao: ajuste.situacao === 'expirado' ? { tipo: 'expirado', ajuste } : { tipo: 'ajuste', ajuste } }
    }
    if (p.status === 'aprovado') return { ...base, situacao: { tipo: 'empresa-pendente' } }
    if (p.status === 'validacao') return { ...base, situacao: { tipo: 'empresa-validacao' } }
    if (p.status === 'validacao-ajuste') {
      const ajuste = ajusteDoProfissional(p.id, 'empresa')
      if (ajuste) return { ...base, situacao: { tipo: 'ajuste-empresa', ajuste } }
      return { ...base, situacao: { tipo: 'empresa-validacao' } }
    }
    if (p.status === 'ativo' || p.status === 'inativo') return { ...base, situacao: { tipo: 'habilitado' } }
    if (p.status === 'reprovado') return { ...base, situacao: { tipo: 'reprovado' } }
    return { ...base, situacao: { tipo: 'analise' } }
  }
  const c = mngConvitesProfissional.find((x) => norm(x.email) === e && x.status === 'em-cadastro')
  if (c) return { nome: c.nome, email: c.email, situacao: { tipo: 'rascunho', etapa: c.etapaCadastro ?? 0, em: c.ultimoAcessoEm ?? MNG_TODAY } }
  return undefined
}

const delay = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))

export const proContaService = {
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
