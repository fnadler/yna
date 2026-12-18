import { Sheet } from '../../components/Sheet'
import { Badge } from '../../components/Badge'
import { nomesGraduacoes } from '../../data/tiposProfissional'
import { resumoDias } from '../../data/diasAtendimento'
import type { MngTipoComVinculos } from '../../services/mng'
import { AREA_LABEL, STATUS_TIPO_LABEL, STATUS_TIPO_TONE } from './tipoProfissionalUi'

/* Tipo de profissional em consulta, para quem tem só a permissão Ver. */
export function TipoProfissionalLeitura({ tipo: t, onClose }: { tipo: MngTipoComVinculos | null; onClose: () => void }) {
  const linhas: [string, string][] = t ? [
    ['Descrição', t.descricao || 'Sem descrição'],
    ['Área', AREA_LABEL[t.area]],
    ['Conselho de classe', t.exigeConselho ? t.conselho : 'Não exige'],
    ['Graduações aceitas', nomesGraduacoes(t.graduacoesAceitas).join(', ') || 'Nenhuma'],
    ['Duração do atendimento', `${t.duracaoMin} min`],
    ['Mínimo semanal', `${t.horasMinSemana} h`],
    ['Máximo por dia', `${t.horasMaxDia} atendimentos`],
    ['Dias e horários', resumoDias(t.diasAtendimento)],
  ] : []
  return (
    <Sheet open={t !== null} onClose={onClose} size="lg" icon="ph:identification-card-bold" title={t?.nome ?? 'Tipo de profissional'}>
      {t && (
        <div className="flex flex-col gap-5 px-5 py-6 lg:px-6">
          <div><Badge tone={STATUS_TIPO_TONE[t.status]}>{STATUS_TIPO_LABEL[t.status]}</Badge></div>
          <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
            {linhas.map(([k, v]) => <div key={k}><dt className="text-[12px] text-ink-muted">{k}</dt><dd className="mt-0.5 text-[13.5px] leading-snug text-ink">{v}</dd></div>)}
          </dl>
          <section>
            <h3 className="mb-2 font-heading text-[14px] font-semibold text-ink">Campos específicos</h3>
            {t.campos.length === 0 ? <p className="text-[13px] text-ink-secondary">Nenhum campo específico.</p> : (
              <ul className="flex flex-col gap-2">
                {t.campos.map((c) => (
                  <li key={c.id} className="rounded-lg border border-border px-3.5 py-3">
                    <p className="text-[13.5px] font-semibold text-ink">{c.label}</p>
                    <p className="text-[12px] text-ink-secondary">{[c.obrigatorio ? 'Obrigatório' : 'Opcional', c.visibilidade === 'publico' ? 'Perfil público' : 'Só a YNA vê', c.filtroManager && 'Filtro no Manager'].filter(Boolean).join(' · ')}</p>
                    {!!c.opcoes?.length && <p className="mt-1 text-[12.5px] leading-snug text-ink">{c.opcoes.join(', ')}</p>}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
    </Sheet>
  )
}
