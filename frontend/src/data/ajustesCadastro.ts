import type { MngCampoCadastro, MngTipoProfissional, PendenciaCadastro, PendenciaSecao, PendenciaValor, ProCadastro, ProDiaDisponibilidade, RodadaAjuste } from '../types'
import { camposHabilitacao } from './tiposProfissional'

/* Idas e vindas do cadastro do profissional — módulo neutro, usado pelo
   Manager (pendenciar, devolver, conferir) e pelo profissional (corrigir).
   Regras (decisões de 02/12/2026):
   - o profissional vê e altera só os campos pendenciados;
   - prazo de 15 dias por rodada, com lembretes no 7º e no 14º dia;
   - sem resposta no prazo, o cadastro expira; ao voltar, o profissional
     escolhe retomar ou começar do zero (validação com o cliente pendente);
   - sem limite de rodadas; o pedido é texto livre;
   - comunicação pelo sistema apenas por e-mail. */

/** "Hoje" do protótipo — a mesma data de referência do Manager (MNG_TODAY).
   Fica aqui, e não importada do mngMock, para o mock poder usar este módulo. */
export const HOJE = '2026-06-26'
export const PRAZO_AJUSTE_DIAS = 15
export const LEMBRETES_AJUSTE_DIAS = [7, 14]

export const somaDias = (iso: string, dias: number) => {
  const d = new Date(`${iso}T12:00:00`)
  d.setDate(d.getDate() + dias)
  return d.toISOString().slice(0, 10)
}
export const diasEntre = (de: string, ate: string) =>
  Math.round((new Date(`${ate}T12:00:00`).getTime() - new Date(`${de}T12:00:00`).getTime()) / 86400000)
/** Dias úteis (segunda a sexta) depois de `de`, até `ate` inclusive. Sem feriados no protótipo. */
export const diasUteisEntre = (de: string, ate: string) => {
  let n = 0
  for (let d = somaDias(de, 1); d <= ate; d = somaDias(d, 1)) { const w = new Date(`${d}T12:00:00`).getDay(); if (w !== 0 && w !== 6) n++ }
  return n
}
/** Data que fica `n` dias úteis depois de `iso`. */
export const somaDiasUteis = (iso: string, n: number) => {
  let d = iso
  for (let i = 0; i < n;) { d = somaDias(d, 1); const w = new Date(`${d}T12:00:00`).getDay(); if (w !== 0 && w !== 6) i++ }
  return d
}
/** Prazo da YNA para analisar o cadastro enviado (ou os ajustes recebidos). */
export const SLA_ANALISE_DIAS_UTEIS = 3
/** Faltas na entrevista: na segunda, a YNA não remarca mais. */
export const ENTREVISTA_MAX_FALTAS = 2
/** Canal de ajuda do profissional durante o cadastro. */
export const CONTATO_YNA = { whatsapp: '(11) 4000-2026', whatsappLink: 'https://wa.me/551140002026', email: 'cadastro@yna.care', horario: 'Segunda a sexta, das 9h às 18h' }

export const fmtData = (iso?: string) => (iso ? iso.slice(0, 10).split('-').reverse().join('/') : '—')

export const SECAO_LABEL: Record<PendenciaSecao, string> = {
  identidade: 'Dados pessoais e identidade', habilitacao: 'Habilitação', experiencia: 'Experiência',
  empresa: 'Empresa e dados bancários', atuacao: 'Atuação', disponibilidade: 'Disponibilidade',
  'perfil-publico': 'Perfil público', video: 'Vídeo de apresentação',
}

/** Pendências que ainda impedem a aprovação. */
export const pendenciaEmAberto = (p: PendenciaCadastro) => p.status === 'rascunho' || p.status === 'aberta' || p.status === 'respondida'
export const rodadaAtual = (rodadas: RodadaAjuste[]): RodadaAjuste | undefined => rodadas[rodadas.length - 1]
/** Rodada enviada, sem resposta e com o prazo vencido. */
export const rodadaExpirada = (r: RodadaAjuste | undefined, hoje = HOJE) => !!r && !r.respondidaEm && hoje > r.prazo

/* ── Valor de cada alvo no cadastro ── */

export function lerAlvo(c: ProCadastro, alvo: string): PendenciaValor {
  const [tipo, chave] = alvo.split(':')
  if (tipo === 'perfil') return c.perfil[chave]
  if (tipo === 'conta') return String(c[chave as 'nomeCompleto' | 'cpf' | 'telefone' | 'email'] ?? '')
  if (tipo === 'empresa') return String(c[chave as 'cnpj' | 'razaoSocial' | 'cartaoCnpj' | 'banco' | 'agencia' | 'conta' | 'pixChave'] ?? '')
  if (tipo === 'formacao') return c.formacoes.find((f) => f.id === chave)?.comprovante
  if (tipo === 'disponibilidade') return c.disponibilidade.atendimento
  if (tipo === 'video') return c.videoApresentacao?.nome
  return undefined
}

export function aplicarAlvo(c: ProCadastro, alvo: string, v: PendenciaValor): ProCadastro {
  const [tipo, chave] = alvo.split(':')
  if (tipo === 'perfil') return { ...c, perfil: { ...c.perfil, [chave]: v as string | string[] } }
  if (tipo === 'conta' || tipo === 'empresa') return { ...c, [chave]: v as string }
  if (tipo === 'formacao') return { ...c, formacoes: c.formacoes.map((f) => (f.id === chave ? { ...f, comprovante: v as string } : f)) }
  if (tipo === 'disponibilidade') return { ...c, disponibilidade: { ...c.disponibilidade, atendimento: v as Record<string, ProDiaDisponibilidade> } }
  if (tipo === 'video') return { ...c, videoApresentacao: { nome: String(v) } }
  return c
}

const vazio = (v: PendenciaValor) => v === undefined || v === '' || (Array.isArray(v) && v.length === 0)
/** A correção conta quando há valor e, em campos de dado, ele mudou em relação ao que foi pendenciado. */
export const correcaoValida = (p: PendenciaCadastro, v: PendenciaValor) =>
  // Arquivo: a correção começa vazia, então qualquer envio novo conta (o nome pode se repetir).
  !vazio(v) && (p.campo.tipo === 'file' || JSON.stringify(v) !== JSON.stringify(p.valorInformado))

/** Campo "de arquivo": a correção é enviar outro documento. */
export const pedeArquivo = (c: MngCampoCadastro) => c.tipo === 'file'

/* ── Exemplo do lado do profissional (protótipo) ──
   Simula o pedido de ajuste que a YNA faria sobre o cadastro enviado. */
export function ajusteDemo(c: ProCadastro, tipo: MngTipoProfissional): { rodada: RodadaAjuste; pendencias: PendenciaCadastro[] } {
  const hab = camposHabilitacao(tipo)
  const campo = (id: string) => hab.find((x) => x.id === id)!
  const rodada: RodadaAjuste = {
    numero: 1, enviadaEm: HOJE, prazo: somaDias(HOJE, PRAZO_AJUSTE_DIAS), por: 'Adriana Küster',
    mensagem: 'Seu cadastro está quase pronto. Falta só regularizar os dois itens abaixo para seguirmos para a entrevista.',
  }
  const base = { rodada: 1, status: 'aberta' as const, por: 'Adriana Küster', em: HOJE, secao: 'habilitacao' as const }
  const pendencias: PendenciaCadastro[] = tipo.exigeConselho ? [
    { ...base, id: 'pd-1', alvo: 'perfil:conselho-certidao', campo: campo('conselho-certidao'), valorInformado: c.perfil['conselho-certidao'] || 'certidao-regularidade.pdf',
      pedido: `A certidão enviada foi emitida há mais de 30 dias. Emita uma nova certidão de regularidade no site do ${tipo.conselho} e envie aqui.` },
    { ...base, id: 'pd-2', alvo: 'perfil:conselho-inscricao', campo: campo('conselho-inscricao'), valorInformado: c.perfil['conselho-inscricao'],
      pedido: 'A data de inscrição não confere com a que aparece na certidão. Confira a data na certidão e corrija.' },
  ] : []
  return { rodada, pendencias }
}

/* Exemplo de pedido de ajuste na EMPRESA enviada depois da aprovação (protótipo). */
export function ajusteDemoEmpresa(c: ProCadastro): { rodada: RodadaAjuste; pendencias: PendenciaCadastro[] } {
  const rodada: RodadaAjuste = {
    numero: 1, enviadaEm: HOJE, prazo: somaDias(HOJE, PRAZO_AJUSTE_DIAS), por: 'Adriana Küster',
    mensagem: 'Falta pouco! Ajuste os itens abaixo e você fica habilitado para atender.',
  }
  const base = { rodada: 1, status: 'aberta' as const, por: 'Adriana Küster', em: HOJE, secao: 'empresa' as const }
  return {
    rodada,
    pendencias: [
      { ...base, id: 'pe-1', alvo: 'empresa:cartaoCnpj', campo: { id: 'cartaoCnpj', label: 'Cartão CNPJ', tipo: 'file', obrigatorio: true, visibilidade: 'interno' },
        valorInformado: c.cartaoCnpj ?? 'cartao-cnpj.pdf',
        pedido: 'O cartão CNPJ enviado tem mais de 90 dias. Emita um novo no site da Receita Federal e envie aqui.' },
      { ...base, id: 'pe-2', alvo: 'empresa:conta', campo: { id: 'conta', label: 'Conta com dígito', tipo: 'text', obrigatorio: true, visibilidade: 'interno' },
        valorInformado: c.conta,
        pedido: 'Esta conta está no seu CPF. Informe uma conta no nome da empresa: é para ela que a YNA faz os pagamentos.' },
    ],
  }
}
