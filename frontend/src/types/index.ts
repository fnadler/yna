export interface UserProfile {
  id: string
  name: string
  nickname: string
  email: string
  company: string
  department: string
}

/* ============================================================
   FLUXO 1 — RH / EMPRESA B2B (tipos isolados)
   Jornada do RH/DHO (Master/Operador). Não se conecta aos
   dados individuais do colaborador: tudo é agregado e
   anonimizado (k-anonimato ≥ 4). Ver Seção 5 do documento.
   ============================================================ */

/** Status do colaborador no quadro da empresa (visão RH). */
export type RhColaboradorStatus =
  | 'nao_convidado'
  | 'convidado'
  | 'ativo'

/** Papel do usuário corporativo na plataforma. */
export type RhPapel = 'master' | 'operador'

/** Dados da conta corporativa (criada pelo backoffice YNA no kick-off).
   `plano`/`colaboradoresContratados`/`contratoInicio`/`contratoFim` são só
   dado cadastral (§12): sem parcelas nem cobrança neste recorte. */
export interface RhEmpresa {
  razaoSocial: string
  nomeFantasia: string
  cnpj: string
  segmento: string
  contatoRh: string
  plano: string
  colaboradoresContratados: number
  contratoInicio: string
  contratoFim: string
  initials: string
}

/** Usuário corporativo (Master ou Operador). */
export interface RhUsuario {
  id: string
  nome: string
  email: string
  papel: RhPapel
  initials: string
  palette: 'lavender' | 'pink' | 'yellow'
  status: 'ativo' | 'convidado'
  ultimoAcesso?: string
}

/** Nó da árvore de departamentos (base do mapa de calor NR-1). */
export interface RhDepartamento {
  id: string
  nome: string
  colaboradores: number
}

/** Colaborador na visão do RH — sem nenhum dado clínico/de jornada. */
export interface RhColaborador {
  id: string
  nomeCompleto: string
  cpfMascarado: string
  emailCorporativo: string
  departamentoId: string
  status: RhColaboradorStatus
  convidadoEm?: string
  initials: string
  palette: 'lavender' | 'pink' | 'yellow'
}

/** Funil de convites (agregado, sem identificação individual). */
export interface RhFunilConvites {
  enviado: number
  aberto: number
  cadastroIniciado: number
  cadastroConcluido: number
}

/** Linha com erro de validação na importação por planilha. */
export interface RhImportErro {
  linha: number
  nome: string
  email: string
  erro: string
}

/** Resultado do processamento de uma carga via planilha. */
export interface RhImportResult {
  total: number
  validos: number
  duplicados: number
  erros: RhImportErro[]
}

export interface RhNotificacao {
  id: string
  tipo: 'adesao' | 'nr1' | 'plataforma' | 'licenca'
  icon: string
  titulo: string
  descricao: string
  quando: string
  lida: boolean
}

/* ============================================================
   FLUXO 4 — MANAGER / BACKOFFICE YNA (tipos isolados)
   "Motor interno" da plataforma: governa empresas clientes, o instrumento
   NR-1 (modelos, versões, núcleo) e o suporte. Ver Seção 8 do documento.
   ============================================================ */

/** Perfil de gestor YNA (§8.1). */
export type MngPerfilGestor = 'super-admin' | 'comercial' | 'suporte' | 'branding'

/** Permissões da Fase 2 (catálogo em data/permissoes.ts). */
export type MngPermissao =
  | 'profissionais.ver' | 'profissionais.editar'
  | 'processo.ver' | 'processo.editar' | 'processo.decidir'
  | 'tipos.ver' | 'tipos.editar'

export interface MngGestor {
  id: string
  nome: string
  email: string
  perfil: MngPerfilGestor
  /** Acesso total (independe do perfil funcional). */
  superAdmin?: boolean
  /** Permissões efetivas: nascem como cópia das do perfil e podem ser ajustadas. */
  permissoes?: MngPermissao[]
  /** Pode ser escolhido para conduzir entrevistas do processo seletivo. Atributo
     próprio do usuário: não vem do perfil nem do Super-Admin. */
  conduzEntrevistas?: boolean
  initials: string
  palette: 'lavender' | 'pink' | 'yellow'
  status: 'ativo' | 'convidado' | 'inativo'
  mfa: boolean
  ultimoAcesso?: string
}

/* Empresas + controle de contratos (§8.4). Financeiro/parcelas/plano
   comercial ficaram fora deste recorte (§12): o contrato é só dado
   cadastral (vigência, status), sem cobrança. */
export type MngContratoStatus = 'vigente' | 'encerrado' | 'cancelado'
export interface MngContrato {
  id: string
  /** Plano contratado (ex.: "Conformidade NR-1 · Corporativo"). */
  plano: string
  colaboradoresContratados: number
  inicio: string
  fim: string
  status: MngContratoStatus
  /** % de execução por meses decorridos sobre a vigência. */
  execucaoPct: number
}
export type MngEmpresaStatus = 'ativa' | 'bloqueada' | 'inativa'

/** Contato do usuário Master (RH) da empresa. */
export interface MngContatoMaster { nome: string; email: string; telefone: string }

/** Funil de convites agregado da empresa (base do dashboard RH). */
export interface MngFunilConvites {
  enviado: number
  aberto: number
  cadastroIniciado: number
  cadastroConcluido: number
}

export interface MngEmpresa {
  id: string
  razaoSocial: string
  nomeFantasia: string
  cnpj: string
  segmento: string
  contatoRh: string
  status: MngEmpresaStatus
  colaboradoresContratados: number
  colaboradoresAtivos: number
  initials: string
  contratos: MngContrato[]
  /** Usuário(s) Master (RH) da empresa. */
  masters: MngContatoMaster[]
  /** CSM responsável na YNA (id de um gestor com perfil 'comercial'). */
  csmId: string
  funil: MngFunilConvites
}

/** Departamento de uma empresa cliente, na visão do Manager — cadastro
   simples (só o nome), independente da árvore de departamentos que o
   próprio RH mantém (`RhDepartamento`). */
export interface MngDepartamentoEmpresa {
  id: string
  empresaId: string
  nome: string
}

/** Contato de um responsável na empresa cliente — pessoa de referência,
   não necessariamente alguém com acesso à plataforma (isso é `MngUsuarioRh`).
   `departamento` é texto livre, não um vínculo com `MngDepartamentoEmpresa`. */
export interface MngContatoEmpresa {
  id: string
  empresaId: string
  nome: string
  cargo: string
  departamento: string
  telefone: string
  email: string
}

/** Perfil de acesso de um usuário à área de RH da plataforma. */
export type MngUsuarioRhPerfil = 'master' | 'operador'

/** Usuário que acessa a área de RH da empresa cliente — visão do Manager
   sobre a equipe RH de uma empresa (equivalente, do lado do Manager, ao
   que `RhUsuario`/`RH15Equipe.tsx` mostra do lado de dentro da empresa). */
export interface MngUsuarioRh {
  id: string
  empresaId: string
  nome: string
  departamento: string
  cargo: string
  email: string
  perfil: MngUsuarioRhPerfil
  initials: string
  palette: 'lavender' | 'pink' | 'yellow'
}

/** União de tipos de campo de formulário flexível — usada pelo item do
   instrumento NR-1 (`Nr1Item.tipoCampo`). Sem "de profissional" no nome:
   não há mais tipo de profissional neste produto. */
export type CampoTipo = 'text' | 'textarea' | 'select' | 'multiselect' | 'number' | 'date'

/* Tickets de suporte (§8.9) */
export type MngTicketTipo = 'duvida' | 'lgpd' | 'cadastro' | 'tecnico' | 'queixa'
export type MngTicketStatus = 'aberto' | 'em-andamento' | 'resolvido'

/** Resposta do backoffice a um ticket. */
export interface MngTicketResposta {
  id: string
  autor: string
  em: string          // ISO datetime
  texto: string
  anexos?: string[]
}

export interface MngTicket {
  id: string
  protocolo: string
  tipo: MngTicketTipo
  assunto: string
  descricao: string
  solicitante: string
  empresa: string
  origem: string
  status: MngTicketStatus
  sla: string
  abertoEm: string     // ISO datetime
  prazoEm: string      // ISO datetime — vencimento do SLA
  respostas?: MngTicketResposta[]
}

/** Cockpit de conformidade do backoffice YNA (MNG-02, §5.1). Depois do
   recorte, não há mais dimensão de sessão/profissional/repasse: só o que
   sustenta a operação multiempresa da conformidade NR-1, mais o indicador
   comercial de potencial de adesão futura a cuidado (opt-in, §5.4/RF-J01). */
export interface MngCockpit {
  empresasAtivas: number
  empresasBloqueadas: number
  campanhasEmCampo: number
  adesaoMediaPct: number
  versoesPublicadas: number
  empresasSemInventario: number
  casosCanalEscutaAbertos: number
  /** Agregado, nunca por pessoa: quantas respostas de interesse em cuidado
     futuro (opt-in pós-avaliação) foram "sim"/"talvez", sobre o total de
     respostas coletadas. */
  interesseCuidado: { sim: number; talvez: number; nao: number; total: number }
}

export type MngNotificacaoTipo = 'ticket' | 'nr1'
export interface MngNotificacao {
  id: string
  tipo: MngNotificacaoTipo
  icon: string
  titulo: string
  descricao: string
  quando: string
  lida: boolean
  /** Rota de destino ao clicar (tela de detalhe + filtro correspondente). */
  to: string
}

/* ============================================================
   MÓDULO DE CONFORMIDADE NR-1 — riscos psicossociais
   Atravessa três jornadas: o Manager mantém os MODELOS de avaliação
   (versionados, com núcleo obrigatório), o RH aplica a campanha e opera o
   cockpit, o colaborador responde de forma anônima.

   Duas travas estruturais que o front respeita em todas as telas:
   · k-anonimato — nenhum recorte com menos de `kAnonimato` respondentes é
     exibido ao RH (RF-C05 / RNF-02);
   · versão publicada é imutável — editar publica uma nova versão rascunho,
     e a versão aplicada fica registrada na campanha (RF-A04 / RF-F02).
   ============================================================ */

/** Id de uma dimensão de fatores psicossociais. O número e o conteúdo das
   dimensões variam por modelo de questionário (o Modelo YNA usa um recorte,
   um cliente pode derivar outro) — por isso é uma string livre, não uma
   união fixa; `NR1_DIMENSOES` em `data/nr1Mock.ts` é que enumera as
   dimensões do modelo-semente atual. */
export type Nr1DimensaoId = string

/** Escala de resposta: A = frequência · B = concordância (§7 do questionário). */
export type Nr1EscalaId = 'A' | 'B' | 'C' | 'D' | 'E'

/** Direção do item: positivo (concordar = menor risco) ou reverso (invertido
   antes de somar). */
export type Nr1Direcao = 'positivo' | 'reverso'

/** Item do questionário. `tipoCampo` reusa a união de tipos de campo do
   formulário flexível (`CampoTipo`). */
export interface Nr1Item {
  id: string
  texto: string
  tipoCampo: CampoTipo
  escala: Nr1EscalaId
  direcao: Nr1Direcao
  /** Item do núcleo obrigatório — não removível em modelos derivados. */
  obrigatorioNucleo: boolean
  /** Instrumento-fonte (ex.: "HSE · Demandas"). */
  referencia: string
  /** Só aparece a quem se aplica (trabalho remoto, atendimento ao público). */
  condicional?: boolean
  /** Item sensível (assédio) — sinalizado para a curadoria clínica. */
  sensivel?: boolean
  /** Acrescentado por um modelo de cliente (não faz parte do Modelo YNA). */
  origemCliente?: boolean
  /** Opções — quando `tipoCampo` for select/multiselect. */
  opcoes?: string[]
  /** Fatores de risco (`Nr1FatorRisco`) que esta pergunta indica — o
     vínculo mora na pergunta, então vale por versão do modelo. Uma pergunta
     pode indicar mais de um fator. */
  fatoresRiscoIds?: string[]
}

/** Fator de risco — cadastro à parte (RF-A05), reutilizável entre dimensões
   de qualquer modelo. Não tem vínculo com fontes geradoras: as duas listas
   só se relacionam através da dimensão que as referencia. */
/** Lesão ou agravo à saúde, pela CID-10 — tabela própria, ligada aos
   fatores de risco (um mesmo CID pode servir a vários fatores). */
export interface Nr1Cid {
  id: string
  /** Código CID-10, ex.: "F41". */
  codigo: string
  nome: string
}

/** Modelo de ação 5W2H já redigido para um fator — o RH escolhe e só
   completa quem, quando e onde. */
export interface Nr1AcaoSugerida {
  id: string
  oQue: string
  porQue: string
  como: string
}

/** Fator de risco do catálogo da YNA (mantido no Manager). O questionário
   aponta o fator pelas perguntas vinculadas; a severidade e os agravos são
   fixos do fator — o RH não julga nada disso. */
export interface Nr1FatorRisco {
  id: string
  nome: string
  /** Domínio a que o fator pertence. */
  dimensaoId: Nr1DimensaoId
  /** O que é e por que importa, em linguagem simples para o RH. */
  descricao: string
  /** Impacto se o fator ocorrer (1 insignificante – 5 muito grave). */
  severidade: Nr1Severidade
  /** Até 3 lesões/agravos à saúde (`Nr1Cid`). */
  cidIds: string[]
  /** Fontes geradoras típicas (`Nr1FonteGeradora`). */
  fontesGeradorasIds: string[]
  acoesSugeridas: Nr1AcaoSugerida[]
}

/** Situação de um fator num recorte (departamento ou empresa) de um ciclo. */
export type Nr1FatorSituacao = 'requer-plano' | 'monitorar' | 'controlado'

/** Um fator avaliado pelo motor de cálculo num recorte de um ciclo:
   probabilidade pela nota média das perguntas vinculadas, nível = P × S. */
export interface Nr1FatorAvaliado {
  fatorId: string
  campanhaId: string
  /** `null` = empresa inteira (inclui as áreas abaixo do k-anonimato). */
  departamentoId: string | null
  respondentes: number
  /** Nota média (1–5, 5 = desejável) das perguntas vinculadas. */
  media: number
  probabilidade: number
  severidade: Nr1Severidade
  nivelNum: number
  nivel: Nr1NivelMatriz
  situacao: Nr1FatorSituacao
  /** As perguntas que sustentam o resultado, da pior para a melhor. */
  perguntas: { itemId: string; texto: string; media: number; nivel: Nr1NivelRisco }[]
}

/** Decisão do RH ao reavaliar um plano do ciclo anterior. */
export type Nr1DecisaoReavaliacao = 'encerrar' | 'manter' | 'revisar'

/** Um plano do ciclo anterior a reavaliar no ciclo atual: o mesmo fator, no
   mesmo recorte, antes e depois — com a leitura e as sugestões do sistema. */
export interface Nr1ItemReavaliacao {
  riscoAnterior: Nr1RiscoInventario
  /** Ações vigentes do plano anterior. */
  acoes: Nr1Acao[]
  anterior: Nr1FatorAvaliado
  /** Ausente quando o recorte ficou sem dado (ex.: abaixo do k-anonimato). */
  atual?: Nr1FatorAvaliado
  evolucao: Nr1FatorEvolucao
  /** Risco do ciclo atual (quando o fator segue no inventário). */
  riscoAtualId?: string
  efetividadeSugerida: Nr1Efetividade
  decisaoSugerida: Nr1DecisaoReavaliacao
  /** Presente quando o RH já reavaliou. */
  reavaliacao?: { decisao: Nr1DecisaoReavaliacao; autor: string; em: string }
}

/** Leitura de um fator entre dois ciclos — base da reavaliação dos planos. */
export type Nr1FatorEvolucao = 'novo' | 'saiu-do-gatilho' | 'melhorou' | 'sem-mudanca' | 'piorou'

/** Fonte geradora de risco — mesmo formato/uso de `Nr1FatorRisco`, cadastro
   independente. */
export interface Nr1FonteGeradora {
  id: string
  nome: string
}

export interface Nr1Dimensao {
  id: Nr1DimensaoId
  nome: string
  descricao: string
  itens: Nr1Item[]
  /** Ids de `Nr1FatorRisco` associados a esta dimensão (RF-A05). */
  fatoresRiscoIds: string[]
  /** Ids de `Nr1FonteGeradora` associados a esta dimensão (RF-A05). */
  fontesGeradorasIds: string[]
}

export interface Nr1EscalaOpcao { valor: number; rotulo: string }
export interface Nr1EscalaDef { nome: string; opcoes: Nr1EscalaOpcao[] }
/** As duas escalas disponíveis para os itens da versão. */
export type Nr1EscalaConfig = Record<Nr1EscalaId, Nr1EscalaDef>

export type Nr1NivelRisco = 'baixo' | 'atencao' | 'risco' | 'critico'

/** Nível do fator de risco na matriz probabilidade × severidade — régua
   própria, de 5 níveis, separada do nível da nota do questionário
   (`Nr1NivelRisco`, que segue Baixo/Médio/Alto no mapa de calor). */
export type Nr1NivelMatriz = 'irrelevante' | 'baixo' | 'moderado' | 'alto' | 'critico'

/** Faixa de corte da média da dimensão → nível de risco (§7 do questionário). */
export interface Nr1FaixaRisco {
  min: number
  max: number
  nivel: Nr1NivelRisco
  label: string
  /** Prioridade de ação NR-1 (ex.: "Ação corretiva prioritária"). */
  acao: string
}

export interface Nr1PontuacaoConfig {
  faixas: Nr1FaixaRisco[]
  /** Mínimo de respondentes para exibir um recorte (k-anonimato ≥ 4). */
  kAnonimato: number
}

/** Ciclo de vida da versão: rascunho → publicada → arquivada.
   Publicada é imutável — editar gera uma nova versão rascunho. */
export type Nr1VersaoStatus = 'rascunho' | 'publicada' | 'arquivada'

export interface Nr1QuestionarioVersao {
  versao: string
  status: Nr1VersaoStatus
  dimensoes: Nr1Dimensao[]
  escala: Nr1EscalaConfig
  pontuacao: Nr1PontuacaoConfig
  criadaEm: string
  publicadaEm?: string
  /** Perguntas abertas opcionais e anônimas (§5 do questionário). */
  abertas: string[]
  /** O que mudou nesta versão — exibido no histórico e no diff. */
  notas?: string
}

/** Escopo do modelo: base mantida pela YNA ou derivado de um cliente. */
export type Nr1Escopo = 'yna' | 'cliente'

export interface Nr1QuestionarioModelo {
  id: string
  nome: string
  escopo: Nr1Escopo
  descricao: string
  /** Empresa dona do modelo (apenas escopo 'cliente'). */
  clienteId?: string
  clienteNome?: string
  /** Versão YNA que originou o derivado (apenas escopo 'cliente'). */
  derivadoDe?: { modeloId: string; versao: string }
  versoes: Nr1QuestionarioVersao[]
}

/* --- Campanha e coleta (RF-B01/B03/B04) --- */

export type Nr1CampanhaStatus = 'rascunho' | 'em-campo' | 'encerrada'

/** Participação por área — base do recorte por grupo exposto (RF-B03). */
export interface Nr1ParticipacaoArea {
  departamentoId: string
  departamento: string
  elegiveis: number
  respostas: number
}

export interface Nr1Campanha {
  id: string
  nome: string
  /** Protocolo único do ciclo de avaliação (RF-F02). */
  protocolo: string
  status: Nr1CampanhaStatus
  /** Modelo + versão aplicados — registro imutável da metodologia (RF-A04). */
  modeloId: string
  modeloNome: string
  versao: string
  inicio: string
  fim: string
  elegiveis: number
  respostas: number
  participacao: Nr1ParticipacaoArea[]
  criadaEm: string
  encerradaEm?: string
}

/* --- Avaliação e mapa de calor (RF-C01/C02/C05) --- */

/** Célula do mapa: `media`/`nivel` nulos = recorte protegido por k-anonimato. */
export interface Nr1CelulaRisco {
  dimensaoId: Nr1DimensaoId
  media: number | null
  nivel: Nr1NivelRisco | null
}

export interface Nr1LinhaMapa {
  departamentoId: string
  departamento: string
  respondentes: number
  /** true quando respondentes < k → células ocultas. */
  protegido: boolean
  celulas: Nr1CelulaRisco[]
}

/* --- Inventário para o PGR (RF-D01) --- */

/** Severidade no padrão GRO: 1 (leve) a 5 (morte). */
export type Nr1Severidade = 1 | 2 | 3 | 4 | 5

/** Situação do risco ao longo dos ciclos — não é o nível numérico (isso é
   `nivel`/`nivelNum`, ponto no tempo), é a leitura de evolução: apareceu,
   está sob controle, piorou apesar do plano, foi eliminado, ou está só
   sendo observado sem ação formal ainda. Calculada por
   a evolução do fator entre ciclos (`nr1EvolucaoFator`), nunca digitada à mão. */
export type Nr1RiscoStatus = 'identificado' | 'controlado' | 'regredido' | 'eliminado' | 'monitorando'

/** Direção do risco entre dois ciclos consecutivos, pela média da
   dimensão/área — que é o mesmo dado do mapa de calor (5 = desejável), não
   uma nova escala. */
export type Nr1Tendencia = 'melhorando' | 'estavel' | 'piorando'

/** Sugestão calculada a partir de nível + tendência (ver `nr1EvolucaoFator`).
   É só isso: uma sugestão. Quem decide se o risco "é" isso ou aquilo, e se
   a ação sugerida faz sentido para o caso, é o SST — a plataforma nunca
   aprova nem fecha um risco sozinha. */
export type Nr1AcaoRecomendada = 'manter' | 'manter-com-monitoramento' | 'investigar' | 'revisar-plano' | 'escalar' | 'encerrar'

/** Um departamento exposto a um fator de risco num ciclo, com a
   probabilidade e o nível calculados com as respostas daquela área.
   `departamentoId: null` = a empresa inteira (fator apontado só no geral). */
export interface Nr1GrupoExposto {
  departamentoId: string | null
  departamento: string
  respondentes: number
  /** Nota média (1–5) das perguntas que indicam o fator, nesta área. */
  media: number
  probabilidade: number
  /** probabilidade × severidade do fator. */
  nivelNum: number
  nivel: Nr1NivelMatriz
  /** Incluído pelo RH (o questionário não apontou o fator nesta área). */
  incluido?: boolean
}

export interface Nr1RiscoInventario {
  id: string
  dimensaoId: Nr1DimensaoId
  dimensao: string
  /** Descrição do fator/perigo psicossocial — o nome do fator do catálogo
     quando `fatorRiscoId` está presente; texto livre nos riscos antigos. */
  fator: string
  /** Fator do catálogo (`Nr1FatorRisco`) que este risco classifica. */
  fatorRiscoId?: string
  /** Fontes geradoras (`Nr1FonteGeradora`) apontadas para este risco. */
  fontesGeradorasIds?: string[]
  /** Possíveis danos à saúde. */
  danos: string
  /** Grupo de trabalhadores exposto (departamento/GHE) — nomes de
     `departamentoIds` já resolvidos e juntos, para exibição direta. */
  grupoExposto: string
  /** O risco é o fator no ciclo: atravessa todas as áreas em que foi
     apontado — por isso é uma lista, não um único departamento. Vazia =
     apontado só na empresa inteira. */
  departamentoIds: string[]
  /** Cada área exposta, do maior para o menor nível. Probabilidade e nível
     do risco (`probabilidade`, `nivelNum`, `nivel`) são os da primeira. */
  grupos: Nr1GrupoExposto[]
  /** Soma dos respondentes de todos os departamentos em `departamentoIds`. */
  respondentes: number
  probabilidade: number
  severidade: Nr1Severidade
  /** probabilidade × severidade. */
  nivelNum: number
  nivel: Nr1NivelMatriz
  controles: string[]
  /** Campanha que originou o risco — elo da rastreabilidade (RF-F01). */
  campanhaId: string
  /** Situação calculada pela evolução do fator em relação ao ciclo anterior
     (sem plano anterior, sempre 'identificado'); "Concluir risco" sobrepõe. */
  status: Nr1RiscoStatus
  /** Delta e sugestão do ciclo mais recente vs o anterior — atalho para não
     recalcular no card da lista; o histórico completo vem de
     `nr1ResultadoService.riscoCiclos`. Ausentes quando há só 1 ciclo de dado. */
  tendencia?: Nr1Tendencia
  variacaoPontos?: number
  acaoRecomendada?: Nr1AcaoRecomendada
  /** Avaliação do motor na área de maior nível (a primeira de `grupos`):
     nota média, P, S e as perguntas que sustentam o resultado. */
  avaliacao?: Nr1FatorAvaliado
  /** `questionario`: apontado pelo resultado; `manual`: incluído pelo RH. */
  origem?: 'questionario' | 'manual'
  /** Por que o RH incluiu um fator que o questionário não apontou. */
  justificativaInclusao?: string
}


/* --- Plano de ação 5W2H (RF-E01/E02) --- */

export type Nr1AcaoStatus = 'planejada' | 'em-andamento' | 'concluida' | 'atrasada'

/** Efetividade percebida de uma versão do plano, avaliada no ciclo seguinte
   — sempre um julgamento do SST/RH, nunca inferida automaticamente da
   variação do risco. */
export type Nr1Efetividade = 'muito-efetiva' | 'parcialmente-efetiva' | 'inefetiva' | 'nao-avaliada'

/** Um item do diário de execução de uma ação — um comentário de
   acompanhamento que pode (ou não) trazer um ou mais arquivos anexados.
   Ter ao menos um comentário com arquivo é o que conta como "evidência de
   execução" para concluir a ação e para a trilha de rastreabilidade
   (RF-E02) — um comentário sem arquivo é só acompanhamento, não evidência
   por si só. */
export interface Nr1Comentario {
  id: string
  autor: string
  texto?: string
  arquivos?: string[]
  em: string
}

/** Um registro no log de atividade de uma ação — quem fez o quê e quando. */
export type Nr1AtividadeTipo =
  | 'criada' | 'editada' | 'status' | 'comentario' | 'evidencia' | 'comentario-excluido' | 'concluida'

export interface Nr1AcaoAtividade {
  id: string
  /** Data e hora, `YYYY-MM-DDTHH:mm`. */
  em: string
  autor: string
  tipo: Nr1AtividadeTipo
  descricao: string
}

export interface Nr1Acao {
  id: string
  /** Risco do inventário a que a ação responde. */
  riscoId: string
  oQue: string
  porQue: string
  quem: string
  quando: string
  onde: string
  como: string
  quanto: string
  status: Nr1AcaoStatus
  comentarios: Nr1Comentario[]
  concluidaEm?: string
  /** Versionamento do plano: 1 na primeira vez; revisar cria uma nova ação
     com `versao` incrementada e `versaoAnteriorId` apontando para a que
     ela substitui — a anterior nunca é editada nem apagada, é histórico. */
  versao: number
  versaoAnteriorId?: string
  /** Por que esta versão existe — obrigatório a partir da v2. */
  motivoRevisao?: string
  /** Log de atividade (mais antigo primeiro) — registrado pelo serviço a
     cada criação, edição, mudança de status, comentário e conclusão. */
  atividades?: Nr1AcaoAtividade[]
  /** Preenchida no ciclo seguinte, olhando a evolução do risco. Ausente
     enquanto não há ciclo novo para avaliar contra. */
  efetividade?: Nr1Efetividade
}

/* --- Canal de escuta (RF-H01/H02) --- */

export type Nr1RelatoCategoria =
  | 'assedio-moral' | 'assedio-sexual' | 'conflito' | 'sobrecarga' | 'outro'
export type Nr1RelatoStatus = 'novo' | 'em-apuracao' | 'concluido'

export interface Nr1RelatoAndamento {
  id: string
  em: string
  texto: string
  autor: string
}

export interface Nr1Relato {
  id: string
  protocolo: string
  categoria: Nr1RelatoCategoria
  descricao: string
  /** Área informada voluntariamente pelo relator (opcional). */
  departamento?: string
  abertoEm: string
  /** Vencimento do SLA de tratamento. */
  prazoEm: string
  status: Nr1RelatoStatus
  andamentos: Nr1RelatoAndamento[]
}

/* --- Ciclos e reavaliação (RF-G01) --- */

export interface Nr1Ciclo {
  campanhaId: string
  nome: string
  /** Ausente enquanto a campanha ainda está em campo. */
  encerradaEm?: string
  modeloNome: string
  versao: string
  participacaoPct: number
  mediaPorDimensao: { dimensaoId: Nr1DimensaoId; media: number }[]
}

/* --- Relatório de gestão e rastreabilidade (RF-F01/F03/F04) --- */

/** Responsável técnico do cliente (SST/consultoria). A YNA fornece o insumo;
   a assinatura do PGR permanece com o profissional do cliente (RF-F04). */
export interface Nr1ResponsavelTecnico {
  nome: string
  registro: string
  empresa: string
  assinadoEm?: string
}

export type Nr1TrilhaEtapaTipo = 'avaliacao' | 'inventario' | 'acao' | 'evidencia'

/** Elo da cadeia risco → avaliação → inventário → ação → evidência.
   `nivel` (só em etapas `inventario`) e `status` (só em etapas `acao`) vêm
   junto para a UI destacar os pontos mais críticos da trilha (nível
   risco/crítico, ação atrasada) sem precisar inferir isso lendo `detalhe`
   como texto livre. `campanhaId` (só em etapas `avaliacao`) é o que permite
   linkar para a página do ciclo — `inventario`/`acao` não precisam de um
   campo equivalente porque toda a trilha já é de UM risco só
   (`Nr1Trilha.riscoId`), o mesmo id usado pra linkar pro inventário e pro
   plano de ação. */
export interface Nr1TrilhaEtapa {
  tipo: Nr1TrilhaEtapaTipo
  titulo: string
  detalhe: string
  em: string
  nivel?: Nr1NivelMatriz
  status?: Nr1AcaoStatus
  campanhaId?: string
}

/** Trilha completa de um risco priorizado (RF-F01). */
export interface Nr1Trilha {
  riscoId: string
  fator: string
  grupoExposto: string
  etapas: Nr1TrilhaEtapa[]
}

/* --- Jornada do colaborador --- */

/** Uma resposta do colaborador à avaliação, com a versão aplicada (RF-F02). */
export interface Nr1MinhaAvaliacao {
  campanhaId: string
  nome: string
  respondidoEm: string
  modeloNome: string
  versao: string
  scores: { dimensaoId: Nr1DimensaoId; nome: string; media: number }[]
}

/* ============================================================
   PROFISSIONAIS (Manager · fase 2) — tipos de profissional, cadastro e
   aprovação. Trazidos da main; o detalhe do profissional não inclui, por
   ora, o histórico de sessões nem o financeiro.
   ============================================================ */

/** Profissional como o beneficiário o vê (card da triagem e perfil) — usado
   na prévia "Ver perfil" do Manager. */
export interface Professional {
  id: string
  name: string
  crp: string
  approach: string
  approachLong: string
  specialties: string[]
  nextSlot: string
  videoLength: string
  whyThisMatch: string
  initials: string
  palette: 'lavender' | 'pink' | 'yellow'
  bio: string
  formation: string[]
  yearsExp: number
  sessionDuration: number
}

/* Cadastro do profissional — dados dos 5 steps do cadastro, revisados na
   aprovação no Manager. */
export interface ProFormacao { id: string; nivel: string; curso: string; instituicao: string; inicio: string; fim: string; emAndamento: boolean; comprovante?: string }
export interface ProCursoCert { id: string; nome: string; instituicao: string; inicio: string; fim: string; emAndamento: boolean }
export interface ProIdioma { id: string; idioma: string; nivel: string }
/** Disponibilidade informada no cadastro: dias da semana e os horários de
   início dos atendimentos (slots de hora em hora), mais o aceite de plantão. */
export interface ProDispCadastro { atendimento: Record<string, ProDiaDisponibilidade>; plantao: boolean }

/** Cadastro do profissional — vem da criação da conta + wizard, e é
   analisado pela YNA numa aprovação só. A empresa (com a conta bancária) é a
   única parte que pode ficar para depois da aprovação. */
export interface ProCadastro {
  // Conta (PRO-03)
  nomeCompleto: string; cpf: string; email: string; telefone: string
  // Triagem — declarações de requisitos mínimos (intro do cadastro)
  declaracoes: string[]
  /** Triagem — identidade, habilitação, experiência e atuação, por id de
     campo (camposIdentidade, camposHabilitacao, camposGraduacao,
     camposExperiencia, camposAtuacao) e a apresentação do perfil público. */
  perfil: Record<string, string | string[]>
  /** Triagem — pós-graduações e especializações, com comprovante. */
  formacoes: ProFormacao[]
  // Empresa. Sem CNPJ, pode ser aprovado, mas só atende depois de enviar a empresa e a YNA conferir.
  temCnpj: boolean | null; cnpj: string; razaoSocial: string; cartaoCnpj?: string
  // Triagem — disponibilidade
  disponibilidade: ProDispCadastro
  // Conta da empresa (vai com a empresa)
  contratoSocial?: string; banco: string; agencia: string; conta: string; pixChave: string
  // Perfil público
  instagram: string; cursos: ProCursoCert[]; idiomas: ProIdioma[]
  /** Atendimento em Libras: fluente ou não atende. */
  libras?: ProLibras
  /** Vídeo de apresentação: arquivo gravado ou enviado. */
  videoApresentacao?: { nome: string; duracao?: number }
  /** Itens que o profissional marcou como "Enviar depois" (ids de
     ITENS_ADIAVEIS, ou `cert-<id da formação>`). Ficam pendentes e
     bloqueiam o envio do cadastro até serem enviados. */
  adiados?: string[]
  /** Quando deu ciência, antes de ver a oferta do parceiro contábil, de que
     abrir empresa não garante a contratação pela YNA (data ISO). */
  cienciaParceiroEm?: string
}

export type ProLibras = 'fluente' | 'nao'

/** Campo customizável do cadastro do profissional (formulário flexível). */
export type MngCampoTipo =
  | 'text' | 'textarea' | 'select' | 'multiselect' | 'number' | 'date'
  | 'boolean' | 'url' | 'file' | 'hierarquia'
/** Item de um campo "Itens e subitens": o profissional marca o item e pode
   especificar marcando subitens. Item oculto não aparece para novos
   cadastros, mas continua nos perfis que já o marcaram. */
export interface MngCampoItem { nome: string; subitens: string[]; oculto?: boolean }
/** Quem vê o dado preenchido: o beneficiário (perfil público) ou só a YNA. */
export type MngCampoVisibilidade = 'publico' | 'interno'
export interface MngCampoCadastro {
  id: string
  label: string
  tipo: MngCampoTipo
  obrigatorio: boolean
  /** Opções — para select/multiselect. */
  opcoes?: string[]
  /** Texto de apoio, exibido abaixo do rótulo. */
  ajuda?: string
  /** Exemplo exibido dentro do campo vazio. */
  placeholder?: string
  visibilidade: MngCampoVisibilidade
  /** Vira filtro na lista de profissionais do Manager. */
  filtroManager?: boolean
  /** Máximo de opções marcadas (multiselect) ou de itens (hierarquia). */
  maxSelecao?: number
  /** Itens e subitens (hierarquia). `opcoes` guarda os nomes dos itens
     visíveis, para a triagem e os filtros. A resposta é uma lista com os
     itens e os subitens no formato "Item › Subitem". */
  itens?: MngCampoItem[]
}

/** Pergunta da triagem do beneficiário (para indicar o profissional). */
export type MngTriagemTipo = 'aberta' | 'escala' | 'unica' | 'multipla'
/** Papel da pergunta no matching: elimina profissionais, ordena por
   afinidade ou só informa o profissional. */
export type MngTriagemUso = 'filtro' | 'pontua' | 'informativa'
export interface MngTriagemPergunta {
  id: string
  pergunta: string
  /** Texto de apoio exibido ao beneficiário. */
  ajuda?: string
  tipo: MngTriagemTipo
  /** Opções — para escolha única/múltipla sem vínculo com campo. */
  opcoes?: string[]
  obrigatoria: boolean
  uso: MngTriagemUso
  /** Campo do cadastro comparado com a resposta (filtro/pontua). As opções
     da pergunta passam a ser as do campo — vocabulário único. */
  campoId?: string
  /** Oferece "Sem preferência" ao beneficiário (filtros). */
  semPreferencia?: boolean
}

/** Situação do tipo. `arquivado` = "excluído" com vínculos: some das listas,
   mas os dados e o histórico ficam preservados e dá para restaurar. */
export type MngTipoStatus = 'rascunho' | 'ativo' | 'inativo' | 'arquivado'
/** Área da saúde integral em que o tipo aparece (nav Mente / Corpo). */
export type MngTipoArea = 'mente' | 'corpo'

/** Item do catálogo de graduações do Manager. */
export interface MngGraduacao { id: string; nome: string }

/** Registro de auditoria das mudanças de situação do tipo. */
export interface MngTipoEvento {
  em: string            // ISO
  acao: 'ativado' | 'inativado' | 'arquivado' | 'restaurado'
  por: string
  motivo?: string
}

/** O que está ligado a um tipo — base das regras de inativação e exclusão. */
export interface MngTipoVinculos {
  ativos: number
  /** Cadastros enviados aguardando a análise da YNA (para análise + em análise). */
  emAnalise: number
  /** Reprovados e inativos — sem atuação, mas com cadastro e possível histórico. */
  outros: number
  /** Beneficiários em acompanhamento com os profissionais ativos. */
  beneficiarios: number
  /** Sessões já marcadas com profissionais do tipo. */
  sessoesAgendadas: number
  /** Sessões realizadas (histórico clínico, com guarda obrigatória). */
  sessoesRealizadas: number
}

/** Tipo de profissional — define a triagem e os campos do cadastro (§8.5). */

/** Janela de um dia da semana: `inicio` e `fim` são os horários de INÍCIO do
   primeiro e do último atendimento (fim 21:00 = atende até as 22h). */
export interface MngDiaAtendimento { ativo: boolean; inicio: string; fim: string }
/** Por dia da semana (chaves de PRO_DIAS_SEMANA). */
export type MngDiasAtendimento = Record<string, MngDiaAtendimento>
export interface MngTipoProfissional {
  id: string
  nome: string
  descricao: string
  area: MngTipoArea
  status: MngTipoStatus
  /** Profissões sem conselho de classe (ex.: doula) não exigem registro. */
  exigeConselho: boolean
  conselho: string      // ex.: CRP, CRN, CREFITO
  /** Exemplo do número de registro, mostrado ao profissional. */
  formatoRegistro?: string
  /** Duração padrão do atendimento, em minutos. */
  duracaoMin: number
  /** Mínimo de horas semanais que o profissional precisa disponibilizar
     para se habilitar (cada horário da grade de disponibilidade = 1 hora). */
  horasMinSemana: number
  /** Máximo de atendimentos agendados por dia. Não limita a grade: o
     profissional marca todos os horários livres e a trava é no agendamento. */
  horasMaxDia: number
  /** Dias e horários em que os profissionais deste tipo podem se cadastrar. */
  diasAtendimento: MngDiasAtendimento
  /** Ids das graduações que habilitam o profissional neste tipo (catálogo
     mngGraduacoes). O curso, a instituição, a conclusão e o diploma são
     obrigatórios para todos os tipos, na etapa Formação. */
  graduacoesAceitas: string[]
  /** Ids dos candidatos suspensos pela inativação do tipo, em qualquer etapa
     do processo; voltam à mesma etapa quando o tipo é reativado. */
  cadastrosSuspensos?: string[]
  /** Desde quando estão suspensos: na volta, os prazos andam esses dias. */
  suspensosEm?: string
  /** Auditoria de ativação, inativação, arquivamento e restauração. */
  historico?: MngTipoEvento[]
  /** Campos específicos deste tipo (os comuns ficam no cadastro do profissional). */
  campos: MngCampoCadastro[]
  /** Perguntas da triagem dos beneficiários. */
  triagem: MngTriagemPergunta[]
}

/** Ciclo do profissional — uma aprovação só: para análise → em análise →
   (requer ajuste → expirado, se o prazo de 15 dias passar) → entrevista
   (cadastro aprovado) → ativo. Sem demanda aberta, o cadastro aprovado fica
   em 'em-espera' até a YNA agendar a entrevista. Quem foi aprovado sem empresa fica em
   'aprovado' (aguardando a empresa) → validacao (a YNA confere a empresa e
   os dados bancários; pode voltar em validacao-ajuste) → ativo. */
/** 'expirado' e 'empresa-expirada' são derivados (prazo vencido), não gravados. */
export type MngProfStatus = 'ativo' | 'para-analise' | 'em-analise' | 'requer-ajuste' | 'expirado' | 'em-espera' | 'entrevista' | 'aprovado' | 'empresa-expirada' | 'validacao' | 'validacao-ajuste' | 'reprovado' | 'inativo'
/** Ação que depende do Manager no processo seletivo (derivada, na listagem). */
export type MngAcaoGrupo = 'analise' | 'ajustes' | 'entrevista' | 'empresa'
export interface MngAcaoPendente { grupo: MngAcaoGrupo; label: string; atrasada?: boolean }
export interface MngProfissional {
  id: string
  nome: string
  tipo: string          // id do tipo (ex.: 'psicologo')
  tipoLabel: string
  conselho: string      // ex.: CRP 06/123456
  uf: string            // estado do conselho (ex.: SP)
  email: string
  status: MngProfStatus
  initials: string
  palette: 'lavender' | 'pink' | 'yellow'
  fotoUrl?: string
  linhasTeoricas: string[]
  clientesRecorrentes: number
  sessoesRealizadas: number
  qualidadeGeral: number   // índice geral 0–100
  avaliacao: number        // 0–5
  /** Desde quando está na etapa atual (para o prazo de análise, em dias úteis). */
  etapaDesde?: string
  /** Quando ficou habilitado (conta ativa). */
  habilitadoEm?: string
  /** Na abertura da plataforma: quando confirmou a agenda e o perfil. */
  agendaConfirmadaEm?: string
  /** Aprovado sem empresa: até quando pode enviá-la (derivado da análise da empresa, na listagem). */
  prazoEmpresa?: string
  /** Em entrevista: situação e data (derivado da análise, na listagem). */
  entrevista?: Pick<MngEntrevista, 'status' | 'data' | 'hora' | 'entrevistadores'>
  /** O que o Manager precisa fazer agora; ausente quando depende do profissional ou de demanda. */
  acao?: MngAcaoPendente
  /** O tipo foi inativado: o processo fica parado, com os prazos pausados (derivado). */
  suspenso?: boolean
  /** Respostas do cadastro, por id do campo, para os filtros das listagens (na listagem). */
  respostas?: Record<string, string[]>
}

/** Convite enviado pelo Manager para o profissional criar o cadastro.
   pendente: ainda não criou a conta · em-cadastro: criou a conta e está
   preenchendo o cadastro (não enviou) · cadastrado: enviou o cadastro (vira
   profissional "Em habilitação") · cancelado. 'expirado' é derivado
   (pendente há mais de CONVITE_VALIDADE_DIAS). */
export type MngConviteStatus = 'pendente' | 'em-cadastro' | 'cadastrado' | 'expirado' | 'cancelado'
export interface MngConviteProfissional {
  id: string
  nome: string
  email: string
  tipo: string          // id do tipo (ex.: 'psicologo')
  tipoLabel: string
  status: MngConviteStatus
  /** Data (ISO) do último envio — o reenvio renova a validade. */
  enviadoEm: string
  expiraEm: string
  convidadoPor: string
  /** Em preenchimento: quando criou a conta, a etapa em que está (0 a 10,
     das 11 do cadastro) e o último acesso. */
  contaCriadaEm?: string
  /** WhatsApp informado na criação da conta. */
  telefone?: string
  etapaCadastro?: number
  ultimoAcessoEm?: string
  /** Em preenchimento: itens que marcou como "Enviar depois". */
  itensAdiados?: string[]
  /** Passou por todas as etapas: faltam só os itens adiados e o envio. */
  etapasCompletas?: boolean
  /** Lembretes do cadastro já enviados antes do último acesso (cada um sai uma vez só). */
  lembretesEnviados?: { n: number; em: string }[]
  /** Por que a régua parou (pediu para não receber ou o e-mail foi devolvido) e desde quando. */
  lembretesParada?: 'nao-receber' | 'devolvido'
  lembretesParadosEm?: string
  /** Preenchidos quando o profissional envia o cadastro. */
  cadastradoEm?: string
  profissionalId?: string
}

/* Análise do cadastro no Manager — verificação manual no MVP (roadmap: PRO-RM-01 a 07). */
/** Grupos verificados na análise. 'empresa' inclui os dados bancários da PJ. */
export type MngVerifItem = 'identidade' | 'habilitacao' | 'experiencia' | 'perfil-publico' | 'disponibilidade' | 'video' | 'empresa'
export type GrupoVerif = MngVerifItem
/** Fase da análise: o cadastro (com entrevista) ou, para quem foi aprovado
   sem empresa, a conferência da empresa enviada depois. */
export type FaseAnalise = 'habilitacao' | 'empresa'
export type MngVerifStatus = 'pendente' | 'verificado' | 'divergente'
export interface MngVerificacao { status: MngVerifStatus; obs?: string; por?: string; em?: string }
/** Entrevista obrigatória — agendada fora da plataforma no MVP; aqui só o registro. */
export interface MngEntrevista {
  status: 'a-agendar' | 'agendada' | 'realizada' | 'nao-compareceu'
  data?: string
  /** Horário combinado (HH:MM). */
  hora?: string
  /** Link da chamada de vídeo, enviado ao profissional por e-mail. */
  link?: string
  /** Usuários da YNA que conduzem a entrevista (ids). */
  entrevistadores?: string[]
  /** Quantas vezes o profissional faltou (limite: ENTREVISTA_MAX_FALTAS). */
  faltas?: number
  recomendacao?: 'favoravel' | 'desfavoravel'
  parecer?: string
  por?: string
}
/** aprovar-cadastro: fim da análise do cadastro, segue para a entrevista ·
   aprovar: depois da entrevista, habilita (ou aguarda a empresa). */
export interface MngDecisaoCadastro { tipo: 'aprovar-cadastro' | 'aprovar-espera' | 'chamar-entrevista' | 'aprovar' | 'ajuste' | 'reprovar' | 'reabrir' | 'prorrogar-empresa' | 'inativar' | 'reativar'; motivo?: string; por: string; em: string }
export interface MngAnaliseCadastro {
  /** Verificação por grupo (os grupos dependem da fase). */
  itens: Record<string, MngVerificacao>
  /** Fase da empresa: quando o profissional enviou os dados da empresa. */
  enviadaEm?: string
  entrevista: MngEntrevista
  decisoes: MngDecisaoCadastro[]
  /** Campos pendenciados para o profissional corrigir (todas as rodadas). */
  pendencias: PendenciaCadastro[]
  /** Rodadas de ajuste: cada "Devolver para ajuste" abre uma, com prazo. */
  rodadas: RodadaAjuste[]
  /** E-mails enviados (e lembretes agendados) ao profissional. */
  emails: EmailEnviado[]
  /** Fase da empresa: até quando o aprovado sem empresa pode enviá-la. */
  prazoEmpresa?: string
  /** Reprovado: o que o profissional escolheu fazer com os dados (LGPD).
     Sem escolha até `prazoEscolha`, os dados são excluídos. */
  baseTalentos?: { escolha?: 'manter' | 'excluir'; em?: string; prazoEscolha: string }
}

/* ── Idas e vindas do cadastro ──
   A YNA pendencia campos específicos; ao devolver para ajuste, as pendências
   em rascunho seguem numa rodada, com prazo. O profissional vê só esses
   campos, corrige e reenvia; a YNA aceita ou mantém (nova rodada). */
export type PendenciaSecao = GrupoVerif | 'atuacao'
/** rascunho: registrada, ainda não enviada · aberta: enviada, aguardando o
   profissional · respondida: corrigida, aguardando a conferência da YNA ·
   aceita: resolvida · mantida: a correção não resolveu (vira nova pendência). */
export type PendenciaStatus = 'rascunho' | 'aberta' | 'respondida' | 'aceita' | 'mantida'
export type PendenciaValor = string | string[] | Record<string, ProDiaDisponibilidade> | undefined
export interface PendenciaCadastro {
  id: string
  rodada: number
  secao: PendenciaSecao
  /** Onde o valor mora no cadastro: perfil:<campo> · conta:<chave> ·
     empresa:<chave> · formacao:<id> · disponibilidade. */
  alvo: string
  /** Definição do campo — usada para mostrar o valor e para a correção. */
  campo: MngCampoCadastro
  /** O que o profissional tinha informado quando a pendência foi registrada. */
  valorInformado: PendenciaValor
  /** O que a YNA pede (texto livre, o profissional lê). */
  pedido: string
  status: PendenciaStatus
  resposta?: { valor: PendenciaValor; comentario?: string; em: string }
  por: string
  em: string
}
export interface RodadaAjuste {
  numero: number
  enviadaEm: string
  /** Fim do prazo para o profissional responder (enviadaEm + 15 dias). */
  prazo: string
  /** Recado geral, opcional, que vai no e-mail e na tela de ajustes. */
  mensagem?: string
  por: string
  respondidaEm?: string
  /** Comentário geral do profissional ao reenviar. */
  comentario?: string
}
export type EmailProTemplate = 'ajuste-solicitado' | 'lembrete-ajuste' | 'ajustes-recebidos' | 'prazo-expirado' | 'cadastro-aprovado' | 'cadastro-em-espera' | 'aguardando-empresa' | 'empresa-validada' | 'cadastro-reprovado'
  | 'entrevistador-convite' | 'entrevistador-remarcada' | 'entrevistador-retirada' | 'entrevistador-desmarcada'
  | 'convite' | 'lembrete-convite' | 'lembrete-cadastro' | 'aviso-exclusao-cadastro'
  | 'cadastro-reaberto' | 'entrevista-reaberta' | 'entrevista-desmarcada' | 'processo-suspenso' | 'processo-retomado'
  | 'entrevista-agendada' | 'entrevista-falta' | 'lembrete-empresa' | 'prazo-empresa-expirado' | 'conta-inativada' | 'conta-reativada' | 'plataforma-aberta'
export interface EmailEnviado {
  id: string
  template: EmailProTemplate
  /** E-mails dos entrevistadores que receberam; sem `para`, foi ao profissional. */
  para?: string[]
  /** Data do envio (ou da programação, quando `agendado`). */
  em: string
  rodada?: number
  /** Lembrete programado para o futuro; cancelado se o profissional responder antes. */
  agendado?: boolean
  cancelado?: boolean
  /** Motivo (reprovação) — o resto do conteúdo vem da análise. */
  motivo?: string
  /** Entrevista agendada (data, hora e link) — a remarcação gera outro e-mail. */
  entrevista?: { data: string; hora: string; link: string; remarcada?: boolean }
  /** Prazo citado no e-mail (envio da empresa, escolha da base de talentos). */
  prazo?: string
}

export interface MngProfissionalDetalhe extends MngProfissional {
  /** Análise em exibição: a do cadastro ou, com fase 'empresa', a da empresa enviada depois. */
  analise: MngAnaliseCadastro
  /** Conferência da empresa de quem foi aprovado sem CNPJ (o cadastro fica como histórico). */
  analiseEmpresa: MngAnaliseCadastro
  /** Fase da análise em exibição (padrão: habilitação). */
  fase?: FaseAnalise
  crpUf: string
  bio: string
  formacao: string[]
  cnpj: string
  banco: string
  /** Dados completos enviados no cadastro (usados na análise/aprovação),
     nos mesmos 5 steps do fluxo do profissional. */
  cadastro: ProCadastro
  qualidade: { criterio: string; score: number }[]
}

/* Disponibilidade do profissional (fase 2) — informada no cadastro e
   ajustada depois na Agenda. */
export type ProDiaDisponibilidade = { active: boolean; times: string[] }
export interface ProBloqueio { id: string; inicio: string; fim?: string; motivo: string }
export interface ProDisponibilidade {
  atendimento: Record<string, ProDiaDisponibilidade>
  plantao: Record<string, ProDiaDisponibilidade>
  bloqueios: ProBloqueio[]
}


/* Área logada do profissional (fase 2: Perfil, Agenda, Configurações). */

/** Objetivo terapêutico — item vivo, revisado/atualizado ao longo do tratamento. */
export interface ObjetivoTerapeutico {
  id: string
  texto: string
  status: 'em-andamento' | 'alcancado'
}

/** Plano terapêutico / acompanhamento do beneficiário (nível do paciente, distinto
   da evolução por sessão). Avaliação de demanda + objetivos do trabalho (CFP 001/2009). */
export interface PlanoTerapeutico {
  demanda: string
  objetivos: ObjetivoTerapeutico[]
  /** Hipótese diagnóstica atual (códigos CID-10). */
  hipoteseDiagnostica: string[]
  abordagem: string
  riscoAtual: 'sem-risco' | 'ideacao-suicida' | 'autolesao' | 'risco-terceiros'
  atualizadoEm: string
}

/** Detalhe do beneficiário visível ao profissional (sigilo: apelido, sem nome real). */
export interface ProBeneficiarioDetail {
  id: string
  apelido: string
  initials: string
  palette: 'lavender' | 'pink' | 'yellow'
  desde: string
  totalSessoes: number
  /** Próxima sessão (data ISO + hora) no fuso base; convertida ao exibir. */
  proximaSessao?: { date: string; time: string }
  /** Sessão recorrente (dia da semana 0=Dom + hora) no fuso base; convertida ao exibir. */
  sessaoRecorrente?: { weekday: number; time: string }
  triagem: TriagemResposta[]
  prontuarios: ProntuarioEntry[]
  historicoSessoes: ProSessaoResumo[]
  plano?: PlanoTerapeutico
}

export interface ProPJ {
  cnpj: string
  razaoSocial: string
  banco: string
  agencia: string
  conta: string
  /** Número da operação (quando aplicável, ex.: Caixa). */
  operacao?: string
  pixChave?: string
  documentos: ProPJDocumento[]
}

export interface ProProfile {
  id: string
  name: string
  initials: string
  palette: 'lavender' | 'pink' | 'yellow'
  crp: string
  crpUf: string
  email: string
  phone?: string
  linhasTeoricas: string[]
  /** Áreas de saber: itens e subitens ("Item › Subitem"), como no cadastro. */
  areasAtuacao: string[]
  bio: string
  comoTrabalha: string
  formation: string[]
  certificados: ProCertificado[]
  fotoUrl?: string
  videoUrl?: string
  yearsExp: number
  sessionDuration: number
  /** Fuso horário do profissional (offset GMT), ex.: "America/Sao_Paulo". */
  fusoHorario: string
  pj?: ProPJ
  cadastroStatus: ProCadastroStatus
  integracaoConcluida: boolean
}

export interface ProfileStrength {
  percent: number
  items: ProfileStrengthItem[]
}

/** Prontuário pós-sessão (obrigatório — RF-PR-07).
   `conteudo` é a evolução clínica (texto). Os demais campos são estruturados e
   opcionais (preenchidos no novo registro estruturado da sala de sessão). */
export interface ProntuarioEntry {
  id: string
  sessionId: string
  beneficiarioApelido: string
  date: string
  conteudo: string
  finalizado: boolean
  comparecimento?: 'compareceu' | 'faltou' | 'cancelou' | 'remarcada'
  temas?: string[]
  risco?: 'sem-risco' | 'ideacao-suicida' | 'autolesao' | 'risco-terceiros'
  cids?: string[]
  humor?: string[]
  tecnicas?: string[]
  encaminhamentos?: string[]
  tarefas?: string
}

/** Sessão na perspectiva do profissional. */
export interface ProSession {
  id: string
  beneficiarioId: string
  beneficiarioApelido: string
  beneficiarioInitials: string
  beneficiarioPalette: 'lavender' | 'pink' | 'yellow'
  weekday: string
  date: string
  time: string
  status: 'scheduled' | 'confirmed' | 'completed' | 'cancelled'
  roomLink: string
  prontuarioPendente?: boolean
  durationMin?: number
  /** Segundos desde que o beneficiário abriu a sala (definido = já entrou e aguarda). */
  salaAbertaSeg?: number
}

export interface TriagemResposta {
  pergunta: string
  resposta: string
}

/** Sessão passada (resumo) no histórico do beneficiário. */
export interface ProSessaoResumo {
  id: string
  data: string   // ex.: "15/06/2026"
  hora: string   // ex.: "09:00"
  status: 'realizada' | 'cancelada' | 'falta'
}

/** Documento da PJ (contrato social, certidões negativas etc.). */
export interface ProPJDocumento {
  id: string
  tipo: string
  /** Nome do arquivo enviado (ausente enquanto pendente). */
  nome?: string
  status: 'pendente' | 'enviado'
}

export interface ProCertificado {
  id: string
  titulo: string
  instituicao: string
  ano: string
  arquivo: string
  validado: boolean
}

export type ProCadastroStatus = 'rascunho' | 'em-revisao' | 'aprovado' | 'requer-ajuste'

/** Item que compõe o indicador "Perfil pronto para match". */
export interface ProfileStrengthItem {
  key: string
  label: string
  peso: number
  done: boolean
  href: string
}
