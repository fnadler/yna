import type {
  MngGestor, MngPermissao, MngEmpresa, MngContatoMaster, MngTicket, MngCockpit,
  MngDepartamentoEmpresa, MngContatoEmpresa, MngUsuarioRh,
  MngTipoProfissional, MngTipoVinculos, MngTipoEvento, MngGraduacao, MngProfissional, MngProfissionalDetalhe,
  MngConviteProfissional, MngVerifStatus, MngEntrevista, MngDecisaoCadastro, MngProfStatus, PendenciaCadastro, GrupoVerif, FaseAnalise, MngCampoCadastro, EmailEnviado, MngAcaoPendente
} from '../types'
import {
  mngGestores, mngEmpresas, mngTickets, mngCockpit, MNG_TODAY,
  mngDepartamentosEmpresa, mngContatosEmpresa, mngUsuariosRh,
  mngTiposProfissional, mngProfissionais, mngProfissionalDetalhe, mngConvitesProfissional, analiseDe, analiseEmpresaDe,
  mngConfigCadastro, lembretesEmpresa, PRAZO_ESCOLHA_BASE_DIAS, podeEntrevistar, mngGestorAtual,
} from '../data/mngMock'
import { PERMISSOES_DO_PERFIL, ehSuperAdmin } from '../data/permissoes'
import { guardarRegrasDisponibilidade, mngGraduacoes, pendenciasTipo, processoSuspenso, slugGraduacao } from '../data/tiposProfissional'
import { ENTREVISTA_MAX_FALTAS, LEMBRETES_AJUSTE_DIAS, PRAZO_AJUSTE_DIAS, SLA_ANALISE_DIAS_UTEIS, diasEntre, diasUteisEntre, pendenciaEmAberto, rodadaAtual, rodadaExpirada, somaDias as somaDiasAjuste } from '../data/ajustesCadastro'

/* Camada de serviços do Manager / Backoffice YNA — mockada, com latência
   simulada. As assinaturas espelham a futura API REST; trocar o corpo por
   fetch/axios. Ver Seção 8 do documento de requisitos. */

const delay = (ms: number) => new Promise<void>((res) => setTimeout(res, ms))
const rand = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min

export const mngAuthService = {
  /** Login do gestor no Manager (RF-YN-01.1). */
  login: async (email: string, senha: string): Promise<{ ok: boolean; message?: string }> => {
    await delay(rand(400, 800))
    if (!email || !senha) return { ok: false, message: 'Informe e-mail e senha.' }
    return { ok: true }
  },
  /** Recuperação de senha (RF-YN-01.2). */
  recover: async (email: string): Promise<{ ok: boolean }> => {
    await delay(rand(400, 700))
    return { ok: Boolean(email) }
  },
}

export const mngDashboardService = {
  /** Cockpit de conformidade (MNG-02, §5.1). */
  cockpit: async (): Promise<MngCockpit> => { await delay(rand(300, 600)); return mngCockpit },
}

export const mngEmpresaService = {
  list: async (): Promise<MngEmpresa[]> => { await delay(rand(300, 600)); return mngEmpresas },
  get: async (id: string): Promise<MngEmpresa | undefined> => { await delay(rand(250, 500)); return mngEmpresas.find((e) => e.id === id) },
  /** Cria a conta corporativa + primeiro contrato + usuário(s) Master + CSM
     (RF-YN-02.1/02.2). A empresa entra como "ativa"; os Masters recebem o link
     de primeiro acesso. Contrato é só dado cadastral (§12): sem parcelas nem
     cobrança neste recorte. */
  create: async (p: {
    razaoSocial: string; nomeFantasia: string; cnpj: string; segmento: string
    masters: MngContatoMaster[]; csmId: string
    plano: string; colaboradoresContratados: number
    inicio: string; fim: string
  }): Promise<MngEmpresa> => {
    await delay(rand(500, 900))
    const initials = p.nomeFantasia.trim().split(/\s+/).slice(0, 3).map((w) => w[0]).join('').toUpperCase() || 'YN'
    const now = Date.now()
    const empresa: MngEmpresa = {
      id: `e-${now}`,
      razaoSocial: p.razaoSocial, nomeFantasia: p.nomeFantasia, cnpj: p.cnpj, segmento: p.segmento,
      contatoRh: `${p.masters[0]?.nome ?? ''} · RH`, status: 'ativa',
      colaboradoresContratados: p.colaboradoresContratados, colaboradoresAtivos: 0, initials,
      contratos: [{
        id: `c-${now}`, plano: p.plano, colaboradoresContratados: p.colaboradoresContratados,
        inicio: p.inicio, fim: p.fim, status: 'vigente', execucaoPct: 0,
      }],
      masters: p.masters,
      csmId: p.csmId,
      funil: { enviado: 0, aberto: 0, cadastroIniciado: 0, cadastroConcluido: 0 },
    }
    mngEmpresas.unshift(empresa)
    return empresa
  },
  /** Edita os dados cadastrais da empresa (razão social, nome fantasia, CNPJ, segmento, status). */
  update: async (empresaId: string, patch: Partial<Pick<MngEmpresa, 'razaoSocial' | 'nomeFantasia' | 'cnpj' | 'segmento' | 'status'>>): Promise<{ ok: boolean }> => {
    await delay(rand(300, 600))
    const e = mngEmpresas.find((x) => x.id === empresaId)
    if (e) {
      Object.assign(e, patch)
      if (patch.nomeFantasia) e.initials = patch.nomeFantasia.trim().split(/\s+/).slice(0, 3).map((w) => w[0]).join('').toUpperCase() || e.initials
    }
    return { ok: true }
  },
  /** Novo contrato (renovação): encerra o vigente e ativa o novo. Só um vigente
     por empresa — dado cadastral, sem cobrança (§12). */
  novoContrato: async (empresaId: string, p: {
    plano: string; inicio: string; fim: string; colaboradoresContratados: number
  }): Promise<{ ok: boolean }> => {
    await delay(rand(400, 800))
    const e = mngEmpresas.find((x) => x.id === empresaId)
    if (!e) return { ok: false }
    e.contratos.forEach((c) => { if (c.status === 'vigente') c.status = 'encerrado' })
    e.contratos.unshift({
      id: `c-${Date.now()}`, plano: p.plano, colaboradoresContratados: p.colaboradoresContratados,
      inicio: p.inicio, fim: p.fim, status: 'vigente', execucaoPct: 0,
    })
    e.colaboradoresContratados = p.colaboradoresContratados
    return { ok: true }
  },
  /** Altera a CSM responsável (perfil comercial). */
  setCsm: async (empresaId: string, gestorId: string): Promise<{ ok: boolean }> => {
    await delay(rand(200, 450))
    const e = mngEmpresas.find((x) => x.id === empresaId)
    if (e) e.csmId = gestorId
    return { ok: true }
  },
}

/** Departamentos de uma empresa cliente — cadastro simples (só nome),
   gerido pelo Manager na aba "Departamentos" do detalhe da empresa. */
export const mngDepartamentoEmpresaService = {
  /** Só leitura — quem cadastra/edita/exclui departamentos é o RH da
     empresa (`rhDepartamentoService`, do lado de dentro); o Manager só
     lista, para referenciar o nome nos droplists de Contatos e Usuários. */
  list: async (empresaId: string): Promise<MngDepartamentoEmpresa[]> => {
    await delay(rand(200, 400))
    return mngDepartamentosEmpresa.filter((d) => d.empresaId === empresaId)
  },
}

/** Contatos de responsáveis na empresa cliente — pessoas de referência,
   não necessariamente usuárias da plataforma (ver `mngUsuarioRhService`). */
export const mngContatoEmpresaService = {
  list: async (empresaId: string): Promise<MngContatoEmpresa[]> => {
    await delay(rand(200, 400))
    return mngContatosEmpresa.filter((c) => c.empresaId === empresaId)
  },
  create: async (empresaId: string, p: Omit<MngContatoEmpresa, 'id' | 'empresaId'>): Promise<MngContatoEmpresa> => {
    await delay(rand(300, 600))
    const c: MngContatoEmpresa = { id: `mce-${Date.now()}`, empresaId, ...p }
    mngContatosEmpresa.push(c)
    return c
  },
  update: async (id: string, p: Omit<MngContatoEmpresa, 'id' | 'empresaId'>): Promise<{ ok: boolean }> => {
    await delay(rand(300, 600))
    const c = mngContatosEmpresa.find((x) => x.id === id)
    if (!c) return { ok: false }
    Object.assign(c, p)
    return { ok: true }
  },
  remove: async (id: string): Promise<{ ok: boolean }> => {
    await delay(rand(300, 600))
    const i = mngContatosEmpresa.findIndex((x) => x.id === id)
    if (i < 0) return { ok: false }
    mngContatosEmpresa.splice(i, 1)
    return { ok: true }
  },
}

/** Usuários que acessam a área de RH da empresa cliente — visão do Manager
   sobre a equipe RH de cada empresa (Master/Operador). Só leitura: quem
   cadastra/edita/exclui é o próprio RH da empresa, não o Manager (mesmo
   critério de `mngDepartamentoEmpresaService`). */
export const mngUsuarioRhService = {
  list: async (empresaId: string): Promise<MngUsuarioRh[]> => {
    await delay(rand(200, 400))
    return mngUsuariosRh.filter((u) => u.empresaId === empresaId)
  },
}

/** Candidatos no processo seletivo (status gravados): ficam suspensos se o tipo for inativado. */
const NO_PROCESSO: MngProfStatus[] = ['para-analise', 'em-analise', 'requer-ajuste', 'em-espera', 'entrevista', 'aprovado', 'validacao', 'validacao-ajuste']

/** Vínculos de um tipo, calculados dos profissionais (mock). Sessões agendadas
   = uma próxima sessão por beneficiário em acompanhamento (estimativa do protótipo). */
export function vinculosTipo(tipoId: string): MngTipoVinculos {
  const ps = mngProfissionais.filter((p) => p.tipo === tipoId)
  const ativos = ps.filter((p) => p.status === 'ativo')
  const beneficiarios = ativos.reduce((n, p) => n + p.clientesRecorrentes, 0)
  return {
    ativos: ativos.length,
    emAnalise: ps.filter((p) => NO_PROCESSO.includes(p.status)).length,
    outros: ps.filter((p) => p.status === 'reprovado' || p.status === 'inativo').length,
    beneficiarios,
    sessoesAgendadas: beneficiarios,
    sessoesRealizadas: ps.reduce((n, p) => n + p.sessoesRealizadas, 0),
  }
}
/** Há algo ligado ao tipo? Profissional em qualquer situação ou histórico (ponto 1). */
export const temVinculos = (v: MngTipoVinculos) => v.ativos + v.emAnalise + v.outros > 0 || v.sessoesRealizadas > 0

export type MngTipoComVinculos = MngTipoProfissional & { vinculos: MngTipoVinculos }
export type AcaoSituacaoTipo = 'ativar' | 'inativar' | 'arquivar' | 'restaurar'
/** Usuário logado no protótipo: assina as ações. Muda em "Ver como esta pessoa". */
let usuarioAtual: MngGestor = mngGestorAtual
export const definirUsuarioAtual = (g: MngGestor) => { usuarioAtual = g }

const normGrad = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
export type MngGraduacaoUso = MngGraduacao & { tipos: { id: string; nome: string }[] }

/** Status em que a análise ainda pode ser editada. */
const EDITAVEL: MngProfStatus[] = ['para-analise', 'em-analise']

/** A empresa veio depois da aprovação (aprovado sem CNPJ): ela é conferida
   à parte, e a análise do cadastro fica sem o grupo da empresa. */
export const empresaDepois = (d: MngProfissionalDetalhe) =>
  Boolean(d.analiseEmpresa.enviadaEm) || d.status === 'aprovado' || d.status === 'validacao' || d.status === 'validacao-ajuste'

/** Grupos verificados. Cadastro: tudo, e a empresa (com os dados bancários)
   só para quem já tinha CNPJ.
   Fase da empresa: só a empresa. */
export const itensVerificacao = (d: MngProfissionalDetalhe): GrupoVerif[] => {
  if (d.fase === 'empresa') return ['empresa']
  const base: GrupoVerif[] = ['identidade', 'habilitacao', 'experiencia', 'perfil-publico', 'disponibilidade', 'video']
  return d.cadastro.temCnpj && !empresaDepois(d) ? [...base, 'empresa'] : base
}

export const VERIF_ITEM_LABEL: Record<GrupoVerif, string> = {
  identidade: 'Identidade', habilitacao: 'Habilitação', experiencia: 'Experiência', 'perfil-publico': 'Perfil público',
  disponibilidade: 'Disponibilidade', video: 'Vídeo de apresentação', empresa: 'Empresa e dados bancários',
}

/** Status em que cada fase pode ser analisada. */
const EDITAVEL_FASE = (fase: FaseAnalise = 'habilitacao'): MngProfStatus[] => (fase === 'empresa' ? ['validacao'] : EDITAVEL)
const analiseFase = (id: string, fase: FaseAnalise = 'habilitacao') => (fase === 'empresa' ? analiseEmpresaDe(id) : analiseDe(id))
/** Detalhe com a análise da fase em exibição. */
export const comFase = (d: MngProfissionalDetalhe, fase: FaseAnalise): MngProfissionalDetalhe =>
  fase === 'empresa' ? { ...d, analise: d.analiseEmpresa, fase } : { ...d, fase }

/** O que falta para poder aprovar. Vazio = pode aprovar. */
/** O que falta para concluir a revisão do cadastro (e liberar a decisão):
   todos os grupos verificados e nenhuma correção do profissional por conferir.
   Vazio = revisão concluída. */
export function pendenciasRevisao(d: MngProfissionalDetalhe): string[] {
  const falta = itensVerificacao(d).filter((i) => d.analise.itens[i]?.status !== 'verificado').map((i) => `verificar ${VERIF_ITEM_LABEL[i].charAt(0).toLowerCase()}${VERIF_ITEM_LABEL[i].slice(1)}`)
  const conferir = d.analise.pendencias.filter((p) => p.status === 'respondida').length
  if (conferir) falta.push(conferir === 1 ? 'conferir 1 correção do profissional' : `conferir ${conferir} correções do profissional`)
  return falta
}
/** Para aprovar o cadastro: revisão concluída e nenhuma pendência de campo em aberto. */
export function pendenciasAprovacao(d: MngProfissionalDetalhe): string[] {
  const falta = pendenciasRevisao(d)
  const abertas = d.analise.pendencias.filter(pendenciaEmAberto).length
  if (abertas) falta.push(abertas === 1 ? 'resolver 1 pendência de campo' : `resolver ${abertas} pendências de campo`)
  return falta
}

/** Situação exibida: "requer ajuste" com o prazo vencido aparece como expirado. */
export function statusAtual<T extends MngProfissional>(p0: T): T {
  // Suspenso: os prazos estão parados, então nada vence.
  if (processoSuspenso(p0.id)) return { ...p0, suspenso: true }
  const p = { ...p0, suspenso: undefined }
  if (p.status === 'aprovado') {
    const prazo = analiseEmpresaDe(p.id).prazoEmpresa
    return prazo && MNG_TODAY > prazo ? { ...p, status: 'empresa-expirada' } : p
  }
  if (p.status !== 'requer-ajuste') return p
  return rodadaExpirada(rodadaAtual(analiseDe(p.id).rodadas), MNG_TODAY) ? { ...p, status: 'expirado' } : p
}

/** Prazo de análise da YNA: SLA_ANALISE_DIAS_UTEIS dias úteis desde que o cadastro (ou o ajuste) chegou. */
export const ETAPAS_COM_SLA: MngProfStatus[] = ['para-analise', 'em-analise']
export function slaAnalise(p: MngProfissional): { dias: number; atrasado: boolean } | null {
  if (!p.etapaDesde) return null
  const dias = diasUteisEntre(p.etapaDesde, MNG_TODAY)
  return { dias, atrasado: !p.suspenso && ETAPAS_COM_SLA.includes(p.status) && dias > SLA_ANALISE_DIAS_UTEIS }
}

/** O que o Manager precisa fazer agora. Sem ação quando a vez é do profissional
   (ajuste, inclusive vencido, e envio da empresa no prazo), quando a entrevista
   ainda vai acontecer ou quando falta demanda (Validados). */
export function acaoManager(p: MngProfissional): MngAcaoPendente | undefined {
  // Tipo inativado: só a entrevista que já estava marcada pede uma ação.
  if (p.suspenso) return p.status === 'entrevista' && analiseDe(p.id).entrevista.status === 'agendada' ? { grupo: 'entrevista', label: 'Resolver a entrevista marcada', atrasada: true } : undefined
  if (p.status === 'para-analise' || p.status === 'em-analise') {
    const atrasada = slaAnalise(p)?.atrasado
    if (analiseDe(p.id).pendencias.some((x) => x.status === 'respondida')) return { grupo: 'ajustes', label: 'Conferir os ajustes recebidos', atrasada }
    return { grupo: 'analise', label: p.status === 'para-analise' ? 'Iniciar a análise' : 'Concluir a análise', atrasada }
  }
  if (p.status === 'entrevista') {
    const e = analiseDe(p.id).entrevista
    if (e.status === 'a-agendar') return { grupo: 'entrevista', label: 'Agendar a entrevista' }
    if (e.status === 'realizada') return { grupo: 'entrevista', label: 'Decidir após a entrevista' }
    if (e.status === 'nao-compareceu') return { grupo: 'entrevista', label: 'Remarcar a entrevista' }
    return e.data && e.data <= MNG_TODAY ? { grupo: 'entrevista', label: 'Registrar o resultado da entrevista', atrasada: e.data < MNG_TODAY } : undefined
  }
  if (p.status === 'validacao') return { grupo: 'empresa', label: 'Conferir a empresa' }
  if (p.status === 'empresa-expirada') return { grupo: 'empresa', label: 'Prorrogar o prazo ou encerrar', atrasada: true }
  return undefined
}

/** Respostas dos campos do tipo marcados como filtro no Manager. */
function respostasFiltro(p: MngProfissional): Record<string, string[]> {
  const campos = mngTiposProfissional.find((t) => t.id === p.tipo)?.campos.filter((c) => c.filtroManager) ?? []
  if (!campos.length) return {}
  const perfil = mngProfissionalDetalhe(p.id)?.cadastro.perfil ?? {}
  return Object.fromEntries(campos.map((c) => { const v = perfil[c.id]; return [c.id, Array.isArray(v) ? v : v ? [v] : []] }))
}

let seqPend = 100
const novoEmail = (template: EmailEnviado['template'], em: string, extra: Partial<EmailEnviado> = {}): EmailEnviado =>
  ({ id: `em-${++seqPend}`, template, em, ...extra })

/** Reprovação: cancela os lembretes agendados, abre o prazo da base de talentos
   e envia o e-mail neutro. `a` é a análise que guarda a decisão. */
function encerrarCadastro(id: string, a: ReturnType<typeof analiseDe>) {
  const prazoEscolha = somaDias(MNG_TODAY, PRAZO_ESCOLHA_BASE_DIAS)
  analiseDe(id).baseTalentos = { prazoEscolha }
  a.emails = [...a.emails.map((e) => (e.agendado && !e.cancelado ? { ...e, cancelado: true } : e)), novoEmail('cadastro-reprovado', MNG_TODAY, { prazo: prazoEscolha })]
}
/** Reprovado por faltas à entrevista: ao reabrir, volta para a entrevista. */
export const reprovadoPorFaltas = (d: MngProfissionalDetalhe) => d.status === 'reprovado' && analiseDe(d.id).entrevista.status === 'nao-compareceu' && (analiseDe(d.id).entrevista.faltas ?? 0) >= ENTREVISTA_MAX_FALTAS

/** Volta da suspensão: os prazos em andamento andam os dias em que ficaram parados. */
function estenderPrazos(id: string, dias: number) {
  if (dias <= 0) return
  const p = mngProfissionais.find((x) => x.id === id)
  if (p?.etapaDesde) p.etapaDesde = somaDias(p.etapaDesde, dias)
  for (const a of [analiseDe(id), analiseEmpresaDe(id)]) {
    if (a.prazoEmpresa) a.prazoEmpresa = somaDias(a.prazoEmpresa, dias)
    a.rodadas = a.rodadas.map((r) => (r.respondidaEm ? r : { ...r, prazo: somaDias(r.prazo, dias) }))
    a.emails = a.emails.map((e) => (e.agendado && !e.cancelado ? { ...e, em: somaDias(e.em, dias), prazo: e.prazo && somaDias(e.prazo, dias) } : e))
  }
}

export const mngProfissionalService = {
  tipos: async (): Promise<MngTipoComVinculos[]> => { await delay(rand(250, 500)); return mngTiposProfissional.map((t) => ({ ...t, vinculos: vinculosTipo(t.id) })) },
  /** Catálogo de graduações em ordem alfabética, com os tipos que usam cada uma. */
  graduacoes: async (): Promise<MngGraduacaoUso[]> => {
    await delay(rand(150, 300))
    return mngGraduacoes
      .map((g) => ({ ...g, tipos: mngTiposProfissional.filter((t) => t.graduacoesAceitas.includes(g.id)).map((t) => ({ id: t.id, nome: t.nome })) }))
      .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
  },
  /** Cadastra uma graduação. Recusa nome repetido (sem diferenciar maiúsculas/acentos). */
  criarGraduacao: async (nome: string): Promise<{ ok: true; graduacao: MngGraduacao } | { ok: false; erro: string }> => {
    await delay(rand(150, 300))
    const limpo = nome.trim().replace(/\s+/g, ' ')
    if (mngGraduacoes.some((g) => normGrad(g.nome) === normGrad(limpo))) return { ok: false, erro: 'Já existe uma graduação com esse nome.' }
    let id = slugGraduacao(limpo) || 'graduacao'
    while (mngGraduacoes.some((g) => g.id === id)) id = `${id}-2`
    const graduacao = { id, nome: limpo }
    mngGraduacoes.push(graduacao)
    return { ok: true, graduacao }
  },
  /** Renomeia — vale para todos os tipos, que guardam o id. */
  renomearGraduacao: async (id: string, nome: string): Promise<{ ok: boolean; erro?: string }> => {
    await delay(rand(150, 300))
    const limpo = nome.trim().replace(/\s+/g, ' ')
    if (limpo.length < 3) return { ok: false, erro: 'Use ao menos 3 caracteres.' }
    if (mngGraduacoes.some((g) => g.id !== id && normGrad(g.nome) === normGrad(limpo))) return { ok: false, erro: 'Já existe uma graduação com esse nome.' }
    const g = mngGraduacoes.find((x) => x.id === id)
    if (!g) return { ok: false, erro: 'Graduação não encontrada.' }
    g.nome = limpo
    return { ok: true }
  },
  /** Exclui do catálogo. Bloqueado se outro tipo usa a graduação; do tipo
     em edição (tipoAtualId) ela sai junto. */
  excluirGraduacao: async (id: string, tipoAtualId?: string): Promise<{ ok: boolean; erro?: string }> => {
    await delay(rand(150, 300))
    const outros = mngTiposProfissional.filter((t) => t.id !== tipoAtualId && t.graduacoesAceitas.includes(id))
    if (outros.length) return { ok: false, erro: `Vinculada a ${outros.map((t) => t.nome).join(', ')}.` }
    const i = mngGraduacoes.findIndex((g) => g.id === id)
    if (i >= 0) mngGraduacoes.splice(i, 1)
    mngTiposProfissional.forEach((t) => { t.graduacoesAceitas = t.graduacoesAceitas.filter((x) => x !== id) })
    return { ok: true }
  },
  tipo: async (id: string): Promise<MngTipoProfissional | undefined> => { await delay(rand(200, 400)); return mngTiposProfissional.find((t) => t.id === id) },
  list: async (): Promise<MngProfissional[]> => { await delay(rand(300, 650)); return mngProfissionais.map((p) => {
    const atual = statusAtual({ ...p, prazoEmpresa: analiseEmpresaDe(p.id).prazoEmpresa, entrevista: analiseDe(p.id).entrevista, respostas: respostasFiltro(p) })
    return { ...atual, acao: acaoManager(atual) }
  }) },
  get: async (id: string): Promise<MngProfissionalDetalhe | undefined> => {
    await delay(rand(300, 600))
    const d = mngProfissionalDetalhe(id)
    return d && statusAtual(d)
  },
  /** Registra uma pendência num campo (rascunho até devolver para ajuste). */
  pendenciar: async (id: string, e: { secao: PendenciaCadastro['secao']; alvo: string; campo: MngCampoCadastro; valorInformado: PendenciaCadastro['valorInformado']; pedido: string }, fase?: FaseAnalise): Promise<{ ok: boolean }> => {
    await delay(rand(150, 300))
    const p = mngProfissionais.find((x) => x.id === id)
    if (!p || processoSuspenso(id) || !EDITAVEL_FASE(fase).includes(p.status) || !e.pedido.trim()) return { ok: false }
    const a = analiseFase(id, fase)
    // Um campo tem no máximo uma pendência em aberto.
    if (a.pendencias.some((x) => x.alvo === e.alvo && pendenciaEmAberto(x))) return { ok: false }
    a.pendencias = [...a.pendencias, { ...e, pedido: e.pedido.trim(), id: `pd-${++seqPend}`, rodada: a.rodadas.length + 1, status: 'rascunho', por: usuarioAtual.nome, em: MNG_TODAY }]
    if (p.status === 'para-analise') p.status = 'em-analise'
    return { ok: true }
  },
  /** Edita o pedido (rascunho) ou remove a pendência antes de enviar. */
  editarPendencia: async (id: string, pid: string, pedido: string | null, fase?: FaseAnalise): Promise<{ ok: boolean }> => {
    await delay(rand(150, 300))
    const a = analiseFase(id, fase)
    const x = a.pendencias.find((y) => y.id === pid)
    if (!x || processoSuspenso(id) || x.status !== 'rascunho') return { ok: false }
    a.pendencias = pedido === null ? a.pendencias.filter((y) => y.id !== pid) : a.pendencias.map((y) => (y.id === pid ? { ...y, pedido: pedido.trim() } : y))
    return { ok: true }
  },
  /** Confere a correção: aceitar resolve; manter abre uma nova pendência
     (rascunho da próxima rodada) sobre o valor corrigido. */
  conferirPendencia: async (id: string, pid: string, acao: 'aceitar' | 'manter', novoPedido?: string, fase?: FaseAnalise): Promise<{ ok: boolean }> => {
    await delay(rand(150, 300))
    const a = analiseFase(id, fase)
    const x = a.pendencias.find((y) => y.id === pid)
    if (!x || processoSuspenso(id) || x.status !== 'respondida') return { ok: false }
    if (acao === 'manter' && !novoPedido?.trim()) return { ok: false }
    a.pendencias = a.pendencias.map((y) => (y.id === pid ? { ...y, status: acao === 'aceitar' ? 'aceita' : 'mantida' } : y))
    if (acao === 'manter') {
      a.pendencias.push({ ...x, id: `pd-${++seqPend}`, rodada: a.rodadas.length + 1, status: 'rascunho', valorInformado: x.resposta?.valor, resposta: undefined, pedido: novoPedido!.trim(), por: usuarioAtual.nome, em: MNG_TODAY })
    }
    return { ok: true }
  },
  /** Aprovar / devolver para análise / reprovar cadastro (RF-YN-03.5). */
  /** Marca um item do checklist (verificação manual). Para análise → em análise. */
  verificar: async (id: string, item: GrupoVerif, status: MngVerifStatus, obs?: string, fase?: FaseAnalise): Promise<{ ok: boolean }> => {
    await delay(rand(200, 400))
    const p = mngProfissionais.find((x) => x.id === id)
    if (!p || processoSuspenso(id) || !EDITAVEL_FASE(fase).includes(p.status)) return { ok: false }
    analiseFase(id, fase).itens[item] = { status, obs: obs?.trim() || undefined, por: usuarioAtual.nome, em: MNG_TODAY }
    if (p.status === 'para-analise') p.status = 'em-analise'
    return { ok: true }
  },
  /** Registra a entrevista (agendada por fora no MVP) — etapa depois de o cadastro ser aprovado.
     Quem está em espera avança para a entrevista quando ela é agendada. */
  salvarEntrevista: async (id: string, e: MngEntrevista): Promise<{ ok: boolean; reprovado?: boolean }> => {
    await delay(rand(250, 450))
    const p = mngProfissionais.find((x) => x.id === id)
    if (!p || processoSuspenso(id) || (p.status !== 'entrevista' && !(p.status === 'em-espera' && e.status === 'agendada'))) return { ok: false }
    // Agendar exige ao menos uma pessoa, e todas ativas e marcadas como entrevistadoras.
    if (e.status === 'agendada' && (!e.entrevistadores?.length || !e.entrevistadores.every((x) => mngGestores.some((g) => g.id === x && podeEntrevistar(g))))) return { ok: false }
    const a = analiseDe(id)
    if (p.status === 'em-espera') {
      p.status = 'entrevista'
      p.etapaDesde = MNG_TODAY
      a.decisoes = [...a.decisoes, { tipo: 'chamar-entrevista', por: usuarioAtual.nome, em: MNG_TODAY }]
    }
    const antes = a.entrevista
    // Falta: conta mais uma; na segunda, o cadastro é reprovado automaticamente.
    if (e.status === 'nao-compareceu') {
      a.entrevista = { ...antes, status: 'nao-compareceu', faltas: (antes.faltas ?? 0) + 1, por: usuarioAtual.nome }
      if (a.entrevista.faltas! >= ENTREVISTA_MAX_FALTAS) {
        encerrarCadastro(id, a)
        a.decisoes = [...a.decisoes, { tipo: 'reprovar', motivo: `Reprovação automática: ${a.entrevista.faltas} faltas à entrevista.`, por: `falta registrada por ${usuarioAtual.nome}`, em: MNG_TODAY }]
        p.status = 'reprovado'
        p.etapaDesde = MNG_TODAY
        return { ok: true, reprovado: true }
      }
      a.emails = [...a.emails, novoEmail('entrevista-falta', MNG_TODAY)]
      return { ok: true }
    }
    a.entrevista = { ...e, parecer: e.parecer?.trim() || undefined, link: e.link?.trim() || undefined, faltas: antes.faltas, por: usuarioAtual.nome }
    // Agendou ou remarcou: o profissional recebe a data, a hora e o link.
    const mudou = antes.data !== e.data || antes.hora !== e.hora || antes.link !== e.link
    if (e.status === 'agendada' && e.data && e.hora && e.link && (antes.status !== 'agendada' || mudou)) {
      a.emails = [...a.emails, novoEmail('entrevista-agendada', MNG_TODAY, { entrevista: { data: e.data, hora: e.hora, link: e.link.trim(), remarcada: Boolean(antes.data) || undefined } })]
    }
    // Entrevistadores: quem entra recebe o convite; quem segue, só se a data, a hora ou o link mudar; quem sai é avisado.
    if (e.status === 'agendada' && e.data && e.hora && e.link) {
      const entrevista = { data: e.data, hora: e.hora, link: e.link.trim() }
      const ids = e.entrevistadores ?? []
      const anteriores = antes.entrevistadores ?? []
      const avisar = (template: EmailEnviado['template'], quem: string[], dados = entrevista) => {
        const para = quem.map((x) => mngGestores.find((g) => g.id === x)).filter((g) => g?.status === 'ativo').map((g) => g!.email)
        if (para.length) a.emails = [...a.emails, novoEmail(template, MNG_TODAY, { para, entrevista: dados })]
      }
      avisar('entrevistador-convite', ids.filter((x) => !anteriores.includes(x)))
      if (antes.status !== 'agendada' || mudou) avisar('entrevistador-remarcada', ids.filter((x) => anteriores.includes(x)))
      // Quem sai recebe os dados da entrevista de que participaria.
      if (antes.data && antes.hora && antes.link) avisar('entrevistador-retirada', anteriores.filter((x) => !ids.includes(x)), { data: antes.data, hora: antes.hora, link: antes.link })
    }
    return { ok: true }
  },
  /** Tipo inativado com entrevista marcada: desmarca e avisa o candidato e os entrevistadores. */
  desmarcarEntrevista: async (id: string): Promise<{ ok: boolean }> => {
    await delay(rand(250, 450))
    const a = analiseDe(id)
    const e = a.entrevista
    if (!processoSuspenso(id) || e.status !== 'agendada' || !e.data || !e.hora || !e.link) return { ok: false }
    const entrevista = { data: e.data, hora: e.hora, link: e.link }
    const para = (e.entrevistadores ?? []).map((x) => mngGestores.find((g) => g.id === x)).filter((g) => g?.status === 'ativo').map((g) => g!.email)
    a.emails = [...a.emails, novoEmail('entrevista-desmarcada', MNG_TODAY, { entrevista }), ...(para.length ? [novoEmail('entrevistador-desmarcada', MNG_TODAY, { para, entrevista })] : [])]
    a.entrevista = { status: 'a-agendar', faltas: e.faltas, entrevistadores: e.entrevistadores, por: usuarioAtual.nome }
    return { ok: true }
  },
  /** Decisão da análise. Aprovar exige checklist verificado e entrevista
     realizada; devolver e reprovar exigem motivo. Aprovado sem CNPJ fica
     aguardando a empresa para começar a atender. */
  decidir: async (id: string, tipo: MngDecisaoCadastro['tipo'], motivo?: string, fase?: FaseAnalise): Promise<{ ok: true } | { ok: false; erro: string }> => {
    await delay(rand(300, 600))
    const p = mngProfissionais.find((x) => x.id === id)
    const d0 = mngProfissionalDetalhe(id)
    if (!p || !d0) return { ok: false, erro: 'Profissional não encontrado.' }
    if (processoSuspenso(id)) return { ok: false, erro: 'O processo está suspenso: o tipo de profissional foi inativado.' }
    if (tipo === 'reprovar' && !motivo?.trim()) return { ok: false, erro: 'Informe o motivo.' }
    if (fase === 'empresa') return decidirEmpresa(p, comFase(d0, 'empresa'), tipo, motivo)
    const d = statusAtual(d0)
    if (tipo === 'aprovar-cadastro' || tipo === 'aprovar-espera') {
      const falta = pendenciasAprovacao(d)
      if (falta.length) return { ok: false, erro: `Falta: ${falta.join('; ')}.` }
    }
    if (tipo === 'aprovar') {
      const e = d.analise.entrevista
      if (d.status !== 'entrevista') return { ok: false, erro: 'Aprove o cadastro e faça a entrevista antes.' }
      if (e.status !== 'realizada' || e.recomendacao !== 'favoravel') return { ok: false, erro: 'Registre a entrevista realizada, com recomendação favorável.' }
    }
    const a = analiseDe(id)
    const rascunhos = a.pendencias.filter((x) => x.status === 'rascunho')
    if (tipo === 'ajuste') {
      if (!rascunhos.length) return { ok: false, erro: 'Pendencie ao menos um campo antes de devolver.' }
      if (a.pendencias.some((x) => x.status === 'respondida')) return { ok: false, erro: 'Confira os ajustes recebidos antes de abrir outra rodada.' }
      // Nova rodada: as pendências em rascunho são enviadas, com prazo e lembretes.
      const numero = a.rodadas.length + 1
      a.rodadas = [...a.rodadas, { numero, enviadaEm: MNG_TODAY, prazo: somaDiasAjuste(MNG_TODAY, PRAZO_AJUSTE_DIAS), mensagem: motivo?.trim() || undefined, por: usuarioAtual.nome }]
      a.pendencias = a.pendencias.map((x) => (x.status === 'rascunho' ? { ...x, rodada: numero, status: 'aberta' } : x))
      a.emails = [...a.emails, novoEmail('ajuste-solicitado', MNG_TODAY, { rodada: numero }),
        ...LEMBRETES_AJUSTE_DIAS.map((dia) => novoEmail('lembrete-ajuste', somaDiasAjuste(MNG_TODAY, dia), { rodada: numero, agendado: true }))]
    }
    // Aprovado com empresa: habilitado. Sem empresa: aguarda a empresa para começar a atender.
    const semEmpresa = !d.cadastro.temCnpj
    if (tipo === 'aprovar' && semEmpresa) {
      // Prazo para enviar a empresa (configurável no Manager), com lembretes.
      const prazo = somaDias(MNG_TODAY, mngConfigCadastro.prazoEmpresaDias)
      analiseEmpresaDe(id).prazoEmpresa = prazo
      a.emails = [...a.emails, novoEmail('aguardando-empresa', MNG_TODAY, { prazo }),
        ...lembretesEmpresa(MNG_TODAY, prazo).map((dia) => novoEmail('lembrete-empresa', dia, { prazo, agendado: true }))]
    } else if (tipo === 'aprovar') a.emails = [...a.emails, novoEmail('cadastro-aprovado', MNG_TODAY)]
    if (tipo === 'reprovar') encerrarCadastro(id, a)
    // Reabrir: quem foi reprovado por faltas volta para a entrevista, com as faltas zeradas; os demais, para a análise.
    const voltaEntrevista = tipo === 'reabrir' && reprovadoPorFaltas(d)
    if (tipo === 'reabrir') {
      if (p.status !== 'reprovado') return { ok: false, erro: 'Só um cadastro reprovado pode ser reaberto.' }
      const b = a.baseTalentos
      if (b?.escolha === 'excluir' || (b && !b.escolha && MNG_TODAY > b.prazoEscolha)) return { ok: false, erro: 'Os dados foram excluídos: o profissional precisa de um novo convite.' }
      a.baseTalentos = undefined
      if (voltaEntrevista) a.entrevista = { status: 'a-agendar', entrevistadores: a.entrevista.entrevistadores }
      a.emails = [...a.emails, novoEmail(voltaEntrevista ? 'entrevista-reaberta' : 'cadastro-reaberto', MNG_TODAY)]
    }
    // Aprovado sem demanda aberta: avisa que fica em espera até a YNA chamar para a entrevista.
    if (tipo === 'aprovar-espera') a.emails = [...a.emails, novoEmail('cadastro-em-espera', MNG_TODAY)]
    p.etapaDesde = MNG_TODAY
    if (tipo === 'aprovar' && !semEmpresa) p.habilitadoEm = MNG_TODAY
    a.decisoes = [...a.decisoes, { tipo, motivo: motivo?.trim() || undefined, por: usuarioAtual.nome, em: MNG_TODAY }]
    p.status = tipo === 'aprovar' ? (semEmpresa ? 'aprovado' : 'ativo') : tipo === 'aprovar-cadastro' ? 'entrevista' : tipo === 'aprovar-espera' ? 'em-espera' : tipo === 'ajuste' ? 'requer-ajuste' : tipo === 'reprovar' ? 'reprovado' : voltaEntrevista ? 'entrevista' : 'em-analise'
    return { ok: true }
  },
  /** Configurações do cadastro (prazo da empresa, abertura da plataforma). */
  config: async () => { await delay(rand(150, 300)); return { ...mngConfigCadastro } },
  /** Novo prazo para enviar a empresa. Vale para as próximas aprovações; os prazos já dados não mudam. */
  salvarPrazoEmpresa: async (dias: number): Promise<{ ok: true } | { ok: false; erro: string }> => {
    await delay(rand(200, 400))
    if (!Number.isInteger(dias) || dias < 15 || dias > 180) return { ok: false, erro: 'Informe um prazo entre 15 e 180 dias.' }
    mngConfigCadastro.prazoEmpresaDias = dias
    return { ok: true }
  },
  /** Prorroga o prazo da empresa (vencido ou não), com novo aviso por e-mail. */
  prorrogarEmpresa: async (id: string, dias: number, motivo?: string): Promise<{ ok: true; prazo: string } | { ok: false; erro: string }> => {
    await delay(rand(250, 450))
    const p = mngProfissionais.find((x) => x.id === id)
    if (!p || p.status !== 'aprovado') return { ok: false, erro: 'O profissional não está aguardando a empresa.' }
    if (processoSuspenso(id)) return { ok: false, erro: 'O processo está suspenso e o prazo, parado.' }
    if (!Number.isInteger(dias) || dias < 1 || dias > 180) return { ok: false, erro: 'Informe de 1 a 180 dias.' }
    const ae = analiseEmpresaDe(id)
    const base = ae.prazoEmpresa && ae.prazoEmpresa > MNG_TODAY ? ae.prazoEmpresa : MNG_TODAY
    const prazo = somaDias(base, dias)
    ae.prazoEmpresa = prazo
    const a = analiseDe(id)
    a.emails = [...a.emails.map((e) => (e.template === 'lembrete-empresa' && e.agendado && !e.cancelado ? { ...e, cancelado: true } : e)),
      novoEmail('lembrete-empresa', MNG_TODAY, { prazo }),
      ...(somaDias(prazo, -7) > MNG_TODAY ? [novoEmail('lembrete-empresa', somaDias(prazo, -7), { prazo, agendado: true })] : [])]
    a.decisoes = [...a.decisoes, { tipo: 'prorrogar-empresa', motivo: motivo?.trim() || `Novo prazo: ${prazo.split('-').reverse().join('/')}`, por: usuarioAtual.nome, em: MNG_TODAY }]
    return { ok: true, prazo }
  },
  /** Inativa (sai dos atendimentos, motivo obrigatório) ou reativa um habilitado. */
  mudarConta: async (id: string, acao: 'inativar' | 'reativar', motivo?: string): Promise<{ ok: true } | { ok: false; erro: string }> => {
    await delay(rand(250, 450))
    const p = mngProfissionais.find((x) => x.id === id)
    if (!p) return { ok: false, erro: 'Profissional não encontrado.' }
    if (acao === 'inativar' && p.status !== 'ativo') return { ok: false, erro: 'Só um profissional ativo pode ser inativado.' }
    if (acao === 'reativar' && p.status !== 'inativo') return { ok: false, erro: 'O profissional não está inativo.' }
    if (acao === 'inativar' && !motivo?.trim()) return { ok: false, erro: 'Informe o motivo.' }
    const a = analiseDe(id)
    a.decisoes = [...a.decisoes, { tipo: acao, motivo: motivo?.trim() || undefined, por: usuarioAtual.nome, em: MNG_TODAY }]
    a.emails = [...a.emails, novoEmail(acao === 'inativar' ? 'conta-inativada' : 'conta-reativada', MNG_TODAY, { motivo: motivo?.trim() || undefined })]
    p.status = acao === 'inativar' ? 'inativo' : 'ativo'
    return { ok: true }
  },
  /** Abertura da plataforma: avisa os habilitados ativos, que confirmam agenda e perfil antes de aparecer. */
  avisarAbertura: async (): Promise<{ ok: true; avisados: number }> => {
    await delay(rand(400, 700))
    const ativos = mngProfissionais.filter((p) => p.status === 'ativo')
    for (const p of ativos) { const a = analiseDe(p.id); a.emails = [...a.emails, novoEmail('plataforma-aberta', MNG_TODAY)] }
    mngConfigCadastro.plataformaAberta = true
    return { ok: true, avisados: ativos.length }
  },
  /** Exclusão física — só para tipo sem nenhum vínculo (ponto 2). Com vínculos, o caminho é arquivar. */
  excluirTipo: async (id: string): Promise<{ ok: boolean; erro?: string }> => {
    await delay(rand(250, 450))
    const i = mngTiposProfissional.findIndex((t) => t.id === id)
    if (i < 0) return { ok: false, erro: 'Tipo não encontrado.' }
    if (temVinculos(vinculosTipo(id))) return { ok: false, erro: 'O tipo tem profissionais ou histórico vinculados. Arquive em vez de excluir.' }
    mngTiposProfissional.splice(i, 1)
    return { ok: true }
  },
  /** Muda a situação do tipo com as regras de negócio e registra na auditoria.
     - ativar: exige o tipo completo; candidatos suspensos voltam à etapa
       em que estavam, com os prazos estendidos pelos dias parados.
     - inativar: saída gradual. Sai do cadastro e da triagem; os candidatos, em
       qualquer etapa, ficam suspensos, com os prazos pausados; ativos seguem com quem já acompanham, sem novos
       beneficiários; sessões marcadas são mantidas. Motivo obrigatório se houver vínculos.
     - arquivar: só a partir de inativo (ponto 3). Motivo obrigatório.
     - restaurar: arquivado → inativo. */
  mudarSituacao: async (id: string, acao: AcaoSituacaoTipo, motivo?: string): Promise<{ ok: true; tipo: MngTipoComVinculos; retomados: number } | { ok: false; erro: string }> => {
    await delay(rand(250, 450))
    const t = mngTiposProfissional.find((x) => x.id === id)
    if (!t) return { ok: false, erro: 'Tipo não encontrado.' }
    const v = vinculosTipo(id)
    const exigeMotivo = acao === 'arquivar' || (acao === 'inativar' && temVinculos(v))
    if (exigeMotivo && !motivo?.trim()) return { ok: false, erro: 'Informe o motivo.' }
    let retomados = 0
    if (acao === 'ativar') {
      if (t.status === 'arquivado') return { ok: false, erro: 'Restaure o tipo antes de ativá-lo.' }
      if (pendenciasTipo(t).length) return { ok: false, erro: 'Complete o cadastro do tipo antes de ativá-lo.' }
      const suspensos = t.cadastrosSuspensos ?? []
      retomados = suspensos.length
      for (const pid of suspensos) {
        estenderPrazos(pid, diasEntre(t.suspensosEm ?? MNG_TODAY, MNG_TODAY))
        const a = analiseDe(pid)
        a.emails = [...a.emails, novoEmail('processo-retomado', MNG_TODAY)]
      }
      t.cadastrosSuspensos = []
      t.suspensosEm = undefined
      t.status = 'ativo'
    } else if (acao === 'inativar') {
      if (t.status !== 'ativo') return { ok: false, erro: 'Só um tipo ativo pode ser inativado.' }
      t.cadastrosSuspensos = mngProfissionais.filter((p) => p.tipo === id && NO_PROCESSO.includes(p.status)).map((p) => p.id)
      t.suspensosEm = MNG_TODAY
      for (const pid of t.cadastrosSuspensos) { const a = analiseDe(pid); a.emails = [...a.emails, novoEmail('processo-suspenso', MNG_TODAY)] }
      t.status = 'inativo'
    } else if (acao === 'arquivar') {
      if (t.status === 'ativo') return { ok: false, erro: 'Inative o tipo antes de arquivá-lo.' }
      t.status = 'arquivado'
    } else {
      if (t.status !== 'arquivado') return { ok: false, erro: 'O tipo não está arquivado.' }
      t.status = 'inativo'
    }
    const evento: MngTipoEvento = {
      em: new Date().toISOString(), por: usuarioAtual.nome, motivo: motivo?.trim() || undefined,
      acao: acao === 'ativar' ? 'ativado' : acao === 'inativar' ? 'inativado' : acao === 'arquivar' ? 'arquivado' : 'restaurado',
    }
    t.historico = [...(t.historico ?? []), evento]
    return { ok: true, tipo: { ...t, vinculos: v }, retomados }
  },
  /** Upsert de tipo de profissional — triagem + campos do cadastro (RF-YN-03.1). */
  salvarTipo: async (entrada: MngTipoProfissional): Promise<{ ok: true; tipo: MngTipoComVinculos } | { ok: false; erro: string }> => {
    await delay(rand(300, 600))
    const { vinculos: _v, ...t } = entrada as MngTipoComVinculos
    const existente = mngTiposProfissional.find((x) => x.id === t.id)
    // A situação só muda por mudarSituacao (com confirmação e auditoria); o salvar preserva.
    const base: MngTipoProfissional = existente
      ? { ...t, status: existente.status, historico: existente.historico, cadastrosSuspensos: existente.cadastrosSuspensos, suspensosEm: existente.suspensosEm }
      : { ...t, status: 'rascunho' }
    // Tipo ativo não é rebaixado em silêncio: com pendência, não salva (ponto 5).
    if (base.status === 'ativo' && pendenciasTipo(base).length) return { ok: false, erro: 'Tipo ativo: resolva as pendências para salvar.' }
    const slug = t.nome.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
    const novoId = mngTiposProfissional.some((x) => x.id === slug) || !slug ? `tipo-${mngTiposProfissional.length + 1}` : slug
    const saved: MngTipoProfissional = { ...base, id: base.id || novoId }
    // Atualiza o próprio objeto: o cadastro do profissional guarda a referência do tipo.
    if (existente) Object.assign(existente, saved)
    else mngTiposProfissional.push(saved)
    guardarRegrasDisponibilidade(saved)
    return { ok: true, tipo: { ...saved, vinculos: vinculosTipo(saved.id) } }
  },
}

/** Conferência da empresa enviada depois da aprovação: habilitar (ativo),
   devolver para ajuste (validacao-ajuste, com rodada de 15 dias) ou reprovar. */
function decidirEmpresa(p: MngProfissional, d: MngProfissionalDetalhe, tipo: MngDecisaoCadastro['tipo'], motivo?: string): { ok: true } | { ok: false; erro: string } {
  if (p.status !== 'validacao') return { ok: false, erro: 'A empresa não está aguardando a conferência.' }
  const a = analiseEmpresaDe(p.id)
  if (tipo === 'aprovar') {
    const falta = pendenciasAprovacao(d)
    if (falta.length) return { ok: false, erro: `Falta: ${falta.join('; ')}.` }
    a.emails = [...a.emails, novoEmail('empresa-validada', MNG_TODAY)]
    p.status = 'ativo'
    p.habilitadoEm = MNG_TODAY
  } else if (tipo === 'ajuste') {
    const rascunhos = a.pendencias.filter((x) => x.status === 'rascunho')
    if (!rascunhos.length) return { ok: false, erro: 'Pendencie ao menos um campo antes de devolver.' }
    if (a.pendencias.some((x) => x.status === 'respondida')) return { ok: false, erro: 'Confira os ajustes recebidos antes de abrir outra rodada.' }
    const numero = a.rodadas.length + 1
    a.rodadas = [...a.rodadas, { numero, enviadaEm: MNG_TODAY, prazo: somaDiasAjuste(MNG_TODAY, PRAZO_AJUSTE_DIAS), mensagem: motivo?.trim() || undefined, por: usuarioAtual.nome }]
    a.pendencias = a.pendencias.map((x) => (x.status === 'rascunho' ? { ...x, rodada: numero, status: 'aberta' } : x))
    a.emails = [...a.emails, novoEmail('ajuste-solicitado', MNG_TODAY, { rodada: numero }),
      ...LEMBRETES_AJUSTE_DIAS.map((dia) => novoEmail('lembrete-ajuste', somaDiasAjuste(MNG_TODAY, dia), { rodada: numero, agendado: true }))]
    p.status = 'validacao-ajuste'
  } else if (tipo === 'reprovar') {
    encerrarCadastro(p.id, a)
    p.status = 'reprovado'
  } else return { ok: false, erro: 'Decisão inválida nesta fase.' }
  p.etapaDesde = MNG_TODAY
  a.decisoes = [...a.decisoes, { tipo, motivo: motivo?.trim() || undefined, por: usuarioAtual.nome, em: MNG_TODAY }]
  return { ok: true }
}

/* Convites de profissionais (Manager → e-mail com link de cadastro). */
export const CONVITE_VALIDADE_DIAS = 7
const somaDias = (iso: string, dias: number) => {
  const d = new Date(`${iso}T12:00:00`); d.setDate(d.getDate() + dias)
  return d.toISOString().slice(0, 10)
}
const normEmail = (e: string) => e.trim().toLowerCase()
/** E-mail já usado por quem acessa o Admin YNA ou o Portal Empresa: o profissional precisa informar outro. */
export const emailDeOutroPortal = (email: string) => [...mngGestores, ...mngUsuariosRh].some((x) => normEmail(x.email) === normEmail(email))
/** Pendente com validade vencida vira 'expirado' (derivado, não gravado). */
const comStatusAtual = (c: MngConviteProfissional): MngConviteProfissional =>
  c.status === 'pendente' && c.expiraEm < MNG_TODAY ? { ...c, status: 'expirado' } : { ...c }

export const mngConviteProfissionalService = {
  /** Convites do mais recente para o mais antigo. */
  list: async (): Promise<MngConviteProfissional[]> => {
    await delay(rand(250, 500))
    return mngConvitesProfissional.map(comStatusAtual).sort((a, b) => b.enviadoEm.localeCompare(a.enviadoEm))
  },
  /** Envia o convite. Recusa e-mail que já tem cadastro ou convite em aberto. */
  convidar: async (input: { nome: string; email: string; tipo: string }): Promise<{ ok: true; convite: MngConviteProfissional } | { ok: false; erro: string }> => {
    await delay(rand(400, 700))
    const email = normEmail(input.email)
    if (mngProfissionais.some((p) => normEmail(p.email) === email)) return { ok: false, erro: 'Já existe um profissional cadastrado com este e-mail.' }
    if (emailDeOutroPortal(email)) return { ok: false, erro: 'Este e-mail já é usado por um usuário do Manager ou do Portal Empresa. Informe outro.' }
    const aberto = mngConvitesProfissional.map(comStatusAtual).find((c) => normEmail(c.email) === email && (c.status === 'pendente' || c.status === 'em-cadastro'))
    if (aberto) return { ok: false, erro: aberto.status === 'em-cadastro' ? 'Este profissional já está preenchendo o cadastro. Acompanhe pela aba Em cadastro.' : 'Já existe um convite em aberto para este e-mail. Reenvie pela aba Convidados.' }
    const tipo = mngTiposProfissional.find((t) => t.id === input.tipo)
    if (!tipo || tipo.status !== 'ativo') return { ok: false, erro: 'Este tipo de profissional não está ativo.' }
    const convite: MngConviteProfissional = {
      id: `cv-${mngConvitesProfissional.length + 1}`, nome: input.nome.trim(), email, tipo: tipo.id, tipoLabel: tipo.nome,
      status: 'pendente', enviadoEm: MNG_TODAY, expiraEm: somaDias(MNG_TODAY, CONVITE_VALIDADE_DIAS), convidadoPor: usuarioAtual.nome,
    }
    mngConvitesProfissional.push(convite)
    return { ok: true, convite }
  },
  /** Reenvia um convite pendente ou expirado — renova a validade. */
  reenviar: async (id: string): Promise<{ ok: boolean }> => {
    await delay(rand(300, 600))
    const c = mngConvitesProfissional.find((x) => x.id === id)
    if (!c || c.status === 'cadastrado' || c.status === 'em-cadastro') return { ok: false }
    c.status = 'pendente'; c.enviadoEm = MNG_TODAY; c.expiraEm = somaDias(MNG_TODAY, CONVITE_VALIDADE_DIAS)
    return { ok: true }
  },
  /** Cancela um convite — o link deixa de funcionar. */
  cancelar: async (id: string): Promise<{ ok: boolean }> => {
    await delay(rand(250, 500))
    const c = mngConvitesProfissional.find((x) => x.id === id)
    if (!c || c.status === 'cadastrado') return { ok: false }
    c.status = 'cancelado'
    return { ok: true }
  },
}

export const mngTicketService = {
  list: async (): Promise<MngTicket[]> => { await delay(rand(300, 600)); return mngTickets },
  /** Responder um ticket — anexa a resposta e, se concluir, resolve o atendimento. */
  responder: async (id: string, texto: string, concluir: boolean, anexos: string[] = []): Promise<{ ok: boolean }> => {
    await delay(rand(300, 600))
    const t = mngTickets.find((x) => x.id === id)
    if (t) {
      t.respostas = [...(t.respostas ?? []), { id: `tr-${id}-${(t.respostas?.length ?? 0) + 1}`, autor: 'Backoffice YNA', em: `${MNG_TODAY}T09:00`, texto, anexos: anexos.length ? anexos : undefined }]
      t.status = concluir ? 'resolvido' : 'em-andamento'
    }
    return { ok: true }
  },
}

const GESTOR_PALETTES = ['lavender', 'pink', 'yellow'] as const

export const mngGestorService = {
  list: async (): Promise<MngGestor[]> => { await delay(rand(250, 500)); return mngGestores },
  /** Criar usuário — dispara convite por e-mail; entra como "convidado". */
  criar: async (input: { nome: string; email: string; perfil: MngGestor['perfil']; superAdmin: boolean; conduzEntrevistas: boolean }): Promise<MngGestor> => {
    await delay(rand(300, 600))
    const initials = input.nome.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() ?? '').join('') || '?'
    const g: MngGestor = {
      id: `g-${mngGestores.length + 1}`, nome: input.nome.trim(), email: input.email.trim(), perfil: input.perfil,
      superAdmin: input.superAdmin || undefined, permissoes: [...PERMISSOES_DO_PERFIL[input.perfil]], conduzEntrevistas: input.conduzEntrevistas || undefined, initials, palette: GESTOR_PALETTES[mngGestores.length % 3], status: 'convidado', mfa: false,
    }
    mngGestores.push(g)
    return g
  },
  /** Usuários que podem conduzir entrevistas, em ordem alfabética. */
  entrevistadores: async (): Promise<MngGestor[]> => {
    await delay(rand(150, 300))
    return mngGestores.filter(podeEntrevistar).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
  },
  /** Concede ou retira uma permissão do usuário. O Super-Admin já tem todas; ninguém altera as próprias (RN078). */
  definirPermissao: async (id: string, permissao: MngPermissao, conceder: boolean): Promise<{ ok: true; gestor: MngGestor } | { ok: false }> => {
    await delay(rand(150, 300))
    const g = mngGestores.find((x) => x.id === id)
    if (!g || g.id === usuarioAtual.id || ehSuperAdmin(g) || g.status === 'inativo') return { ok: false }
    const outras = (g.permissoes ?? []).filter((x) => x !== permissao)
    g.permissoes = conceder ? [...outras, permissao] : outras
    return { ok: true, gestor: { ...g } }
  },
  /** Marca ou desmarca quem conduz entrevistas. Ninguém altera o próprio cadastro (RN078). */
  definirEntrevistador: async (id: string, conduzEntrevistas: boolean): Promise<{ ok: true; gestor: MngGestor } | { ok: false }> => {
    await delay(rand(200, 400))
    const g = mngGestores.find((x) => x.id === id)
    if (!g || g.id === usuarioAtual.id || g.status === 'inativo') return { ok: false }
    g.conduzEntrevistas = conduzEntrevistas || undefined
    return { ok: true, gestor: { ...g } }
  },
  /** Inativar usuário — revoga o acesso ao backoffice. */
  inativar: async (id: string): Promise<{ ok: boolean }> => {
    await delay(rand(250, 500))
    const g = mngGestores.find((x) => x.id === id)
    if (g) g.status = 'inativo'
    return { ok: true }
  },
}
