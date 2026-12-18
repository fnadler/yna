import { fotoPerfil, cartaoCnpj, certidaoRegularidade, certificadoCurso, curriculo, diplomaFrente, diplomaVerso, docIdentidadeFrente, docIdentidadeVerso, selfie } from './documentosMock'
import type {
  MngGestor,
  MngEmpresa,
  MngFunilConvites,
  MngTicket,
  MngCockpit,
  MngNotificacao,
  MngDepartamentoEmpresa,
  MngContatoEmpresa,
  MngUsuarioRh,
  MngProfissional,
  MngConviteProfissional,
  MngAnaliseCadastro,
  MngProfissionalDetalhe,
} from '../types'
import { proCadastroDemo } from './proMock'
import { camposDocumentoIdentidade, camposExperiencia, camposHabilitacao, mngTiposProfissional as tiposProf } from './tiposProfissional'
import type { PendenciaCadastro } from '../types'

/* Dados mockados do Manager / Backoffice YNA (Fluxo 4). Isolados dos demais
   perfis. Para a API real, ver src/services/mng.ts. */

export const MNG_TODAY = '2026-06-26'

/** Configurações do cadastro do profissional, editáveis no Manager. */
export const mngConfigCadastro = {
  /** Dias, a partir da aprovação, para o aprovado sem empresa enviá-la. */
  prazoEmpresaDias: 60,
  /** A YNA já avisou os habilitados de que a plataforma abriu para os atendimentos. */
  plataformaAberta: false as boolean,
}
/** Reprovado: dias para escolher se mantém os dados na base de talentos (sem escolha, são excluídos). */
export const PRAZO_ESCOLHA_BASE_DIAS = 30
/** Lembretes do envio da empresa: na metade do prazo e 7 dias antes do fim. */
export const lembretesEmpresa = (aprovadoEm: string, prazo: string) => {
  const metade = new Date((new Date(`${aprovadoEm}T12:00:00`).getTime() + new Date(`${prazo}T12:00:00`).getTime()) / 2).toISOString().slice(0, 10)
  return [metade, somaDiasMock(prazo, -7)]
}
const somaDiasMock = (iso: string, dias: number) => { const d = new Date(`${iso}T12:00:00`); d.setDate(d.getDate() + dias); return d.toISOString().slice(0, 10) }

/* Gestor logado (Super-Admin). */
export const mngGestorAtual: MngGestor = {
  id: 'g-1', nome: 'Adriana Küster', email: 'adriana@yna.com.br', perfil: 'super-admin', conduzEntrevistas: true,
  initials: 'AK', palette: 'lavender', status: 'ativo', mfa: true, ultimoAcesso: '2026-06-26',
}

export const mngGestores: MngGestor[] = [
  mngGestorAtual,
  { id: 'g-2', nome: 'Fernanda Rocha', email: 'fernanda@yna.com.br', perfil: 'comercial', permissoes: ['profissionais.ver', 'processo.editar', 'processo.decidir', 'tipos.ver'], conduzEntrevistas: true, initials: 'FR', palette: 'pink', status: 'ativo', mfa: true, ultimoAcesso: '2026-06-25' },
  { id: 'g-3', nome: 'Virgínia Sales', email: 'virginia@yna.com.br', perfil: 'suporte', permissoes: ['profissionais.ver', 'processo.ver'], initials: 'VS', palette: 'yellow', status: 'ativo', mfa: true, ultimoAcesso: '2026-06-24' },
  { id: 'g-4', nome: 'Marina Teles', email: 'marina@yna.com.br', perfil: 'branding', permissoes: [], initials: 'MT', palette: 'lavender', status: 'convidado', mfa: false },
  { id: 'g-5', nome: 'Paulo Reis', email: 'paulo@yna.com.br', perfil: 'suporte', permissoes: [], conduzEntrevistas: true, initials: 'PR', palette: 'pink', status: 'ativo', mfa: true, ultimoAcesso: '2026-06-26' },
  { id: 'g-6', nome: 'Rodrigo Salles', email: 'rodrigo@yna.com.br', perfil: 'comercial', permissoes: ['profissionais.ver', 'processo.editar', 'tipos.ver'], initials: 'RS', palette: 'lavender', status: 'ativo', mfa: true, ultimoAcesso: '2026-06-26' },
]

/** Quem pode ser escolhido para conduzir entrevistas: usuário ativo com o atributo marcado. */
export const podeEntrevistar = (g: MngGestor) => g.status === 'ativo' && !!g.conduzEntrevistas
/** Nomes dos entrevistadores, inclusive de quem deixou de entrevistar ou foi inativado depois. */
export const nomesEntrevistadores = (ids: string[] = []) => ids.map((id) => mngGestores.find((g) => g.id === id)?.nome).filter(Boolean).join(', ')

/** Gestores que podem ser CSM de uma empresa (perfil comercial). */
export const mngCsms = () => mngGestores.filter((g) => g.perfil === 'comercial')

/* Planos de conformidade disponíveis (só cadastral — sem cobrança, §12). */
export const PLANOS = ['Conformidade NR-1 · Base', 'Conformidade NR-1 · Piloto', 'Conformidade NR-1 · Corporativo']

/* Funil de convites plausível: afunila de "enviado" até "concluído" (= ativos). */
const funil = (enviado: number, concluido: number): MngFunilConvites => ({
  enviado, aberto: Math.round(enviado * 0.82), cadastroIniciado: Math.round(enviado * 0.72), cadastroConcluido: concluido,
})

export const PERFIL_GESTOR_LABEL: Record<MngGestor['perfil'], string> = {
  'super-admin': 'Super-Admin', comercial: 'Comercial / CSM', suporte: 'Atendente / Suporte', branding: 'Branding',
}

/* Empresas + contratos (§8.4). Contrato é só dado cadastral (vigência,
   status) — financeiro/parcelas/plano comercial ficaram fora deste
   recorte (§12). */
export const mngEmpresas: MngEmpresa[] = [
  {
    id: 'e-1', razaoSocial: 'BCP Securities Brasil Ltda.', nomeFantasia: 'BCP Securities', cnpj: '34.812.097/0001-55',
    segmento: 'Serviços financeiros', contatoRh: 'Camila Risi · DHO', status: 'ativa', colaboradoresContratados: 200, colaboradoresAtivos: 137, initials: 'BCP',
    contratos: [
      { id: 'c-1b', plano: 'Conformidade NR-1 · Corporativo', colaboradoresContratados: 200, inicio: '2026-06-01', fim: '2027-05-31', status: 'vigente', execucaoPct: 8 },
      { id: 'c-1a', plano: 'Conformidade NR-1 · Piloto', colaboradoresContratados: 120, inicio: '2025-06-01', fim: '2026-05-31', status: 'encerrado', execucaoPct: 100 },
    ],
    masters: [{ nome: 'Camila Risi', email: 'camila.risi@bcpsecurities.com', telefone: '(11) 98812-4431' }],
    csmId: 'g-2', funil: funil(200, 137),
  },
  {
    id: 'e-2', razaoSocial: 'Nova Vita Saúde S.A.', nomeFantasia: 'Nova Vita', cnpj: '12.334.556/0001-08',
    segmento: 'Saúde', contatoRh: 'Rafael Lopes · RH', status: 'ativa', colaboradoresContratados: 80, colaboradoresAtivos: 0, initials: 'NV',
    contratos: [
      { id: 'c-2', plano: 'Conformidade NR-1 · Piloto', colaboradoresContratados: 80, inicio: '2026-06-20', fim: '2027-06-19', status: 'vigente', execucaoPct: 2 },
    ],
    masters: [{ nome: 'Rafael Lopes', email: 'rafael.lopes@novavita.com.br', telefone: '(21) 99120-8890' }],
    csmId: 'g-6', funil: funil(40, 0),
  },
  {
    id: 'e-3', razaoSocial: 'Atlas Engenharia Ltda.', nomeFantasia: 'Atlas', cnpj: '55.201.884/0001-31',
    segmento: 'Engenharia', contatoRh: 'Sandra Muniz · DHO', status: 'bloqueada', colaboradoresContratados: 150, colaboradoresAtivos: 92, initials: 'AT',
    contratos: [
      { id: 'c-3', plano: 'Conformidade NR-1 · Corporativo', colaboradoresContratados: 150, inicio: '2026-02-01', fim: '2027-01-31', status: 'vigente', execucaoPct: 42 },
    ],
    masters: [{ nome: 'Sandra Muniz', email: 'sandra.muniz@atlaseng.com.br', telefone: '(11) 97654-2201' }],
    csmId: 'g-2', funil: funil(150, 92),
  },
  {
    id: 'e-4', razaoSocial: 'Orla Varejo S.A.', nomeFantasia: 'Orla', cnpj: '09.887.120/0001-77',
    segmento: 'Varejo', contatoRh: 'Diego Antunes · RH', status: 'ativa', colaboradoresContratados: 100, colaboradoresAtivos: 41, initials: 'OR',
    contratos: [
      { id: 'c-4', plano: 'Conformidade NR-1 · Base', colaboradoresContratados: 100, inicio: '2025-07-01', fim: '2026-06-30', status: 'vigente', execucaoPct: 97 },
    ],
    masters: [{ nome: 'Diego Antunes', email: 'diego.antunes@orlavarejo.com.br', telefone: '(11) 96543-1120' }],
    csmId: 'g-6', funil: funil(100, 41),
  },
  // Exemplo — contrato VERDE (> 180 dias para o término).
  {
    id: 'e-5', razaoSocial: 'Vértice Tecnologia Ltda.', nomeFantasia: 'Vértice Tech', cnpj: '21.554.008/0001-46',
    segmento: 'Tecnologia', contatoRh: 'Helena Marques · RH', status: 'ativa', colaboradoresContratados: 90, colaboradoresAtivos: 21, initials: 'VT',
    contratos: [
      { id: 'c-5', plano: 'Conformidade NR-1 · Base', colaboradoresContratados: 90, inicio: '2026-06-01', fim: '2027-09-30', status: 'vigente', execucaoPct: 5 },
    ],
    masters: [{ nome: 'Helena Marques', email: 'helena.marques@verticetech.com.br', telefone: '(11) 98330-7742' }],
    csmId: 'g-2', funil: funil(90, 21),
  },
  // Exemplo — contrato AMARELO (91–180 dias para o término).
  {
    id: 'e-6', razaoSocial: 'Meridiano Logística S.A.', nomeFantasia: 'Meridiano Log', cnpj: '30.118.472/0001-09',
    segmento: 'Logística', contatoRh: 'Paulo Ferraz · DHO', status: 'ativa', colaboradoresContratados: 120, colaboradoresAtivos: 63, initials: 'ML',
    contratos: [
      { id: 'c-6', plano: 'Conformidade NR-1 · Corporativo', colaboradoresContratados: 120, inicio: '2025-12-06', fim: '2026-12-05', status: 'vigente', execucaoPct: 56 },
    ],
    masters: [{ nome: 'Paulo Ferraz', email: 'paulo.ferraz@meridianolog.com.br', telefone: '(11) 99887-3320' }],
    csmId: 'g-6', funil: funil(120, 63),
  },
  // Exemplo — contrato VERMELHO (≤ 90 dias para o término).
  {
    id: 'e-7', razaoSocial: 'Solaris Energia S.A.', nomeFantasia: 'Solaris', cnpj: '44.902.318/0001-72',
    segmento: 'Energia', contatoRh: 'Renata Lima · RH', status: 'ativa', colaboradoresContratados: 110, colaboradoresAtivos: 88, initials: 'SO',
    contratos: [
      { id: 'c-7', plano: 'Conformidade NR-1 · Base', colaboradoresContratados: 110, inicio: '2025-08-21', fim: '2026-08-20', status: 'vigente', execucaoPct: 85 },
    ],
    masters: [{ nome: 'Renata Lima', email: 'renata.lima@solarisenergia.com.br', telefone: '(11) 98221-0099' }],
    csmId: 'g-2', funil: funil(110, 88),
  },
]

export const EMPRESA_STATUS_LABEL: Record<MngEmpresa['status'], string> = {
  ativa: 'Ativo', bloqueada: 'Bloqueado', inativa: 'Inativo',
}

/* Departamentos, contatos e usuários RH por empresa (detalhe da empresa no
   Manager, aba a aba) — populado para todas as empresas de `mngEmpresas`,
   pra aba nunca aparecer vazia no protótipo. Os departamentos de 'e-1'
   (BCP Securities) espelham os mesmos nomes de `rhDepartamentos`
   (rhMock.ts) — a mesma empresa, duas pontas (Manager vê de fora, RH vê de
   dentro); as demais empresas têm departamentos plausíveis pro segmento,
   sem uma contraparte no lado RH (só existe mock de colaborador/dept. para
   a empresa "logada", BCP Securities). Master de cada empresa (`masters`
   em `mngEmpresas`) aparece tanto em Contatos quanto em Usuários (perfil
   Master) — a mesma pessoa, dois registros, mesmo critério de 'e-1'/'e-3'. */
export const mngDepartamentosEmpresa: MngDepartamentoEmpresa[] = [
  // e-1 · BCP Securities (Serviços financeiros)
  { id: 'mde-1', empresaId: 'e-1', nome: 'Trading & Mercados' },
  { id: 'mde-2', empresaId: 'e-1', nome: 'Tecnologia' },
  { id: 'mde-3', empresaId: 'e-1', nome: 'Operações' },
  { id: 'mde-4', empresaId: 'e-1', nome: 'Compliance & Risco' },
  { id: 'mde-5', empresaId: 'e-1', nome: 'Pessoas & DHO' },
  // e-2 · Nova Vita (Saúde)
  { id: 'mde-8', empresaId: 'e-2', nome: 'Assistencial' },
  { id: 'mde-9', empresaId: 'e-2', nome: 'Administrativo' },
  { id: 'mde-10', empresaId: 'e-2', nome: 'Pessoas & RH' },
  // e-3 · Atlas (Engenharia)
  { id: 'mde-6', empresaId: 'e-3', nome: 'Engenharia de Obras' },
  { id: 'mde-7', empresaId: 'e-3', nome: 'Segurança do Trabalho' },
  { id: 'mde-11', empresaId: 'e-3', nome: 'Pessoas & DHO' },
  // e-4 · Orla (Varejo)
  { id: 'mde-12', empresaId: 'e-4', nome: 'Loja & Vendas' },
  { id: 'mde-13', empresaId: 'e-4', nome: 'Logística' },
  { id: 'mde-14', empresaId: 'e-4', nome: 'Marketing' },
  { id: 'mde-15', empresaId: 'e-4', nome: 'Pessoas & RH' },
  // e-5 · Vértice Tech (Tecnologia)
  { id: 'mde-16', empresaId: 'e-5', nome: 'Engenharia de Software' },
  { id: 'mde-17', empresaId: 'e-5', nome: 'Produto' },
  { id: 'mde-18', empresaId: 'e-5', nome: 'Customer Success' },
  { id: 'mde-19', empresaId: 'e-5', nome: 'Pessoas & RH' },
  // e-6 · Meridiano Log (Logística)
  { id: 'mde-20', empresaId: 'e-6', nome: 'Operações Logísticas' },
  { id: 'mde-21', empresaId: 'e-6', nome: 'Frota & Manutenção' },
  { id: 'mde-22', empresaId: 'e-6', nome: 'Pessoas & DHO' },
  // e-7 · Solaris (Energia)
  { id: 'mde-23', empresaId: 'e-7', nome: 'Engenharia' },
  { id: 'mde-24', empresaId: 'e-7', nome: 'Operações de Campo' },
  { id: 'mde-25', empresaId: 'e-7', nome: 'Pessoas & RH' },
]

export const mngContatosEmpresa: MngContatoEmpresa[] = [
  { id: 'mce-1', empresaId: 'e-1', nome: 'Camila Risi', cargo: 'Head de DHO', departamento: 'Pessoas & DHO', telefone: '(11) 98812-4431', email: 'camila.risi@bcpsecurities.com' },
  { id: 'mce-2', empresaId: 'e-1', nome: 'Ricardo Alencar', cargo: 'Head de Trading', departamento: 'Trading & Mercados', telefone: '(11) 98221-5567', email: 'ricardo.alencar@bcpsecurities.com' },
  { id: 'mce-4', empresaId: 'e-2', nome: 'Rafael Lopes', cargo: 'Coordenador de RH', departamento: 'Pessoas & RH', telefone: '(21) 99120-8890', email: 'rafael.lopes@novavita.com.br' },
  { id: 'mce-3', empresaId: 'e-3', nome: 'Sandra Muniz', cargo: 'Gerente de DHO', departamento: 'Pessoas & DHO', telefone: '(11) 97654-2201', email: 'sandra.muniz@atlaseng.com.br' },
  { id: 'mce-5', empresaId: 'e-4', nome: 'Diego Antunes', cargo: 'Gerente de RH', departamento: 'Pessoas & RH', telefone: '(11) 96543-1120', email: 'diego.antunes@orlavarejo.com.br' },
  { id: 'mce-6', empresaId: 'e-5', nome: 'Helena Marques', cargo: 'Head de Pessoas', departamento: 'Pessoas & RH', telefone: '(11) 98330-7742', email: 'helena.marques@verticetech.com.br' },
  { id: 'mce-7', empresaId: 'e-6', nome: 'Paulo Ferraz', cargo: 'Head de DHO', departamento: 'Pessoas & DHO', telefone: '(11) 99887-3320', email: 'paulo.ferraz@meridianolog.com.br' },
  { id: 'mce-8', empresaId: 'e-7', nome: 'Renata Lima', cargo: 'Gerente de RH', departamento: 'Pessoas & RH', telefone: '(11) 98221-0099', email: 'renata.lima@solarisenergia.com.br' },
]

export const mngUsuariosRh: MngUsuarioRh[] = [
  { id: 'mur-1', empresaId: 'e-1', nome: 'Camila Risi', departamento: 'Pessoas & DHO', cargo: 'Head de DHO', email: 'camila.risi@bcpsecurities.com', perfil: 'master', initials: 'CR', palette: 'lavender' },
  { id: 'mur-2', empresaId: 'e-1', nome: 'Bruno Salgado', departamento: 'Pessoas & DHO', cargo: 'Analista de RH', email: 'bruno.salgado@bcpsecurities.com', perfil: 'operador', initials: 'BS', palette: 'pink' },
  { id: 'mur-4', empresaId: 'e-2', nome: 'Rafael Lopes', departamento: 'Pessoas & RH', cargo: 'Coordenador de RH', email: 'rafael.lopes@novavita.com.br', perfil: 'master', initials: 'RL', palette: 'lavender' },
  { id: 'mur-3', empresaId: 'e-3', nome: 'Sandra Muniz', departamento: 'Pessoas & DHO', cargo: 'Gerente de DHO', email: 'sandra.muniz@atlaseng.com.br', perfil: 'master', initials: 'SM', palette: 'yellow' },
  { id: 'mur-5', empresaId: 'e-3', nome: 'Tiago Ramos', departamento: 'Segurança do Trabalho', cargo: 'Técnico de Segurança', email: 'tiago.ramos@atlaseng.com.br', perfil: 'operador', initials: 'TR', palette: 'pink' },
  { id: 'mur-6', empresaId: 'e-4', nome: 'Diego Antunes', departamento: 'Pessoas & RH', cargo: 'Gerente de RH', email: 'diego.antunes@orlavarejo.com.br', perfil: 'master', initials: 'DA', palette: 'yellow' },
  { id: 'mur-7', empresaId: 'e-5', nome: 'Helena Marques', departamento: 'Pessoas & RH', cargo: 'Head de Pessoas', email: 'helena.marques@verticetech.com.br', perfil: 'master', initials: 'HM', palette: 'lavender' },
  { id: 'mur-8', empresaId: 'e-5', nome: 'Felipe Costa', departamento: 'Pessoas & RH', cargo: 'Analista de Pessoas', email: 'felipe.costa@verticetech.com.br', perfil: 'operador', initials: 'FC', palette: 'pink' },
  { id: 'mur-9', empresaId: 'e-6', nome: 'Paulo Ferraz', departamento: 'Pessoas & DHO', cargo: 'Head de DHO', email: 'paulo.ferraz@meridianolog.com.br', perfil: 'master', initials: 'PF', palette: 'yellow' },
  { id: 'mur-10', empresaId: 'e-7', nome: 'Renata Lima', departamento: 'Pessoas & RH', cargo: 'Gerente de RH', email: 'renata.lima@solarisenergia.com.br', perfil: 'master', initials: 'RL', palette: 'lavender' },
]

/* Segmentos de mercado das empresas (select de cadastro/edição). */
export const SEGMENTOS = [
  'Serviços financeiros', 'Saúde', 'Engenharia', 'Varejo', 'Tecnologia', 'Logística',
  'Energia', 'Indústria', 'Educação', 'Telecomunicações', 'Governo', 'Outro',
]

/* Tickets de suporte (§8.9). Prontuário/sessão saíram: não há mais dado
   clínico nem sala de vídeo neste produto. */
export const mngTickets: MngTicket[] = [
  { id: 't-2', protocolo: '2026-000475', tipo: 'lgpd', assunto: 'Exclusão de dados (LGPD)', descricao: 'Titular solicita a exclusão dos seus dados pessoais da plataforma, nos termos da LGPD. Necessário validar retenções legais obrigatórias antes da exclusão.', solicitante: 'Colaborador · Atlas', empresa: 'Atlas', origem: 'Meus dados', status: 'em-andamento', sla: '72h', abertoEm: '2026-06-23T14:30', prazoEm: '2026-06-25T14:30', respostas: [
    { id: 'tr-2a', autor: 'Virgínia Sales', em: '2026-06-24T09:40', texto: 'Solicitação recebida. Estamos validando quais dados podem ser excluídos e quais têm retenção legal obrigatória.' },
  ] },
  { id: 't-3', protocolo: '2026-000489', tipo: 'tecnico', assunto: 'Erro ao exportar o inventário em PDF', descricao: 'RH relata que o botão de exportar o inventário para o PGR fica carregando e não gera o arquivo. Ocorre no navegador Safari.', solicitante: 'Helena Marques', empresa: 'Vértice Tech', origem: 'Cockpit NR-1', status: 'aberto', sla: '24h', abertoEm: '2026-06-26T05:20', prazoEm: '2026-06-27T05:20' },
  { id: 't-4', protocolo: '2026-000460', tipo: 'cadastro', assunto: 'Ajuste de área de um colaborador', descricao: 'RH pediu correção do departamento de um colaborador importado com a área errada.', solicitante: 'Diego Antunes', empresa: 'Orla', origem: 'App RH', status: 'resolvido', sla: '48h', abertoEm: '2026-06-22T11:00', prazoEm: '2026-06-24T11:00', respostas: [
    { id: 'tr-4a', autor: 'Rodrigo Salles', em: '2026-06-23T15:10', texto: 'Área corrigida com sucesso. Atendimento concluído.' },
  ] },
  { id: 't-5', protocolo: '2026-000468', tipo: 'queixa', assunto: 'Adesão abaixo do esperado', descricao: 'RH relata que a adesão à campanha está bem abaixo da média e pede orientação sobre como reforçar os lembretes.', solicitante: 'Camila Risi', empresa: 'BCP Securities', origem: 'App RH', status: 'aberto', sla: '48h', abertoEm: '2026-06-24T09:00', prazoEm: '2026-06-25T09:00' },
  { id: 't-6', protocolo: '2026-000484', tipo: 'duvida', assunto: 'Dúvida sobre o núcleo obrigatório', descricao: 'RH pergunta se pode remover um item do núcleo obrigatório do modelo derivado da empresa.', solicitante: 'Paulo Ferraz', empresa: 'Meridiano Log', origem: 'App RH', status: 'em-andamento', sla: '48h', abertoEm: '2026-06-25T16:00', prazoEm: '2026-06-29T16:00', respostas: [
    { id: 'tr-6a', autor: 'Virgínia Sales', em: '2026-06-26T08:15', texto: 'Olá! O núcleo obrigatório não pode ser removido, nem por modelos derivados — é uma trava da governança do instrumento. Posso te explicar melhor por chamada, se ajudar.' },
  ] },
]

export const TICKET_TIPO_LABEL: Record<MngTicket['tipo'], string> = {
  duvida: 'Dúvida', lgpd: 'LGPD', cadastro: 'Cadastro', tecnico: 'Técnico', queixa: 'Queixa',
}

/* Cockpit de conformidade (MNG-02, §5.1). As métricas de empresas são
   derivadas do mock real (empresas ativas/bloqueadas); as demais são
   agregados ilustrativos, coerentes com o módulo NR-1. */
const _empresasAtivas = mngEmpresas.filter((e) => e.status === 'ativa').length
const _empresasBloqueadas = mngEmpresas.filter((e) => e.status === 'bloqueada').length

export const mngCockpit: MngCockpit = {
  empresasAtivas: _empresasAtivas,
  empresasBloqueadas: _empresasBloqueadas,
  campanhasEmCampo: 4,
  adesaoMediaPct: 68,
  versoesPublicadas: 9,
  empresasSemInventario: 2,
  casosCanalEscutaAbertos: 3,
  /** Agregado comercial (opt-in pós-avaliação, §5.4/RF-J01) — nunca por
     pessoa, nunca visível ao RH. */
  interesseCuidado: { sim: 412, talvez: 268, nao: 190, total: 980 },
}

export const mngNotificacoes: MngNotificacao[] = [
  { id: 'mn-2', tipo: 'nr1', icon: 'ph:shield-warning-bold', titulo: 'Empresa sem inventário gerado', descricao: 'A campanha da Atlas encerrou e o inventário para o PGR ainda não foi gerado.', quando: 'há 4 horas', lida: false, to: '/mng/empresas/e-3' },
  { id: 'mn-3', tipo: 'nr1', icon: 'ph:file-text-bold', titulo: 'Nova versão publicada', descricao: 'O Modelo YNA base ganhou uma nova versão publicada.', quando: 'há 6 horas', lida: false, to: '/mng/nr1/modelos' },
]

/* Tipos de profissional (§8.5) — definidos no módulo neutro compartilhado. */
export { mngTiposProfissional } from './tiposProfissional'

/* Profissionais (§8.5). */
export const mngProfissionais: MngProfissional[] = [
  { id: 'p-1', nome: 'Mariana Lopes', tipo: 'psicologo', tipoLabel: 'Psicólogo', conselho: 'CRP 06/128443', uf: 'SP', email: 'mariana@ex.com', status: 'ativo', initials: 'ML', palette: 'lavender', linhasTeoricas: ['TCC'], clientesRecorrentes: 18, sessoesRealizadas: 214, qualidadeGeral: 94, avaliacao: 4.9 },
  { id: 'p-2', nome: 'André Fontes', tipo: 'psicologo', tipoLabel: 'Psicólogo', conselho: 'CRP 04/094112', uf: 'MG', email: 'andre@ex.com', status: 'ativo', initials: 'AF', palette: 'pink', linhasTeoricas: ['TCC', 'ACT'], clientesRecorrentes: 12, sessoesRealizadas: 156, qualidadeGeral: 88, avaliacao: 4.7 },
  { id: 'p-5', nome: 'Sofia Prado', tipo: 'psicologo', tipoLabel: 'Psicólogo', conselho: 'CRP 06/143902', uf: 'SP', email: 'sofia@ex.com', status: 'ativo', initials: 'SP', palette: 'pink', linhasTeoricas: ['Integrativa'], clientesRecorrentes: 9, sessoesRealizadas: 98, qualidadeGeral: 90, avaliacao: 4.8 },
  { id: 'p-3', nome: 'Beatriz Nunes', tipo: 'psicologo', tipoLabel: 'Psicólogo', conselho: 'CRP 05/201880', uf: 'RJ', email: 'beatriz@ex.com', status: 'para-analise', initials: 'BN', palette: 'yellow', linhasTeoricas: ['Psicanálise'], clientesRecorrentes: 0, sessoesRealizadas: 0, qualidadeGeral: 0, avaliacao: 0 },
  { id: 'p-8', nome: 'Lucas Moreira', tipo: 'psicologo', tipoLabel: 'Psicólogo', conselho: 'CRP 07/090233', uf: 'RS', email: 'lucas@ex.com', status: 'entrevista', initials: 'LM', palette: 'lavender', linhasTeoricas: ['Gestalt'], clientesRecorrentes: 0, sessoesRealizadas: 0, qualidadeGeral: 0, avaliacao: 0 },
  { id: 'p-4', nome: 'Carlos Vidal', tipo: 'psicologo', tipoLabel: 'Psicólogo', conselho: 'CRP 08/077231', uf: 'PR', email: 'carlos@ex.com', status: 'em-analise', initials: 'CV', palette: 'lavender', linhasTeoricas: ['Sistêmica'], clientesRecorrentes: 0, sessoesRealizadas: 0, qualidadeGeral: 0, avaliacao: 0 },
  { id: 'p-9', nome: 'Helena Duarte', tipo: 'psicologo', tipoLabel: 'Psicólogo', conselho: 'CRP 06/155210', uf: 'SP', email: 'helena.duarte@ex.com', status: 'requer-ajuste', initials: 'HD', palette: 'pink', linhasTeoricas: ['ACT'], clientesRecorrentes: 0, sessoesRealizadas: 0, qualidadeGeral: 0, avaliacao: 0 },
  { id: 'p-10', nome: 'Bruno Lacerda', tipo: 'psicologo', tipoLabel: 'Psicólogo', conselho: 'CRP 08/102334', uf: 'PR', email: 'bruno.lacerda@ex.com', status: 'em-analise', initials: 'BL', palette: 'lavender', linhasTeoricas: ['TCC'], clientesRecorrentes: 0, sessoesRealizadas: 0, qualidadeGeral: 0, avaliacao: 0 },
  { id: 'p-11', nome: 'Marina Teixeira', tipo: 'psicologo', tipoLabel: 'Psicólogo', conselho: 'CRP 05/188761', uf: 'RJ', email: 'marina.teixeira@ex.com', status: 'requer-ajuste', initials: 'MT', palette: 'yellow', linhasTeoricas: ['Humanista'], clientesRecorrentes: 0, sessoesRealizadas: 0, qualidadeGeral: 0, avaliacao: 0 },
  { id: 'p-12', nome: 'Camila Nogueira', tipo: 'psicologo', tipoLabel: 'Psicólogo', conselho: 'CRP 06/162045', uf: 'SP', email: 'camila.nogueira@ex.com', status: 'validacao', initials: 'CN', palette: 'pink', linhasTeoricas: ['TCC', 'ACT'], clientesRecorrentes: 0, sessoesRealizadas: 0, qualidadeGeral: 0, avaliacao: 0 },
  { id: 'p-13', nome: 'Diego Martins', tipo: 'psicologo', tipoLabel: 'Psicólogo', conselho: 'CRP 06/171230', uf: 'SP', email: 'diego.martins@ex.com', status: 'validacao-ajuste', initials: 'DM', palette: 'lavender', linhasTeoricas: ['TCC'], clientesRecorrentes: 0, sessoesRealizadas: 0, qualidadeGeral: 0, avaliacao: 0 },
  { id: 'p-14', nome: 'Larissa Campos', tipo: 'psicologo', tipoLabel: 'Psicólogo', conselho: 'CRP 04/098871', uf: 'MG', email: 'larissa.campos@ex.com', status: 'aprovado', initials: 'LC', palette: 'yellow', linhasTeoricas: ['Psicanálise'], clientesRecorrentes: 0, sessoesRealizadas: 0, qualidadeGeral: 0, avaliacao: 0 },
  { id: 'p-15', nome: 'Paula Rezende', tipo: 'psicologo', tipoLabel: 'Psicólogo', conselho: 'CRP 06/165402', uf: 'SP', email: 'paula.rezende@ex.com', status: 'reprovado', initials: 'PR', palette: 'pink', linhasTeoricas: ['Humanista'], clientesRecorrentes: 0, sessoesRealizadas: 0, qualidadeGeral: 0, avaliacao: 0 },
  { id: 'p-7', nome: 'Tiago Mota', tipo: 'psicologo', tipoLabel: 'Psicólogo', conselho: 'CRP 04/061200', uf: 'MG', email: 'tiago@ex.com', status: 'reprovado', initials: 'TM', palette: 'yellow', linhasTeoricas: ['TCC'], clientesRecorrentes: 0, sessoesRealizadas: 0, qualidadeGeral: 0, avaliacao: 0 },
  { id: 'p-16', nome: 'Otávio Ramos', tipo: 'psicologo', tipoLabel: 'Psicólogo', conselho: 'CRP 06/158802', uf: 'SP', email: 'otavio.ramos@ex.com', status: 'aprovado', initials: 'OR', palette: 'lavender', fotoUrl: '', linhasTeoricas: ['TCC'], clientesRecorrentes: 0, sessoesRealizadas: 0, qualidadeGeral: 0, avaliacao: 0 },
  { id: 'p-17', nome: 'Vanessa Prates', tipo: 'psicologo', tipoLabel: 'Psicólogo', conselho: 'CRP 06/149377', uf: 'SP', email: 'vanessa.prates@ex.com', status: 'em-espera', initials: 'VP', palette: 'pink', fotoUrl: '', linhasTeoricas: ['TCC'], clientesRecorrentes: 0, sessoesRealizadas: 0, qualidadeGeral: 0, avaliacao: 0 },
  { id: 'p-18', nome: 'Igor Menezes', tipo: 'psicologo', tipoLabel: 'Psicólogo', conselho: 'CRP 03/017745', uf: 'BA', email: 'igor.menezes@ex.com', status: 'em-espera', initials: 'IM', palette: 'lavender', fotoUrl: '', linhasTeoricas: ['Humanista'], clientesRecorrentes: 0, sessoesRealizadas: 0, qualidadeGeral: 0, avaliacao: 0 },
  { id: 'p-6', nome: 'Rafael Dias', tipo: 'psicologo', tipoLabel: 'Psicólogo', conselho: 'CRP 09/051220', uf: 'PE', email: 'rafael@ex.com', status: 'inativo', initials: 'RD', palette: 'yellow', linhasTeoricas: ['TCC'], clientesRecorrentes: 0, sessoesRealizadas: 63, qualidadeGeral: 82, avaliacao: 4.5 },
]

/* Convites de profissionais enviados pelo Manager. Status gravado é
   pendente/cadastrado/cancelado; 'expirado' é calculado no serviço. */
export const mngConvitesProfissional: MngConviteProfissional[] = [
  { id: 'cv-1', nome: 'Beatriz Nunes', email: 'beatriz@ex.com', tipo: 'psicologo', tipoLabel: 'Psicólogo', status: 'cadastrado', enviadoEm: '2026-06-10', expiraEm: '2026-06-17', convidadoPor: 'Adriana Küster', cadastradoEm: '2026-06-12', profissionalId: 'p-3' },
  { id: 'cv-2', nome: 'Lucas Moreira', email: 'lucas@ex.com', tipo: 'psicologo', tipoLabel: 'Psicólogo', status: 'cadastrado', enviadoEm: '2026-06-15', expiraEm: '2026-06-22', convidadoPor: 'Fernanda Rocha', cadastradoEm: '2026-06-18', profissionalId: 'p-8' },
  { id: 'cv-3', nome: 'Carlos Vidal', email: 'carlos@ex.com', tipo: 'psicologo', tipoLabel: 'Psicólogo', status: 'cadastrado', enviadoEm: '2026-06-05', expiraEm: '2026-06-12', convidadoPor: 'Adriana Küster', cadastradoEm: '2026-06-09', profissionalId: 'p-4' },
  { id: 'cv-4', nome: 'Juliana Castro', email: 'juliana.castro@ex.com', tipo: 'psicologo', tipoLabel: 'Psicólogo', status: 'pendente', enviadoEm: '2026-06-24', expiraEm: '2026-07-01', convidadoPor: 'Adriana Küster' },
  { id: 'cv-5', nome: 'Pedro Henrique Alves', email: 'pedro.alves@ex.com', tipo: 'psicologo', tipoLabel: 'Psicólogo', status: 'pendente', enviadoEm: '2026-06-22', expiraEm: '2026-06-29', convidadoPor: 'Fernanda Rocha' },
  // Criaram a conta e estão preenchendo o cadastro (ainda não enviaram).
  { id: 'cv-7', nome: 'Gabriel Rocha', email: 'gabriel.rocha@ex.com', tipo: 'psicologo', tipoLabel: 'Psicólogo', status: 'em-cadastro', enviadoEm: '2026-06-18', expiraEm: '2026-06-25', convidadoPor: 'Adriana Küster', contaCriadaEm: '2026-06-19', telefone: '(11) 90000-0107', etapaCadastro: 3, ultimoAcessoEm: '2026-06-24', itensAdiados: ['foto-perfil'] },
  { id: 'cv-8', nome: 'Patrícia Moura', email: 'patricia.moura@ex.com', tipo: 'psicologo', tipoLabel: 'Psicólogo', status: 'em-cadastro', enviadoEm: '2026-06-08', expiraEm: '2026-06-15', convidadoPor: 'Fernanda Rocha', contaCriadaEm: '2026-06-09', telefone: '(31) 90000-0108', etapaCadastro: 6, ultimoAcessoEm: '2026-06-12', itensAdiados: ['conselho-certidao', 'diploma'] },
  // Só faltam os itens adiados. Já tinha recebido o primeiro lembrete numa parada anterior.
  { id: 'cv-9', nome: 'Simone Barros', email: 'simone.barros@ex.com', tipo: 'psicologo', tipoLabel: 'Psicólogo', status: 'em-cadastro', enviadoEm: '2026-06-01', expiraEm: '2026-06-08', convidadoPor: 'Adriana Küster', contaCriadaEm: '2026-06-02', telefone: '(21) 90000-0109', etapaCadastro: 10, etapasCompletas: true, ultimoAcessoEm: '2026-06-22', itensAdiados: ['video'], lembretesEnviados: [{ n: 1, em: '2026-06-05' }] },
  // Pediu para não receber mais lembretes · recebeu os cinco e não voltou.
  { id: 'cv-10', nome: 'Marcelo Pires', email: 'marcelo.pires@ex.com', tipo: 'psicologo', tipoLabel: 'Psicólogo', status: 'em-cadastro', enviadoEm: '2026-06-03', expiraEm: '2026-06-10', convidadoPor: 'Fernanda Rocha', contaCriadaEm: '2026-06-05', telefone: '(41) 90000-0110', etapaCadastro: 1, ultimoAcessoEm: '2026-06-09', lembretesParada: 'nao-receber', lembretesParadosEm: '2026-06-12' },
  { id: 'cv-11', nome: 'Luciana Teles', email: 'luciana.teles@ex.com', tipo: 'psicologo', tipoLabel: 'Psicólogo', status: 'em-cadastro', enviadoEm: '2026-05-04', expiraEm: '2026-05-11', convidadoPor: 'Adriana Küster', contaCriadaEm: '2026-05-06', telefone: '(85) 90000-0111', etapaCadastro: 4, ultimoAcessoEm: '2026-05-07', itensAdiados: ['conselho-certidao'] },
  { id: 'cv-6', nome: 'Renata Siqueira', email: 'renata.s@ex.com', tipo: 'psicologo', tipoLabel: 'Psicólogo', status: 'pendente', enviadoEm: '2026-06-11', expiraEm: '2026-06-18', convidadoPor: 'Adriana Küster' },
]

/* Áreas de saber (c4) e público atendido (c7) de alguns cadastros, para os
   filtros por campo personalizado terem respostas variadas. Os demais usam as
   respostas do cadastro de demonstração. */
const RESPOSTAS_EXEMPLO: Record<string, Record<string, string[]>> = {
  'p-2': { c4: ['Relacionamentos e vínculos afetivos', 'Psicologia de casal'], c7: ['Adultos', 'Casais'] },
  'p-5': { c4: ['Adolescência', 'Psicologia da família'], c7: ['Adolescentes', 'Adultos'] },
  'p-6': { c4: ['Envelhecimento e terceira idade', 'Luto e perdas'], c7: ['Adultos', 'Idosos'] },
  'p-3': { c4: ['Luto e perdas', 'Trauma, violência e experiências difíceis'], c7: ['Adultos', 'Idosos'] },
  'p-4': { c4: ['Psicologia da família', 'Psicologia de casal'], c7: ['Adultos', 'Casais'] },
  'p-12': { c4: ['Psicologia de casal', 'Relacionamentos e vínculos afetivos'], c7: ['Adultos', 'Casais'] },
  'p-18': { c4: ['Adolescência'], c7: ['Adolescentes'] },
}

/* Cadastro de exemplo personalizado com os dados do profissional, com
   documentos ilustrativos (documentosMock) para a conferência no Manager. */
function cadastroDe(p: MngProfissional): MngProfissionalDetalhe['cadastro'] {
  const demo = proCadastroDemo
  const perfil: Record<string, string | string[]> = { ...demo.perfil, c1: p.conselho.split(' ').slice(1).join(' '), c2: p.uf, c3: p.linhasTeoricas, ...RESPOSTAS_EXEMPLO[p.id] }
  const str = (k: string) => String(perfil[k] ?? '')
  const pessoa = { nome: p.nome, cpf: demo.cpf, nascimento: str('id-nascimento'), paleta: p.palette }
  const grad = { nome: p.nome, curso: str('grad-curso'), instituicao: str('grad-instituicao'), conclusao: str('grad-conclusao') }
  const razao = `${p.initials} Psicologia Ltda.`
  Object.assign(perfil, {
    genero: ['p-1', 'p-3', 'p-5', 'p-9', 'p-11', 'p-12', 'p-14', 'p-15', 'p-17'].includes(p.id) ? 'Feminino' : 'Masculino',
    'id-documento-tipo': 'CNH',
    'id-documento': docIdentidadeFrente('CNH', pessoa),
    'id-documento-verso': docIdentidadeVerso('CNH', pessoa),
    // Beatriz: selfie de outra pessoa — caso para testar a divergência.
    'id-selfie': selfie(p.id === 'p-3' ? 'pink' : p.palette),
    'foto-perfil': p.fotoUrl || fotoPerfil(p.palette),
    'conselho-carteira': `carteira-crp-${p.nome.split(' ')[0].toLowerCase()}.pdf`,
    'conselho-certidao': certidaoRegularidade({ nome: p.nome, registro: str('c1'), uf: p.uf, conselho: 'CRP', inscricao: str('conselho-inscricao') }),
    'grad-diploma-tipo': 'Impresso',
    'grad-diploma': diplomaFrente(grad),
    'grad-diploma-verso': diplomaVerso(grad),
    'exp-curriculo': curriculo({ nome: p.nome, curso: grad.curso, instituicao: grad.instituicao }),
  })
  // Lucas e Larissa ainda não têm empresa: Lucas está em entrevista; Larissa foi aprovada e a YNA aguarda a empresa.
  const semCnpj = p.id === 'p-8' || p.id === 'p-14' || p.id === 'p-16' || p.id === 'p-18'
  return {
    ...demo, nomeCompleto: p.nome, email: p.email, perfil,
    libras: p.id === 'p-5' ? 'fluente' : 'nao',
    instagram: `@${p.nome.split(' ')[0].toLowerCase()}.psi`, pixChave: `financeiro@${p.initials.toLowerCase()}psicologia.com.br`,
    formacoes: demo.formacoes.map((f) => ({ ...f, comprovante: f.emAndamento ? undefined : certificadoCurso({ nome: p.nome, curso: f.curso, instituicao: f.instituicao, fim: f.fim }) })),
    ...(semCnpj
      ? { temCnpj: false, cnpj: '', razaoSocial: '', cartaoCnpj: undefined }
      : { razaoSocial: razao, cartaoCnpj: cartaoCnpj({ cnpj: demo.cnpj, razao, nome: p.nome }) }),
    // O vídeo de apresentação faz parte do cadastro.
    // Deram ciência das condições antes de ver a oferta do parceiro contábil.
    cienciaParceiroEm: p.id === 'p-14' ? '2026-06-12' : p.id === 'p-18' ? '2026-06-08' : undefined,
    videoApresentacao: { nome: `apresentacao-${p.nome.split(' ')[0].toLowerCase()}.mp4`, duracao: p.id === 'p-3' ? 41 : 84 },
  }
}

// Foto de perfil enviada no cadastro — aparece na lista, no detalhe e na conferência.
// Exemplos: retratos do Unsplash (licença livre), em public/images/profissionais.
for (const p of mngProfissionais) p.fotoUrl ??= `/images/profissionais/${p.id}.jpg`

// Desde quando cada um está na etapa atual (prazo de análise) e quando foi habilitado.
const DATAS_ETAPA: Record<string, { desde?: string; habilitado?: string }> = {
  'p-1': { habilitado: '2026-05-12' }, 'p-2': { habilitado: '2026-05-20' }, 'p-5': { habilitado: '2026-06-02' }, 'p-6': { habilitado: '2026-04-28' },
  'p-3': { desde: '2026-06-19' }, 'p-4': { desde: '2026-06-24' }, 'p-10': { desde: '2026-06-25' }, 'p-9': { desde: '2026-06-18' },
  'p-11': { desde: '2026-05-27' }, 'p-8': { desde: '2026-06-23' }, 'p-12': { desde: '2026-06-24' }, 'p-13': { desde: '2026-06-16' },
  'p-17': { desde: '2026-06-02' }, 'p-18': { desde: '2026-06-15' },
  'p-14': { desde: '2026-06-22' }, 'p-16': { desde: '2026-04-14' }, 'p-15': { desde: '2026-06-20' }, 'p-7': { desde: '2026-06-18' },
}
for (const p of mngProfissionais) { p.etapaDesde ??= DATAS_ETAPA[p.id]?.desde; p.habilitadoEm ??= DATAS_ETAPA[p.id]?.habilitado }

const detalheBase = (p: MngProfissional): MngProfissionalDetalhe => ({
  ...p, crpUf: p.uf, analise: analiseDe(p.id), analiseEmpresa: analiseEmpresaDe(p.id),
  bio: 'Psicóloga clínica com foco em ansiedade e processos de transição de carreira. Abordagem integrativa.',
  formacao: ['Graduação em Psicologia — USP', 'Especialização em TCC — PUC'],
  cnpj: '48.902.115/0001-20', banco: 'Nubank · Ag. 0001 · CC 88213-4',
  cadastro: cadastroDe(p),
  qualidade: [
    { criterio: 'Assiduidade', score: 96 }, { criterio: 'Pontualidade', score: 88 },
    { criterio: 'Volume de atendimentos', score: 92 }, { criterio: 'Disponibilidade aberta', score: 74 },
  ],
})
export const mngProfissionalDetalhe = (id: string): MngProfissionalDetalhe | undefined => {
  const p = mngProfissionais.find((x) => x.id === id)
  return p ? detalheBase(p) : undefined
}

export const PROF_STATUS_LABEL: Record<MngProfissional['status'], string> = {
  ativo: 'Ativo', 'para-analise': 'Para análise', 'em-analise': 'Em análise', 'requer-ajuste': 'Aguardando ajuste', expirado: 'Ajuste expirado', 'em-espera': 'Validado', entrevista: 'Em entrevista',
  aprovado: 'Aguardando empresa', 'empresa-expirada': 'Prazo da empresa vencido', validacao: 'Empresa para conferir', 'validacao-ajuste': 'Ajuste na empresa', reprovado: 'Reprovado', inativo: 'Inativo',
}

export const PROF_STATUS_TONE: Record<MngProfissional['status'], 'success' | 'primary' | 'warning' | 'danger' | 'neutral'> = {
  ativo: 'success', 'para-analise': 'primary', 'em-analise': 'warning', 'requer-ajuste': 'warning', expirado: 'neutral', 'em-espera': 'neutral', entrevista: 'primary', validacao: 'primary', 'validacao-ajuste': 'warning',
  aprovado: 'neutral', 'empresa-expirada': 'danger', reprovado: 'danger', inativo: 'neutral',
}

/** Análises dos cadastros (persistem entre leituras do detalhe no protótipo). */
const GRUPOS = ['identidade', 'habilitacao', 'experiencia', 'perfil-publico', 'disponibilidade', 'video', 'empresa'] as const
const itensCom = (status: 'pendente' | 'verificado', por?: string, em?: string) => Object.fromEntries(GRUPOS.map((g) => [g, { status, por, em }]))
const analiseVazia = (): MngAnaliseCadastro => ({
  itens: itensCom('pendente'),
  entrevista: { status: 'a-agendar' },
  decisoes: [],
  pendencias: [],
  rodadas: [],
  emails: [],
})
export const mngAnalises: Record<string, MngAnaliseCadastro> = {
  // Carlos (em análise): identidade e habilitação conferidas, entrevista marcada.
  'p-4': {
    itens: {
      identidade: { status: 'verificado', por: 'Adriana Küster', em: '2026-06-24' },
      habilitacao: { status: 'verificado', por: 'Adriana Küster', em: '2026-06-24', obs: 'Registro ativo no Cadastro Nacional do CFP desde 03/2016.' },
      experiencia: { status: 'pendente' }, 'perfil-publico': { status: 'pendente' }, disponibilidade: { status: 'pendente' }, video: { status: 'pendente' },
      empresa: { status: 'pendente' },
    },
    entrevista: { status: 'a-agendar' },
    decisoes: [], pendencias: [], rodadas: [], emails: [],
  },
  // Camila: aprovada sem empresa (cadastro + entrevista); enviou a empresa depois.
  'p-12': {
    itens: { ...itensCom('verificado', 'Adriana Küster', '2026-06-10'), empresa: { status: 'pendente' } },
    entrevista: { status: 'realizada', data: '2026-06-17', hora: '10:00', recomendacao: 'favoravel', parecer: 'Ótima comunicação e experiência consistente com adultos e casais.', entrevistadores: ['g-1', 'g-5'], por: 'Adriana Küster' },
    decisoes: [
      { tipo: 'aprovar-cadastro', por: 'Adriana Küster', em: '2026-06-10' },
      { tipo: 'aprovar', por: 'Adriana Küster', em: '2026-06-18' },
    ],
    pendencias: [], rodadas: [],
    emails: [{ id: 'em-12-1', template: 'aguardando-empresa', em: '2026-06-18' }],
  },
  // Lucas: cadastro aprovado (sem CNPJ ainda), entrevista agendada.
  'p-8': {
    itens: { ...itensCom('verificado', 'Fernanda Rocha', '2026-06-23'), empresa: { status: 'pendente' } },
    entrevista: { status: 'agendada', data: '2026-06-29', hora: '14:00', link: 'https://meet.google.com/yna-lmor-829', entrevistadores: ['g-2', 'g-5'], por: 'Fernanda Rocha' },
    decisoes: [{ tipo: 'aprovar-cadastro', por: 'Fernanda Rocha', em: '2026-06-23' }],
    pendencias: [], rodadas: [],
    emails: [
      { id: 'em-8-1', template: 'entrevista-agendada', em: '2026-06-24', entrevista: { data: '2026-06-29', hora: '14:00', link: 'https://meet.google.com/yna-lmor-829' } },
      { id: 'em-8-2', template: 'entrevistador-convite', em: '2026-06-24', para: ['fernanda@yna.com.br', 'paulo@yna.com.br'], entrevista: { data: '2026-06-29', hora: '14:00', link: 'https://meet.google.com/yna-lmor-829' } },
    ],
  },
  // Vanessa e Igor: cadastro aprovado sem demanda aberta, em espera pela entrevista.
  'p-17': {
    itens: itensCom('verificado', 'Adriana Küster', '2026-06-02'),
    entrevista: { status: 'a-agendar' },
    decisoes: [{ tipo: 'aprovar-espera', motivo: 'Bom perfil para adultos. Chamar quando abrir demanda em SP.', por: 'Adriana Küster', em: '2026-06-02' }],
    pendencias: [], rodadas: [], emails: [{ id: 'em-17-1', template: 'cadastro-em-espera', em: '2026-06-02' }],
  },
  'p-18': {
    itens: { ...itensCom('verificado', 'Fernanda Rocha', '2026-06-15'), empresa: { status: 'pendente' } },
    entrevista: { status: 'a-agendar' },
    decisoes: [{ tipo: 'aprovar-espera', por: 'Fernanda Rocha', em: '2026-06-15' }],
    pendencias: [], rodadas: [], emails: [{ id: 'em-18-1', template: 'cadastro-em-espera', em: '2026-06-15' }],
  },
  // Tiago (reprovado).
  'p-7': {
    ...analiseVazia(),
    itens: { ...analiseVazia().itens, habilitacao: { status: 'divergente', obs: 'Registro consta como cancelado no CRP 04.', por: 'Fernanda Rocha', em: '2026-06-18' } },
    decisoes: [{ tipo: 'reprovar', motivo: 'Registro no CRP cancelado — não atende ao requisito de habilitação.', por: 'Fernanda Rocha', em: '2026-06-18' }],
    emails: [{ id: 'em-7-1', template: 'cadastro-reprovado', em: '2026-06-18', motivo: 'Registro no CRP cancelado — não atende ao requisito de habilitação.' }],
  },
}
export const analiseDe = (id: string): MngAnaliseCadastro => (mngAnalises[id] ??= analiseVazia())

/** Conferência da empresa enviada depois da aprovação (só o grupo da empresa). */
const analiseEmpresaVazia = (): MngAnaliseCadastro => ({
  itens: { empresa: { status: 'pendente' } },
  entrevista: { status: 'a-agendar' }, decisoes: [], pendencias: [], rodadas: [], emails: [],
})
export const mngAnalisesEmpresa: Record<string, MngAnaliseCadastro> = {}
export const analiseEmpresaDe = (id: string): MngAnaliseCadastro => (mngAnalisesEmpresa[id] ??= analiseEmpresaVazia())

/* ── Idas e vindas (exemplos) ──
   Helena: aguardando ajuste (rodada 1, no prazo). Bruno: ajustes recebidos,
   para conferir. Marina: prazo vencido (aparece como "Ajuste expirado"). */
{
  const tipo = tiposProf.find((t) => t.id === 'psicologo')!
  const def = (id: string) => [...camposHabilitacao(tipo), ...camposExperiencia(), ...camposDocumentoIdentidade()].find((c) => c.id === id)!
  const cad = (id: string) => mngProfissionalDetalhe(id)!.cadastro
  const pend = (pid: string, prof: string, alvo: string, secao: PendenciaCadastro['secao'], pedido: string, extra: Partial<PendenciaCadastro> & { em: string }): PendenciaCadastro => {
    const chave = alvo.split(':')[1]
    const campo = alvo.startsWith('perfil:') ? def(chave) : { id: chave, label: 'Cartão CNPJ', tipo: 'file' as const, obrigatorio: true, visibilidade: 'interno' as const }
    const c = cad(prof)
    const valorInformado = alvo.startsWith('perfil:') ? c.perfil[chave] : c.cartaoCnpj
    return { id: pid, rodada: 1, secao, alvo, campo, valorInformado, pedido, status: 'aberta', por: 'Adriana Küster', ...extra }
  }

  mngAnalises['p-9'] = {
    // Grupos verificados com pendências: a selfie e a certidão seguem para correção.
    itens: itensCom('verificado', 'Adriana Küster', '2026-06-19'),
    entrevista: { status: 'a-agendar' },
    decisoes: [{ tipo: 'ajuste', motivo: 'Faltam só dois itens para seguirmos para a entrevista.', por: 'Adriana Küster', em: '2026-06-19' }],
    rodadas: [{ numero: 1, enviadaEm: '2026-06-19', prazo: '2026-07-04', mensagem: 'Faltam só dois itens para seguirmos para a entrevista.', por: 'Adriana Küster' }],
    pendencias: [
      pend('pd-9-1', 'p-9', 'perfil:id-selfie', 'identidade', 'A selfie ficou escura e não dá para comparar com a foto do documento. Tire uma nova selfie, de frente para a luz.', { em: '2026-06-19' }),
      pend('pd-9-2', 'p-9', 'perfil:conselho-certidao', 'habilitacao', 'A certidão foi emitida há mais de 30 dias. Emita uma nova no site do CRP e envie aqui.', { em: '2026-06-19' }),
    ],
    emails: [
      { id: 'em-9-1', template: 'ajuste-solicitado', em: '2026-06-19', rodada: 1 },
      { id: 'em-9-2', template: 'lembrete-ajuste', em: '2026-06-26', rodada: 1 },
      { id: 'em-9-3', template: 'lembrete-ajuste', em: '2026-07-03', rodada: 1, agendado: true },
    ],
  }

  const novoCurriculo = curriculo({ nome: 'Bruno Lacerda', curso: 'Psicologia', instituicao: 'Universidade Federal do Paraná' })
  mngAnalises['p-10'] = {
    itens: { ...itensCom('verificado', 'Fernanda Rocha', '2026-06-12'), habilitacao: { status: 'pendente' }, experiencia: { status: 'pendente' } },
    entrevista: { status: 'a-agendar' },
    decisoes: [{ tipo: 'ajuste', por: 'Fernanda Rocha', em: '2026-06-12' }],
    rodadas: [{ numero: 1, enviadaEm: '2026-06-12', prazo: '2026-06-27', por: 'Fernanda Rocha', respondidaEm: '2026-06-20', comentario: 'Corrigi a data e mandei o currículo atualizado. Obrigado pela paciência!' }],
    pendencias: [
      pend('pd-10-1', 'p-10', 'perfil:conselho-inscricao', 'habilitacao', 'A data de inscrição não confere com a que aparece na certidão. Confira e corrija.', {
        em: '2026-06-12', status: 'respondida', resposta: { valor: '2016-03-03', comentario: 'Tinha digitado errado, a certidão mostra 03/03.', em: '2026-06-20' } }),
      pend('pd-10-2', 'p-10', 'perfil:exp-curriculo', 'experiencia', 'O currículo não traz os períodos de cada experiência. Envie uma versão com as datas de início e fim.', {
        em: '2026-06-12', status: 'respondida', resposta: { valor: novoCurriculo, em: '2026-06-20' } }),
    ],
    emails: [
      { id: 'em-10-1', template: 'ajuste-solicitado', em: '2026-06-12', rodada: 1 },
      { id: 'em-10-2', template: 'lembrete-ajuste', em: '2026-06-19', rodada: 1 },
      { id: 'em-10-3', template: 'ajustes-recebidos', em: '2026-06-20', rodada: 1 },
      { id: 'em-10-4', template: 'lembrete-ajuste', em: '2026-06-26', rodada: 1, agendado: true, cancelado: true },
    ],
  }

  mngAnalises['p-11'] = {
    itens: { ...itensCom('verificado', 'Adriana Küster', '2026-05-26'), experiencia: { status: 'pendente' }, empresa: { status: 'pendente' } },
    entrevista: { status: 'a-agendar' },
    decisoes: [{ tipo: 'ajuste', por: 'Adriana Küster', em: '2026-05-26' }],
    rodadas: [{ numero: 1, enviadaEm: '2026-05-26', prazo: '2026-06-10', por: 'Adriana Küster' }],
    pendencias: [
      pend('pd-11-1', 'p-11', 'empresa:cartaoCnpj', 'empresa', 'O cartão CNPJ mostra a empresa como MEI. Para atender pela YNA, a empresa precisa ser ME ou outro porte. Envie o cartão atualizado.', { em: '2026-05-26' }),
      pend('pd-11-2', 'p-11', 'perfil:exp-curriculo', 'experiencia', 'O arquivo do currículo não abre. Envie de novo, em PDF.', { em: '2026-05-26' }),
    ],
    emails: [
      { id: 'em-11-1', template: 'ajuste-solicitado', em: '2026-05-26', rodada: 1 },
      { id: 'em-11-2', template: 'lembrete-ajuste', em: '2026-06-02', rodada: 1 },
      { id: 'em-11-3', template: 'lembrete-ajuste', em: '2026-06-09', rodada: 1 },
      { id: 'em-11-4', template: 'prazo-expirado', em: '2026-06-11', rodada: 1 },
    ],
  }
}

/* ── Aprovados sem empresa (exemplos) ──
   Larissa: aprovada, a YNA aguarda a empresa. Camila: enviou a empresa, para
   validar. Diego: a YNA pediu ajustes na empresa (rodada 1). Paula: reprovada
   depois da entrevista. */
{
  const aprovado = (id: string, aprovadoEm: string, por: string, template: 'aguardando-empresa' | 'cadastro-reprovado' = 'aguardando-empresa', motivo?: string) => {
    const base = mngAnalises['p-12']
    // Cadastro aprovado uma semana antes; entrevista na véspera da decisão.
    const menos = (dias: number) => { const x = new Date(`${aprovadoEm}T12:00:00`); x.setDate(x.getDate() - dias); return x.toISOString().slice(0, 10) }
    mngAnalises[id] = {
      ...base,
      itens: { ...itensCom('verificado', por, menos(7)), empresa: { status: 'pendente' } },
      entrevista: motivo
        ? { status: 'realizada', data: menos(1), hora: '16:00', recomendacao: 'desfavoravel', parecer: motivo, entrevistadores: ['g-1'], por }
        : { ...base.entrevista, data: menos(1), por },
      decisoes: [{ tipo: 'aprovar-cadastro', por, em: menos(7) }, motivo ? { tipo: 'reprovar', motivo, por, em: aprovadoEm } : { tipo: 'aprovar', por, em: aprovadoEm }],
      emails: [{ id: `em-${id}-h`, template, em: aprovadoEm }],
    }
  }
  aprovado('p-13', '2026-06-08', 'Fernanda Rocha')
  aprovado('p-14', '2026-06-22', 'Adriana Küster')
  aprovado('p-15', '2026-06-20', 'Adriana Küster', 'cadastro-reprovado',
    'Na entrevista, mostrou pouca experiência com atendimento online e não tem disponibilidade real nos horários informados.')
  aprovado('p-16', '2026-04-14', 'Fernanda Rocha')
  // Prazo para enviar a empresa (configurável): lembretes na metade do prazo e 7 dias antes.
  for (const [id, em] of [['p-12', '2026-06-01'], ['p-13', '2026-06-08'], ['p-14', '2026-06-22'], ['p-16', '2026-04-14']] as const) {
    const prazo = somaDiasMock(em, mngConfigCadastro.prazoEmpresaDias)
    analiseEmpresaDe(id).prazoEmpresa = prazo
    // O e-mail da aprovação diz até quando enviar a empresa.
    mngAnalises[id].emails = mngAnalises[id].emails.map((e) => (e.template === 'aguardando-empresa' ? { ...e, prazo } : e))
    if (id === 'p-14' || id === 'p-16') {
      const a = mngAnalises[id]
      a.emails = [{ ...a.emails[0], prazo },
        ...lembretesEmpresa(em, prazo).map((dia, i) => ({ id: `em-${id}-le${i}`, template: 'lembrete-empresa' as const, em: dia, prazo, agendado: dia > MNG_TODAY || undefined }))]
      if (id === 'p-16') a.emails.push({ id: 'em-p-16-x', template: 'prazo-empresa-expirado', em: somaDiasMock(prazo, 1), prazo })
    }
  }
  // Reprovados: o profissional escolhe se mantém os dados na base de talentos (30 dias para escolher).
  mngAnalises['p-15'].baseTalentos = { prazoEscolha: somaDiasMock('2026-06-20', PRAZO_ESCOLHA_BASE_DIAS) }
  mngAnalises['p-15'].emails = mngAnalises['p-15'].emails.map((e) => ({ ...e, prazo: somaDiasMock('2026-06-20', PRAZO_ESCOLHA_BASE_DIAS) }))
  mngAnalises['p-7'].baseTalentos = { escolha: 'manter', em: '2026-06-19', prazoEscolha: somaDiasMock('2026-06-18', PRAZO_ESCOLHA_BASE_DIAS) }
  // Larissa só cadastrou a empresa ainda: nada a validar.

  mngAnalisesEmpresa['p-12'] = { ...analiseEmpresaDe('p-12'), enviadaEm: '2026-06-24' }

  const d13 = mngProfissionalDetalhe('p-13')!
  mngAnalisesEmpresa['p-13'] = {
    ...analiseEmpresaDe('p-13'),
    enviadaEm: '2026-06-15',
    itens: { empresa: { status: 'verificado', por: 'Fernanda Rocha', em: '2026-06-16' } },
    decisoes: [{ tipo: 'ajuste', motivo: 'Quase lá! Assim que a conta estiver certa, você fica habilitado.', por: 'Fernanda Rocha', em: '2026-06-16' }],
    rodadas: [{ numero: 1, enviadaEm: '2026-06-16', prazo: '2026-07-01', mensagem: 'Quase lá! Assim que a conta estiver certa, você fica habilitado.', por: 'Fernanda Rocha' }],
    pendencias: [
      { id: 'pe-13-1', rodada: 1, secao: 'empresa', alvo: 'empresa:conta', campo: { id: 'conta', label: 'Conta com dígito', tipo: 'text', obrigatorio: true, visibilidade: 'interno' },
        valorInformado: d13.cadastro.conta, status: 'aberta', por: 'Fernanda Rocha', em: '2026-06-16',
        pedido: 'Esta conta está no seu CPF. Informe uma conta no nome da empresa: é para ela que a YNA faz os pagamentos.' },
    ],
    emails: [
      { id: 'em-13-1', template: 'ajuste-solicitado', em: '2026-06-16', rodada: 1 },
      { id: 'em-13-2', template: 'lembrete-ajuste', em: '2026-06-23', rodada: 1 },
      { id: 'em-13-3', template: 'lembrete-ajuste', em: '2026-06-30', rodada: 1, agendado: true },
    ],
  }
}
