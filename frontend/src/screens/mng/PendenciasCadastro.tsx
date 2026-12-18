import { useEffect, useState, type ReactNode } from 'react'
import { Icon } from '@iconify/react'
import { Button } from '../../components/Button'
import { Modal } from '../../components/Modal'
import { Popover } from '../../components/Popover'
import { CampoTipoValor, ehImagemArquivo } from '../../components/CamposTipo'
import { EmailPreview } from '../../components/EmailPreview'
import { totalSlots } from '../../components/GradeDisponibilidade'
import { mngProfissionalService } from '../../services/mng'
import { SECAO_LABEL, diasEntre, fmtData, pendenciaEmAberto, rodadaAtual, HOJE } from '../../data/ajustesCadastro'
import { EMAIL_TEMPLATE_LABEL, montarEmail } from '../../data/emailsProfissional'
import type { EmailEnviado, MngCampoCadastro, MngProfissionalDetalhe, PendenciaCadastro, PendenciaSecao, PendenciaValor, ProDiaDisponibilidade } from '../../types'

/* Idas e vindas do cadastro, no Manager:
   - cada campo da análise pode ser "pendenciado" com um pedido em texto livre;
   - as pendências ficam em rascunho até "Devolver para ajuste", que as envia
     numa rodada, com prazo de 15 dias e e-mail ao profissional;
   - quando o profissional reenvia, cada campo mostra antes → depois, para
     aceitar a correção ou manter a pendência (que vai para a próxima rodada). */

const inputCls = 'w-full rounded border-[1.5px] border-border bg-surface px-3 py-2 text-sm text-ink outline-none focus:border-primary'
export const ancoraCampo = (alvo: string) => `pend-${alvo.replace(/[^a-z0-9-]/gi, '-')}`

/** Valor compacto (antes/depois): miniatura para arquivo, horas para a disponibilidade. */
export function ValorCompacto({ campo, alvo, v }: { campo: MngCampoCadastro; alvo: string; v: PendenciaValor }) {
  if (alvo === 'disponibilidade') {
    const g = (v ?? {}) as Record<string, ProDiaDisponibilidade>
    const dias = Object.values(g).filter((d) => d?.active && d.times.length).length
    return <p className="text-[13px] text-ink"><strong className="font-semibold">{totalSlots(g)} h</strong> por semana, em {dias} dia{dias === 1 ? '' : 's'}</p>
  }
  if (campo.tipo === 'file') {
    const s = typeof v === 'string' ? v : ''
    if (!s) return <p className="text-[13px] text-ink-muted">Não enviado</p>
    return ehImagemArquivo(s)
      ? <img src={s} alt="" className="h-20 w-auto max-w-full rounded-md border border-border bg-surface object-contain" />
      : <p className="flex items-center gap-1.5 text-[13px] text-ink"><Icon icon="ph:file-text-bold" width={15} className="text-primary dark:text-primary-300" aria-hidden />{s.startsWith('data:') ? 'Arquivo enviado' : s}</p>
  }
  return <CampoTipoValor c={campo} v={v as string | string[] | undefined} />
}

/** Abre, de qualquer lugar (ex.: a lista da coluna de análise), o popover da
   pendência de um campo: rola até o campo e dispara o evento que ele escuta. */
export function abrirPendencia(alvo: string) {
  document.getElementById(ancoraCampo(alvo))?.scrollIntoView({ block: 'center', behavior: 'smooth' })
  window.setTimeout(() => window.dispatchEvent(new CustomEvent('yna:abrir-pendencia', { detail: alvo })), 350)
}

const MARCADOR: Record<'nenhuma' | PendenciaCadastro['status'], { icon: string; cls: string; titulo: string }> = {
  nenhuma: { icon: 'ph:flag-bold', cls: 'text-ink-muted hover:bg-warning-bg hover:text-warning-ink', titulo: 'Registrar pendência' },
  rascunho: { icon: 'ph:warning-circle-fill', cls: 'text-warning hover:bg-warning-bg', titulo: 'Pendência registrada' },
  aberta: { icon: 'ph:hourglass-medium-fill', cls: 'text-warning hover:bg-warning-bg', titulo: 'Aguardando o profissional' },
  respondida: { icon: 'ph:chat-circle-dots-fill', cls: 'text-primary hover:bg-primary-50 dark:text-primary-300', titulo: 'Corrigido pelo profissional' },
  aceita: { icon: 'ph:check-circle-fill', cls: 'text-success hover:bg-success-bg', titulo: 'Correção aceita' },
  mantida: { icon: 'ph:flag-bold', cls: 'text-ink-muted', titulo: 'Pendência mantida' },
}

/** Rótulos curtos do marcador na conferência (cabe ao lado do seletor do painel). */
const CURTO: Record<'nenhuma' | PendenciaCadastro['status'], string> = {
  nenhuma: 'Pendenciar', rascunho: 'Pendência', aberta: 'Com o profissional', respondida: 'Corrigido', aceita: 'Aceita', mantida: 'Pendenciar',
}

/** Pendência atual de um campo (a em aberto ou, se não houver, a última). */
export const pendenciaDoCampo = (d: MngProfissionalDetalhe, alvo: string) => {
  const doCampo = d.analise.pendencias.filter((x) => x.alvo === alvo && x.status !== 'mantida')
  const atual: PendenciaCadastro | undefined = doCampo.find(pendenciaEmAberto) ?? doCampo[doCampo.length - 1]
  return { atual, anteriores: doCampo.filter((x) => x !== atual) }
}

type PropsMarcador = {
  d: MngProfissionalDetalhe; secao: PendenciaSecao; alvo: string; campo: MngCampoCadastro; valor: PendenciaValor
  editavel: boolean; onMudou: () => Promise<void>
}

/** Ícone de pendência de um campo + popover. Sem pendência, é uma bandeira
   para registrar; com pendência, vira o ícone do estado e o popover mostra o
   pedido (editar, remover) ou a conferência da correção.
   `escuro`: para fundos escuros (conferência em tela cheia), com texto. */
export function MarcadorPendencia({ d, secao, alvo, campo, valor, editavel, onMudou, escuro }: PropsMarcador & { escuro?: boolean }) {
  const { atual, anteriores } = pendenciaDoCampo(d, alvo)
  const [aberto, setAberto] = useState(false)
  const [botao, setBotao] = useState<HTMLButtonElement | null>(null)

  useEffect(() => {
    if (escuro) return // a conferência não responde aos atalhos da coluna
    const ouvir = (e: Event) => { if ((e as CustomEvent<string>).detail === alvo) setAberto(true) }
    window.addEventListener('yna:abrir-pendencia', ouvir)
    return () => window.removeEventListener('yna:abrir-pendencia', ouvir)
  }, [alvo, escuro])

  const estado: 'nenhuma' | PendenciaCadastro['status'] = atual ? atual.status : 'nenhuma'
  if (estado === 'nenhuma' && !editavel) return null
  const m = MARCADOR[estado]

  return (
    <>
      {escuro ? (
        <button ref={setBotao} type="button" onClick={() => setAberto((v) => !v)} aria-expanded={aberto} aria-haspopup="dialog" aria-label={`${m.titulo}: ${campo.label}`}
          className={`inline-flex h-7 shrink-0 items-center gap-1.5 rounded-md px-2 text-[12px] font-semibold transition-colors ${estado === 'nenhuma' ? 'text-white/70 hover:bg-white/10 hover:text-white' : estado === 'aceita' ? 'bg-success/20 text-[#7ee0b0]' : estado === 'respondida' ? 'bg-primary/30 text-white' : 'bg-warning/25 text-[#ffd27a]'} ${aberto ? 'ring-2 ring-white/40' : ''}`}>
          <Icon icon={m.icon} width={15} aria-hidden /> {CURTO[estado]}
        </button>
      ) : (
        <button ref={setBotao} type="button" onClick={() => setAberto((v) => !v)} aria-expanded={aberto} aria-haspopup="dialog"
          aria-label={`${m.titulo}: ${campo.label}`} title={m.titulo}
          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition-colors ${m.cls} ${aberto ? 'ring-2 ring-primary/40' : ''}`}>
          <Icon icon={m.icon} width={estado === 'nenhuma' ? 14 : 17} aria-hidden />
        </button>
      )}
      <Popover anchor={botao} open={aberto} onClose={() => setAberto(false)} label={`Pendência: ${campo.label}`}>
        <ConteudoPendencia d={d} secao={secao} alvo={alvo} campo={campo} valor={valor} atual={atual} anteriores={anteriores}
          editavel={editavel} onMudou={onMudou} onFechar={() => setAberto(false)} />
      </Popover>
    </>
  )
}

/** Campo da análise com o marcador de pendência: um ícone ao lado do rótulo
   (ou do cartão do documento). */
export function PendenciaCampo({ rotulo = true, span, children, ...props }: PropsMarcador & {
  /** false: o próprio conteúdo já mostra o nome (ex.: cartão de documento). */
  rotulo?: boolean; span?: boolean; children: ReactNode
}) {
  const { atual } = pendenciaDoCampo(props.d, props.alvo)
  const emAberto = atual && pendenciaEmAberto(atual)
  const marcador = <MarcadorPendencia {...props} />
  return (
    <div id={ancoraCampo(props.alvo)} className={`scroll-mt-24 ${span ? 'col-span-2' : ''}`}>
      {rotulo ? (
        <>
          <div className="-my-1 flex min-h-7 items-center gap-0.5 text-[11px] uppercase tracking-wide text-ink-muted">
            <span className={emAberto ? 'font-semibold text-warning-ink' : undefined}>{props.campo.label}</span>
            {marcador}
          </div>
          <div className="mt-1">{children}</div>
        </>
      ) : (
        <div className="flex items-center gap-1.5">
          <div className="min-w-0 flex-1">{children}</div>
          {marcador}
        </div>
      )}
    </div>
  )
}

function ConteudoPendencia({ d, secao, alvo, campo, valor, atual, anteriores, editavel, onMudou, onFechar }: {
  d: MngProfissionalDetalhe; secao: PendenciaSecao; alvo: string; campo: MngCampoCadastro; valor: PendenciaValor
  atual?: PendenciaCadastro; anteriores: PendenciaCadastro[]; editavel: boolean; onMudou: () => Promise<void>; onFechar: () => void
}) {
  // Formulário: nova pendência, edição do pedido ou "manter" (nova rodada).
  const [form, setForm] = useState<'nova' | 'editar' | 'manter' | null>(!atual || atual.status === 'aceita' ? (editavel ? 'nova' : null) : null)
  const [texto, setTexto] = useState(form === 'editar' ? atual?.pedido ?? '' : '')
  const [ocupado, setOcupado] = useState(false)
  const rodada = atual && d.analise.rodadas.find((r) => r.numero === atual.rodada)

  const exec = async (fn: () => Promise<unknown>, fechar = true) => {
    setOcupado(true)
    await fn()
    await onMudou()
    setOcupado(false)
    if (fechar) onFechar()
  }
  const salvar = () => exec(() => form === 'nova'
    ? mngProfissionalService.pendenciar(d.id, { secao, alvo, campo, valorInformado: valor, pedido: texto }, d.fase)
    : form === 'editar' && atual ? mngProfissionalService.editarPendencia(d.id, atual.id, texto, d.fase)
    : atual ? mngProfissionalService.conferirPendencia(d.id, atual.id, 'manter', texto, d.fase) : Promise.resolve())

  const cabecalho = (
    <div className="mb-2 flex items-start justify-between gap-2">
      <div className="min-w-0">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">{SECAO_LABEL[secao]}</p>
        <p className="font-heading text-[14px] font-semibold leading-snug text-ink">{campo.label}</p>
      </div>
      <button type="button" onClick={onFechar} aria-label="Fechar" className="-mr-1 -mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-ink-muted hover:bg-surface-hover hover:text-ink"><Icon icon="ph:x-bold" width={14} aria-hidden /></button>
    </div>
  )

  if (form) {
    const titulos = { nova: 'O que o profissional precisa corrigir?', editar: 'Editar a pendência', manter: 'O que ainda precisa ser corrigido?' }
    return (
      <div>
        {cabecalho}
        {form === 'manter' && atual?.resposta && <AntesDepois p={atual} />}
        <label className="block">
          <span className="mb-1 block text-[12.5px] font-semibold text-ink">{titulos[form]}</span>
          <textarea rows={3} autoFocus value={texto} onChange={(e) => setTexto(e.target.value)} className={inputCls}
            placeholder={campo.tipo === 'file' ? 'Ex.: o documento está cortado. Envie uma foto com as bordas aparecendo.' : 'Ex.: a data não confere com a certidão. Confira e corrija.'} />
          <span className="mt-1 block text-[11.5px] leading-snug text-ink-muted">
            {form === 'manter' ? 'Vira uma nova pendência, enviada na próxima devolução.' : 'O profissional lê este texto no e-mail e na tela de ajustes.'}
          </span>
        </label>
        <div className="mt-3 flex justify-end gap-2">
          <Button size="sm" variant="ghost" onClick={() => (form === 'nova' || !atual ? onFechar() : setForm(null))}>Cancelar</Button>
          <Button size="sm" iconLeft="ph:flag-bold" disabled={!texto.trim() || ocupado || (form === 'editar' && texto.trim() === atual?.pedido)} onClick={() => void salvar()}>
            {form === 'nova' ? 'Registrar pendência' : form === 'editar' ? 'Salvar' : 'Manter pendência'}
          </Button>
        </div>
      </div>
    )
  }
  if (!atual) return <div>{cabecalho}<p className="text-[12.5px] text-ink-secondary">Sem pendência neste campo.</p></div>

  const status: Record<PendenciaCadastro['status'], { texto: string; cls: string }> = {
    rascunho: { texto: 'Registrada · vai na próxima devolução', cls: 'text-warning-ink' },
    aberta: { texto: `Com o profissional · rodada ${atual.rodada}${rodada ? ` · até ${fmtData(rodada.prazo)}` : ''}`, cls: 'text-warning-ink' },
    respondida: { texto: `Corrigido pelo profissional · rodada ${atual.rodada}`, cls: 'text-primary dark:text-primary-300' },
    aceita: { texto: `Correção aceita · rodada ${atual.rodada}`, cls: 'text-success-ink' },
    mantida: { texto: 'Pendência mantida', cls: 'text-ink-muted' },
  }
  return (
    <div>
      {cabecalho}
      <p className={`mb-1 text-[12px] font-semibold ${status[atual.status].cls}`}>{status[atual.status].texto}</p>
      <p className="whitespace-pre-line rounded-lg bg-warning-bg px-3 py-2 text-[13px] leading-snug text-ink">{atual.pedido}</p>
      {atual.resposta && <AntesDepois p={atual} />}
      {anteriores.length > 0 && <p className="mt-2 text-[11.5px] text-ink-muted">{anteriores.length === 1 ? '1 pendência anterior' : `${anteriores.length} pendências anteriores`} neste campo.</p>}

      {editavel && atual.status === 'rascunho' && (
        <div className="mt-3 flex justify-end gap-2">
          <Button size="sm" variant="ghost" iconLeft="ph:trash-bold" disabled={ocupado} onClick={() => void exec(() => mngProfissionalService.editarPendencia(d.id, atual.id, null, d.fase))}>Remover</Button>
          <Button size="sm" variant="secondary" iconLeft="ph:pencil-simple-bold" onClick={() => { setTexto(atual.pedido); setForm('editar') }}>Editar</Button>
        </div>
      )}
      {editavel && atual.status === 'respondida' && (
        <div className="mt-3 flex justify-end gap-2">
          <Button size="sm" variant="ghost" iconLeft="ph:flag-bold" onClick={() => { setTexto(''); setForm('manter') }}>Manter pendência</Button>
          <Button size="sm" iconLeft="ph:check-bold" disabled={ocupado} onClick={() => void exec(() => mngProfissionalService.conferirPendencia(d.id, atual.id, 'aceitar', undefined, d.fase))}>Aceitar correção</Button>
        </div>
      )}
      {editavel && atual.status === 'aceita' && (
        <div className="mt-3 flex justify-end">
          <Button size="sm" variant="ghost" iconLeft="ph:flag-bold" onClick={() => { setTexto(''); setForm('nova') }}>Registrar nova pendência</Button>
        </div>
      )}
    </div>
  )
}

function AntesDepois({ p }: { p: PendenciaCadastro }) {
  if (!p.resposta) return null
  return (
    <>
      <div className="mt-2.5 grid grid-cols-2 gap-2">
        <div className="min-w-0 rounded-md bg-surface-2 p-2">
          <p className="mb-1 text-[10.5px] font-semibold uppercase tracking-wide text-ink-muted">Antes</p>
          <ValorCompacto campo={p.campo} alvo={p.alvo} v={p.valorInformado} />
        </div>
        <div className="min-w-0 rounded-md bg-primary-50 p-2">
          <p className="mb-1 text-[10.5px] font-semibold uppercase tracking-wide text-primary dark:text-primary-300">Depois</p>
          <ValorCompacto campo={p.campo} alvo={p.alvo} v={p.resposta.valor} />
        </div>
      </div>
      {p.resposta.comentario && (
        <p className="mt-2 flex items-start gap-1.5 text-[12.5px] leading-snug text-ink-secondary"><Icon icon="ph:chat-circle-text-bold" width={14} className="mt-0.5 shrink-0" aria-hidden /> “{p.resposta.comentario}”</p>
      )}
    </>
  )
}

/** Rodadas de ajuste e e-mails ao profissional (enviados e agendados). */
export function ComunicacaoCard({ d }: { d: MngProfissionalDetalhe }) {
  const [aberto, setAberto] = useState<EmailEnviado | null>(null)
  const todos = [...d.analise.emails].sort((a, b) => a.em.localeCompare(b.em))
  const emails = todos.filter((e) => !e.para)
  const aEquipe = todos.filter((e) => e.para)
  if (!todos.length && !d.analise.rodadas.length) return null
  const rodada = rodadaAtual(d.analise.rodadas)
  const linha = (e: EmailEnviado) => (
    <li key={e.id}>
      <button type="button" onClick={() => setAberto(e)} className={`flex w-full items-center gap-2 rounded px-1.5 py-1.5 text-left text-[12.5px] transition-colors hover:bg-surface-hover ${e.cancelado ? 'opacity-60' : ''}`}>
          <Icon icon={e.cancelado ? 'ph:prohibit-bold' : e.agendado ? 'ph:clock-bold' : 'ph:envelope-simple-bold'} width={15} className={e.agendado && !e.cancelado ? 'text-warning-ink' : 'text-ink-muted'} aria-hidden />
          <span className={`min-w-0 flex-1 truncate text-ink ${e.cancelado ? 'line-through' : ''}`}>{EMAIL_TEMPLATE_LABEL[e.template]}</span>
          <span className="shrink-0 text-[11px] text-ink-muted">{e.cancelado ? 'cancelado' : e.agendado ? `agendado ${fmtData(e.em)}` : fmtData(e.em)}</span>
        </button>
    </li>
  )

  return (
    <section className="rounded-lg border border-border bg-surface p-4">
      <h3 className="mb-0.5 font-heading text-[14px] font-semibold text-ink">E-mails ao profissional</h3>
      <p className="mb-2.5 text-[12px] text-ink-secondary">Enviados para {d.cadastro.email}</p>
      <ol className="flex flex-col gap-1">{emails.map(linha)}</ol>
      {aEquipe.length > 0 && (
        <div className="mt-3 border-t border-border pt-3">
          <h3 className="mb-1.5 font-heading text-[14px] font-semibold text-ink">E-mails aos entrevistadores</h3>
          <ol className="flex flex-col gap-1">{aEquipe.map(linha)}</ol>
        </div>
      )}
      {rodada && !rodada.respondidaEm && d.status === 'requer-ajuste' && (
        <p className="mt-2 text-[11.5px] leading-snug text-ink-muted">Lembretes no 7º e no 14º dia do prazo. São cancelados se o profissional responder antes.</p>
      )}
      <Modal open={!!aberto} title={aberto ? EMAIL_TEMPLATE_LABEL[aberto.template] : ''} onClose={() => setAberto(null)} size="lg">
        {aberto && <EmailPreview email={emailDe(d, aberto)} para={aberto.para?.join(', ') ?? d.cadastro.email} em={aberto.em} agendado={aberto.agendado} equipe={!!aberto.para} />}
      </Modal>
    </section>
  )
}

/** Monta o e-mail com os dados da análise (pendências da rodada, prazo, motivo). */
export function emailDe(d: MngProfissionalDetalhe, e: Pick<EmailEnviado, 'template' | 'rodada' | 'em' | 'motivo'> & Partial<Pick<EmailEnviado, 'entrevista' | 'prazo'>>) {
  const r = d.analise.rodadas.find((x) => x.numero === e.rodada)
  const daRodada = d.analise.pendencias.filter((p) => p.rodada === e.rodada && p.status !== 'rascunho')
  // Lembrete: só o que ainda está com o profissional.
  const pend = (e.template === 'lembrete-ajuste' ? daRodada.filter((p) => p.status === 'aberta' || p.status === 'respondida') : daRodada)
    .map((p) => ({ campo: p.campo.label, pedido: p.pedido }))
  return montarEmail(e.template, { nome: d.nome, pendencias: pend, prazo: e.prazo ?? r?.prazo, rodada: e.rodada, enviadoEm: e.em, mensagem: e.template.startsWith('conta-') ? e.motivo : r?.mensagem, motivo: e.motivo, entrevista: e.entrevista })
}

/** Situação de um cadastro aguardando ajuste ou com o prazo vencido. */
export function SituacaoAjuste({ d }: { d: MngProfissionalDetalhe }) {
  const r = rodadaAtual(d.analise.rodadas)
  if (!r) return null
  const expirado = d.status === 'expirado'
  const abertas = d.analise.pendencias.filter((p) => p.rodada === r.numero && p.status === 'aberta').length
  const faltam = diasEntre(HOJE, r.prazo)
  return (
    <section className={`rounded-lg border p-4 ${expirado ? 'border-border bg-surface-2' : 'border-warning/30 bg-warning-bg'}`}>
      <p className={`flex items-center gap-2 font-heading text-[14px] font-semibold ${expirado ? 'text-ink' : 'text-warning-ink'}`}>
        <Icon icon={expirado ? 'ph:timer-bold' : 'ph:arrow-u-up-left-bold'} width={17} aria-hidden />
        {expirado ? `Prazo expirado em ${fmtData(r.prazo)}` : `Aguardando ajuste · rodada ${r.numero}`}
      </p>
      <p className="mt-1 text-[12.5px] leading-snug text-ink">
        {expirado
          ? `O profissional não enviou ${abertas === 1 ? 'o ajuste pedido' : `os ${abertas} ajustes pedidos`} em ${fmtData(r.enviadaEm)}. Ao voltar, ele escolhe retomar o cadastro, com um novo prazo, ou começar do zero.`
          : `${abertas === 1 ? '1 campo enviado' : `${abertas} campos enviados`} em ${fmtData(r.enviadaEm)}. Prazo até ${fmtData(r.prazo)} (${faltam <= 0 ? 'termina hoje' : faltam === 1 ? 'falta 1 dia' : `faltam ${faltam} dias`}).`}
      </p>
      {r.mensagem && <p className="mt-2 border-t border-warning/20 pt-2 text-[12px] leading-snug text-ink-secondary">Recado enviado: “{r.mensagem}”</p>}
    </section>
  )
}
