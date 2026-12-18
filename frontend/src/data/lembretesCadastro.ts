import type { MngConviteProfissional } from '../types'
import { ajustaDiaUtil, somaDias } from './ajustesCadastro'

/* Régua de lembretes a quem criou a conta e não enviou o cadastro (decisão de
   18/12/2026). Os dias contam do último acesso; cada lembrete sai uma única
   vez, em dia útil, com ao menos 2 dias entre um e outro. Voltar a acessar
   reinicia a contagem dos dias, não a sequência. */
export const LEMBRETES_CADASTRO = [
  { n: 1, dias: 1, intencao: 'Lembrar que está salvo' },
  { n: 2, dias: 3, intencao: 'Mostrar o que falta' },
  { n: 3, dias: 7, intencao: 'Oferecer ajuda da equipe' },
  { n: 4, dias: 14, intencao: 'Retomar quem esperava um documento' },
  { n: 5, dias: 30, intencao: 'Último lembrete' },
] as const
const INTERVALO_MINIMO_DIAS = 2
/** Cadastro sem envio: os dados são excluídos depois deste tempo sem acesso, com aviso antes. */
export const GUARDA_RASCUNHO_MESES = 6
export const AVISO_EXCLUSAO_DIAS = 15

export interface PassoRegua { n: number; intencao: string; em: string; enviado: boolean }
export interface Regua {
  passos: PassoRegua[]
  ultimo?: PassoRegua
  proximo?: PassoRegua
  /** Por que os próximos lembretes não saem. */
  parada?: 'nao-receber' | 'devolvido' | 'tipo-inativo'
  avisoExclusaoEm: string
  exclusaoEm: string
}

const somaMeses = (iso: string, meses: number) => {
  const [a, m, d] = iso.split('-').map(Number)
  const ultimoDia = new Date(a, m + meses, 0).getDate()
  const x = new Date(a, m - 1 + meses, Math.min(d, ultimoDia), 12)
  return x.toISOString().slice(0, 10)
}

export function reguaCadastro(c: MngConviteProfissional, hoje: string, tipoAtivo = true): Regua {
  const acesso = c.ultimoAcessoEm ?? c.contaCriadaEm ?? c.enviadoEm
  const anteriores = c.lembretesEnviados ?? []
  const fim = c.lembretesParadosEm
  const passos: PassoRegua[] = []
  let anterior: string | undefined
  for (const l of LEMBRETES_CADASTRO) {
    const feito = anteriores.find((x) => x.n === l.n)
    let em = feito?.em ?? ajustaDiaUtil(somaDias(acesso, l.dias))
    if (!feito && anterior && em < somaDias(anterior, INTERVALO_MINIMO_DIAS)) em = ajustaDiaUtil(somaDias(anterior, INTERVALO_MINIMO_DIAS))
    anterior = em
    passos.push({ n: l.n, intencao: l.intencao, em, enviado: em <= hoje && (!fim || em <= fim) })
  }
  const parada = c.lembretesParada ?? (tipoAtivo ? undefined : 'tipo-inativo')
  const exclusaoEm = somaMeses(acesso, GUARDA_RASCUNHO_MESES)
  return {
    passos, parada, exclusaoEm, avisoExclusaoEm: somaDias(exclusaoEm, -AVISO_EXCLUSAO_DIAS),
    ultimo: passos.filter((p) => p.enviado).pop(),
    proximo: parada ? undefined : passos.find((p) => !p.enviado),
  }
}

/** Lembrete único do convite não aberto: 2 dias antes de vencer. Se cair em dia não útil, é antecipado. */
export const lembreteConviteEm = (c: Pick<MngConviteProfissional, 'expiraEm'>) => ajustaDiaUtil(somaDias(c.expiraEm, -2), -1)
