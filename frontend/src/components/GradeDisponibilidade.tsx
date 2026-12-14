import { Icon } from '@iconify/react'
import { PRO_DIAS_SEMANA } from '../data/proMock'
import { HORARIOS_CONFIGURAVEIS, diasPermitidos, horariosDoDia } from '../data/diasAtendimento'
import type { MngDiasAtendimento, ProDiaDisponibilidade } from '../types'

type Grade = Record<string, ProDiaDisponibilidade>

const PERIODOS = [
  { label: 'Manhã', de: 0, ate: 11 },
  { label: 'Tarde', de: 12, ate: 17 },
  { label: 'Noite', de: 18, ate: 23 },
]
const hora = (t: string) => Number(t.slice(0, 2))

/** Grade vazia (todos os dias desligados). */
export const gradeVazia = (): Grade => Object.fromEntries(PRO_DIAS_SEMANA.map((d) => [d, { active: false, times: [] }]))
/** Total de horários marcados nos dias ativos. */
export const totalSlots = (g: Grade) => PRO_DIAS_SEMANA.reduce((n, d) => n + (g[d]?.active ? g[d].times.length : 0), 0)

/* Disponibilidade semanal em slots de 1 hora: o profissional liga os dias
   e marca os horários de início dos atendimentos em cada um. Atalhos:
   marcar/limpar um período inteiro e repetir os horários de um dia nos
   outros dias ativos. Só aparecem os dias e horários que o tipo de
   profissional permite (`dias`). O máximo diário não trava a grade: só avisa
   que o limite vale para os agendamentos. */
export function GradeDisponibilidade({ value, onChange, dias, minimoHoras, maximoDia }: {
  value: Grade; onChange: (g: Grade) => void; dias: MngDiasAtendimento; minimoHoras?: number; maximoDia?: number
}) {
  const liberados = diasPermitidos(dias)
  const dia = (d: string): ProDiaDisponibilidade => value[d] ?? { active: false, times: [] }
  const setDia = (d: string, patch: Partial<ProDiaDisponibilidade>) => onChange({ ...value, [d]: { ...dia(d), ...patch } })
  const ordenar = (ts: string[]) => HORARIOS_CONFIGURAVEIS.filter((t) => ts.includes(t))

  const toggleDia = (d: string) => setDia(d, { active: !dia(d).active })
  const toggleHora = (d: string, t: string) => {
    const ts = dia(d).times
    setDia(d, { times: ts.includes(t) ? ts.filter((x) => x !== t) : ordenar([...ts, t]) })
  }
  const togglePeriodo = (d: string, horas: string[]) => {
    const ts = dia(d).times
    const todos = horas.every((t) => ts.includes(t))
    setDia(d, { times: todos ? ts.filter((t) => !horas.includes(t)) : ordenar([...ts, ...horas]) })
  }
  const repetir = (origem: string) => {
    const times = dia(origem).times
    onChange(Object.fromEntries(PRO_DIAS_SEMANA.map((d) => [d, d !== origem && dia(d).active ? { ...dia(d), times: times.filter((t) => horariosDoDia(dias, d).includes(t)) } : dia(d)])))
  }

  const ativos = liberados.filter((d) => dia(d).active)
  const total = totalSlots(value)
  const atingiu = !minimoHoras || total >= minimoHoras

  return (
    <div className="flex flex-col gap-4">
      {/* Mínimo semanal do tipo: fica preso no topo enquanto ele marca os horários. */}
      {minimoHoras ? (
        <div className="sticky top-0 z-20 -mx-1 -my-2 bg-surface px-1 py-2">
        <div role="status" className={`rounded-lg border px-4 py-3 ${atingiu ? 'border-success/30 bg-success-bg' : 'border-border bg-surface'}`}>
          <div className="flex items-center justify-between gap-3 text-[13px]">
            <span className={`flex items-center gap-1.5 font-medium ${atingiu ? 'text-success-ink' : 'text-ink'}`}>
              <Icon icon={atingiu ? 'ph:check-circle-bold' : 'ph:clock-bold'} width={16} aria-hidden />
              {atingiu ? 'Mínimo semanal atingido' : total === 0 ? `Mínimo de ${minimoHoras} horas por semana` : `${minimoHoras - total === 1 ? 'Falta 1 hora' : `Faltam ${minimoHoras - total} horas`} para o mínimo semanal`}
            </span>
            <span className="shrink-0 font-mono text-[12.5px] text-ink-secondary">{total} de {minimoHoras} h</span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-pill bg-surface-2" role="progressbar" aria-valuemin={0} aria-valuemax={minimoHoras} aria-valuenow={Math.min(total, minimoHoras)} aria-label="Horas semanais marcadas">
            <div className={`h-full rounded-pill transition-all ${atingiu ? 'bg-success' : 'bg-primary'}`} style={{ width: `${Math.min(100, (total / minimoHoras) * 100)}%` }} />
          </div>
        </div>
        </div>
      ) : null}
      {maximoDia ? (
        <div className="flex items-start gap-2 rounded-lg border border-border bg-surface-2 px-4 py-3 text-[13px] leading-snug text-ink-secondary">
          <Icon icon="ph:info-bold" width={16} className="mt-0.5 shrink-0 text-ink-muted" aria-hidden />
          <p>Você pode marcar todos os horários que tem disponíveis. A plataforma limita os agendamentos a <strong className="font-semibold text-ink">{maximoDia} {maximoDia === 1 ? 'atendimento' : 'atendimentos'} por dia</strong>, mesmo que você marque mais horários.</p>
        </div>
      ) : null}
      {/* 1. Dias */}
      <div>
        <p className="mb-1.5 text-[13px] font-semibold text-ink">Dias da semana</p>
        <div className="flex flex-wrap gap-2">
          {liberados.map((d) => {
            const on = dia(d).active
            return (
              <button key={d} type="button" onClick={() => toggleDia(d)} aria-pressed={on}
                className={`min-w-[52px] rounded-pill border-[1.5px] px-3.5 py-1.5 font-heading text-[13px] font-medium transition-colors ${on ? 'border-primary bg-primary-50 text-primary dark:text-primary-300' : 'border-border bg-surface text-ink-secondary hover:border-border-strong hover:text-ink'}`}>
                {d}
              </button>
            )
          })}
        </div>
      </div>

      {/* 2. Horários de cada dia */}
      {ativos.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border px-4 py-5 text-center text-[13px] text-ink-muted">Selecione os dias em que você pode atender para marcar os horários.</p>
      ) : (
        <div className="flex flex-col gap-3">
          <p className="text-[12.5px] text-ink-secondary">Marque o horário de início de cada atendimento. Cada horário corresponde a um atendimento de até 1 hora.</p>
          {ativos.map((d) => {
            const ts = dia(d).times
            return (
              <div key={d} className="rounded-lg border border-border bg-surface p-4">
                <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="font-heading text-sm font-semibold text-ink">{d}</span>
                  <span className={`font-mono text-[11.5px] ${ts.length ? 'text-ink-secondary' : 'text-warning-ink'}`}>{ts.length ? `${ts.length} horário(s)` : 'nenhum horário marcado'}</span>
                  {ts.length > 0 && ativos.length > 1 && (
                    <button type="button" onClick={() => repetir(d)} className="ml-auto inline-flex items-center gap-1 text-[12px] font-medium text-primary hover:underline dark:text-primary-300">
                      <Icon icon="ph:copy-bold" width={13} aria-hidden /> Repetir nos outros dias
                    </button>
                  )}
                </div>
                <div className="flex flex-col gap-2.5">
                  {PERIODOS.map((p) => {
                    const horas = horariosDoDia(dias, d).filter((t) => hora(t) >= p.de && hora(t) <= p.ate)
                    if (!horas.length) return null
                    const todos = horas.every((t) => ts.includes(t))
                    return (
                      <div key={p.label} className="flex flex-col gap-1.5 sm:flex-row sm:items-start sm:gap-3">
                        {/* Turno e o atalho que marca (ou limpa) todos os horários dele. */}
                        <div className="flex shrink-0 items-center justify-between gap-2 sm:w-[104px] sm:flex-col sm:items-start sm:gap-0.5 sm:pt-1">
                          <span className="text-[12.5px] font-semibold text-ink">{p.label}</span>
                          {horas.length > 1 && (
                            <button type="button" onClick={() => togglePeriodo(d, horas)}
                              title={todos ? `Desmarcar todos os horários da ${p.label.toLowerCase()}` : `Marcar todos os horários da ${p.label.toLowerCase()}`}
                              aria-label={`${d}: ${todos ? 'desmarcar' : 'marcar'} todos os horários da ${p.label.toLowerCase()}`}
                              className="inline-flex items-center gap-1 whitespace-nowrap py-1 text-[12px] font-medium text-primary hover:underline dark:text-primary-300">
                              <Icon icon={todos ? 'ph:x-bold' : 'ph:checks-bold'} width={13} aria-hidden /> {todos ? 'Limpar' : 'Marcar todos'}
                            </button>
                          )}
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {horas.map((t) => {
                            const on = ts.includes(t)
                            return (
                              <button key={t} type="button" onClick={() => toggleHora(d, t)} aria-pressed={on} aria-label={`${d} ${t}`}
                                className={`rounded-pill border-[1.5px] px-2.5 py-1 font-mono text-[12.5px] transition-colors ${on ? 'border-primary bg-primary text-white' : 'border-border bg-surface text-ink-secondary hover:border-border-strong'}`}>
                                {t}
                              </button>
                            )
                          })}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
