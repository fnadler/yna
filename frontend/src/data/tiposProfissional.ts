import type { MngCampoCadastro, MngCampoItem, MngGraduacao, MngTipoProfissional } from '../types'
import { diasAtendimentoPadrao, diasPermitidos, horariosDoDia } from './diasAtendimento'

/* Tipos de profissional (§8.5) — módulo neutro, compartilhado pelo Manager
   (CMS), pelo cadastro do profissional e pela triagem do beneficiário, sem
   dependência circular entre os mocks. A lista é mutável (upsert no serviço). */
export const UFS = ['AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO']

export const GENEROS = ['Feminino', 'Masculino', 'Não binário']

/** Catálogo gerenciável de graduações (Manager). Os tipos guardam o id, então
   renomear vale para todos os tipos de uma vez. Lista mutável (o serviço
   insere, renomeia e exclui). */
export const mngGraduacoes: MngGraduacao[] = [
  'Psicologia', 'Medicina', 'Nutrição', 'Fisioterapia', 'Educação Física (bacharelado)', 'Fonoaudiologia',
  'Terapia Ocupacional', 'Enfermagem', 'Farmácia', 'Biomedicina', 'Odontologia', 'Serviço Social',
].map((nome) => ({ id: slugGraduacao(nome), nome }))

export function slugGraduacao(nome: string) {
  return nome.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
}

/** Nomes das graduações a partir dos ids (ignora ids que saíram do catálogo). */
export const nomesGraduacoes = (ids: string[]): string[] =>
  ids.map((id) => mngGraduacoes.find((g) => g.id === id)?.nome).filter((n): n is string => !!n)

/** Graduação habilitante — obrigatória para todos os tipos, na etapa
   Formação. Só os cursos aceitos pelo tipo aparecem para o profissional; o
   diploma é conferido pela YNA na análise do cadastro. */
export const camposGraduacao = (tipo: Pick<MngTipoProfissional, 'graduacoesAceitas'>): MngCampoCadastro[] => [
  { id: 'grad-curso', label: 'Curso de graduação', tipo: 'select', obrigatorio: true, visibilidade: 'publico', opcoes: nomesGraduacoes(tipo.graduacoesAceitas), ajuda: 'A graduação que habilita você a atuar nesta área.' },
  { id: 'grad-instituicao', label: 'Instituição de ensino', tipo: 'text', obrigatorio: true, visibilidade: 'publico', placeholder: 'Ex.: Universidade de São Paulo' },
  { id: 'grad-conclusao', label: 'Data de conclusão', tipo: 'date', obrigatorio: true, visibilidade: 'interno', ajuda: 'A data de colação de grau, como consta no diploma.' },
  { id: 'grad-diploma', label: 'Diploma', tipo: 'file', obrigatorio: true, visibilidade: 'interno', ajuda: 'Frente e verso, em PDF ou imagem. A YNA confere antes de aprovar o cadastro.' },
]

/** Campos comuns a todos os tipos no passo "Perfil profissional". Não são
   editáveis no tipo — pertencem ao cadastro do profissional. O registro no
   conselho só entra quando o tipo exige conselho. Os ids c1/c2/c5/c6 são
   mantidos para compatibilidade com os cadastros existentes. */
type TipoConselho = Pick<MngTipoProfissional, 'exigeConselho' | 'conselho' | 'formatoRegistro'>

/** Registro no conselho de classe (número + UF) — só quando o tipo exige. */
export function camposRegistro(tipo: TipoConselho): MngCampoCadastro[] {
  if (!tipo.exigeConselho) return []
  const sigla = tipo.conselho || 'conselho'
  return [
    { id: 'c1', label: `Número do ${sigla}`, tipo: 'text', obrigatorio: true, visibilidade: 'publico', placeholder: tipo.formatoRegistro ? `Ex.: ${tipo.formatoRegistro}` : undefined },
    { id: 'c2', label: `UF do ${sigla}`, tipo: 'select', obrigatorio: true, visibilidade: 'publico', opcoes: UFS },
  ]
}

export function camposComuns(tipo: TipoConselho): MngCampoCadastro[] {
  return [
    ...camposRegistro(tipo),
    { id: 'genero', label: 'Gênero', tipo: 'select', obrigatorio: true, visibilidade: 'publico', opcoes: GENEROS, ajuda: 'Usado quando o beneficiário tem preferência de gênero do profissional.' },
    { id: 'c5', label: 'Apresentação pessoal', tipo: 'textarea', obrigatorio: true, visibilidade: 'publico', ajuda: 'Fale um pouco sobre você para os beneficiários.' },
    { id: 'c6', label: 'Como você trabalha', tipo: 'textarea', obrigatorio: true, visibilidade: 'publico', ajuda: 'Como são os seus atendimentos e a sua abordagem.' },
  ]
}

/* ── Cadastro como triagem (fase 2) ──
   O cadastro coleta só o que a YNA precisa para aprovar ou não o candidato.
   Todos estes valores ficam em `cadastro.perfil` (mesmo mapa id → valor dos
   campos do tipo) e são verificados manualmente no Manager no MVP. */

/** Dados pessoais (1ª etapa do cadastro). O gênero também é usado no
   matching (preferência de gênero do beneficiário); a cidade e o estado,
   na indicação por localização. */
export const camposConta = (tipo: TipoConselho): MngCampoCadastro[] => [
  { id: 'id-nascimento', label: 'Data de nascimento', tipo: 'date', obrigatorio: true, visibilidade: 'interno' },
  ...camposComuns(tipo).filter((c) => c.id === 'genero'),
  { id: 'id-cidade', label: 'Cidade onde você mora', tipo: 'text', obrigatorio: true, visibilidade: 'interno', placeholder: 'Ex.: Campinas' },
  { id: 'id-uf', label: 'Estado', tipo: 'select', obrigatorio: true, visibilidade: 'interno', opcoes: UFS },
]
/** Dados pessoais na análise do Manager (os mesmos da criação da conta). */
export const camposIdentidade = camposConta

export const TIPOS_DOCUMENTO = ['RG', 'CNH', 'CNH digital'] as const
/** Impresso: frente e verso · Digital: PDF · Do exterior: diploma + comprovante
   de revalidação no Brasil · Declaração: quem ainda não recebeu o diploma envia
   a declaração (ou certificado) de conclusão; a YNA pode pedir o diploma depois. */
export const TIPOS_DIPLOMA = ['Impresso', 'Digital', 'Do exterior, revalidado', 'Declaração de conclusão'] as const
export const diplomaDoExterior = (tipoDip: unknown) => tipoDip === 'Do exterior, revalidado'
export const rotuloDiploma = (tipoDip: unknown) => (tipoDip === 'Declaração de conclusão' ? 'Declaração de conclusão' : 'Diploma')
/** Documento físico (RG/CNH) pede frente e verso; a CNH digital é um PDF só. */
export const documentoTemVerso = (tipoDoc: unknown) => tipoDoc === 'RG' || tipoDoc === 'CNH'
export const diplomaTemVerso = (tipoDip: unknown) => tipoDip === 'Impresso'

/** Documento com foto e selfie ao vivo — etapas próprias do cadastro, para
   conferência manual pela YNA (roadmap: verificação automática, PRO-RM-01). */
export const camposDocumentoIdentidade = (): MngCampoCadastro[] => [
  { id: 'id-documento-tipo', label: 'Tipo de documento', tipo: 'select', obrigatorio: true, visibilidade: 'interno', opcoes: [...TIPOS_DOCUMENTO] },
  { id: 'id-documento', label: 'Documento · frente', tipo: 'file', obrigatorio: true, visibilidade: 'interno' },
  { id: 'id-documento-verso', label: 'Documento · verso', tipo: 'file', obrigatorio: false, visibilidade: 'interno' },
  { id: 'id-selfie', label: 'Selfie', tipo: 'file', obrigatorio: true, visibilidade: 'interno' },
  { id: 'foto-perfil', label: 'Foto de perfil', tipo: 'file', obrigatorio: true, visibilidade: 'publico' },
]
/** Complemento do diploma (o arquivo principal é `grad-diploma`, em camposGraduacao). */
export const camposDiplomaExtra = (): MngCampoCadastro[] => [
  { id: 'grad-diploma-tipo', label: 'Formato do diploma', tipo: 'select', obrigatorio: true, visibilidade: 'interno', opcoes: [...TIPOS_DIPLOMA] },
  { id: 'grad-diploma-verso', label: 'Diploma · verso', tipo: 'file', obrigatorio: false, visibilidade: 'interno' },
  { id: 'grad-revalidacao', label: 'Comprovante de revalidação', tipo: 'file', obrigatorio: false, visibilidade: 'interno', ajuda: 'Apostilamento ou certidão de revalidação do diploma por universidade brasileira.' },
]

/** Registro no conselho + data de inscrição e certidão de regularidade. */
export const camposHabilitacao = (tipo: TipoConselho): MngCampoCadastro[] => tipo.exigeConselho
  ? [
      ...camposRegistro(tipo),
      { id: 'conselho-inscricao', label: `Data de inscrição no ${tipo.conselho || 'conselho'}`, tipo: 'date', obrigatorio: true, visibilidade: 'interno' },
      { id: 'conselho-carteira', label: `Carteira do ${tipo.conselho || 'conselho'} (digitalizada)`, tipo: 'file', obrigatorio: true, visibilidade: 'interno', ajuda: 'Frente e verso da carteira profissional, em imagem ou PDF. Se tiver a carteira digital, envie o PDF.' },
      { id: 'conselho-certidao', label: 'Certidão de regularidade', tipo: 'file', obrigatorio: true, visibilidade: 'interno', ajuda: `Emitida no site do ${tipo.conselho || 'conselho'} nos últimos 30 dias.` },
    ]
  : []

export const FAIXAS_EXPERIENCIA = ['Menos de 1 ano', '1 a 2 anos', '3 a 5 anos', '6 a 10 anos', 'Mais de 10 anos']

/** Experiência clínica — tempo de atuação, atendimento online e currículo. */
export const camposExperiencia = (): MngCampoCadastro[] => [
  { id: 'exp-anos', label: 'Tempo de experiência em atendimento', tipo: 'select', obrigatorio: true, visibilidade: 'interno', opcoes: FAIXAS_EXPERIENCIA, ajuda: 'Conte só o tempo atendendo, não o tempo desde a formatura.' },
  { id: 'exp-online', label: 'Você já atende online?', tipo: 'boolean', obrigatorio: true, visibilidade: 'interno' },
  { id: 'exp-curriculo', label: 'Currículo', tipo: 'file', obrigatorio: true, visibilidade: 'interno', ajuda: 'Com a sua experiência profissional, em PDF.' },
]

/** Atuação — o que a YNA precisa para avaliar o encaixe com a demanda:
   os campos específicos do tipo (o gênero fica nos dados pessoais). */
export const camposAtuacao = (tipo: MngTipoProfissional): MngCampoCadastro[] => tipo.campos

/** Apresentação para o perfil público — preenchida no cadastro. */
export const camposApresentacao = (tipo: MngTipoProfissional): MngCampoCadastro[] =>
  camposComuns(tipo).filter((c) => c.id === 'c5' || c.id === 'c6')

/** Declarações obrigatórias antes de começar o cadastro (requisitos mínimos). */
export const declaracoesCadastro = (tipo: Pick<MngTipoProfissional, 'horasMinSemana'>) => [
  { id: 'dec-horas', texto: `Posso oferecer ao menos ${tipo.horasMinSemana} horas de atendimento na YNA, ao longo da semana.` },
  { id: 'dec-ambiente', texto: 'Tenho um local reservado e silencioso para atender com sigilo.' },
  { id: 'dec-equipamento', texto: 'Tenho internet estável e computador ou celular com câmera e microfone.' },
  { id: 'dec-entrevista', texto: 'Estou de acordo em fazer uma entrevista com a equipe da YNA.' },
]

/** Campos do passo "Perfil profissional": comuns + específicos do tipo. */
export const camposPerfil = (tipo: MngTipoProfissional): MngCampoCadastro[] => [...camposComuns(tipo), ...tipo.campos]

/** Áreas de saber do psicólogo (lista do cliente, 09/12/2026). Só o item 1
   tem subitens por enquanto; "Infância e desenvolvimento infantil" fica
   oculto: no MVP, a YNA não atende crianças (decisão de 18/12/2026). */
const AREAS_SABER_PSI: MngCampoItem[] = [
  { nome: 'Saúde emocional e transtornos psicológicos', subitens: [
    'Ansiedade e preocupações excessivas', 'Depressão e tristeza persistente', 'Estresse e sobrecarga emocional',
    'Síndrome do pânico e fobias', 'TOC e comportamentos obsessivos', 'Transtornos de humor e instabilidade emocional',
    'Regulação emocional', 'Baixa autoestima e insegurança', 'Autoconhecimento e concentração',
  ] },
  { nome: 'Relacionamentos e vínculos afetivos', subitens: [] },
  { nome: 'Sexualidade e questões de gênero', subitens: [] },
  { nome: 'Trauma, violência e experiências difíceis', subitens: [] },
  { nome: 'Luto e perdas', subitens: [] },
  { nome: 'Saúde, adoecimento e qualidade de vida', subitens: [] },
  { nome: 'Alimentação, corpo e imagem corporal', subitens: [] },
  { nome: 'Trabalho, carreira e saúde mental', subitens: [] },
  { nome: 'Desenvolvimento pessoal e projetos de vida', subitens: [] },
  { nome: 'Comportamentos aditivos e compulsivos', subitens: [] },
  { nome: 'Neuropsicologia e neurodesenvolvimento', subitens: [] },
  { nome: 'Psicologia do esporte e alto rendimento', subitens: [] },
  { nome: 'Infância e desenvolvimento infantil', subitens: [], oculto: true },
  { nome: 'Adolescência', subitens: [] },
  { nome: 'Envelhecimento e terceira idade', subitens: [] },
  { nome: 'Psicologia de casal', subitens: [] },
  { nome: 'Psicologia da família', subitens: [] },
]
/** Sem "Crianças": no MVP, a YNA não atende crianças (decisão de 18/12/2026). */
const PUBLICO = ['Adolescentes', 'Adultos', 'Idosos', 'Casais']

export const mngTiposProfissional: MngTipoProfissional[] = [
  {
    id: 'psicologo', nome: 'Psicólogo', area: 'mente', status: 'ativo',
    descricao: 'Psicoterapia online para questões emocionais, de relacionamento e de trabalho.',
    exigeConselho: true, conselho: 'CRP', formatoRegistro: '06/123456', duracaoMin: 50, horasMinSemana: 10, horasMaxDia: 10, diasAtendimento: diasAtendimentoPadrao(),
    graduacoesAceitas: ['psicologia'],
    campos: [
      { id: 'c3', label: 'Linhas teóricas', tipo: 'multiselect', obrigatorio: true, visibilidade: 'publico', filtroManager: true, maxSelecao: 3, opcoes: ['TCC', 'ACT', 'Psicanálise', 'Gestalt', 'Sistêmica', 'Integrativa', 'Humanista', 'Comportamental', 'Junguiana'] },
      { id: 'c4', label: 'Áreas de saber', tipo: 'hierarquia', obrigatorio: true, visibilidade: 'publico', maxSelecao: 6, ajuda: 'Os temas em que você tem mais experiência. Marque a área e, se quiser, especifique os temas dentro dela.', itens: AREAS_SABER_PSI, opcoes: AREAS_SABER_PSI.filter((i) => !i.oculto).map((i) => i.nome) },
      { id: 'c7', label: 'Público atendido', tipo: 'multiselect', obrigatorio: true, visibilidade: 'publico', opcoes: PUBLICO },
    ],
    triagem: [
      { id: 't1', pergunta: 'O que te traz à terapia neste momento?', tipo: 'aberta', obrigatoria: true, uso: 'informativa', ajuda: 'Só o profissional indicado vai ler.' },
      { id: 't2', pergunta: 'Quais temas você gostaria de trabalhar?', tipo: 'multipla', obrigatoria: true, uso: 'pontua', campoId: 'c4' },
      { id: 't5', pergunta: 'Para quem é o atendimento?', tipo: 'unica', obrigatoria: true, uso: 'filtro', campoId: 'c7' },
      { id: 't3', pergunta: 'Você tem preferência de gênero do profissional?', tipo: 'unica', obrigatoria: false, uso: 'filtro', campoId: 'genero', semPreferencia: true },
      { id: 't4', pergunta: 'Como está seu nível de estresse hoje?', tipo: 'escala', obrigatoria: false, uso: 'informativa' },
    ],
  },
  {
    id: 'nutricionista', nome: 'Nutricionista', area: 'corpo', status: 'rascunho',
    descricao: 'Acompanhamento nutricional online, da reeducação alimentar à nutrição esportiva.',
    exigeConselho: true, conselho: 'CRN', formatoRegistro: '3/12345', duracaoMin: 60, horasMinSemana: 6, horasMaxDia: 10, diasAtendimento: diasAtendimentoPadrao(),
    graduacoesAceitas: ['nutricao'],
    campos: [
      { id: 'n1', label: 'Áreas de atuação', tipo: 'multiselect', obrigatorio: true, visibilidade: 'publico', filtroManager: true, opcoes: ['Emagrecimento', 'Nutrição esportiva', 'Nutrição clínica', 'Materno-infantil', 'Comportamento alimentar', 'Vegetarianismo'] },
      { id: 'n2', label: 'Público atendido', tipo: 'multiselect', obrigatorio: true, visibilidade: 'publico', opcoes: ['Adolescentes', 'Adultos', 'Idosos', 'Gestantes'] },
    ],
    triagem: [],
  },
  {
    id: 'fisioterapeuta', nome: 'Fisioterapeuta', area: 'corpo', status: 'rascunho',
    descricao: '',
    exigeConselho: true, conselho: 'CREFITO', duracaoMin: 50, horasMinSemana: 6, horasMaxDia: 10, diasAtendimento: diasAtendimentoPadrao(),
    graduacoesAceitas: ['fisioterapia'],
    campos: [],
    triagem: [],
  },
]

/* Protótipo: os links do profissional recarregam a página, e os mocks voltam ao
   início. As regras de disponibilidade editadas no Manager ficam guardadas no
   navegador para o cadastro do profissional usar o valor atual. */
const CHAVE_REGRAS = 'yna-tipos-disponibilidade'
type RegrasDisponibilidade = Pick<MngTipoProfissional, 'horasMinSemana' | 'horasMaxDia' | 'diasAtendimento'>
const lerRegras = (): Record<string, RegrasDisponibilidade> => {
  try { return JSON.parse(localStorage.getItem(CHAVE_REGRAS) ?? '{}') } catch { return {} }
}
export function guardarRegrasDisponibilidade({ id, horasMinSemana, horasMaxDia, diasAtendimento }: MngTipoProfissional) {
  try { localStorage.setItem(CHAVE_REGRAS, JSON.stringify({ ...lerRegras(), [id]: { horasMinSemana, horasMaxDia, diasAtendimento } })) } catch { /* sem armazenamento: vale só até recarregar */ }
}
{
  const regras = lerRegras()
  mngTiposProfissional.forEach((t) => { if (regras[t.id]?.diasAtendimento) Object.assign(t, regras[t.id]) })
}

/** Tipo que dirige o cadastro do profissional e a triagem no protótipo. */
export const tipoProfissionalAtivo = mngTiposProfissional.find((t) => t.id === 'psicologo')!
/** Áreas de saber (itens e subitens) do tipo ativo: também editadas em "Meu perfil". */
export const campoAreasSaber = tipoProfissionalAtivo.campos.find((c) => c.id === 'c4' && c.tipo === 'hierarquia')

/* ── Regras de ativação ── */

/** Campos que uma pergunta pode usar no matching: comuns + específicos com opções. */
export const camposVinculaveis = (tipo: MngTipoProfissional): MngCampoCadastro[] =>
  camposPerfil(tipo).filter((c) => c.tipo === 'select' || c.tipo === 'multiselect' || c.tipo === 'hierarquia')

/** Etapas do cadastro do tipo (TipoProfissionalModal). */
export type EtapaTipo = 'identificacao' | 'conselho' | 'graduacao' | 'campos'
export interface PendenciaTipo { etapa: EtapaTipo; texto: string }

/** O tipo do candidato foi inativado: o processo dele está suspenso. */
export const processoSuspenso = (profissionalId: string) => mngTiposProfissional.some((t) => t.cadastrosSuspensos?.includes(profissionalId))

/** O que falta para o tipo poder ser ativado. Vazio = pronto.
   A triagem está fora do cadastro do tipo por ora e não entra aqui; campos
   específicos são opcionais (só os que existem precisam estar completos). */
export function pendenciasTipo(t: MngTipoProfissional): PendenciaTipo[] {
  const p: PendenciaTipo[] = []
  if (t.nome.trim().length < 2) p.push({ etapa: 'identificacao', texto: 'Nome do tipo, com ao menos 2 caracteres' })
  // Nome único entre todos os tipos, inclusive arquivados (ponto 24).
  const norm = (x: string) => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
  const igual = t.nome.trim() && mngTiposProfissional.find((x) => x.id !== t.id && norm(x.nome) === norm(t.nome))
  if (igual) p.push({ etapa: 'identificacao', texto: igual.status === 'arquivado'
    ? `Já existe um tipo arquivado chamado “${igual.nome}”. Restaure-o pela lista em vez de criar outro`
    : `Já existe um tipo chamado “${igual.nome}”` })
  if (t.descricao.trim().length < 10) p.push({ etapa: 'identificacao', texto: 'Descrição para o beneficiário, com ao menos 10 caracteres' })
  if (!(t.duracaoMin > 0)) p.push({ etapa: 'identificacao', texto: 'Duração padrão do atendimento' })
  if (!(t.horasMinSemana > 0)) p.push({ etapa: 'identificacao', texto: 'Mínimo de horas semanais de disponibilidade' })
  if (!(t.horasMaxDia > 0)) p.push({ etapa: 'identificacao', texto: 'Máximo de atendimentos por dia' })
  const abertos = Object.values(t.diasAtendimento).filter((d) => d.ativo)
  const vagas = diasPermitidos(t.diasAtendimento).reduce((n, d) => n + horariosDoDia(t.diasAtendimento, d).length, 0)
  if (abertos.length === 0) p.push({ etapa: 'identificacao', texto: 'Ao menos um dia da semana para atendimento' })
  else if (abertos.some((d) => d.inicio > d.fim)) p.push({ etapa: 'identificacao', texto: 'Dias de atendimento: o último horário precisa ser igual ou posterior ao primeiro' })
  else if (vagas < t.horasMinSemana) p.push({ etapa: 'identificacao', texto: `Os dias e horários liberados somam ${vagas} h por semana, menos que o mínimo exigido de ${t.horasMinSemana} h` })
  if (t.exigeConselho && t.conselho.trim().length < 2) p.push({ etapa: 'conselho', texto: 'Sigla do conselho' })
  if (nomesGraduacoes(t.graduacoesAceitas).length === 0) p.push({ etapa: 'graduacao', texto: 'Vincular ao menos uma graduação' })
  if (t.campos.some((c) => !c.label.trim())) p.push({ etapa: 'campos', texto: 'Dar nome a todos os campos' })
  if (t.campos.some((c) => (c.tipo === 'select' || c.tipo === 'multiselect') && (c.opcoes ?? []).filter((o) => o.trim()).length < 2))
    p.push({ etapa: 'campos', texto: 'Campos de seleção precisam de ao menos 2 opções' })
  if (t.campos.some((c) => c.tipo === 'hierarquia' && (c.itens ?? []).filter((i) => i.nome.trim() && !i.oculto).length < 2))
    p.push({ etapa: 'campos', texto: 'Campos de itens e subitens precisam de ao menos 2 itens visíveis' })
  return p
}
