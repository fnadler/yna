import type { EmailProTemplate } from '../types'
import { fmtData, diasEntre } from './ajustesCadastro'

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
}

const primeiroNome = (n: string) => n.trim().split(/\s+/)[0] || n
const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`
const NOTA_PRIVACIDADE = 'Por segurança, este e-mail não traz os dados do seu cadastro. Para ver o que você informou, entre na plataforma pelo botão acima.'
const AJUDA = 'Ficou com dúvida? É só responder este e-mail ou falar com a equipe pelo WhatsApp (11) 4000-2026.'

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
        preheader: 'Falta só a empresa para você começar a atender.',
        blocos: [
          { tipo: 'p', texto: `Olá, ${nome}.` },
          { tipo: 'p', texto: 'Boas notícias: a equipe da YNA aprovou o seu cadastro e a sua entrevista.' },
          { tipo: 'p', texto: 'Para começar a atender, falta só a empresa. Quando ela estiver aberta, entre na plataforma e envie o cartão CNPJ e os dados da conta no nome dela. A equipe confere e libera você.' },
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
