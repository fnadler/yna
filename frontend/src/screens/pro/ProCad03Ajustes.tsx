import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Icon } from '@iconify/react'
import { Button } from '../../components/Button'
import { FlowCabecalho, FlowCard, FlowNav, FlowProgresso } from '../../components/CardFlow'
import { CampoTipoInput } from '../../components/CamposTipo'
import { CapturaArquivo } from '../../components/CapturaArquivo'
import { SelfieCamera } from '../../components/SelfieCamera'
import { FotoPerfil } from '../../components/FotoPerfil'
import { GradeDisponibilidade } from '../../components/GradeDisponibilidade'
import { VideoApresentacao } from '../../components/VideoApresentacao'
import { usePro } from '../../contexts/ProContext'
import { HOJE, SECAO_LABEL, aplicarAlvo, correcaoValida, diasEntre, fmtData } from '../../data/ajustesCadastro'
import { ajusteDoProfissional } from '../../data/contasProfissional'
import { mngProfissionalDetalhe } from '../../data/mngMock'
import { ajustarGrade } from '../../data/diasAtendimento'
import { tipoProfissionalAtivo } from '../../data/tiposProfissional'
import { ValorCompacto } from '../mng/PendenciasCadastro'
import { CadastroExistente, useCadastroExistente } from './CadastroExistente'
import type { PendenciaCadastro, PendenciaValor, ProDiaDisponibilidade } from '../../types'

/* PRO-CAD-03 — Ajustes no cadastro, em etapas:
   1) apresentação, com o mesmo conteúdo do e-mail: as pendências, o pedido
      da YNA em cada uma, o recado geral e o prazo;
   2) uma etapa por pendência ("Pendência 1 de 2"): o que ele informou → o
      que a YNA pediu → o campo para corrigir. Só avança com a correção feita;
   3) ao enviar, a tela de andamento confirma ("Recebemos os seus ajustes").
   O resto do cadastro não aparece e não pode ser alterado.
   Protótipo: ?profissional=<id> abre com as pendências que a YNA enviou no
   Manager (ex.: p-9, Helena Duarte); o login faz o mesmo pelo e-mail. */
export function ProCad03Ajustes() {
  const [params] = useSearchParams()
  const id = params.get('profissional')
  const { ajuste, setAjuste, updateCadastro } = usePro()
  const [semDados, setSemDados] = useState(false)
  const pronto = !id || !!ajuste || semDados
  useEffect(() => {
    if (!id || ajuste) return
    const d = mngProfissionalDetalhe(id)
    const a = ajusteDoProfissional(id)
    if (!d || !a) { setSemDados(true); return }
    updateCadastro({ nomeCompleto: d.nome, email: d.email })
    setAjuste(a)
  }, [id, ajuste]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!pronto) return null
  return <TelaAjustes key={`${ajuste?.rodada.numero}-${ajuste?.situacao}`} />
}

function TelaAjustes() {
  const navigate = useNavigate()
  const { cadastro, setCadastro, ajuste, setAjuste } = usePro()
  const existente = useCadastroExistente()
  // -1 = apresentação; 0..n-1 = uma pendência por etapa.
  const [passo, setPasso] = useState(-1)
  // Texto e escolhas começam com o valor atual (para editar); arquivos, vazios (enviar outro).
  const [valores, setValores] = useState<Record<string, PendenciaValor>>(() =>
    Object.fromEntries((ajuste?.pendencias ?? []).map((p) => [p.id, p.campo.tipo === 'file' ? undefined
      : p.alvo === 'disponibilidade' ? ajustarGrade((p.valorInformado ?? {}) as Record<string, ProDiaDisponibilidade>, tipoProfissionalAtivo.diasAtendimento) : p.valorInformado])))
  const [comentarios, setComentarios] = useState<Record<string, string>>({})
  const [recado, setRecado] = useState('')

  if (ajuste?.situacao === 'expirado' && existente.situacao) {
    return <FlowCard><CadastroExistente situacao={existente.situacao} onContinuar={existente.continuar} onDoZero={existente.doZero} /></FlowCard>
  }
  if (!ajuste || ajuste.situacao !== 'aguardando') {
    return (
      <FlowCard>
        <FlowCabecalho rotulo="Ajustes no cadastro" titulo="Nenhum ajuste pendente" desc="Não há nada para corrigir no seu cadastro agora. Quando a equipe da YNA pedir algum ajuste, você recebe um e-mail." />
        <div className="flex flex-col gap-2">
          <Button fullWidth iconRight="ph:arrow-right-bold" onClick={() => navigate('/pro/cadastro/processo')}>Ver o andamento do cadastro</Button>
          <Button variant="ghost" fullWidth onClick={() => navigate('/pro/entrar')}>Entrar com outra conta</Button>
        </div>
      </FlowCard>
    )
  }

  const { rodada, pendencias } = ajuste
  const n = pendencias.length
  const ok = (p: PendenciaCadastro) => correcaoValida(p, valores[p.id])
  const faltam = diasEntre(HOJE, rodada.prazo)
  const prazoTxt = faltam > 1 ? `faltam ${faltam} dias` : faltam === 1 ? 'falta 1 dia' : 'termina hoje'
  const primeiroNome = cadastro.nomeCompleto.split(' ')[0]
  const daEmpresa = ajuste.fase === 'empresa'

  const enviar = () => {
    if (!pendencias.every(ok)) return
    // Grava as correções no cadastro e devolve para a análise da YNA.
    setCadastro(pendencias.reduce((c, p) => aplicarAlvo(c, p.alvo, valores[p.id]), cadastro))
    setAjuste({
      ...ajuste,
      situacao: 'enviado',
      rodada: { ...rodada, respondidaEm: HOJE, comentario: recado.trim() || undefined },
      pendencias: pendencias.map((p) => ({ ...p, status: 'respondida', resposta: { valor: valores[p.id], comentario: comentarios[p.id]?.trim() || undefined, em: HOJE } })),
    })
    navigate('/pro/cadastro/processo')
  }

  /* ── Apresentação: o conteúdo do e-mail ── */
  if (passo < 0) {
    return (
      <FlowCard>
        <FlowCabecalho
          rotulo={`${daEmpresa ? 'Ajustes na empresa' : 'Ajustes no cadastro'} · rodada ${rodada.numero}`}
          titulo={primeiroNome ? `${primeiroNome}, falta pouco para concluir` : 'Falta pouco para concluir'}
          desc={<>Revisamos {daEmpresa ? 'os dados da sua empresa' : 'o seu cadastro'} e precisamos que você ajuste {n === 1 ? 'um item' : `${n} itens`}. Só {n === 1 ? 'ele fica aberto' : 'eles ficam abertos'} para edição; o resto continua como você enviou.</>}
        />

        <div className="mb-5 flex items-center gap-2.5 rounded-lg bg-warning-bg px-3.5 py-2.5 text-[13.5px] text-ink">
          <Icon icon="ph:calendar-check-bold" width={18} className="shrink-0 text-warning-ink" aria-hidden />
          <span>Prazo: <strong className="font-semibold">até {fmtData(rodada.prazo)}</strong> ({prazoTxt})</span>
        </div>

        {rodada.mensagem && (
          <div className="mb-5 rounded-lg border-l-[3px] border-primary bg-primary-50 px-4 py-3">
            <p className="mb-0.5 text-[11.5px] font-semibold uppercase tracking-wide text-primary dark:text-primary-300">Recado da equipe</p>
            <p className="text-[13.5px] leading-relaxed text-ink">{rodada.mensagem}</p>
          </div>
        )}

        <p className="mb-2 text-[13px] font-semibold text-ink">O que precisa ser ajustado</p>
        <ol className="flex flex-col divide-y divide-border rounded-xl border border-border">
          {pendencias.map((p, i) => (
            <li key={p.id} className="flex gap-3 px-4 py-3">
              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary-50 font-heading text-[12px] font-bold text-primary dark:text-primary-300">{i + 1}</span>
              <div className="min-w-0">
                <p className="font-heading text-[14px] font-semibold leading-snug text-ink">{p.campo.label} <span className="font-sans text-[12px] font-normal text-ink-muted">· {SECAO_LABEL[p.secao]}</span></p>
                <p className="mt-0.5 text-[13px] leading-snug text-ink-secondary">{p.pedido}</p>
              </div>
            </li>
          ))}
        </ol>

        <Button size="lg" fullWidth className="mt-7" iconRight="ph:arrow-right-bold" onClick={() => setPasso(0)}>
          {n === 1 ? 'Corrigir o item' : `Começar pelo item 1 de ${n}`}
        </Button>
        <p className="mt-2 text-center text-[12px] text-ink-muted">Leva poucos minutos. Tenha em mãos os documentos pedidos.</p>
      </FlowCard>
    )
  }

  /* ── Uma pendência por etapa ── */
  const p = pendencias[passo]
  const ultimo = passo === n - 1
  return (
    <FlowCard key={passo}>
      <FlowProgresso passo={passo + 1} total={n} texto={`Pendência ${passo + 1} de ${n}`} />
      <FlowCabecalho rotulo={SECAO_LABEL[p.secao]} titulo={p.campo.label} />

      <div className="flex flex-col gap-2.5">
        <div className="min-w-0 rounded-lg bg-surface-2/70 p-3">
          <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-ink-muted">Você informou</p>
          <ValorCompacto campo={p.campo} alvo={p.alvo} v={p.valorInformado} />
        </div>
        <div className="min-w-0 rounded-lg border border-warning/30 bg-warning-bg p-3">
          <p className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-warning-ink"><Icon icon="ph:flag-bold" width={12} aria-hidden /> O que a YNA pediu</p>
          <p className="text-[13.5px] leading-snug text-ink">{p.pedido}</p>
        </div>
      </div>

      <div className="mt-5">
        <p className="mb-2 text-[13px] font-semibold text-ink">Corrija aqui</p>
        <Correcao p={p} valor={valores[p.id]} onChange={(v) => setValores((x) => ({ ...x, [p.id]: v }))} />
        {ok(p)
          ? <p className="mt-2 flex items-center gap-1.5 text-[12.5px] font-medium text-success-ink"><Icon icon="ph:check-circle-bold" width={15} aria-hidden /> Corrigido</p>
          : p.campo.tipo !== 'file' && p.alvo !== 'disponibilidade' && valores[p.id] !== undefined && <p className="mt-1.5 text-[12px] text-ink-muted">Altere o valor para enviar a correção.</p>}
      </div>

      <Comentario key={p.id} valor={comentarios[p.id] ?? ''} onChange={(v) => setComentarios((x) => ({ ...x, [p.id]: v }))} />

      {/* Recado geral, na última etapa, antes de enviar. */}
      {ultimo && (
        <label className="mt-5 block border-t border-border pt-5">
          <span className="mb-1.5 block text-[13px] font-semibold text-ink">Recado para a equipe <span className="font-normal text-ink-muted">(opcional)</span></span>
          <textarea rows={2} value={recado} onChange={(e) => setRecado(e.target.value)} className="w-full rounded border-[1.5px] border-border bg-surface px-3.5 py-2.5 text-sm text-ink outline-none focus:border-primary" placeholder="Ex.: a certidão nova saiu hoje." />
        </label>
      )}

      <FlowNav
        onAnterior={() => setPasso((x) => x - 1)}
        onProximo={() => (ultimo ? enviar() : setPasso((x) => x + 1))}
        proximo={ultimo ? 'Enviar ajustes' : 'Próxima pendência'}
        proximoIconLeft={ultimo ? 'ph:paper-plane-tilt-bold' : undefined}
        desabilitado={!ok(p) || (ultimo && !pendencias.every(ok))}
      />
    </FlowCard>
  )
}

/** O controle de correção certo para cada campo: câmera para a selfie, foto
   de perfil, captura de documento, grade de horários ou o campo do cadastro. */
function Correcao({ p, valor, onChange }: { p: PendenciaCadastro; valor: PendenciaValor; onChange: (v: PendenciaValor) => void }) {
  const chave = p.alvo.split(':')[1]
  const v = typeof valor === 'string' ? valor || undefined : undefined
  if (p.alvo === 'disponibilidade') {
    return <GradeDisponibilidade dias={tipoProfissionalAtivo.diasAtendimento} minimoHoras={tipoProfissionalAtivo.horasMinSemana} maximoDia={tipoProfissionalAtivo.horasMaxDia} value={(valor ?? {}) as Record<string, ProDiaDisponibilidade>} onChange={onChange} />
  }
  if (p.alvo === 'video') return <VideoApresentacao valor={v ? { nome: v } : undefined} onChange={(x) => onChange(x?.nome)} />
  if (chave === 'id-selfie') return <SelfieCamera valor={v} onChange={onChange} />
  if (chave === 'foto-perfil') return <FotoPerfil valor={v} onChange={onChange} />
  if (p.campo.tipo === 'file') {
    return <CapturaArquivo titulo={`Novo arquivo · ${p.campo.label}`} ajuda="PDF, JPG ou PNG, até 10 MB." valor={v} onChange={onChange} />
  }
  return <CampoTipoInput c={{ ...p.campo, label: 'Novo valor', ajuda: undefined, obrigatorio: true }} valor={valor as string | string[] | undefined} onChange={onChange} />
}

function Comentario({ valor, onChange }: { valor: string; onChange: (v: string) => void }) {
  const [aberto, setAberto] = useState(!!valor)
  if (!aberto) {
    return (
      <button type="button" onClick={() => setAberto(true)} className="mt-4 inline-flex items-center gap-1 text-[12.5px] font-medium text-ink-secondary hover:text-ink">
        <Icon icon="ph:chat-circle-text-bold" width={14} aria-hidden /> Explicar algo sobre este item
      </button>
    )
  }
  return (
    <label className="mt-4 block">
      <span className="mb-1 block text-[12.5px] font-semibold text-ink">Comentário <span className="font-normal text-ink-muted">(opcional)</span></span>
      <textarea rows={2} autoFocus value={valor} onChange={(e) => onChange(e.target.value)} className="w-full rounded border-[1.5px] border-border bg-surface px-3 py-2 text-sm text-ink outline-none focus:border-primary" placeholder="Ex.: a data estava digitada errada." />
    </label>
  )
}
