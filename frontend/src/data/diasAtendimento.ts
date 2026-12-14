import { PRO_DIAS_SEMANA } from './proMock'
import type { MngDiasAtendimento, ProDiaDisponibilidade } from '../types'

/* Dias e horários em que cada tipo de profissional pode atender, definidos no
   Manager (MNG-20). `inicio` e `fim` são horários de início: com fim 21:00, o
   último atendimento começa às 21h e vai até as 22h. */

const hhmm = (h: number) => `${String(h).padStart(2, '0')}:00`

/** Horários oferecidos ao configurar o tipo (05h às 23h). */
export const HORARIOS_CONFIGURAVEIS = Array.from({ length: 19 }, (_, i) => hhmm(5 + i))
export const INICIO_PADRAO = '07:00'
export const FIM_PADRAO = '21:00'
export const DIA_NOME: Record<string, string> = { Seg: 'Segunda', Ter: 'Terça', Qua: 'Quarta', Qui: 'Quinta', Sex: 'Sexta', Sáb: 'Sábado', Dom: 'Domingo' }

/** Padrão de um tipo novo: segunda a sábado, das 7h às 21h. Domingo é exceção. */
export const diasAtendimentoPadrao = (): MngDiasAtendimento =>
  Object.fromEntries(PRO_DIAS_SEMANA.map((d) => [d, { ativo: d !== 'Dom', inicio: INICIO_PADRAO, fim: FIM_PADRAO }]))

/** Horários de início permitidos num dia (vazio = o tipo não atende nesse dia). */
export const horariosDoDia = (dias: MngDiasAtendimento, d: string): string[] => {
  const x = dias[d]
  return x?.ativo ? HORARIOS_CONFIGURAVEIS.filter((t) => t >= x.inicio && t <= x.fim) : []
}
export const diasPermitidos = (dias: MngDiasAtendimento) => PRO_DIAS_SEMANA.filter((d) => horariosDoDia(dias, d).length > 0)

/** Até que horas vai o último atendimento do dia (início + 1 hora). */
export const fimDoUltimo = (fim: string) => `${(Number(fim.slice(0, 2)) + 1) % 24}h`

/** Remove da grade os dias e horários que o tipo não permite (ou deixou de permitir). */
export const ajustarGrade = (grade: Record<string, ProDiaDisponibilidade>, dias: MngDiasAtendimento): Record<string, ProDiaDisponibilidade> =>
  Object.fromEntries(PRO_DIAS_SEMANA.map((d) => {
    const ok = horariosDoDia(dias, d)
    const g = grade[d] ?? { active: false, times: [] }
    return [d, { active: g.active && ok.length > 0, times: g.times.filter((t) => ok.includes(t)) }]
  }))

/** Resumo em uma linha, juntando dias seguidos com o mesmo horário.
    Ex.: "Seg a Sex, 7h às 21h · Sáb, 8h às 12h" */
export function resumoDias(dias: MngDiasAtendimento): string {
  const grupos: { de: string; ate: string; i: number; faixa: string }[] = []
  PRO_DIAS_SEMANA.forEach((d, i) => {
    const x = dias[d]
    if (!x?.ativo) return
    const faixa = `${Number(x.inicio.slice(0, 2))}h às ${Number(x.fim.slice(0, 2))}h`
    const ultimo = grupos[grupos.length - 1]
    if (ultimo && ultimo.faixa === faixa && ultimo.i === i - 1) { ultimo.ate = d; ultimo.i = i }
    else grupos.push({ de: d, ate: d, i, faixa })
  })
  return grupos.map((g) => `${g.de === g.ate ? g.de : `${g.de} a ${g.ate}`}, ${g.faixa}`).join(' · ') || 'Nenhum dia'
}
