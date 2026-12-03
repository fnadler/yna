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
  'aguardando-empresa': 'Aprovado · falta a empresa',
  'empresa-validada': 'Empresa conferida',
  'cadastro-reprovado': 'Encerramento (base de talentos)',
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
}

const primeiroNome = (n: string) => n.trim().split(/\s+/)[0] || n
const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`
const NOTA_PRIVACIDADE = 'Por segurança, este e-mail não traz os dados do seu cadastro. Para ver o que você informou, entre na plataforma pelo botão acima.'
const AJUDA = 'Ficou com dúvida? É só responder este e-mail.'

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
        // um registro interno da YNA.
        assunto: 'Sobre a sua candidatura na YNA',
        preheader: 'Seus dados ficam na nossa base de talentos.',
        blocos: [
          { tipo: 'p', texto: `Olá, ${nome}.` },
          { tipo: 'p', texto: 'Agradecemos o seu interesse em fazer parte da YNA e o tempo que você dedicou ao cadastro.' },
          { tipo: 'p', texto: 'Neste momento, não será possível incluir você no quadro de profissionais da plataforma.' },
          { tipo: 'p', texto: 'Seus dados ficam guardados na nossa base de talentos. Se surgir uma nova oportunidade, entraremos em contato com você.' },
          { tipo: 'p', texto: 'Desejamos sucesso na sua jornada.' },
        ],
      }
  }
}
