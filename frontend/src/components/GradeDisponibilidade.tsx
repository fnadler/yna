import { Icon } from '@iconify/react'
import { PRO_DIAS_SEMANA, PRO_HORARIOS } from '../data/proMock'
import type { ProDiaDisponibilidade } from '../types'

type Grade = Record<string, ProDiaDisponibilidade>

const PERIODOS = [
  { label: 'Manhã', de: 7, ate: 11 },
  { label: 'Tarde', de: 12, ate: 17 },
  { label: 'Noite', de: 18, ate: 21 },
]
const hora = (t: string) => Number(t.slice(0, 2))
const doPeriodo = (p: (typeof PERIODOS)[number]) => PRO_HORARIOS.filter((t) => hora(t) >= p.de && hora(t) <= p.ate)

/** Grade vazia (todos os dias desligados). */
export const gradeVazia = (): Grade => Object.fromEntries(PRO_DIAS_SEMANA.map((d) => [d, { active: false, times: [] }]))
/** Total de horários marcados nos dias ativos. */
export const totalSlots = (g: Grade) => PRO_DIAS_SEMANA.reduce((n, d) => n + (g[d]?.active ? g[d].times.length : 0), 0)

/* Disponibilidade semanal em slots de 1 hora: o profissional liga os dias
   e marca os horários de início dos atendimentos em cada um. Atalhos:
   marcar/limpar um período inteiro e repetir os horários de um dia nos
   outros dias ativos. Com `maximoDia`, nenhum dia passa desse número de
   horários (o máximo de atendimentos por dia do tipo de profissional). */
export function GradeDisponibilidade({ value, onChange, minimoHoras, maximoDia }: { value: Grade; onChange: (g: Grade) => void; minimoHoras?: number; maximoDia?: number }) {
  const dia = (d: string): ProDiaDisponibilidade => value[d] ?? { active: false, times: [] }
  const setDia = (d: string, patch: Partial<ProDiaDisponibilidade>) => onChange({ ...value, [d]: { ...dia(d), ...patch } })
  const ordenar = (ts: string[]) => PRO_HORARIOS.filter((t) => ts.includes(t))

  const cheio = (ts: string[]) => !!maximoDia && ts.length >= maximoDia
  const toggleDia = (d: string) => setDia(d, { active: !dia(d).active })
  const toggleHora = (d: string, t: string) => {
    const ts = dia(d).times
    if (!ts.includes(t) && cheio(ts)) return
    setDia(d, { times: ts.includes(t) ? ts.filter((x) => x !== t) : ordenar([...ts, t]) })
  }
  const togglePeriodo = (d: string, horas: string[]) => {
    const ts = dia(d).times
    const todos = horas.every((t) => ts.includes(t))
    // Marcar o período inteiro respeita o máximo do dia: entram só os primeiros horários que cabem.
    const novos = horas.filter((t) => !ts.includes(t)).slice(0, maximoDia ? Math.max(0, maximoDia - ts.length) : undefined)
    setDia(d, { times: todos ? ts.filter((t) => !horas.includes(t)) : ordenar([...ts, ...novos]) })
  }
  const repetir = (origem: string) => {
    const times = dia(origem).times
    onChange(Object.fromEntries(PRO_DIAS_SEMANA.map((d) => [d, d !== origem && dia(d).active ? { ...dia(d), times: [...times] } : dia(d)])))
  }

  const ativos = PRO_DIAS_SEMANA.filter((d) => dia(d).active)
  const total = totalSlots(value)
  const atingiu = !minimoHoras || total >= minimoHoras

  return (
    <div className="flex flex-col gap-4">
      {/* Mínimo semanal do tipo de profissional */}
      {minimoHoras ? (
        <div className={`rounded-lg border px-4 py-3 ${atingiu ? 'border-success/30 bg-success-bg' : 'border-border bg-surface'}`}>
          <div className="flex items-center justify-between gap-3 text-[13px]">
            <span className={`flex items-center gap-1.5 font-medium ${atingiu ? 'text-success-ink' : 'text-ink'}`}>
              <Icon icon={atingiu ? 'ph:check-circle-bold' : 'ph:clock-bold'} width={16} aria-hidden />
              {atingiu ? 'Mínimo semanal atingido' : `Mínimo de ${minimoHoras} horas por semana`}
            </span>
            <span className="font-mono text-[12.5px] text-ink-secondary">{total} de {minimoHoras} h</span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-pill bg-surface-2" role="progressbar" aria-valuemin={0} aria-valuemax={minimoHoras} aria-valuenow={Math.min(total, minimoHoras)} aria-label="Horas semanais marcadas">
            <div className={`h-full rounded-pill transition-all ${atingiu ? 'bg-success' : 'bg-primary'}`} style={{ width: `${Math.min(100, (total / minimoHoras) * 100)}%` }} />
          </div>
        </div>
      ) : null}
      {/* 1. Dias */}
      <div>
        <p className="mb-1.5 text-[13px] font-semibold text-ink">Dias da semana</p>
        <div className="flex flex-wrap gap-2">
          {PRO_DIAS_SEMANA.map((d) => {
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
          <p className="text-[12.5px] text-ink-secondary">Marque o horário de início de cada atendimento. Cada horário corresponde a um atendimento de até 1 hora.{maximoDia ? ` Você pode marcar até ${maximoDia} horários por dia.` : ''}</p>
          {ativos.map((d) => {
            const ts = dia(d).times
            return (
              <div key={d} className="rounded-lg border border-border bg-surface p-4">
                <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="font-heading text-sm font-semibold text-ink">{d}</span>
                  <span className={`font-mono text-[11.5px] ${ts.length ? 'text-ink-secondary' : 'text-warning-ink'}`}>{ts.length ? `${ts.length}${maximoDia ? ` de ${maximoDia}` : ''} horário(s)` : 'nenhum horário marcado'}</span>
                  {cheio(ts) && <span className="rounded-pill bg-primary-50 px-2 py-0.5 text-[11px] font-medium text-primary dark:text-primary-300">Máximo do dia</span>}
                  {ts.length > 0 && ativos.length > 1 && (
                    <button type="button" onClick={() => repetir(d)} className="ml-auto inline-flex items-center gap-1 text-[12px] font-medium text-primary hover:underline dark:text-primary-300">
                      <Icon icon="ph:copy-bold" width={13} aria-hidden /> Repetir nos outros dias
                    </button>
                  )}
                </div>
                <div className="flex flex-col gap-2.5">
                  {PERIODOS.map((p) => {
                    const horas = doPeriodo(p)
                    const todos = horas.every((t) => ts.includes(t))
                    return (
                      <div key={p.label} className="flex flex-col gap-1.5 sm:flex-row sm:items-start sm:gap-3">
                        <button type="button" onClick={() => togglePeriodo(d, horas)} title={todos ? `Desmarcar ${p.label.toLowerCase()}` : `Marcar ${p.label.toLowerCase()} inteira`}
                          className="w-16 shrink-0 pt-1.5 text-left text-[12px] font-medium text-ink-muted underline decoration-dotted underline-offset-[3px] transition-colors hover:text-ink">
                          {p.label}
                        </button>
                        <div className="flex flex-wrap gap-1.5">
                          {horas.map((t) => {
                            const on = ts.includes(t)
                            const bloqueado = !on && cheio(ts)
                            return (
                              <button key={t} type="button" onClick={() => toggleHora(d, t)} aria-pressed={on} aria-label={`${d} ${t}`} disabled={bloqueado}
                                title={bloqueado ? `Máximo de ${maximoDia} horários por dia` : undefined}
                                className={`rounded-pill border-[1.5px] px-2.5 py-1 font-mono text-[12.5px] transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${on ? 'border-primary bg-primary text-white' : 'border-border bg-surface text-ink-secondary hover:border-border-strong'}`}>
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
