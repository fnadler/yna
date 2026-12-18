import type { MngGestor, MngPermissao } from '../types'

/* Catálogo fixo de permissões da Fase 2 no Manager. O acesso vale pelas
   permissões do próprio usuário; o perfil só serve de modelo, copiado no
   cadastro. O Super-Admin tem todas, sem marcação. O protótipo esconde o que a
   pessoa não pode fazer; no produto, o servidor também precisa recusar. */
export interface PermissaoDef { id: MngPermissao; acao: string; desc: string }
export const CATALOGO_PERMISSOES: { recurso: string; permissoes: PermissaoDef[] }[] = [
  { recurso: 'Profissionais', permissoes: [
    { id: 'profissionais.ver', acao: 'Ver', desc: 'Consultar a lista e a ficha dos habilitados.' },
    { id: 'profissionais.editar', acao: 'Editar', desc: 'Inativar e reativar profissionais.' },
  ] },
  { recurso: 'Processo seletivo', permissoes: [
    { id: 'processo.ver', acao: 'Ver', desc: 'Consultar candidatos, documentos e histórico.' },
    { id: 'processo.editar', acao: 'Editar', desc: 'Convidar, analisar, pedir ajustes, agendar e registrar a entrevista e prorrogar o prazo da empresa.' },
    { id: 'processo.decidir', acao: 'Decidir', desc: 'Aprovar, reprovar e reabrir a análise.' },
  ] },
  { recurso: 'Tipos de profissional', permissoes: [
    { id: 'tipos.ver', acao: 'Ver', desc: 'Consultar os tipos, os campos e as graduações.' },
    { id: 'tipos.editar', acao: 'Editar', desc: 'Criar, editar e ativar tipos.' },
  ] },
]

/** Editar e Decidir incluem a consulta do mesmo módulo. */
const INCLUI_VER: Partial<Record<MngPermissao, MngPermissao[]>> = {
  'profissionais.ver': ['profissionais.editar'],
  'processo.ver': ['processo.editar', 'processo.decidir'],
  'tipos.ver': ['tipos.editar'],
}

/** Permissões de referência de cada perfil, copiadas para o usuário no cadastro. */
export const PERMISSOES_DO_PERFIL: Record<MngGestor['perfil'], MngPermissao[]> = {
  'super-admin': [],
  comercial: ['profissionais.ver', 'processo.editar', 'tipos.ver'],
  suporte: ['profissionais.ver', 'processo.ver'],
  branding: [],
}

export const ehSuperAdmin = (g: MngGestor) => g.perfil === 'super-admin' || !!g.superAdmin
/** A consulta vem de outra permissão marcada (Editar ou Decidir). */
export const verIncluido = (g: MngGestor, p: MngPermissao) => !!INCLUI_VER[p]?.some((x) => g.permissoes?.includes(x))
export const temPermissao = (g: MngGestor, p: MngPermissao) => ehSuperAdmin(g) || !!g.permissoes?.includes(p) || verIncluido(g, p)
/** Entra no Processo seletivo: com a consulta ou, sem ela, só para as próprias entrevistas. */
export const acessaProcesso = (g: MngGestor) => temPermissao(g, 'processo.ver') || !!g.conduzEntrevistas
