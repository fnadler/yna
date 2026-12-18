import type { EmailProTemplate } from '../types'
import { CONTATO_YNA, fmtData, diasEntre } from './ajustesCadastro'

/* Templates dos e-mails ao profissional durante a análise do cadastro.
   Remetente: cadastro@yna.care. Canal único pelo sistema: e-mail.
   Privacidade: o e-mail cita o nome do campo e o pedido da YNA, nunca o dado
   informado (CPF, registro, documentos); o detalhe fica na plataforma. */

export const EMAIL_REMETENTE = 'YNA <cadastro@yna.care>'

export const EMAIL_TEMPLATE_LABEL: Record<EmailProTemplate, string> = {
  'ajuste-solicitado': 'Ajuste solicitado',
  'lembrete-ajuste': 'Lembrete de ajuste',
  'ajustes-recebidos': 'Ajustes recebidos',
  'prazo-expirado': 'Prazo de ajuste expirado',
  'cadastro-aprovado': 'Cadastro aprovado',
  'cadastro-em-espera': 'Aprovado · Validados',
  'aguardando-empresa': 'Aprovado · falta a empresa',
  'empresa-validada': 'Empresa conferida',
  'cadastro-reprovado': 'Encerramento (base de talentos)',
  'entrevista-agendada': 'Entrevista agendada',
  'entrevista-falta': 'Falta na entrevista',
  'entrevistador-convite': 'Convite para entrevistar',
  'entrevistador-remarcada': 'Entrevista remarcada',
  'entrevistador-retirada': 'Saída da entrevista',
  'entrevistador-desmarcada': 'Entrevista desmarcada',
  convite: 'Convite para o cadastro',
  'lembrete-convite': 'Lembrete do convite',
  'lembrete-cadastro': 'Lembrete do cadastro',
  'aviso-exclusao-cadastro': 'Aviso de exclusão dos dados',
  'cadastro-reaberto': 'Análise reaberta',
  'entrevista-reaberta': 'Cadastro reativado para a entrevista',
  'entrevista-desmarcada': 'Entrevista desmarcada',
  'processo-suspenso': 'Processo suspenso',
  'processo-retomado': 'Processo retomado',
  'lembrete-empresa': 'Lembrete: enviar a empresa',
  'prazo-empresa-expirado': 'Prazo da empresa vencido',
  'conta-inativada': 'Conta inativada',
  'conta-reativada': 'Conta reativada',
  'plataforma-aberta': 'Abertura da plataforma',
}

export type EmailBloco =
  | { tipo: 'p'; texto: string }
  | { tipo: 'lista'; itens: { titulo: string; texto: string }[] }
  | { tipo: 'recado'; titulo: string; texto: string }
  | { tipo: 'botao'; texto: string }
  | { tipo: 'nota'; texto: string }
  | { tipo: 'link'; texto: string }
  | { tipo: 'assinatura' }

export interface EmailMontado { assunto: string; preheader: string; blocos: EmailBloco[] }

export interface EmailContexto {
  nome: string
  pendencias?: { campo: string; pedido: string }[]
  rodada?: number
  prazo?: string
  /** Data em que o lembrete sai (para calcular os dias que faltam). */
  enviadoEm?: string
  mensagem?: string
  motivo?: string
  entrevista?: { data: string; hora: string; link: string; remarcada?: boolean }
  /** Lembrete do cadastro não enviado: qual deles e em que ponto a pessoa parou. */
  lembrete?: number
  andamento?: AndamentoCadastro
}
/** Ponto em que o cadastro parou. `etapa` começa em 0. */
export interface AndamentoCadastro {
  etapa: number; total: number; nomeEtapa: string
  /** Itens marcados como "Enviar depois" que ainda faltam. */
  itens: string[]
  /** Passou por todas as etapas: só faltam os itens e o envio. */
  completas?: boolean
}
/** O que ter em mãos na etapa em que parou, e as etapas com "Enviar depois". */
const DOCUMENTOS_ETAPA: Record<number, string> = {
  1: 'RG ou CNH', 2: 'computador ou celular com câmera', 3: 'carteira e certidão de regularidade do conselho e os dados da graduação',
  4: 'diploma', 5: 'currículo em PDF e os certificados das especializações', 9: 'um lugar silencioso e com boa luz, para gravar o vídeo', 10: 'cartão CNPJ e os dados da conta da empresa, se já tiver uma',
}
const ETAPAS_COM_ADIAVEL = [0, 3, 4, 5, 9]
const ETAPA_EMPRESA = 10
const minuscula = (x: string) => x.charAt(0).toLowerCase() + x.slice(1)
const enumerar = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} e ${xs[xs.length - 1]}`)

const primeiroNome = (n: string) => n.trim().split(/\s+/)[0] || n
const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`
const NOTA_PRIVACIDADE = 'Por segurança, este e-mail não traz os dados do seu cadastro. Para ver o que você informou, entre na plataforma pelo botão acima.'
const AJUDA = 'Ficou com dúvida? É só responder este e-mail ou falar com a equipe pelo WhatsApp ' + CONTATO_YNA.whatsapp + '.'

/** Todo e-mail fecha com a assinatura da equipe, antes da nota de rodapé. */
export function montarEmail(t: EmailProTemplate, ctx: EmailContexto): EmailMontado {
  const e = corpoEmail(t, ctx)
  const i = e.blocos.findIndex((b) => b.tipo === 'nota')
  const assinatura: EmailBloco = { tipo: 'assinatura' }
  return { ...e, blocos: i < 0 ? [...e.blocos, assinatura] : [...e.blocos.slice(0, i), assinatura, ...e.blocos.slice(i)] }
}

function corpoEmail(t: EmailProTemplate, ctx: EmailContexto): EmailMontado {
  const nome = primeiroNome(ctx.nome)
  const pend = ctx.pendencias ?? []
  const prazo = fmtData(ctx.prazo)

  switch (t) {
    case 'ajuste-solicitado':
      return {
        assunto: `Precisamos de ${plural(pend.length, 'ajuste', 'ajustes')} no seu cadastro na YNA`,
        preheader: `Você tem até ${prazo} para enviar.`,
        blocos: [
          { tipo: 'p', texto: `Olá, ${nome}.` },
          { tipo: 'p', texto: `Revisamos o seu cadastro e falta pouco para concluir a análise. Precisamos que você ${pend.length === 1 ? 'ajuste este item' : 'ajuste estes itens'}:` },
          { tipo: 'lista', itens: pend.map((p) => ({ titulo: p.campo, texto: p.pedido })) },
          ...(ctx.mensagem ? [{ tipo: 'recado' as const, titulo: 'Recado da equipe', texto: ctx.mensagem }] : []),
          { tipo: 'p', texto: `Você tem até ${prazo} para enviar os ajustes. Só os itens acima ficam abertos para edição; o resto do cadastro continua como você enviou.` },
          { tipo: 'botao', texto: 'Corrigir meu cadastro' },
          { tipo: 'p', texto: 'Se o prazo terminar sem os ajustes, o cadastro expira. Você ainda poderá retomá-lo depois, entrando na plataforma.' },
          { tipo: 'nota', texto: `${NOTA_PRIVACIDADE} ${AJUDA}` },
        ],
      }
    case 'lembrete-ajuste': {
      const faltam = ctx.enviadoEm && ctx.prazo ? diasEntre(ctx.enviadoEm, ctx.prazo) : undefined
      const quando = faltam === undefined ? `até ${prazo}` : faltam <= 1 ? 'só até amanhã' : `por mais ${faltam} dias, até ${prazo}`
      return {
        assunto: faltam !== undefined && faltam <= 1 ? 'Último dia para ajustar o seu cadastro na YNA' : `Lembrete: ${plural(pend.length, 'ajuste pendente', 'ajustes pendentes')} no seu cadastro`,
        preheader: `O prazo vai ${quando}.`,
        blocos: [
          { tipo: 'p', texto: `Olá, ${nome}.` },
          { tipo: 'p', texto: `Ainda estamos aguardando ${pend.length === 1 ? 'o ajuste' : `os ${pend.length} ajustes`} que pedimos no seu cadastro. O prazo vai ${quando}.` },
          { tipo: 'lista', itens: pend.map((p) => ({ titulo: p.campo, texto: p.pedido })) },
          { tipo: 'botao', texto: 'Corrigir meu cadastro' },
          { tipo: 'p', texto: 'Se o prazo terminar sem os ajustes, o cadastro expira e precisa ser retomado.' },
          { tipo: 'nota', texto: `${NOTA_PRIVACIDADE} ${AJUDA}` },
        ],
      }
    }
    case 'ajustes-recebidos':
      return {
        assunto: 'Recebemos os seus ajustes',
        preheader: 'Seu cadastro voltou para a análise da equipe YNA.',
        blocos: [
          { tipo: 'p', texto: `Olá, ${nome}.` },
          { tipo: 'p', texto: `Recebemos ${pend.length === 1 ? 'o ajuste' : `os ${pend.length} ajustes`} do seu cadastro, e ele voltou para a análise da nossa equipe.` },
          { tipo: 'p', texto: 'Assim que a análise terminar, avisamos você por e-mail. Se for preciso mais algum ajuste, você recebe um novo pedido, com prazo.' },
          { tipo: 'botao', texto: 'Acompanhar meu cadastro' },
          { tipo: 'nota', texto: AJUDA },
        ],
      }
    case 'prazo-expirado':
      return {
        assunto: 'O prazo para ajustar o seu cadastro terminou',
        preheader: 'Seus dados continuam guardados. Você pode retomar quando quiser.',
        blocos: [
          { tipo: 'p', texto: `Olá, ${nome}.` },
          { tipo: 'p', texto: `O prazo para os ajustes do seu cadastro na YNA terminou em ${prazo}, e o cadastro expirou.` },
          { tipo: 'p', texto: 'Seus dados continuam guardados. Quando quiser, entre na plataforma: você poderá retomar o cadastro de onde parou, com um novo prazo, ou começar do zero.' },
          { tipo: 'botao', texto: 'Retomar meu cadastro' },
          { tipo: 'nota', texto: AJUDA },
        ],
      }
    case 'cadastro-aprovado':
      return {
        assunto: 'Seu cadastro na YNA foi aprovado',
        preheader: 'Sua conta está ativa. Avisaremos quando a plataforma abrir para os atendimentos.',
        blocos: [
          { tipo: 'p', texto: `Olá, ${nome}.` },
          { tipo: 'p', texto: 'Boas notícias: a equipe da YNA aprovou o seu cadastro e a sua entrevista. Sua conta está ativa e você está habilitado(a) para atender na YNA.' },
          { tipo: 'recado', titulo: 'Próximo passo', texto: 'A plataforma ainda está sendo preparada para os atendimentos. Assim que ela for liberada, avisamos você por e-mail. Até lá, você não precisa fazer nada.' },
          { tipo: 'p', texto: 'Enquanto isso, você pode entrar na sua conta para rever o seu perfil e a sua agenda.' },
          { tipo: 'botao', texto: 'Acessar minha conta' },
          { tipo: 'nota', texto: AJUDA },
        ],
      }
    case 'cadastro-em-espera':
      return {
        assunto: 'Seu cadastro na YNA foi aprovado',
        preheader: 'Entramos em contato para a entrevista quando houver demanda.',
        blocos: [
          { tipo: 'p', texto: `Olá, ${nome}.` },
          { tipo: 'p', texto: 'A equipe da YNA analisou e aprovou o seu cadastro. Obrigado pelo cuidado ao preencher cada etapa.' },
          { tipo: 'p', texto: 'A próxima etapa é uma entrevista por vídeo. No momento, não temos demanda aberta para novos profissionais, então o seu cadastro fica em espera.' },
          { tipo: 'recado', titulo: 'Próximo passo', texto: 'Quando houver demanda, entramos em contato para agendar a entrevista. Até lá, você não precisa fazer nada.' },
          { tipo: 'p', texto: 'A aprovação do cadastro não garante a contratação, que depende da entrevista e da demanda por profissionais.' },
          { tipo: 'botao', texto: 'Acompanhar meu cadastro' },
          { tipo: 'nota', texto: AJUDA },
        ],
      }
    case 'aguardando-empresa':
      return {
        assunto: 'Seu cadastro na YNA foi aprovado',
        preheader: ctx.prazo ? `Envie a empresa até ${prazo} para começar a atender.` : 'Falta só a empresa para você começar a atender.',
        blocos: [
          { tipo: 'p', texto: `Olá, ${nome}.` },
          { tipo: 'p', texto: 'Boas notícias: a equipe da YNA aprovou o seu cadastro e a sua entrevista.' },
          { tipo: 'p', texto: 'Para começar a atender, falta só a empresa. Quando ela estiver aberta, entre na plataforma e envie o cartão CNPJ e os dados da conta no nome dela. A equipe confere e libera você.' },
          ...(ctx.prazo ? [{ tipo: 'recado' as const, titulo: 'Prazo', texto: `Você tem até ${prazo} para enviar a empresa. Se precisar de mais tempo, fale com a equipe antes dessa data.` }] : []),
          { tipo: 'botao', texto: 'Informar a minha empresa' },
          { tipo: 'recado', titulo: 'Ainda não tem empresa?', texto: 'A YNA tem uma parceria com o Dr. Finanças, contabilidade digital feita para a saúde. Ele faz um diagnóstico tributário gratuito, mostra se abrir uma empresa compensa para você e ajuda a abrir. O link está na plataforma.' },
          { tipo: 'nota', texto: AJUDA },
        ],
      }
    case 'empresa-validada':
      return {
        assunto: 'Sua conta na YNA está ativa',
        preheader: 'A empresa foi conferida. Avisaremos quando a plataforma abrir para os atendimentos.',
        blocos: [
          { tipo: 'p', texto: `Olá, ${nome}.` },
          { tipo: 'p', texto: 'A equipe da YNA conferiu a sua empresa e a conta. Sua conta está ativa e você está habilitado(a) para atender na YNA.' },
          { tipo: 'recado', titulo: 'Próximo passo', texto: 'A plataforma ainda está sendo preparada para os atendimentos. Assim que ela for liberada, avisamos você por e-mail. Até lá, você não precisa fazer nada.' },
          { tipo: 'botao', texto: 'Acessar minha conta' },
          { tipo: 'nota', texto: AJUDA },
        ],
      }
    case 'cadastro-reprovado':
      return {
        // Mensagem neutra: não fala em reprovação nem traz o motivo, que é só
        // um registro interno da YNA. O profissional escolhe o destino dos dados.
        assunto: 'Sobre a sua candidatura na YNA',
        preheader: 'Escolha se quer manter os seus dados na nossa base de talentos.',
        blocos: [
          { tipo: 'p', texto: `Olá, ${nome}.` },
          { tipo: 'p', texto: 'Agradecemos o seu interesse em fazer parte da YNA e o tempo que você dedicou ao cadastro.' },
          { tipo: 'p', texto: 'Neste momento, não será possível incluir você no quadro de profissionais da plataforma.' },
          { tipo: 'p', texto: 'Se quiser, mantemos os seus dados na nossa base de talentos e entramos em contato se surgir uma nova oportunidade. Se preferir, excluímos os seus dados. A escolha é sua.' },
          { tipo: 'botao', texto: 'Escolher o que fazer com meus dados' },
          { tipo: 'p', texto: `Se você não escolher até ${prazo}, os seus dados serão excluídos.` },
          { tipo: 'p', texto: 'Desejamos sucesso na sua jornada.' },
          { tipo: 'nota', texto: AJUDA },
        ],
      }
    // Aos entrevistadores (equipe YNA): só o nome do candidato, sem outros dados do cadastro.
    case 'entrevistador-convite':
    case 'entrevistador-remarcada': {
      const e = ctx.entrevista
      const remarcada = t === 'entrevistador-remarcada'
      return {
        assunto: remarcada ? `Entrevista com ${ctx.nome} remarcada` : `Você vai entrevistar ${ctx.nome}`,
        preheader: e ? `${fmtData(e.data)} às ${e.hora}, por vídeo.` : 'Confira a data e o link da chamada.',
        blocos: [
          { tipo: 'p', texto: 'Olá.' },
          { tipo: 'p', texto: remarcada
            ? `A entrevista com ${ctx.nome}, do processo seletivo de profissionais, mudou. Confira os novos dados:`
            : `Você vai conduzir a entrevista com ${ctx.nome}, do processo seletivo de profissionais.` },
          { tipo: 'lista', itens: e ? [
            { titulo: 'Data', texto: `${fmtData(e.data)}, às ${e.hora}` },
            { titulo: 'Duração', texto: 'Cerca de 30 minutos' },
            { titulo: 'Link da chamada', texto: e.link },
          ] : [] },
          { tipo: 'botao', texto: 'Ver o cadastro no Manager' },
          { tipo: 'p', texto: 'Veja o cadastro antes da conversa. Depois dela, registre no Manager a recomendação e o parecer.' },
        ],
      }
    }
    case 'entrevistador-retirada': {
      const e = ctx.entrevista
      return {
        assunto: `Você não participa mais da entrevista com ${ctx.nome}`,
        preheader: 'Pode liberar o horário na sua agenda.',
        blocos: [
          { tipo: 'p', texto: 'Olá.' },
          { tipo: 'p', texto: `Você não está mais entre as pessoas que vão entrevistar ${ctx.nome}${e ? `, em ${fmtData(e.data)}, às ${e.hora}` : ''}. Pode liberar o horário na sua agenda.` },
        ],
      }
    }
    case 'entrevista-agendada': {
      const e = ctx.entrevista
      return {
        assunto: e?.remarcada ? 'Sua entrevista na YNA foi remarcada' : 'Sua entrevista na YNA está agendada',
        preheader: e ? `${fmtData(e.data)} às ${e.hora}, por vídeo.` : 'Confira a data e o link da chamada.',
        blocos: [
          { tipo: 'p', texto: `Olá, ${nome}.` },
          { tipo: 'p', texto: e?.remarcada
            ? 'Remarcamos a sua entrevista com a equipe da YNA. Confira a nova data:'
            : 'A equipe da YNA concluiu a análise do seu cadastro e a próxima etapa é uma conversa com você, por vídeo.' },
          { tipo: 'lista', itens: e ? [
            { titulo: 'Data', texto: `${fmtData(e.data)}, às ${e.hora}` },
            { titulo: 'Duração', texto: 'Cerca de 30 minutos' },
            { titulo: 'Link da chamada', texto: e.link },
          ] : [] },
          { tipo: 'botao', texto: 'Entrar na chamada' },
          { tipo: 'p', texto: 'Use um lugar reservado e silencioso, com câmera e microfone. É o mesmo ambiente em que você vai atender.' },
          { tipo: 'p', texto: 'Precisa remarcar? Responda este e-mail ou fale com a equipe pelo WhatsApp, com antecedência.' },
          { tipo: 'nota', texto: AJUDA },
        ],
      }
    }
    case 'entrevista-falta':
      return {
        assunto: 'Sentimos a sua falta na entrevista',
        preheader: 'Vamos combinar uma nova data?',
        blocos: [
          { tipo: 'p', texto: `Olá, ${nome}.` },
          { tipo: 'p', texto: 'Você não entrou na chamada da entrevista com a equipe da YNA. Imprevistos acontecem.' },
          { tipo: 'p', texto: 'Responda este e-mail ou fale com a equipe pelo WhatsApp para combinar uma nova data. Se faltar de novo, não conseguiremos seguir com o seu cadastro.' },
          { tipo: 'nota', texto: AJUDA },
        ],
      }
    case 'lembrete-empresa':
      return {
        assunto: 'Lembrete: falta só a empresa para você atender na YNA',
        preheader: `Envie a empresa até ${prazo}.`,
        blocos: [
          { tipo: 'p', texto: `Olá, ${nome}.` },
          { tipo: 'p', texto: `O seu cadastro na YNA já foi aprovado. Para começar a atender, falta enviar a empresa e a conta no nome dela, até ${prazo}.` },
          { tipo: 'botao', texto: 'Informar a minha empresa' },
          { tipo: 'recado', titulo: 'Ainda não tem empresa?', texto: 'O Dr. Finanças, parceiro da YNA, faz um diagnóstico tributário gratuito e ajuda a abrir a empresa. O link está na plataforma.' },
          { tipo: 'p', texto: 'Se o prazo terminar sem a empresa, o seu cadastro fica parado. Para retomá-lo, você vai precisar falar com a equipe.' },
          { tipo: 'nota', texto: AJUDA },
        ],
      }
    case 'prazo-empresa-expirado':
      return {
        assunto: 'O prazo para enviar a sua empresa terminou',
        preheader: 'Fale com a equipe da YNA para retomar.',
        blocos: [
          { tipo: 'p', texto: `Olá, ${nome}.` },
          { tipo: 'p', texto: `O prazo para enviar a empresa terminou em ${prazo}, e o seu cadastro ficou parado.` },
          { tipo: 'p', texto: 'Se ainda quiser atender na YNA, fale com a equipe: podemos combinar um novo prazo.' },
          { tipo: 'nota', texto: AJUDA },
        ],
      }
    case 'convite':
    case 'lembrete-convite': {
      const lembrete = t === 'lembrete-convite'
      return {
        assunto: lembrete ? `O seu convite para a YNA vale até ${prazo}` : 'Você foi convidado(a) para fazer parte da YNA',
        preheader: lembrete ? 'Crie a sua conta antes que o link expire.' : `Crie a sua conta até ${prazo}.`,
        blocos: [
          { tipo: 'p', texto: `Olá, ${nome}.` },
          { tipo: 'p', texto: lembrete
            ? `Você recebeu um convite para se cadastrar como profissional na YNA e ainda não criou a sua conta. O link vale até ${prazo}.`
            : 'A YNA convida você a se cadastrar como profissional na plataforma.' },
          { tipo: 'p', texto: 'Depois de criar a conta, você pode preencher o cadastro aos poucos: tudo fica salvo.' },
          { tipo: 'botao', texto: 'Criar minha conta' },
          ...(lembrete ? [{ tipo: 'p' as const, texto: 'Se não tiver interesse, você não precisa fazer nada. Não enviamos outros lembretes sobre este convite.' }] : [{ tipo: 'p' as const, texto: `O link vale até ${prazo}.` }]),
          { tipo: 'nota', texto: AJUDA },
        ],
      }
    }
    case 'lembrete-cadastro':
      return lembreteCadastro(nome, ctx)
    case 'aviso-exclusao-cadastro':
      return {
        assunto: `Os seus dados na YNA serão excluídos em ${prazo}`,
        preheader: 'Entre na sua conta se quiser manter o cadastro.',
        blocos: [
          { tipo: 'p', texto: `Olá, ${nome}.` },
          { tipo: 'p', texto: `Você começou um cadastro na YNA e não acessa a sua conta há mais de cinco meses. Para proteger os seus dados, vamos excluir o cadastro e os documentos em ${prazo}.` },
          { tipo: 'p', texto: 'Se quiser manter o cadastro, é só entrar na sua conta antes dessa data. Se não, você não precisa fazer nada.' },
          { tipo: 'botao', texto: 'Manter meu cadastro' },
          { tipo: 'p', texto: 'Depois da exclusão, você vai precisar de um novo convite para se cadastrar.' },
          { tipo: 'nota', texto: AJUDA },
        ],
      }
    case 'cadastro-reaberto':
      return {
        assunto: 'O seu cadastro na YNA voltou para análise',
        preheader: 'A equipe vai rever as suas informações.',
        blocos: [
          { tipo: 'p', texto: `Olá, ${nome}.` },
          { tipo: 'p', texto: 'A equipe da YNA reabriu a análise do seu cadastro. Você não precisa fazer nada agora.' },
          { tipo: 'p', texto: 'Avisamos você por e-mail sobre o próximo passo, ou se precisarmos de alguma informação. A reabertura não garante a aprovação.' },
          { tipo: 'botao', texto: 'Acompanhar meu cadastro' },
          { tipo: 'nota', texto: AJUDA },
        ],
      }
    case 'entrevista-reaberta':
      return {
        assunto: 'Vamos combinar uma nova data para a sua entrevista',
        preheader: 'A equipe da YNA reativou o seu cadastro.',
        blocos: [
          { tipo: 'p', texto: `Olá, ${nome}.` },
          { tipo: 'p', texto: 'A equipe da YNA reativou o seu cadastro, que volta para a etapa de entrevista.' },
          { tipo: 'p', texto: 'Entramos em contato para combinar a data e o horário. Se preferir, responda este e-mail com os dias em que você pode.' },
          { tipo: 'p', texto: 'A reativação não garante a aprovação, que depende da entrevista.' },
          { tipo: 'nota', texto: AJUDA },
        ],
      }
    case 'entrevista-desmarcada': {
      const e = ctx.entrevista
      return {
        assunto: 'Sua entrevista na YNA foi desmarcada',
        preheader: 'Avisamos você quando houver uma nova data.',
        blocos: [
          { tipo: 'p', texto: `Olá, ${nome}.` },
          { tipo: 'p', texto: `Precisamos desmarcar a sua entrevista${e ? ` de ${fmtData(e.data)}, às ${e.hora}` : ''}. Pedimos desculpas pela mudança.` },
          { tipo: 'p', texto: 'O seu cadastro continua aprovado e guardado. Entramos em contato para combinar uma nova data quando o processo for retomado.' },
          { tipo: 'nota', texto: AJUDA },
        ],
      }
    }
    case 'entrevistador-desmarcada': {
      const e = ctx.entrevista
      return {
        assunto: `Entrevista com ${ctx.nome} desmarcada`,
        preheader: 'Pode liberar o horário na sua agenda.',
        blocos: [
          { tipo: 'p', texto: 'Olá.' },
          { tipo: 'p', texto: `A entrevista com ${ctx.nome}${e ? `, em ${fmtData(e.data)}, às ${e.hora},` : ''} foi desmarcada. Pode liberar o horário na sua agenda.` },
        ],
      }
    }
    case 'processo-suspenso':
      return {
        assunto: 'O seu processo na YNA está suspenso por enquanto',
        preheader: 'O seu cadastro continua guardado e os prazos estão parados.',
        blocos: [
          { tipo: 'p', texto: `Olá, ${nome}.` },
          { tipo: 'p', texto: 'A YNA suspendeu, por enquanto, a entrada de novos profissionais da sua área. Por isso, o seu processo fica parado na etapa em que está.' },
          { tipo: 'p', texto: 'O seu cadastro continua guardado e nenhum prazo corre nesse período. Se o processo for retomado, avisamos você por e-mail.' },
          { tipo: 'nota', texto: AJUDA },
        ],
      }
    case 'processo-retomado':
      return {
        assunto: 'O seu processo na YNA foi retomado',
        preheader: 'Você continua na mesma etapa em que estava.',
        blocos: [
          { tipo: 'p', texto: `Olá, ${nome}.` },
          { tipo: 'p', texto: 'A YNA retomou o processo para profissionais da sua área, e o seu cadastro continua na mesma etapa em que estava.' },
          { tipo: 'p', texto: 'Se havia um prazo em andamento, ele foi estendido pelos dias da suspensão. Entre na plataforma para ver o próximo passo.' },
          { tipo: 'botao', texto: 'Acompanhar meu cadastro' },
          { tipo: 'nota', texto: AJUDA },
        ],
      }
    case 'conta-inativada':
      return {
        assunto: 'Sua conta na YNA foi inativada',
        preheader: 'Você não aparece mais para novos atendimentos.',
        blocos: [
          { tipo: 'p', texto: `Olá, ${nome}.` },
          { tipo: 'p', texto: 'A sua conta de profissional na YNA foi inativada. Você deixa de aparecer para os beneficiários e não recebe novos atendimentos.' },
          ...(ctx.mensagem ? [{ tipo: 'recado' as const, titulo: 'Recado da equipe', texto: ctx.mensagem }] : []),
          { tipo: 'p', texto: 'Se tiver dúvidas ou quiser voltar a atender, fale com a equipe.' },
          { tipo: 'nota', texto: AJUDA },
        ],
      }
    case 'conta-reativada':
      return {
        assunto: 'Sua conta na YNA foi reativada',
        preheader: 'Você volta a aparecer para os beneficiários.',
        blocos: [
          { tipo: 'p', texto: `Olá, ${nome}.` },
          { tipo: 'p', texto: 'A sua conta de profissional na YNA está ativa de novo. Confira a sua agenda e o seu perfil antes de voltar a atender.' },
          { tipo: 'botao', texto: 'Acessar minha conta' },
          { tipo: 'nota', texto: AJUDA },
        ],
      }
    case 'plataforma-aberta':
      return {
        assunto: 'A YNA abriu para os atendimentos',
        preheader: 'Confirme a sua agenda e o seu perfil para aparecer para os beneficiários.',
        blocos: [
          { tipo: 'p', texto: `Olá, ${nome}.` },
          { tipo: 'p', texto: 'Chegou a hora: a plataforma da YNA está aberta para os atendimentos.' },
          { tipo: 'p', texto: 'Desde o seu cadastro, a sua rotina pode ter mudado. Antes de aparecer para os beneficiários, confirme os horários em que pode atender e revise o seu perfil. Leva poucos minutos.' },
          { tipo: 'botao', texto: 'Confirmar minha agenda' },
          { tipo: 'p', texto: 'Enquanto você não confirmar, o seu perfil não aparece para os beneficiários.' },
          { tipo: 'nota', texto: AJUDA },
        ],
      }
  }
}

/* Régua de quem criou a conta e não enviou o cadastro. O texto muda conforme o
   ponto em que a pessoa parou; todos trazem o link para não receber mais. */
function lembreteCadastro(nome: string, ctx: EmailContexto): EmailMontado {
  const a = ctx.andamento ?? { etapa: 0, total: 11, nomeEtapa: 'Dados pessoais', itens: [] }
  const ponto = `na etapa ${a.etapa + 1} de ${a.total}, ${a.nomeEtapa}`
  const itens = enumerar(a.itens.map(minuscula))
  const faltam = a.total - a.etapa
  const soItens = !!a.completas && a.itens.length > 0
  const soEnviar = !!a.completas && !a.itens.length
  const montar = (assunto: string, preheader: string, corpo: EmailBloco[], botao = 'Continuar meu cadastro'): EmailMontado => ({
    assunto, preheader,
    blocos: [{ tipo: 'p', texto: `Olá, ${nome}.` }, ...corpo, { tipo: 'botao', texto: botao }, { tipo: 'nota', texto: AJUDA }, { tipo: 'link', texto: 'Não quero mais receber estes lembretes' }],
  })
  const p = (texto: string): EmailBloco => ({ tipo: 'p', texto })
  switch (ctx.lembrete) {
    case 2:
      if (a.completas) return montar('Veja o que falta no seu cadastro', 'Falta pouco para enviar.', [
        p(soEnviar ? 'Você preencheu todas as etapas. Falta só revisar e enviar o cadastro para a análise da YNA.' : 'Você preencheu todas as etapas. Para enviar o cadastro para a análise da YNA, falta só:'),
        ...(soItens ? [{ tipo: 'recado' as const, titulo: 'Para enviar', texto: a.itens.join('\n') }] : []),
      ], soEnviar ? 'Revisar e enviar' : 'Enviar o que falta')
      return montar('Veja o que falta no seu cadastro', `${faltam === 1 ? 'Falta 1 etapa' : `Faltam ${faltam} etapas`} para enviar.`, [
        p(`${faltam === 1 ? 'Falta 1 etapa' : `Faltam ${faltam} etapas`} para você enviar o seu cadastro para a análise da YNA.`),
        ...(DOCUMENTOS_ETAPA[a.etapa] || itens ? [{ tipo: 'lista' as const, itens: [
          ...(DOCUMENTOS_ETAPA[a.etapa] ? [{ titulo: 'Para a próxima etapa, tenha em mãos', texto: DOCUMENTOS_ETAPA[a.etapa] }] : []),
          ...(itens ? [{ titulo: 'Você deixou para depois', texto: itens }] : []),
        ] }] : []),
        ...(ETAPAS_COM_ADIAVEL.includes(a.etapa) ? [p('Não está com algum arquivo? Siga em frente e marque "Enviar depois". Você completa antes de enviar o cadastro.')] : []),
      ])
    case 3:
      return montar('Podemos ajudar com o seu cadastro?', 'Responda este e-mail e a equipe da YNA ajuda você.', [
        p(a.completas ? `O seu cadastro continua salvo. ${soItens ? `Para enviar, falta só: ${itens}.` : 'Falta só revisar e enviar.'} Ficou com alguma dúvida ou teve dificuldade com um documento, a câmera ou o vídeo?`
          : `O seu cadastro continua salvo ${ponto}. Ficou com alguma dúvida ou teve dificuldade com um documento, a câmera ou o vídeo?`),
        p(`Responda este e-mail ou fale com a equipe pelo WhatsApp. Atendemos de ${minuscula(CONTATO_YNA.horario)}.`),
        ...(!a.completas && a.etapa <= ETAPA_EMPRESA ? [{ tipo: 'recado' as const, titulo: 'Ainda não tem empresa?', texto: 'Você pode enviar o cadastro assim mesmo e informar a empresa depois, se for aprovado.' }] : []),
      ])
    case 4:
      return montar(itens ? 'Já conseguiu os documentos que faltavam?' : 'Seu cadastro na YNA continua aberto', 'O seu cadastro continua salvo.', [
        p(itens ? `Sabemos que alguns documentos demoram. Se você já conseguiu os que faltavam (${itens}), é só entrar e enviar. O resto do cadastro continua como você deixou.`
          : a.completas ? 'Você preencheu todas as etapas. Falta só revisar e enviar o cadastro.'
          : `O seu cadastro continua salvo ${ponto}. Você pode terminar quando quiser, aos poucos.`),
      ])
    case 5:
      return montar('Último lembrete sobre o seu cadastro', 'Depois deste, não enviamos mais lembretes.', [
        p('Este é o nosso último lembrete sobre o seu cadastro na YNA.'),
        p(`Se ainda quiser participar, entre e continue de onde parou. O cadastro fica guardado${ctx.prazo ? ` até ${fmtData(ctx.prazo)}` : ' por 6 meses depois do seu último acesso'}, e avisamos você antes de excluir os dados.`),
        p('Se não for o momento, você não precisa fazer nada. Para excluir os seus dados agora, responda este e-mail.'),
      ])
    default:
      return montar('Seu cadastro na YNA está salvo', 'Continue de onde parou, quando for melhor para você.', a.completas ? [
        p(`Você preencheu todas as etapas do seu cadastro na YNA. ${soItens ? `Para enviar, falta só: ${itens}.` : 'Falta só revisar e enviar.'}`),
        p('Quando puder, entre com o seu e-mail e a sua senha para concluir.'),
      ] : [
        p(`Você começou o seu cadastro na YNA e parou ${ponto}. Está tudo salvo.`),
        p('Quando puder, entre com o seu e-mail e a sua senha para continuar do mesmo ponto.'),
      ])
  }
}
