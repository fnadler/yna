import type {
  MngGestor, MngEmpresa, MngContatoMaster, MngTicket, MngCockpit,
  MngDepartamentoEmpresa, MngContatoEmpresa, MngUsuarioRh,
  MngTipoProfissional, MngTipoVinculos, MngTipoEvento, MngGraduacao, MngProfissional, MngProfissionalDetalhe,
  MngConviteProfissional, MngVerifItem, MngVerifStatus, MngEntrevista, MngDecisaoCadastro, MngProfStatus,
} from '../types'
import {
  mngGestores, mngEmpresas, mngTickets, mngCockpit, MNG_TODAY,
  mngDepartamentosEmpresa, mngContatosEmpresa, mngUsuariosRh,
  mngTiposProfissional, mngProfissionais, mngProfissionalDetalhe, mngConvitesProfissional, analiseDe,
} from '../data/mngMock'
import { mngGraduacoes, pendenciasTipo, slugGraduacao } from '../data/tiposProfissional'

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

/** Vínculos de um tipo, calculados dos profissionais (mock). Sessões agendadas
   = uma próxima sessão por beneficiário em acompanhamento (estimativa do protótipo). */
export function vinculosTipo(tipoId: string): MngTipoVinculos {
  const ps = mngProfissionais.filter((p) => p.tipo === tipoId)
  const ativos = ps.filter((p) => p.status === 'ativo')
  const beneficiarios = ativos.reduce((n, p) => n + p.clientesRecorrentes, 0)
  return {
    ativos: ativos.length,
    emAnalise: ps.filter((p) => p.status === 'para-analise' || p.status === 'em-analise' || p.status === 'requer-ajuste').length,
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
const USUARIO_MANAGER = 'Adriana Küster' // usuário logado no protótipo (Super-Admin)

const normGrad = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
export type MngGraduacaoUso = MngGraduacao & { tipos: { id: string; nome: string }[] }

/** Status em que a análise ainda pode ser editada. */
const EDITAVEL: MngProfStatus[] = ['para-analise', 'em-analise']

/** Itens que verificamos em cada cadastro (empresa só quando já tem CNPJ). */
export const itensVerificacao = (d: MngProfissionalDetalhe): MngVerifItem[] =>
  d.cadastro.temCnpj ? ['identidade', 'habilitacao', 'experiencia', 'empresa'] : ['identidade', 'habilitacao', 'experiencia']

export const VERIF_ITEM_LABEL: Record<MngVerifItem, string> = {
  identidade: 'Identidade', habilitacao: 'Habilitação', experiencia: 'Experiência', empresa: 'Empresa (PJ)',
}

/** O que falta para poder aprovar. Vazio = pode aprovar. */
export function pendenciasAprovacao(d: MngProfissionalDetalhe): string[] {
  const falta = itensVerificacao(d).filter((i) => d.analise.itens[i].status !== 'verificado').map((i) => `verificar ${VERIF_ITEM_LABEL[i].charAt(0).toLowerCase()}${VERIF_ITEM_LABEL[i].slice(1)}`)
  if (d.analise.entrevista.status !== 'realizada') falta.push('registrar a entrevista realizada')
  return falta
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
  list: async (): Promise<MngProfissional[]> => { await delay(rand(300, 650)); return mngProfissionais },
  get: async (id: string): Promise<MngProfissionalDetalhe | undefined> => { await delay(rand(300, 600)); return mngProfissionalDetalhe(id) },
  /** Aprovar / devolver para análise / reprovar cadastro (RF-YN-03.5). */
  /** Marca um item do checklist (verificação manual). Para análise → em análise. */
  verificar: async (id: string, item: MngVerifItem, status: MngVerifStatus, obs?: string): Promise<{ ok: boolean }> => {
    await delay(rand(200, 400))
    const p = mngProfissionais.find((x) => x.id === id)
    if (!p || !EDITAVEL.includes(p.status)) return { ok: false }
    analiseDe(id).itens[item] = { status, obs: obs?.trim() || undefined, por: USUARIO_MANAGER, em: MNG_TODAY }
    if (p.status === 'para-analise') p.status = 'em-analise'
    return { ok: true }
  },
  /** Registra a entrevista (agendada por fora no MVP). Para análise → em análise. */
  salvarEntrevista: async (id: string, e: MngEntrevista): Promise<{ ok: boolean }> => {
    await delay(rand(250, 450))
    const p = mngProfissionais.find((x) => x.id === id)
    if (!p || !EDITAVEL.includes(p.status)) return { ok: false }
    analiseDe(id).entrevista = { ...e, parecer: e.parecer?.trim() || undefined, por: USUARIO_MANAGER }
    if (p.status === 'para-analise') p.status = 'em-analise'
    return { ok: true }
  },
  /** Decisão da análise. Aprovar exige checklist verificado e entrevista
     realizada; devolver e reprovar exigem motivo. Aprovado sem CNPJ fica
     aguardando a empresa para começar a atender. */
  decidir: async (id: string, tipo: MngDecisaoCadastro['tipo'], motivo?: string): Promise<{ ok: true } | { ok: false; erro: string }> => {
    await delay(rand(300, 600))
    const p = mngProfissionais.find((x) => x.id === id)
    const d = mngProfissionalDetalhe(id)
    if (!p || !d) return { ok: false, erro: 'Profissional não encontrado.' }
    if ((tipo === 'ajuste' || tipo === 'reprovar') && !motivo?.trim()) return { ok: false, erro: 'Informe o motivo.' }
    if (tipo === 'aprovar') {
      const falta = pendenciasAprovacao(d)
      if (falta.length) return { ok: false, erro: `Falta: ${falta.join('; ')}.` }
    }
    const a = analiseDe(id)
    a.decisoes = [...a.decisoes, { tipo, motivo: motivo?.trim() || undefined, por: USUARIO_MANAGER, em: MNG_TODAY }]
    p.status = tipo === 'aprovar' ? 'aprovado' : tipo === 'ajuste' ? 'requer-ajuste' : tipo === 'reprovar' ? 'reprovado' : 'em-analise'
    return { ok: true }
  },
  /** Registra a empresa de um aprovado que ainda não tinha CNPJ. */
  confirmarEmpresa: async (id: string, dados: { cnpj: string; razaoSocial: string; cartaoCnpj: string }): Promise<{ ok: boolean }> => {
    await delay(rand(300, 500))
    const a = analiseDe(id)
    a.empresaConfirmada = { ...dados, por: USUARIO_MANAGER, em: MNG_TODAY }
    a.itens.empresa = { status: 'verificado', obs: 'Empresa aberta depois da aprovação.', por: USUARIO_MANAGER, em: MNG_TODAY }
    return { ok: true }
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
     - ativar: exige o tipo completo; cadastros suspensos voltam para análise.
     - inativar: saída gradual — sai do cadastro e da triagem; cadastros em
       análise ficam suspensos; ativos seguem com quem já acompanham, sem novos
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
      retomados = t.cadastrosSuspensos?.length ?? 0
      t.cadastrosSuspensos = []
      t.status = 'ativo'
    } else if (acao === 'inativar') {
      if (t.status !== 'ativo') return { ok: false, erro: 'Só um tipo ativo pode ser inativado.' }
      t.cadastrosSuspensos = mngProfissionais.filter((p) => p.tipo === id && (p.status === 'para-analise' || p.status === 'em-analise')).map((p) => p.id)
      t.status = 'inativo'
    } else if (acao === 'arquivar') {
      if (t.status === 'ativo') return { ok: false, erro: 'Inative o tipo antes de arquivá-lo.' }
      t.status = 'arquivado'
    } else {
      if (t.status !== 'arquivado') return { ok: false, erro: 'O tipo não está arquivado.' }
      t.status = 'inativo'
    }
    const evento: MngTipoEvento = {
      em: new Date().toISOString(), por: USUARIO_MANAGER, motivo: motivo?.trim() || undefined,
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
      ? { ...t, status: existente.status, historico: existente.historico, cadastrosSuspensos: existente.cadastrosSuspensos }
      : { ...t, status: 'rascunho' }
    // Tipo ativo não é rebaixado em silêncio: com pendência, não salva (ponto 5).
    if (base.status === 'ativo' && pendenciasTipo(base).length) return { ok: false, erro: 'Tipo ativo: resolva as pendências para salvar.' }
    const slug = t.nome.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
    const novoId = mngTiposProfissional.some((x) => x.id === slug) || !slug ? `tipo-${mngTiposProfissional.length + 1}` : slug
    const saved: MngTipoProfissional = { ...base, id: base.id || novoId }
    const i = mngTiposProfissional.findIndex((x) => x.id === saved.id)
    if (i >= 0) mngTiposProfissional[i] = saved
    else mngTiposProfissional.push(saved)
    return { ok: true, tipo: { ...saved, vinculos: vinculosTipo(saved.id) } }
  },
}

/* Convites de profissionais (Manager → e-mail com link de cadastro). */
export const CONVITE_VALIDADE_DIAS = 7
const somaDias = (iso: string, dias: number) => {
  const d = new Date(`${iso}T12:00:00`); d.setDate(d.getDate() + dias)
  return d.toISOString().slice(0, 10)
}
const normEmail = (e: string) => e.trim().toLowerCase()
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
    const aberto = mngConvitesProfissional.map(comStatusAtual).find((c) => normEmail(c.email) === email && c.status === 'pendente')
    if (aberto) return { ok: false, erro: 'Já existe um convite em aberto para este e-mail. Reenvie pela lista de convites.' }
    const tipo = mngTiposProfissional.find((t) => t.id === input.tipo)
    if (!tipo || tipo.status !== 'ativo') return { ok: false, erro: 'Este tipo de profissional não está ativo.' }
    const convite: MngConviteProfissional = {
      id: `cv-${mngConvitesProfissional.length + 1}`, nome: input.nome.trim(), email, tipo: tipo.id, tipoLabel: tipo.nome,
      status: 'pendente', enviadoEm: MNG_TODAY, expiraEm: somaDias(MNG_TODAY, CONVITE_VALIDADE_DIAS), convidadoPor: USUARIO_MANAGER,
    }
    mngConvitesProfissional.push(convite)
    return { ok: true, convite }
  },
  /** Reenvia um convite pendente ou expirado — renova a validade. */
  reenviar: async (id: string): Promise<{ ok: boolean }> => {
    await delay(rand(300, 600))
    const c = mngConvitesProfissional.find((x) => x.id === id)
    if (!c || c.status === 'cadastrado') return { ok: false }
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
  criar: async (input: { nome: string; email: string; perfil: MngGestor['perfil']; superAdmin: boolean }): Promise<MngGestor> => {
    await delay(rand(300, 600))
    const initials = input.nome.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() ?? '').join('') || '?'
    const g: MngGestor = {
      id: `g-${mngGestores.length + 1}`, nome: input.nome.trim(), email: input.email.trim(), perfil: input.perfil,
      superAdmin: input.superAdmin || undefined, initials, palette: GESTOR_PALETTES[mngGestores.length % 3], status: 'convidado', mfa: false,
    }
    mngGestores.push(g)
    return g
  },
  /** Inativar usuário — revoga o acesso ao backoffice. */
  inativar: async (id: string): Promise<{ ok: boolean }> => {
    await delay(rand(250, 500))
    const g = mngGestores.find((x) => x.id === id)
    if (g) g.status = 'inativo'
    return { ok: true }
  },
}
