import type { ArtigoBloco } from './conteudoApoioMock'

/* Biblioteca de apoio da landing pós-avaliação (`/conhecer-yna`): artigos
   da equipe de psicologia da YNA (materiais 01 a 08 de "NR1 Artigos
   Psicologia Site"), organizados por editoria. Só artigos nesta fase, sem
   vídeo e sem imagem (uma foto "de marca", serena, contradiria temas como
   sobrecarga e burnout; o card é só texto).

   Gerado a partir dos .docx (estrutura em blocos: parágrafo, subtítulo,
   lista, "Para pensar", fechamento em destaque e referências) e revisado
   à mão — edite o texto aqui. O título é a chamada de cada tema em
   "0 Trilhas e temáticas"; a síntese foi escrita a partir do próprio
   artigo. */

/** Editorias da biblioteca (documento "Landing BCP YNA Care"). Viram as
   tags de filtro da landing; editoria sem artigo não aparece. Cada uma tem
   ícone próprio (Phosphor); a cor fica na tela (`COR_EDITORIA`). */
export type EditoriaId = 'foco' | 'cotidiano' | 'trabalho' | 'ciencia' | 'conexoes'

export const EDITORIAS: { id: EditoriaId; label: string; icone: string }[] = [
  { id: 'foco', label: 'Saúde mental em foco', icone: 'ph:flower-lotus-bold' },
  { id: 'cotidiano', label: 'Bem-estar no cotidiano', icone: 'ph:sun-horizon-bold' },
  { id: 'trabalho', label: 'Saúde mental no trabalho', icone: 'ph:briefcase-bold' },
  { id: 'ciencia', label: 'Ciência que orienta o cuidado', icone: 'ph:flask-bold' },
  { id: 'conexoes', label: 'Conexões YNA', icone: 'ph:hand-heart-bold' },
]

export interface ArtigoBiblioteca {
  id: string
  /** Chamada do tema (a pergunta que a pessoa se faz). */
  titulo: string
  /** Tema do material (ex.: "Estresse e sobrecarga"). */
  tema: string
  editoria: EditoriaId
  /** Linha de abertura do material (aparece sob o título, no artigo). */
  resumo: string
  /** Síntese do artigo em uma frase — o texto do card na listagem. */
  sintese: string
  tempoLeituraMin: number
  corpo: ArtigoBloco[]
}

export const ARTIGOS_BIBLIOTECA: ArtigoBiblioteca[] = [
  {
    id: "art-01",
    titulo: "Estou cansado o tempo todo. É estresse ou esgotamento?",
    tema: "Estresse e sobrecarga",
    editoria: "trabalho",
    resumo: "Quando parece que nunca é suficiente e a cabeça não consegue parar!",
    sintese: "Como diferenciar o estresse do dia a dia da sobrecarga, atitudes que ajudam a lidar com ela e por que nem tudo depende só de você.",
    tempoLeituraMin: 3,
    corpo: [
      {
        tipo: "paragrafo",
        texto: "Você termina uma tarefa e já existem outras três esperando. O expediente acaba, mas sua cabeça continua trabalhando. Mesmo nos momentos de descanso, você pensa nas pendências, nos prazos e em tudo que ainda precisa resolver.",
      },
      {
        tipo: "paragrafo",
        texto: "Se isso parece familiar, talvez você esteja vivendo uma situação de sobrecarga.",
      },
      {
        tipo: "paragrafo",
        texto: "O estresse faz parte da vida e pode nos ajudar a enfrentar desafios. Entretanto, quando as exigências são constantes e os recursos para lidar com elas parecem insuficientes, o estresse pode se tornar prejudicial à saúde e ao bem-estar.",
      },
      {
        tipo: "paragrafo",
        texto: "E não se trata apenas de ter muito trabalho. A sobrecarga também pode envolver falta de tempo, responsabilidades excessivas, pouca autonomia, dificuldades nas relações profissionais e ausência de apoio.",
      },
      {
        tipo: "paragrafo",
        texto: "Pesquisas brasileiras, como as de Carlotto e colaboradores (2018) e Silva e colaboradores (2024), mostram a importância de considerar tanto as demandas profissionais quanto os recursos disponíveis e o apoio social no ambiente de trabalho.",
      },
      {
        tipo: "subtitulo",
        texto: "Como podemos lidar melhor com a sobrecarga?",
      },
      {
        tipo: "paragrafo",
        texto: "Algumas atitudes podem ajudar:",
      },
      {
        tipo: "lista",
        itens: [
          "Reconheça seus limites: nem tudo precisa ser resolvido imediatamente.",
          "Organize prioridades: diferencie o que é urgente, importante e o que pode esperar.",
          "Estabeleça limites: procure preservar momentos de descanso e desconexão do trabalho.",
          "Compartilhe dificuldades: pedir ajuda também é uma estratégia de enfrentamento.",
          "Faça pausas: pequenos intervalos ajudam na recuperação física e mental.",
        ],
      },
      {
        tipo: "paragrafo",
        texto: "Estudos sobre estratégias de enfrentamento, como o de Pinheiro, Tróccoli e Tamayo (2003), e intervenções psicoeducativas, como o de Murta e Tróccoli (2009), destacam a importância de desenvolver recursos para lidar com situações estressantes.",
      },
      {
        tipo: "subtitulo",
        texto: "Mas atenção: nem tudo depende de você!",
      },
      {
        tipo: "paragrafo",
        texto: "Aprender a administrar o estresse é importante, mas não significa que precisamos nos adaptar a qualquer condição de trabalho.",
      },
      {
        tipo: "paragrafo",
        texto: "Excesso de demandas, equipes insuficientes, falta de clareza nas responsabilidades e dificuldades de organização também precisam ser reconhecidos e enfrentados coletivamente.",
      },
      {
        tipo: "paragrafo",
        texto: "Cuidar da saúde mental no trabalho não é aprender a suportar cada vez mais pressão. É também construir condições para que trabalhar não signifique viver constantemente no limite.",
      },
      {
        tipo: "subtitulo",
        texto: "Para pensar",
      },
      {
        tipo: "lista",
        itens: [
          "O que mais tem contribuído para minha sobrecarga atualmente?",
          "O que posso mudar na minha rotina e o que precisa ser conversado ou transformado no ambiente de trabalho?",
        ],
      },
      {
        tipo: "citacao",
        texto: "Reconhecer seus limites é uma forma de cuidado, não de fraqueza.",
      },
      {
        tipo: "referencias",
        titulo: "Referências científicas",
        itens: [
          {
            texto: "Carlotto et al. (2018). Estressores ocupacionais e estratégias de enfrentamento. Revista Subjetividades.",
            url: "https://pepsic.bvsalud.org/scielo.php?script=sci_arttext&pid=S2359-07692018000100009",
          },
          {
            texto: "Murta & Tróccoli (2009). Intervenções psicoeducativas para manejo de estresse ocupacional. Revista Brasileira de Terapia Comportamental e Cognitiva.",
            url: "https://pepsic.bvsalud.org/scielo.php?script=sci_arttext&pid=S1517-55452009000100004",
          },
          {
            texto: "Pinheiro, Tróccoli & Tamayo (2003). Mensuração de coping no ambiente ocupacional. Psicologia: Teoria e Pesquisa.",
            url: "https://www.scielo.br/j/ptp/a/5mGkZDVWvCZWCY9mgY8tcrF/?lang=pt",
          },
          {
            texto: "Silva et al. (2024). Carga mental de trabalho e o apoio social em trabalhadores da Atenção Primária à Saúde. Texto & Contexto – Enfermagem.",
            url: "https://www.scielo.br/j/tce/a/jDzTP86TLLKtFTFvbqnBgCx/?format=pdf&lang=pt&ilang=pt_BR",
          },
        ],
      },
    ],
  },
  {
    id: "art-02",
    titulo: "Minha cabeça não desliga: como lidar com a ansiedade?",
    tema: "Ansiedade no trabalho",
    editoria: "foco",
    resumo: "Você recebe uma mensagem do gestor e imediatamente pensa que fez algo errado.",
    sintese: "Por que o trabalho pode despertar ansiedade, como interromper o ciclo de preocupação e quando o ambiente também precisa mudar.",
    tempoLeituraMin: 4,
    corpo: [
      {
        tipo: "paragrafo",
        texto: "Você recebe uma mensagem do gestor e imediatamente pensa que fez algo errado. Uma tarefa precisa ser entregue e você já imagina tudo o que pode dar errado. Mesmo quando não há uma urgência real, sente que precisa resolver tudo imediatamente.",
      },
      {
        tipo: "paragrafo",
        texto: "Se essas situações parecem familiares, talvez a ansiedade esteja ocupando um espaço importante na sua rotina profissional.",
      },
      {
        tipo: "paragrafo",
        texto: "A ansiedade é uma reação natural diante de situações que envolvem desafios, incertezas ou possíveis ameaças. Ela pode nos ajudar a antecipar problemas e nos preparar para agir. Entretanto, quando a preocupação se torna excessiva, persistente e difícil de controlar, pode gerar sofrimento e interferir na concentração, no sono, nas relações e no desempenho profissional.",
      },
      {
        tipo: "paragrafo",
        texto: "O problema não é se preocupar. É sentir que precisamos estar preparados para tudo, o tempo todo.",
      },
      {
        tipo: "subtitulo",
        texto: "Por que o trabalho pode despertar ansiedade?",
      },
      {
        tipo: "paragrafo",
        texto: "Prazos apertados, medo de errar, cobranças constantes, insegurança profissional, excesso de responsabilidades e falta de clareza sobre o que se espera de nós podem alimentar pensamentos ansiosos.",
      },
      {
        tipo: "paragrafo",
        texto: "Às vezes, a situação nem aconteceu, mas nossa mente já está antecipando suas consequências:",
      },
      {
        tipo: "lista",
        itens: [
          "“E se eu não conseguir entregar?”",
          "“Será que meu trabalho está bom o suficiente?”",
          "“E se meu gestor não gostar?”",
          "“Não posso cometer nenhum erro.”",
        ],
      },
      {
        tipo: "paragrafo",
        texto: "Esse processo de antecipar situações negativas pode manter o organismo em estado de alerta, mesmo quando não existe uma ameaça imediata.",
      },
      {
        tipo: "paragrafo",
        texto: "Uma pesquisa brasileira de Hirschle e colaboradores (2019), com 480 profissionais, investigou a relação entre estresse, regulação emocional e bem-estar no trabalho. Os resultados apontaram a importância das estratégias de regulação emocional para o bem-estar dos trabalhadores.",
      },
      {
        tipo: "subtitulo",
        texto: "Como podemos lidar melhor com a ansiedade?",
      },
      {
        tipo: "paragrafo",
        texto: "Algumas atitudes podem ajudar a interromper o ciclo de preocupação:",
      },
      {
        tipo: "lista",
        itens: [
          "Identifique seus pensamentos: perceba quando está antecipando problemas que ainda não aconteceram.",
          "Questione suas previsões: aquilo que você está imaginando é um fato ou uma possibilidade?",
          "Concentre-se no presente: procure identificar qual é o próximo passo possível, em vez de tentar resolver tudo de uma vez.",
          "Respeite seus limites: nem todas as demandas são urgentes e nem tudo precisa ser perfeito.",
          "Faça pequenas pausas: respire, desacelere e permita que seu corpo saia do estado constante de alerta.",
          "Converse sobre suas dificuldades: compartilhar preocupações e buscar apoio pode ajudar a encontrar outras perspectivas.",
        ],
      },
      {
        tipo: "paragrafo",
        texto: "Estudos brasileiros sobre regulação emocional e enfrentamento da ansiedade, como os de Hirschle e colaboradores (2019) e Calixto e colaboradores (2023), destacam a importância do reconhecimento das emoções, do apoio social e do desenvolvimento de estratégias para lidar com situações difíceis.",
      },
      {
        tipo: "subtitulo",
        texto: "Mas atenção: nem toda ansiedade é individual!",
      },
      {
        tipo: "paragrafo",
        texto: "É importante reconhecer que ambientes com cobranças excessivas, metas incompatíveis com os recursos disponíveis, comunicação inadequada e insegurança constante podem contribuir para o sofrimento psicológico.",
      },
      {
        tipo: "paragrafo",
        texto: "Por isso, não basta ensinar o trabalhador a controlar seus pensamentos ou respirar melhor. As condições e a organização do trabalho também precisam ser consideradas.",
      },
      {
        tipo: "paragrafo",
        texto: "Cuidar da ansiedade não significa aprender a conviver com a pressão permanente. Significa desenvolver recursos para lidar com as emoções e reconhece-las quando o ambiente precisa mudar.",
      },
      {
        tipo: "subtitulo",
        texto: "Para pensar",
      },
      {
        tipo: "paragrafo",
        texto: "Antes de continuar, reserve alguns minutos para refletir:",
      },
      {
        tipo: "lista",
        itens: [
          "Em quais situações profissionais percebo que minha ansiedade aumenta?",
          "Tenho conseguido diferenciar problemas reais de preocupações antecipadas?",
          "O que posso fazer para lidar melhor com as cobranças e expectativas que vivencio?",
          "Meu ambiente de trabalho oferece condições para que eu realize minhas atividades com segurança e tranquilidade?",
        ],
      },
      {
        tipo: "citacao",
        texto: "Você não precisa antecipar todos os problemas, prever todos os resultados ou acertar sempre. Aprender a lidar com a incerteza também faz parte do cuidado com a saúde emocional.",
      },
      {
        tipo: "referencias",
        titulo: "Referências científicas",
        itens: [
          {
            texto: "Hirschle, A. L. T., Gondim, S. M. G., Alberton, G. D., & Ferreira, A. S. M. (2019). Estresse e bem-estar no trabalho: o papel moderador da regulação emocional. Revista Psicologia: Organizações e Trabalho, 19(1), 532–540.",
            url: "https://pepsic.bvsalud.org/scielo.php?script=sci_arttext&pid=S1984-66572019000100004",
          },
          {
            texto: "Calixto, A. M., Mendes, V. C., Matias, J. P., Magalhães, A. M. M., Dal Pai, D., & Camatta, M. W. (2023). Estratégias para o enfrentamento da ansiedade entre os trabalhadores de enfermagem na pandemia: revisão de escopo. Revista Brasileira de Psicoterapia, 25(3), 115–133.",
            url: "https://lume.ufrgs.br/handle/10183/284178",
          },
          {
            texto: "Ribeiro, H. K. P., Santos, J. D. M., Silva, M. G., Medeiro, F. D. A., & Fernandes, M. A. (2019). Transtornos de ansiedade como causa de afastamentos laborais. Revista Brasileira de Saúde Ocupacional, 44.",
            url: "https://www.scielo.br/j/rbso/a/WfpQJQM7TSqLb7PWxW9Frwg/?lang=pt",
          },
          {
            texto: "Pinhatti, E. D. G., Nascimento, A. S. M., Machado, R. C. B. R., Pimenta, R. A., Jaques, A. E., & Haddad, M. C. F. L. (2024). Recomendações de diretrizes para promoção da saúde mental no local de trabalho: umbrella review. Revista Brasileira de Enfermagem, 77(6).",
            url: "https://www.scielo.br/j/reben/a/9bkNBSstLmbWcBP4JFHPrtC/?lang=pt&format=pdf",
          },
        ],
      },
    ],
  },
  {
    id: "art-03",
    titulo: "Quando trabalhar demais começa a adoecer",
    tema: "Esgotamento e burnout",
    editoria: "foco",
    resumo: "Quando o cansaço não passa nem depois de descansar.",
    sintese: "Os sinais do burnout segundo a OMS, o que fazer para prevenir o esgotamento e o papel da organização nesse cuidado.",
    tempoLeituraMin: 4,
    corpo: [
      {
        tipo: "paragrafo",
        texto: "Você acorda cansado, começa o dia sem muita disposição e sente que está fazendo um esforço enorme para cumprir tarefas que antes realizava com mais facilidade. A motivação diminui, a irritação aumenta e, às vezes, surge aquela sensação de que você simplesmente não aguenta mais.",
      },
      {
        tipo: "paragrafo",
        texto: "Se essa situação parece familiar, vale prestar atenção.",
      },
      {
        tipo: "paragrafo",
        texto: "O cansaço faz parte da vida e pode ser consequência de períodos mais exigentes. Entretanto, quando o desgaste se torna persistente, acompanhado de desmotivação, distanciamento do trabalho e sensação de esgotamento, é importante olhar com mais cuidado para o que está acontecendo.",
      },
      {
        tipo: "paragrafo",
        texto: "Burnout não é simplesmente estar cansado. É um processo de esgotamento relacionado ao estresse crônico no trabalho que não foi administrado com sucesso.",
      },
      {
        tipo: "subtitulo",
        texto: "Como reconhecer os sinais de esgotamento?",
      },
      {
        tipo: "paragrafo",
        texto: "A Organização Mundial da Saúde caracteriza o burnout por três dimensões principais:",
      },
      {
        tipo: "lista",
        itens: [
          "Exaustão: sensação de esgotamento físico e emocional, falta de energia e dificuldade para recuperar as forças.",
          "Distanciamento do trabalho: sentimentos de negativismo, irritação, indiferença ou afastamento em relação às atividades profissionais.",
          "Redução da eficácia profissional: sensação de incompetência, perda de realização e dificuldade de perceber valor no próprio trabalho.",
        ],
      },
      {
        tipo: "paragrafo",
        texto: "Essas dimensões ajudam a compreender por que o burnout pode afetar não apenas a disposição para trabalhar, mas também a autoestima, os relacionamentos e a qualidade de vida.",
      },
      {
        tipo: "paragrafo",
        texto: "Pesquisas brasileiras, como a revisão de Perniciotti e colaboradores (2020), apontam a relação entre estresse ocupacional crônico, condições de trabalho e esgotamento profissional.",
      },
      {
        tipo: "subtitulo",
        texto: "O que podemos fazer para prevenir o esgotamento?",
      },
      {
        tipo: "paragrafo",
        texto: "O primeiro passo é reconhecer que precisamos de recuperação. Algumas atitudes podem contribuir:",
      },
      {
        tipo: "lista",
        itens: [
          "Respeite seus limites: não transforme a disponibilidade permanente em obrigação.",
          "Reconheça os sinais de cansaço: observe alterações no sono, irritabilidade, desmotivação e dificuldade de concentração.",
          "Preserve momentos de recuperação: descanso, lazer e atividades prazerosas também precisam fazer parte da rotina.",
          "Compartilhe suas dificuldades: converse com pessoas de confiança e procure apoio quando necessário.",
          "Reavalie suas prioridades: nem todas as demandas precisam ser assumidas individualmente.",
          "Busque ajuda profissional: quando o sofrimento persiste ou compromete sua vida, é importante procurar acompanhamento.",
        ],
      },
      {
        tipo: "paragrafo",
        texto: "Uma revisão de Balbinot e Bordignon (2022), sobre estratégias de manejo do estresse e burnout entre profissionais de saúde no Brasil, identificou diferentes possibilidades de intervenção, incluindo programas de redução do estresse e ações educativas.",
      },
      {
        tipo: "subtitulo",
        texto: "Mas atenção: prevenir o burnout também é responsabilidade da organização!",
      },
      {
        tipo: "paragrafo",
        texto: "Não podemos falar de esgotamento sem considerar as condições em que o trabalho acontece.",
      },
      {
        tipo: "paragrafo",
        texto: "Sobrecarga constante, jornadas excessivas, falta de autonomia, relações conflituosas, ausência de reconhecimento e recursos insuficientes podem contribuir para o adoecimento.",
      },
      {
        tipo: "paragrafo",
        texto: "Uma revisão de Pinhatti e colaboradores (2024) destaca a importância de ações de prevenção, promoção da saúde mental, reconhecimento precoce das dificuldades e apoio aos trabalhadores.",
      },
      {
        tipo: "paragrafo",
        texto: "Prevenir o burnout não significa ensinar as pessoas a suportarem mais pressão. Significa construir ambientes de trabalho nos quais seja possível trabalhar, descansar, reconhecer limites e encontrar sentido no que se faz.",
      },
      {
        tipo: "subtitulo",
        texto: "Para pensar",
      },
      {
        tipo: "paragrafo",
        texto: "Antes de continuar, reserve alguns minutos para refletir:",
      },
      {
        tipo: "lista",
        itens: [
          "Tenho me sentido constantemente cansado, mesmo depois de descansar?",
          "Percebo mudanças na minha motivação ou na maneira como me relaciono com meu trabalho?",
          "Tenho respeitado meus limites ou estou tentando dar conta de tudo?",
          "O que precisa mudar na minha rotina ou no meu ambiente profissional para que eu tenha mais saúde e qualidade de vida?",
        ],
      },
      {
        tipo: "citacao",
        texto: "Lembre-se: você não precisa esperar chegar ao esgotamento para cuidar de si. Reconhecer os sinais e buscar ajuda são atitudes de cuidado, não de fraqueza.",
      },
      {
        tipo: "referencias",
        titulo: "Referências científicas",
        itens: [
          {
            texto: "Perniciotti, P., Serrano Júnior, C. V., Guarita, R. V., Morales, R. J., & Romano, B. W. (2020). Síndrome de Burnout nos profissionais de saúde: atualização sobre definições, fatores de risco e estratégias de prevenção. Revista da SBPH, 23(1).",
            url: "https://pepsic.bvsalud.org/scielo.php?script=sci_arttext&pid=S1516-08582020000100005",
          },
          {
            texto: "Thamm Jarruche L, Mucci S. (2021). Síndrome de Burnout em profissionais da saúde: revisão integrativa. Rev. Bioética, 29(1).",
            url: "https://revistabioetica.cfm.org.br/revista_bioetica/article/view/2368",
          },
          {
            texto: "Balbinot, M. A., & Bordignon, M. (2022). Estratégias para o manejo de estresse e burnout entre profissionais de atenção à saúde no Brasil. Revista Brasileira de Medicina do Trabalho, 20(3).",
            url: "https://revistabioetica.cfm.org.br/revista_bioetica/article/view/2368/2568",
          },
          {
            texto: "Pinhatti, E. D. G., Nascimento, A. S. M., Machado, R. C. B. R., Pimenta, R. A., Jaques, A. E., & Haddad, M. C. F. L. (2024). Recomendações de diretrizes para promoção da saúde mental no local de trabalho: umbrella review. Revista Brasileira de Enfermagem, 77(6).",
            url: "https://www.scielo.br/j/reben/a/9bkNBSstLmbWcBP4JFHPrtC/?lang=pt&format=pdf",
          },
          {
            texto: "Referência complementar importante: a definição de burnout adotada no texto segue a classificação da OMS na CID-11. A organização o caracteriza como fenômeno ocupacional associado ao estresse crônico no trabalho.",
          },
        ],
      },
    ],
  },
  {
    id: "art-04",
    titulo: "Como estabelecer limites entre trabalho e vida pessoal?",
    tema: "Equilíbrio entre vida pessoal e trabalho",
    editoria: "cotidiano",
    resumo: "Quando o expediente termina, mas o trabalho não sai da cabeça.",
    sintese: "Por que é tão difícil se desligar do trabalho e atitudes para construir limites mais saudáveis entre a vida profissional e a pessoal.",
    tempoLeituraMin: 4,
    corpo: [
      {
        tipo: "paragrafo",
        texto: "Você chega em casa, mas continua pensando nas tarefas que ficaram pendentes. Durante o jantar, confere mensagens profissionais. No fim de semana, lembra dos compromissos da segunda-feira. Quando finalmente consegue descansar, sente que deveria estar fazendo alguma coisa.",
      },
      {
        tipo: "paragrafo",
        texto: "Se essa situação parece familiar, talvez esteja na hora de olhar para a maneira como o trabalho está ocupando espaço na sua vida.",
      },
      {
        tipo: "paragrafo",
        texto: "O trabalho é uma parte importante da nossa identidade, pode trazer realização, reconhecimento e satisfação. Mas ele não deveria ocupar todos os espaços da nossa existência.",
      },
      {
        tipo: "paragrafo",
        texto: "Quando as demandas profissionais interferem constantemente nos momentos de descanso, lazer, convivência familiar e cuidados pessoais, pode surgir o chamado conflito entre trabalho e vida pessoal.",
      },
      {
        tipo: "paragrafo",
        texto: "Ter equilíbrio não significa dividir o tempo igualmente entre trabalho e vida pessoal. Significa conseguir viver essas diferentes dimensões sem que uma esteja permanentemente prejudicando a outra.",
      },
      {
        tipo: "subtitulo",
        texto: "Por que é tão difícil se desligar?",
      },
      {
        tipo: "paragrafo",
        texto: "A tecnologia facilitou a comunicação, mas também tornou mais tênues os limites entre os horários de trabalho e os momentos pessoais. Mensagens, e-mails e solicitações podem chegar a qualquer hora, criando a sensação de que precisamos estar sempre disponíveis.",
      },
      {
        tipo: "paragrafo",
        texto: "Além disso, algumas pessoas sentem culpa quando não estão produzindo, têm dificuldade de dizer não ou acreditam que precisam estar permanentemente disponíveis para demonstrar comprometimento.",
      },
      {
        tipo: "paragrafo",
        texto: "Uma revisão sistemática de Agolli e Holtz (2023), que analisou 159 estudos empíricos, identificou que a desconexão psicológica do trabalho é uma experiência fundamental para a recuperação dos trabalhadores. Conseguir se desligar mentalmente das atividades profissionais durante o tempo livre está relacionado à saúde, ao bem-estar e ao desempenho profissional. A dificuldade de se desconectar pode comprometer essa recuperação.",
      },
      {
        tipo: "paragrafo",
        texto: "Outro estudo brasileiro, realizado por D’Oliveira e colaboradores (2025), utilizando dados de mais de 8 mil trabalhadores do Estudo Longitudinal de Saúde do Adulto (ELSA-Brasil), identificou associações entre conflitos trabalho-família, falta de tempo para autocuidado e lazer e piores trajetórias de autoavaliação da saúde.",
      },
      {
        tipo: "paragrafo",
        texto: "Esses resultados reforçam que o equilíbrio entre as diferentes dimensões da vida não é apenas uma questão de organização do tempo, mas também de saúde e qualidade de vida.",
      },
      {
        tipo: "subtitulo",
        texto: "Como construir limites mais saudáveis?",
      },
      {
        tipo: "paragrafo",
        texto: "Algumas atitudes podem ajudar:",
      },
      {
        tipo: "lista",
        itens: [
          "Estabeleça limites possíveis: procure respeitar seus horários e evite manter-se permanentemente disponível.",
          "Crie momentos de desconexão: reserve períodos sem mensagens, e-mails ou demandas profissionais.",
          "Organize suas prioridades: reconheça que sua vida pessoal também tem compromissos importantes.",
          "Aprenda a dizer não: nem toda solicitação precisa ser assumida imediatamente.",
          "Reduza a culpa pelo descanso: descansar não é perder tempo, é cuidar da própria saúde.",
          "Cultive outros espaços de realização: amizades, família, lazer, atividade física e interesses pessoais também fazem parte de quem você é.",
        ],
      },
      {
        tipo: "paragrafo",
        texto: "As pesquisas contemporâneas sobre desconexão psicológica, como a de Agolli e Holtz (2023), reforçam que o descanso não depende apenas de interromper as atividades profissionais, mas também de conseguir afastar mentalmente as preocupações relacionadas ao trabalho.",
      },
      {
        tipo: "paragrafo",
        texto: "Equilíbrio não é uma responsabilidade exclusivamente individual. É também resultado de uma cultura de trabalho que respeita horários, limites e necessidades humanas.",
      },
      {
        tipo: "subtitulo",
        texto: "Para pensar",
      },
      {
        tipo: "paragrafo",
        texto: "Antes de continuar, reserve alguns minutos para refletir:",
      },
      {
        tipo: "lista",
        itens: [
          "Tenho conseguido estar verdadeiramente presente nos momentos em que não estou trabalhando?",
          "Sinto culpa quando descanso ou priorizo algum compromisso pessoal?",
          "Quais limites preciso estabelecer para proteger minha vida fora do trabalho?",
          "Meu ambiente profissional respeita os horários e os momentos de descanso?",
        ],
      },
      {
        tipo: "citacao",
        texto: "Lembre-se: sua identidade não se resume à sua profissão. Você também é feito de relações, experiências, interesses, afetos e sonhos. Sua vida não precisa começar apenas quando o expediente termina.",
      },
      {
        tipo: "referencias",
        titulo: "Referências científicas",
        itens: [
          {
            texto: "Agolli, A., & Holtz, B. C. (2023). Facilitating detachment from work: A systematic review, evidence-based recommendations, and guide for future research. Journal of Occupational Health Psychology, 28(3), 129–159.",
            url: "https://pubmed.ncbi.nlm.nih.gov/37141024/",
          },
          {
            texto: "D’Oliveira, C. A. F. B., Paula, D., Silva-Costa, A., Toivanen, S., Giatti, L., Aguiar, O. B., Fonseca, M. J. M., & Griep, R. H. (2025). O conflito trabalho-família e padrões de trajetórias de autoavaliação de saúde entre trabalhadores do ELSABrasil: o papel modificador de efeito da escolaridade. Revista Brasileira de Medicina do Trabalho, 22(4), e20241270.",
            url: "https://rbmt.org.br/Content/pdf/v22n4a1270.pdf",
          },
          {
            texto: "World Health Organization (WHO). (2022) Guidelines on mental health at work. Geneva: World Health Organization.",
            url: "https://www.who.int/publications/i/item/9789240053052",
          },
          {
            texto: "BRASIL. Ministério do Trabalho e Emprego. Secretaria de Inspeção do Trabalho. Manual de interpretação e aplicação do capítulo 1.5 da NR-1: Gerenciamento de Riscos Ocupacionais (GRO). Brasília: MTE, 2026.",
            url: "https://www.gov.br/trabalho-e-emprego/pt-br/assuntos/inspecao-do-trabalho/manuais-e-publicacoes/2026/manual_gro_pgr_da_nr_1.pdf",
          },
        ],
      },
    ],
  },
  {
    id: "art-05",
    titulo: "Como lidar com pessoas difíceis e conflitos no trabalho?",
    tema: "Relacionamentos e conflitos no trabalho",
    editoria: "trabalho",
    resumo: "Nem sempre o que torna um dia de trabalho difícil é a tarefa em si.",
    sintese: "Como a comunicação assertiva ajuda a lidar com conflitos e pessoas difíceis, e o papel da organização em relações de trabalho saudáveis.",
    tempoLeituraMin: 3,
    corpo: [
      {
        tipo: "paragrafo",
        texto: "Nem sempre o que torna um dia de trabalho difícil é a tarefa em si. Às vezes, é a maneira como alguém fala conosco, uma informação que não chega, uma crítica recebida de forma desrespeitosa ou um conflito que permanece sem solução.",
      },
      {
        tipo: "paragrafo",
        texto: "Pequenos desentendimentos podem acontecer em qualquer equipe. Afinal, as pessoas têm histórias, expectativas, opiniões e formas diferentes de trabalhar. O problema surge quando a comunicação falha repetidamente, os conflitos não são conversados ou as relações passam a ser marcadas por tensão, competição e falta de respeito.",
      },
      {
        tipo: "subtitulo",
        texto: "O que acontece nessas situações?",
      },
      {
        tipo: "paragrafo",
        texto: "As relações interpessoais influenciam diretamente a experiência de trabalhar. Estudos brasileiros identificam associações entre dificuldades nas relações, estresse ocupacional e sofrimento no ambiente profissional.",
      },
      {
        tipo: "paragrafo",
        texto: "Quando não conseguimos expressar o que pensamos, temos dificuldade de estabelecer limites ou evitamos conversas importantes por medo de reações negativas, os incômodos podem se acumular. Por outro lado, comunicar-se de forma assertiva significa expressar opiniões, sentimentos e necessidades com clareza e respeito, sem desconsiderar o outro e sem abrir mão de si mesmo.",
      },
      {
        tipo: "subtitulo",
        texto: "O que pode ajudar?",
      },
      {
        tipo: "lista",
        itens: [
          "Converse sobre o problema, não sobre a pessoa: procure descrever o que aconteceu e como isso afetou o trabalho, evitando acusações.",
          "Expresse suas necessidades: em vez de acumular insatisfação, procure dizer com clareza o que precisa ser ajustado.",
          "Pratique a escuta: tente compreender o ponto de vista do outro, mesmo quando houver discordância.",
          "Escolha o momento adequado: conversas difíceis tendem a ser mais produtivas quando acontecem com tranquilidade e privacidade.",
          "Busque apoio quando necessário: nem todo conflito pode ou deve ser resolvido individualmente.",
        ],
      },
      {
        tipo: "subtitulo",
        texto: "E a organização, qual é o seu papel?",
      },
      {
        tipo: "paragrafo",
        texto: "Relações saudáveis não dependem apenas da boa vontade dos trabalhadores. A qualidade da comunicação, a clareza das responsabilidades, a postura das lideranças, o reconhecimento e os espaços de diálogo também influenciam o clima das equipes.",
      },
      {
        tipo: "paragrafo",
        texto: "É responsabilidade da organização promover ambientes seguros, respeitosos e colaborativos, com canais adequados para acolher conflitos e situações de violência. Comunicação assertiva não significa tolerar humilhações, intimidações ou desrespeito.",
      },
      {
        tipo: "subtitulo",
        texto: "Para pensar",
      },
      {
        tipo: "lista",
        itens: [
          "Tenho conseguido expressar minhas opiniões e necessidades no trabalho?",
          "Como costumo reagir diante de uma discordância?",
          "Existe alguma conversa importante que venho adiando?",
          "Minhas relações de trabalho contribuem para meu bem-estar ou têm sido fonte de desgaste?",
        ],
      },
      {
        tipo: "citacao",
        texto: "Trabalhar em equipe não significa pensar igual. Significa construir formas respeitosas de conviver, dialogar e lidar com as diferenças.",
      },
      {
        tipo: "referencias",
        titulo: "Referências científicas",
        itens: [
          {
            texto: "Pereira, B. B., Angélico, A. P., & Oliveira, D. C. R. (2023). Relações entre Assertividade, Afetos e Estresse Ocupacional em Técnico-Administrativos em Educação. Revista Psicologia: Organizações e Trabalho, 23(4).",
            url: "https://pepsic.scielo.org/pdf/rpot/v23n4/1984-6657-rpot-23-4-2716.pdf",
          },
          {
            texto: "Tolfo, S. R., Pellegrini, P. G., Gonçalves, J., & Nunes, T. S. (2024). Relações interpessoais e assédio moral: relato de um diagnóstico em uma organização. Boletim Academia Paulista de Psicologia, 44(106), 88–99.",
            url: "https://pepsic.bvsalud.org/scielo.php?script=sci_arttext&pid=S1415-711X2024000100010",
          },
          {
            texto: "Braz, M. V., Casadore, M. M., & Hashimoto, F. (2020). Intervenção em psicossociologia: a construção da escuta e a implicação nas organizações. Psicologia em Estudo, 25.",
            url: "https://www.scielo.br/j/pe/a/xvSFWT3ZvYVHZvHtCTZkWSd/?lang=pt",
          },
          {
            texto: "Dias, J. S., et al. (2020). Saúde, comportamento e gestão: impactos nas relações interpessoais. Texto & Contexto – Enfermagem, 29.",
            url: "https://www.scielo.br/j/tce/a/p4fDkF8n5m3YVqqHwZJxdKn/abstract/?lang=pt",
          },
        ],
      },
    ],
  },
  {
    id: "art-06",
    titulo: "Por que me sinto tão inseguro no trabalho?",
    tema: "Liderança, reconhecimento e autoestima profissional",
    editoria: "trabalho",
    resumo: "Quando parece que nosso trabalho não é visto ou valorizado.",
    sintese: "Por que o reconhecimento importa, como fortalecer a confiança no próprio trabalho e o papel da liderança na valorização das pessoas.",
    tempoLeituraMin: 3,
    corpo: [
      {
        tipo: "paragrafo",
        texto: "Você se dedica, cumpre suas tarefas, procura fazer o melhor possível, mas sente que seu esforço passa despercebido? Ou recebe cobranças frequentes, pouco retorno sobre seu desempenho e começa a duvidar da própria capacidade?",
      },
      {
        tipo: "paragrafo",
        texto: "Essas experiências podem afetar a maneira como nos percebemos profissionalmente. A falta de reconhecimento, o feedback exclusivamente negativo e a ausência de apoio podem gerar insegurança, desmotivação e sensação de desvalorização.",
      },
      {
        tipo: "subtitulo",
        texto: "Por que o reconhecimento importa?",
      },
      {
        tipo: "paragrafo",
        texto: "A autoestima profissional está relacionada à percepção que construímos sobre nossas capacidades, competências e valor no trabalho. Ela não depende apenas de elogios ou aprovação externa, mas também das oportunidades de desenvolvimento, da autonomia, das relações e da possibilidade de perceber sentido naquilo que fazemos.",
      },
      {
        tipo: "paragrafo",
        texto: "Pesquisas brasileiras apontam relações entre suporte organizacional, estilos de liderança e bem-estar no trabalho. O reconhecimento, a valorização e o apoio da liderança podem contribuir para experiências profissionais mais positivas.",
      },
      {
        tipo: "paragrafo",
        texto: "Isso não significa que precisamos de aprovação constante, mas que ambientes nos quais o trabalho é reconhecido, as expectativas são claras e existe espaço para aprender tendem a favorecer o desenvolvimento e a confiança profissional.",
      },
      {
        tipo: "subtitulo",
        texto: "O que pode ajudar?",
      },
      {
        tipo: "lista",
        itens: [
          "Reconheça suas próprias conquistas: procure identificar o que você realiza bem e os avanços que alcançou.",
          "Não transforme uma crítica em uma definição sobre si: um erro ou uma avaliação pontual não resume sua competência profissional.",
          "Busque feedbacks claros: procure compreender o que está funcionando e quais aspectos podem ser desenvolvidos.",
          "Expresse suas necessidades: quando possível, converse sobre expectativas, dificuldades e oportunidades de crescimento.",
          "Valorize seu percurso: reconheça conhecimentos, experiências e habilidades que você construiu ao longo do tempo.",
        ],
      },
      {
        tipo: "subtitulo",
        texto: "E a organização, qual é o seu papel?",
      },
      {
        tipo: "paragrafo",
        texto: "Reconhecimento não deve depender apenas de elogios ocasionais. É importante que existam critérios justos de avaliação, oportunidades de desenvolvimento, comunicação transparente, autonomia possível e práticas consistentes de valorização.",
      },
      {
        tipo: "paragrafo",
        texto: "A liderança tem papel importante nesse processo: orientar, oferecer feedback construtivo, reconhecer contribuições e criar condições para que as pessoas realizem seu trabalho com dignidade e segurança.",
      },
      {
        tipo: "subtitulo",
        texto: "Para pensar",
      },
      {
        tipo: "lista",
        itens: [
          "Sinto que minhas contribuições são reconhecidas no trabalho?",
          "Tenho conseguido perceber minhas próprias competências e conquistas?",
          "Como reajo quando recebo uma crítica ou um feedback?",
          "Tenho espaço para aprender, participar e desenvolver meu potencial?",
        ],
      },
      {
        tipo: "citacao",
        texto: "Seu valor profissional não se resume a uma avaliação, a um resultado ou à opinião de uma única pessoa. Reconhecer seu próprio percurso também é uma forma de cuidar de si.",
      },
      {
        tipo: "referencias",
        titulo: "Referências científicas",
        itens: [
          {
            texto: "Cottafava, C. L., Calixto, J. J. M., & Silva, A. T. C. (2024). Características da liderança e sintomas depressivos em trabalhadores da saúde: uma revisão sistemática. Revista Brasileira de Medicina de Família e Comunidade, 19(46), 4298.",
            url: "https://rbmfc.org.br/rbmfc/article/view/4298/2019",
          },
          {
            texto: "Sant’anna, L. L., Paschoal, T., & Gosendo, E. E. M. (2012). Bem-estar no trabalho: relações com estilos de liderança e suporte para ascensão, promoção e salários. Revista de Administração Contemporânea, 16(5).",
            url: "https://www.scielo.br/j/rac/a/bpBMM9q5FhvN4B7B8YXzBCd/abstract/?lang=pt",
          },
          {
            texto: "Martins, M. C. F., & Santos, G. E. (2006). Adaptação e validação de construto da Escala de Satisfação no Trabalho. Psico-USF, 11(2).",
            url: "https://www.scielo.br/j/pusf/a/pk3b53dYYVqwZptCbsn8TRv/abstract/?lang=pt",
          },
        ],
      },
    ],
  },
  {
    id: "art-07",
    titulo: "Quando uma situação no trabalho ultrapassa os limites?",
    tema: "Assédio, violência e limites no trabalho",
    editoria: "trabalho",
    resumo: "Uma crítica feita aos gritos, uma piada humilhante diante dos colegas, comentários constrangedores, ameaças ou mensagens invasivas fora do expediente.",
    sintese: "Como diferenciar uma cobrança legítima de uma conduta abusiva, o que fazer diante de assédio ou violência e onde buscar apoio.",
    tempoLeituraMin: 3,
    corpo: [
      {
        tipo: "paragrafo",
        texto: "Uma crítica feita aos gritos, uma piada humilhante diante dos colegas, comentários constrangedores, ameaças ou mensagens invasivas fora do expediente. Às vezes, situações como essas são tratadas como brincadeiras, cobranças normais ou parte da rotina profissional.",
      },
      {
        tipo: "paragrafo",
        texto: "Mas existe uma diferença importante entre uma cobrança legítima e uma conduta abusiva. Nenhuma exigência profissional justifica humilhação, intimidação, discriminação ou violência.",
      },
      {
        tipo: "subtitulo",
        texto: "Como reconhecer essas situações?",
      },
      {
        tipo: "paragrafo",
        texto: "O assédio moral envolve condutas abusivas que degradam as relações e o ambiente de trabalho, frequentemente de forma repetida, como humilhar, isolar, desqualificar, perseguir ou expor alguém a constrangimentos.",
      },
      {
        tipo: "paragrafo",
        texto: "Já o assédio sexual envolve comportamentos de natureza sexual indesejados, que constrangem, intimidam ou violam a liberdade da pessoa. Pode ocorrer por palavras, mensagens, gestos ou contato físico.",
      },
      {
        tipo: "paragrafo",
        texto: "Também é importante lembrar: uma situação isolada de agressão, ameaça, discriminação ou constrangimento não deve ser ignorada só porque talvez não preencha todos os critérios para caracterizar assédio moral. Ela pode continuar sendo uma violência ou uma violação de direitos.",
      },
      {
        tipo: "paragrafo",
        texto: "Pesquisas brasileiras apontam que essas experiências podem comprometer a saúde emocional, a autoestima, as relações pessoais e a trajetória profissional. Não se trata de fragilidade individual, mas de um problema que envolve relações de poder e condições de trabalho.",
      },
      {
        tipo: "subtitulo",
        texto: "O que pode ajudar?",
      },
      {
        tipo: "lista",
        itens: [
          "Reconheça seus limites: você não precisa aceitar humilhações ou comportamentos invasivos como parte do trabalho.",
          "Registre os acontecimentos: anote datas, locais, situações e possíveis testemunhas. Guarde mensagens, e-mails e outros registros relevantes.",
          "Busque apoio: converse com alguém de confiança e procure orientação nos canais disponíveis.",
          "Utilize os canais de denúncia: RH, ouvidoria, CIPA, sindicato ou órgãos de proteção, conforme a situação.",
          "Cuide da sua saúde emocional: experiências de violência podem produzir sofrimento significativo. Buscar apoio psicológico também pode ser importante.",
        ],
      },
      {
        tipo: "paragrafo",
        texto: "Você não precisa enfrentar uma situação de violência sozinho, nem confrontar diretamente quem pratica a conduta se isso não for seguro.",
      },
      {
        tipo: "subtitulo",
        texto: "E a organização, qual é o seu papel?",
      },
      {
        tipo: "paragrafo",
        texto: "Prevenir assédio e violência é responsabilidade da organização. Isso exige políticas claras, canais seguros e acessíveis de denúncia, acolhimento, investigação adequada, proteção contrarretaliações e ações efetivas de prevenção.",
      },
      {
        tipo: "paragrafo",
        texto: "Lideranças devem ser preparadas para reconhecer e interromper práticas abusivas. O silêncio, a omissão e a naturalização da violência contribuem para sua continuidade.",
      },
      {
        tipo: "subtitulo",
        texto: "Para pensar",
      },
      {
        tipo: "lista",
        itens: [
          "Já presenciei situações de humilhação ou desrespeito que foram tratadas como normais?",
          "Consigo expressar meus limites sem medo de represálias?",
          "Sei a quem recorrer caso vivencie ou testemunhe uma situação de violência?",
          "O ambiente em que trabalho transmite segurança, respeito e confiança?",
        ],
      },
      {
        tipo: "citacao",
        texto: "Nenhuma meta, cargo ou resultado justifica a violação da dignidade de uma pessoa. Respeito e segurança são condições fundamentais para um ambiente de trabalho saudável.",
      },
      {
        tipo: "referencias",
        titulo: "Referências científicas",
        itens: [
          {
            texto: "Andrade, C. B., & Assis, S. G. (2018). Assédio moral no trabalho, gênero, raça e poder: revisão de literatura. Revista Brasileira de Saúde Ocupacional, 43.",
            url: "https://www.scielo.br/j/rbso/a/4jH9bBbXyBr49hXPqTJMJTs/abstract/?lang=pt",
          },
          {
            texto: "Gonçalves, J., Schweitzer, L., & Tolfo, S. R. (2020). Assédio Moral no Trabalho: uma Revisão de Publicações Brasileiras. Gerais: Revista Interinstitucional de Psicologia, 13(1).",
            url: "https://pepsic.bvsalud.org/scielo.php?script=sci_arttext&pid=S1983-82202020000100006",
          },
          {
            texto: "Trindade, L. L., et al. (2022). Assédio moral entre trabalhadores brasileiros da atenção primária e hospitalar em saúde. Acta Paulista de Enfermagem, 35.",
            url: "https://www.scielo.br/j/ape/a/zsWcgZcwWy5cX6YHJTdBBLD/?lang=pt",
          },
          {
            texto: "Ministério Público do Trabalho (2025). Violência e Assédio Moral no Trabalho: Perguntas e Respostas.",
            url: "https://mpt.mp.br/pgt/noticias/final-cartilha-assedio-moral-no-trabalho-atualizada-2025-3.pdf",
          },
        ],
      },
    ],
  },
  {
    id: "art-08",
    titulo: "Eu perdi a motivação. O que aconteceu?",
    tema: "Motivação, propósito e sentido no trabalho",
    editoria: "trabalho",
    resumo: "Quando a vontade diminui e o trabalho parece perder o significado.",
    sintese: "O que dá sentido ao trabalho, atitudes para lidar com a desmotivação e quando vale buscar apoio profissional.",
    tempoLeituraMin: 3,
    corpo: [
      {
        tipo: "paragrafo",
        texto: "Você já teve a sensação de estar apenas cumprindo tarefas? Os dias passam, as atividades se repetem e aquilo que antes despertava interesse parece ter perdido a graça?",
      },
      {
        tipo: "paragrafo",
        texto: "A desmotivação pode aparecer em diferentes momentos da vida profissional. Às vezes, está relacionada ao cansaço, à falta de reconhecimento, à ausência de perspectivas ou a dificuldades nas relações de trabalho. Em outras situações, pode indicar que nossas prioridades, expectativas e necessidades mudaram.",
      },
      {
        tipo: "subtitulo",
        texto: "O que dá sentido ao trabalho?",
      },
      {
        tipo: "paragrafo",
        texto: "O sentido que atribuímos ao trabalho é construído a partir de diferentes dimensões: nossos valores, interesses, necessidades, relações, possibilidades de desenvolvimento e percepção de contribuição.",
      },
      {
        tipo: "paragrafo",
        texto: "Pesquisas brasileiras mostram que o trabalho pode adquirir significado tanto pela realização pessoal quanto pela remuneração, pelo pertencimento, pela utilidade social e pelas condições em que é realizado.",
      },
      {
        tipo: "paragrafo",
        texto: "Por isso, motivação não significa estar animado todos os dias. É natural haver períodos de maior e menor disposição. O sinal de atenção aparece quando o desânimo se torna persistente, afeta outras áreas da vida ou vem acompanhado de sofrimento emocional.",
      },
      {
        tipo: "subtitulo",
        texto: "O que pode ajudar?",
      },
      {
        tipo: "lista",
        itens: [
          "Reconecte-se com seus motivos: procure identificar o que é importante para você nesta etapa da vida profissional.",
          "Reconheça pequenas conquistas: nem toda realização precisa ser grandiosa. Perceber avanços também pode fortalecer a motivação.",
          "Identifique o que está desgastando: excesso de tarefas, falta de autonomia, conflitos ou ausência de reconhecimento podem estar contribuindo para o desânimo.",
          "Busque novos aprendizados: quando possível, experimente atividades, conhecimentos ou desafios que ampliem suas possibilidades.",
          "Reavalie suas expectativas: seus objetivos profissionais podem mudar ao longo da vida. Isso não significa fracasso, mas transformação.",
        ],
      },
      {
        tipo: "paragrafo",
        texto: "Se a falta de motivação persistir e vier acompanhada de tristeza, irritabilidade, alterações do sono ou perda de interesse em outras atividades, pode ser importante buscar apoio profissional.",
      },
      {
        tipo: "subtitulo",
        texto: "E a organização, qual é o seu papel?",
      },
      {
        tipo: "paragrafo",
        texto: "Não é possível exigir motivação sem oferecer condições para que ela se desenvolva. Reconhecimento, autonomia, participação nas decisões, oportunidades de aprendizagem, relações respeitosas e clareza sobre o propósito das atividades são fatores que influenciam a experiência profissional.",
      },
      {
        tipo: "paragrafo",
        texto: "Promover o sentido do trabalho também significa permitir que as pessoas compreendam a importância de suas contribuições e encontrem condições dignas para realizá-las.",
      },
      {
        tipo: "subtitulo",
        texto: "Para pensar",
      },
      {
        tipo: "lista",
        itens: [
          "O que ainda me dá satisfação no meu trabalho?",
          "Tenho conseguido perceber a importância daquilo que faço?",
          "O que mudou na minha relação com o trabalho nos últimos tempos?",
          "Que pequenas mudanças poderiam tornar minha experiência profissional mais significativa?",
        ],
      },
      {
        tipo: "citacao",
        texto: "Nem todos os dias serão inspiradores. Mas todo trabalhador merece encontrar respeito, reconhecimento e condições para realizar seu trabalho com dignidade.",
      },
      {
        tipo: "referencias",
        titulo: "Referências científicas",
        itens: [
          {
            texto: "Tolfo, S. R., & Piccinini, V. (2007). Sentidos e significados do trabalho: explorando conceitos, variáveis e estudos empíricos brasileiros. Psicologia & Sociedade, 19 (edição especial), 38–46.",
            url: "https://www.scielo.br/j/psoc/a/GnLRwtX3KcddXXjnJ8LgRWy/?lang=pt",
          },
          {
            texto: "Schweitzer, L., Gonçalves, J., Tolfo, S. R., & Silva, N. (2016). Bases epistemológicas sobre sentido(s) e significado(s) do trabalho em estudos nacionais. Revista Psicologia: Organizações e Trabalho, 16(1).",
            url: "https://pepsic.bvsalud.org/scielo.php?script=sci_arttext&pid=S1984-66572016000100009",
          },
          {
            texto: "Carneiro, L. L., & Bastos, A. V. B. (2020). Bem-estar relacionado ao trabalho: análise de conceitos e medidas. Arquivos Brasileiros de Psicologia, 72(2), 121–140.",
            url: "https://pepsic.bvsalud.org/scielo.php?script=sci_arttext&pid=S1809-52672020000200009",
          },
          {
            texto: "Costa, S. D. M., Paiva, K. C. M., & Rodrigues, A. L. (2022). Sentidos do trabalho, vínculos organizacionais e engajamento: proposição de um modelo teórico integrado. Cadernos EBAPE.BR, 20(4).",
            url: "https://www.scielo.br/j/cebape/a/qqkKZxZj9YBDN7Pfk5g8XRk/abstract/?lang=pt",
          },
        ],
      },
    ],
  },
]
