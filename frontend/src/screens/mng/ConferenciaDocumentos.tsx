import { useEffect, useMemo, useState } from 'react'
import { ehImagemArquivo } from '../../components/CamposTipo'
import { createPortal } from 'react-dom'
import { Icon } from '@iconify/react'
import { VerificacaoSecao, pendenciasDoGrupo } from './AnaliseCadastro'
import { itensVerificacao, VERIF_ITEM_LABEL } from '../../services/mng'
import { mngTiposProfissional } from '../../data/mngMock'
import { camposConta, camposDiplomaExtra, camposDocumentoIdentidade, camposExperiencia, camposGraduacao, camposHabilitacao, diplomaTemVerso, diplomaDoExterior, rotuloDiploma, documentoTemVerso } from '../../data/tiposProfissional'
import { lerAlvo } from '../../data/ajustesCadastro'
import { MarcadorPendencia } from './PendenciasCadastro'
import type { MngCampoCadastro, MngProfissionalDetalhe, MngVerifItem, MngVerifStatus, PendenciaSecao } from '../../types'

/* Conferência de documentos em tela cheia, por seção da análise. A tela
   divide em 1, 2 ou 3 painéis; cada painel mostra um documento (com zoom e
   rotação) ou os dados que o candidato declarou — para comparar documento
   com selfie, e dados declarados com diploma, certidão e certificados.
   A verificação da seção fica no rodapé, sem sair da tela. */

/** Campo do cadastro por trás de um documento ou de um dado — para pendenciar. */
type Ref = { secao: PendenciaSecao; alvo: string; campo: MngCampoCadastro }
type Linha = { label: string; valor: string; ref?: Ref }
/** video: o vídeo de apresentação (poster = foto do profissional; duração em segundos). */
type Doc = { id: string; titulo: string; src?: string; dados?: Linha[]; ref?: Ref; video?: { duracao?: number; poster?: string } }
/** Seções que têm documento, imagem ou vídeo para conferir em tela cheia. */
export const SECOES_CONFERENCIA: MngVerifItem[] = ['identidade', 'habilitacao', 'experiencia', 'video', 'empresa']
const fmtDur = (s?: number) => (s === undefined ? '' : `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`)
const fmt = (iso?: string) => (iso && /^\d{4}-\d{2}-\d{2}$/.test(iso) ? iso.split('-').reverse().join('/') : iso || '—')
const fmtMes = (s: string) => (s ? s.split('-').reverse().join('/') : '')
const ehImagem = ehImagemArquivo

/** Documentos e dados de cada seção, na ordem em que fazem sentido comparar. */
export function documentosDaSecao(d: MngProfissionalDetalhe, secao: MngVerifItem): { docs: Doc[]; padrao: string[] } {
  const c = d.cadastro
  const v = (k: string) => { const x = c.perfil[k]; return Array.isArray(x) ? x.join(', ') : x ?? '' }
  const tipo = mngTiposProfissional.find((t) => t.id === d.tipo)
  // Definições dos campos (as mesmas da análise), para a pendência usar o mesmo rótulo e tipo.
  const defs = tipo ? [...camposConta(tipo), ...camposHabilitacao(tipo), ...camposGraduacao(tipo), ...camposDiplomaExtra(), ...camposExperiencia(), ...camposDocumentoIdentidade()] : []
  const perfil = (s: PendenciaSecao, id: string, label?: string): Ref | undefined => {
    const c = defs.find((x) => x.id === id)
    return c && { secao: s, alvo: `perfil:${id}`, campo: label ? { ...c, label } : c }
  }
  const dado = (s: PendenciaSecao, alvo: string, label: string, t: MngCampoCadastro['tipo'] = 'text'): Ref =>
    ({ secao: s, alvo, campo: { id: alvo.split(':')[1], label, tipo: t, obrigatorio: true, visibilidade: 'interno' } })
  const linha = (label: string, valor: string, ref?: Ref): Linha => ({ label, valor, ref })
  const arquivo = (id: string, titulo: string, src?: string, ref?: Ref): Doc[] => (src ? [{ id, titulo, src, ref }] : [])
  const video: Doc[] = c.videoApresentacao ? [{
    id: 'video', titulo: 'Vídeo de apresentação', src: c.videoApresentacao.nome, video: { duracao: c.videoApresentacao.duracao, poster: d.fotoUrl },
    ref: { secao: 'video', alvo: 'video', campo: { id: 'video', label: 'Vídeo de apresentação', tipo: 'file', obrigatorio: true, visibilidade: 'publico' } },
  }] : []

  if (secao === 'identidade') {
    const docTipo = v('id-documento-tipo') || 'Documento'
    const docs: Doc[] = [
      { id: 'dados', titulo: 'Dados informados', dados: [
        linha('Nome completo', c.nomeCompleto, dado('identidade', 'conta:nomeCompleto', 'Nome completo')),
        linha('CPF', c.cpf, dado('identidade', 'conta:cpf', 'CPF')),
        linha('Data de nascimento', fmt(v('id-nascimento')), perfil('identidade', 'id-nascimento')),
        linha('Gênero', v('genero'), perfil('identidade', 'genero')),
        linha('Cidade', v('id-cidade'), perfil('identidade', 'id-cidade')),
        linha('Estado', v('id-uf'), perfil('identidade', 'id-uf')),
      ] },
      ...arquivo('doc-frente', `${docTipo} · frente`, v('id-documento'), perfil('identidade', 'id-documento')),
      ...(documentoTemVerso(docTipo) ? arquivo('doc-verso', `${docTipo} · verso`, v('id-documento-verso'), perfil('identidade', 'id-documento-verso')) : []),
      ...arquivo('selfie', 'Selfie', v('id-selfie'), perfil('identidade', 'id-selfie')),
      ...arquivo('foto-perfil', 'Foto de perfil', v('foto-perfil'), perfil('identidade', 'foto-perfil')),
      ...video,
    ]
    return { docs, padrao: ['dados', 'doc-frente', 'selfie'] }
  }
  if (secao === 'habilitacao') {
    const sigla = tipo?.conselho || 'Conselho'
    const docs: Doc[] = [
      { id: 'dados', titulo: 'Dados informados', dados: [
        linha('Nome completo', c.nomeCompleto, dado('identidade', 'conta:nomeCompleto', 'Nome completo')),
        ...(tipo?.exigeConselho ? [
          linha(`Número do ${sigla}`, v('c1'), perfil('habilitacao', 'c1')),
          linha(`UF do ${sigla}`, v('c2'), perfil('habilitacao', 'c2')),
          linha('Inscrito desde', fmt(v('conselho-inscricao')), perfil('habilitacao', 'conselho-inscricao')),
        ] : []),
        linha('Curso de graduação', v('grad-curso'), perfil('habilitacao', 'grad-curso')),
        linha('Instituição', v('grad-instituicao'), perfil('habilitacao', 'grad-instituicao')),
        linha('Conclusão', fmt(v('grad-conclusao')), perfil('habilitacao', 'grad-conclusao')),
      ] },
      ...arquivo('diploma-frente', diplomaTemVerso(v('grad-diploma-tipo')) ? `${rotuloDiploma(v('grad-diploma-tipo'))} · frente` : rotuloDiploma(v('grad-diploma-tipo')), v('grad-diploma'),
        perfil('habilitacao', 'grad-diploma', diplomaTemVerso(v('grad-diploma-tipo')) ? `${rotuloDiploma(v('grad-diploma-tipo'))} · frente` : rotuloDiploma(v('grad-diploma-tipo')))),
      ...(diplomaTemVerso(v('grad-diploma-tipo')) ? arquivo('diploma-verso', 'Diploma · verso', v('grad-diploma-verso'), perfil('habilitacao', 'grad-diploma-verso')) : []),
      ...(diplomaDoExterior(v('grad-diploma-tipo')) ? arquivo('revalidacao', 'Comprovante de revalidação', v('grad-revalidacao'), perfil('habilitacao', 'grad-revalidacao')) : []),
      ...(tipo?.exigeConselho ? arquivo('carteira', `Carteira do ${sigla}`, v('conselho-carteira'), perfil('habilitacao', 'conselho-carteira')) : []),
      ...arquivo('certidao', 'Certidão de regularidade', v('conselho-certidao'), perfil('habilitacao', 'conselho-certidao')),
    ]
    return { docs, padrao: ['dados', 'diploma-frente', diplomaTemVerso(v('grad-diploma-tipo')) ? 'diploma-verso' : 'certidao'] }
  }
  if (secao === 'experiencia') {
    const docs: Doc[] = [
      { id: 'dados', titulo: 'Dados informados', dados: [
        linha('Nome completo', c.nomeCompleto, dado('identidade', 'conta:nomeCompleto', 'Nome completo')),
        linha('Tempo de experiência', v('exp-anos'), perfil('experiencia', 'exp-anos')),
        linha('Já atende online', v('exp-online'), perfil('experiencia', 'exp-online')),
        ...c.formacoes.map((f) => linha(f.nivel, `${f.curso} · ${f.instituicao} · ${fmtMes(f.inicio)} a ${f.emAndamento ? 'em andamento' : fmtMes(f.fim)}`)),
      ] },
      ...arquivo('curriculo', 'Currículo', v('exp-curriculo'), perfil('experiencia', 'exp-curriculo')),
      ...c.formacoes.flatMap((f) => arquivo(`cert-${f.id}`, `Certificado · ${f.curso}`, f.comprovante, dado('experiencia', `formacao:${f.id}`, `Certificado · ${f.curso}`, 'file'))),
    ]
    const cert = c.formacoes.find((f) => f.comprovante)
    return { docs, padrao: ['dados', cert ? `cert-${cert.id}` : 'curriculo', 'curriculo'] }
  }
  if (secao === 'video') {
    const docs: Doc[] = [
      ...video,
      { id: 'dados', titulo: 'Dados informados', dados: [
        linha('Nome completo', c.nomeCompleto),
        linha('Formação', [v('grad-curso'), v('grad-instituicao')].filter(Boolean).join(' · ')),
        linha('Duração do vídeo', c.videoApresentacao?.duracao !== undefined ? `${fmtDur(c.videoApresentacao.duracao)} (esperado: 1:00 a 1:30)` : '—'),
        linha('Roteiro pedido', 'Nome e formação · áreas de saber e abordagem · como são as sessões e a metodologia · mensagem de acolhimento'),
      ] },
      ...arquivo('selfie', 'Selfie', v('id-selfie'), perfil('identidade', 'id-selfie')),
      ...arquivo('foto-perfil', 'Foto de perfil', v('foto-perfil'), perfil('identidade', 'foto-perfil')),
    ]
    return { docs, padrao: ['video', 'dados', 'selfie'] }
  }
  const docs: Doc[] = [
    { id: 'dados', titulo: 'Dados informados', dados: [
      linha('Candidato', c.nomeCompleto), linha('CPF', c.cpf),
      linha('CNPJ', c.cnpj, dado('empresa', 'empresa:cnpj', 'CNPJ')),
      linha('Razão social', c.razaoSocial, dado('empresa', 'empresa:razaoSocial', 'Razão social')),
    ] },
    ...arquivo('cartao', 'Cartão CNPJ', c.cartaoCnpj, { ...dado('empresa', 'empresa:cartaoCnpj', 'Cartão CNPJ', 'file'), campo: { id: 'cartaoCnpj', label: 'Cartão CNPJ', tipo: 'file', obrigatorio: true, visibilidade: 'interno' } }),
  ]
  return { docs, padrao: ['dados', 'cartao'] }
}

type Painel = { doc: string; zoom: number; rot: number }
const novoPainel = (doc: string): Painel => ({ doc, zoom: 1, rot: 0 })

export function ConferenciaDocumentos({ d, abrir, editavel, onFechar, onVerificar, onMudou }: {
  d: MngProfissionalDetalhe
  /** Seção (e, opcionalmente, o documento) a abrir; null fecha. */
  abrir: { secao: MngVerifItem; doc?: string } | null
  editavel: boolean
  onFechar: () => void
  onVerificar: (item: MngVerifItem, status: MngVerifStatus, obs?: string) => Promise<void>
  /** Recarrega a análise depois de registrar/editar uma pendência. */
  onMudou: () => Promise<void>
}) {
  // Marcador de pendência de um documento ou dado (mesma lógica da tela de análise).
  const marcador = (ref: Ref | undefined, escuro?: boolean) => ref && (
    <MarcadorPendencia d={d} secao={ref.secao} alvo={ref.alvo} campo={ref.campo} valor={lerAlvo(d.cadastro, ref.alvo)} editavel={editavel} onMudou={onMudou} escuro={escuro} />
  )
  const secoes = itensVerificacao(d).filter((s) => SECOES_CONFERENCIA.includes(s))
  const [secao, setSecao] = useState<MngVerifItem>('identidade')
  const [qtd, setQtd] = useState(2)
  const [paineis, setPaineis] = useState<Painel[]>([])
  const { docs, padrao } = useMemo(() => documentosDaSecao(d, secao), [d, secao])
  const existe = (id: string) => docs.some((x) => x.id === id)

  // Abre na seção pedida, com o documento pedido ao lado dos dados declarados.
  const montar = (s: MngVerifItem, doc?: string, n?: number) => {
    const { docs: ds, padrao: pd } = documentosDaSecao(d, s)
    const ids = pd.filter((id) => ds.some((x) => x.id === id))
    const total = n ?? Math.min(3, Math.max(2, ids.length))
    let escolha = [...new Set(doc ? ['dados', doc, ...ids] : ids)]
    for (const x of ds) if (escolha.length < total && !escolha.includes(x.id)) escolha.push(x.id)
    escolha = escolha.slice(0, total)
    setSecao(s); setQtd(total); setPaineis(escolha.map(novoPainel))
  }
  useEffect(() => { if (abrir) montar(abrir.secao, abrir.doc) }, [abrir]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!abrir) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') onFechar() }
    document.addEventListener('keydown', esc)
    return () => { document.body.style.overflow = prev; document.removeEventListener('keydown', esc) }
  }, [abrir, onFechar])

  if (!abrir) return null

  const mudarQtd = (n: number) => {
    setQtd(n)
    setPaineis((ps) => {
      const atual = ps.slice(0, n)
      for (const x of [...padrao, ...docs.map((y) => y.id)]) if (atual.length < n && existe(x) && !atual.some((p) => p.doc === x)) atual.push(novoPainel(x))
      while (atual.length < n) atual.push(novoPainel(docs[0].id))
      return atual
    })
  }
  const upd = (i: number, patch: Partial<Painel>) => setPaineis((ps) => ps.map((p, j) => (j === i ? { ...p, ...patch } : p)))
  const idx = secoes.indexOf(secao)
  const proxima = secoes[idx + 1]

  return createPortal(
    <div className="fixed inset-0 z-[70] flex flex-col bg-[#15121f] text-white" role="dialog" aria-modal="true" aria-label="Conferência de documentos">
      {/* Topo */}
      <header className="flex flex-wrap items-center gap-3 border-b border-white/10 px-4 py-2.5">
        <div className="min-w-0">
          <p className="text-[11px] uppercase tracking-wide text-white/50">Conferência de documentos</p>
          <p className="truncate font-heading text-[15px] font-semibold">{d.nome}</p>
        </div>
        <nav className="ml-2 flex gap-1 rounded-lg bg-white/5 p-1" aria-label="Seções">
          {secoes.map((s) => {
            const st = d.analise.itens[s].status
            const n = pendenciasDoGrupo(d, s).length
            return (
              <button key={s} onClick={() => montar(s)} aria-current={s === secao ? 'true' : undefined}
                className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[13px] font-medium transition-colors ${s === secao ? 'bg-white text-ink' : 'text-white/70 hover:text-white'}`}>
                {st === 'verificado' && !n && <Icon icon="ph:check-circle-fill" width={14} className="text-success" aria-hidden />}
                {st === 'verificado' && n > 0 && <Icon icon="ph:warning-circle-fill" width={14} className="text-warning" aria-hidden />}
                {VERIF_ITEM_LABEL[s]}
                {n > 0 && <span className="rounded-pill bg-warning px-1.5 text-[11px] font-bold leading-[18px] text-white" aria-label={`${n} pendência(s)`}>{n}</span>}
              </button>
            )
          })}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <div className="flex gap-1 rounded-lg bg-white/5 p-1" role="group" aria-label="Painéis">
            {[1, 2, 3].map((n) => (
              <button key={n} onClick={() => mudarQtd(n)} aria-pressed={qtd === n} title={`${n} ${n === 1 ? 'painel' : 'painéis'}`}
                className={`flex h-7 items-center justify-center gap-1 rounded-md px-2.5 font-mono text-[12px] font-semibold transition-colors ${qtd === n ? 'bg-white text-ink' : 'text-white/70 hover:text-white'}`}>
                {Array.from({ length: n }, (_, k) => <span key={k} className={`h-3.5 w-1.5 rounded-sm ${qtd === n ? 'bg-ink' : 'bg-white/70'}`} />)}
              </button>
            ))}
          </div>
          <button onClick={onFechar} aria-label="Fechar (Esc)" className="flex h-9 w-9 items-center justify-center rounded-lg text-white/70 transition-colors hover:bg-white/10 hover:text-white">
            <Icon icon="ph:x-bold" width={20} aria-hidden />
          </button>
        </div>
      </header>

      {/* Painéis */}
      <div className="grid min-h-0 flex-1 gap-px bg-white/10" style={{ gridTemplateColumns: `repeat(${qtd}, minmax(0, 1fr))` }}>
        {paineis.map((p, i) => {
          const doc = docs.find((x) => x.id === p.doc) ?? docs[0]
          return (
            <section key={i} className="flex min-h-0 flex-col bg-[#15121f]">
              <div className="flex items-center gap-1.5 border-b border-white/10 px-3 py-2">
                <div className="relative min-w-0 flex-1">
                  <select value={doc.id} onChange={(e) => upd(i, { doc: e.target.value, zoom: 1, rot: 0 })} aria-label={`Documento do painel ${i + 1}`}
                    className="w-full appearance-none truncate rounded-md border border-white/15 bg-white/5 py-1.5 pl-2.5 pr-8 text-[13px] font-medium text-white outline-none focus:border-white/40">
                    {docs.map((x) => <option key={x.id} value={x.id} className="text-ink">{x.titulo}</option>)}
                  </select>
                  <Icon icon="ph:caret-down-bold" width={12} className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-white/60" aria-hidden />
                </div>
                {marcador(doc.ref, true)}
                {!doc.dados && ehImagem(doc.src) && (
                  <>
                    <Ferramenta icon="ph:magnifying-glass-minus-bold" rotulo="Diminuir" onClick={() => upd(i, { zoom: Math.max(0.5, p.zoom - 0.25) })} />
                    <span className="w-11 text-center font-mono text-[11.5px] text-white/60">{Math.round(p.zoom * 100)}%</span>
                    <Ferramenta icon="ph:magnifying-glass-plus-bold" rotulo="Aumentar" onClick={() => upd(i, { zoom: Math.min(4, p.zoom + 0.25) })} />
                    <Ferramenta icon="ph:arrow-clockwise-bold" rotulo="Girar" onClick={() => upd(i, { rot: (p.rot + 90) % 360 })} />
                    <Ferramenta icon="ph:arrows-in-simple-bold" rotulo="Ajustar à tela" onClick={() => upd(i, { zoom: 1, rot: 0 })} />
                  </>
                )}
              </div>
              <div className="min-h-0 flex-1 overflow-auto">
                {doc.dados ? <Dados doc={doc} marcador={(r) => marcador(r)} /> : doc.video ? <Video doc={doc} /> : ehImagem(doc.src) ? (
                  <div className="flex min-h-full items-center justify-center p-4" style={{ width: `${Math.max(100, p.zoom * 100)}%` }}>
                    <img src={doc.src} alt={doc.titulo} draggable={false}
                      className="max-w-none rounded-md shadow-2xl transition-transform"
                      style={{ width: `${p.zoom * 100}%`, maxHeight: p.zoom === 1 ? 'calc(100vh - 270px)' : undefined, objectFit: 'contain', transform: `rotate(${p.rot}deg)` }} />
                  </div>
                ) : (
                  <div className="flex h-full flex-col items-center justify-center gap-2 p-6 text-center text-white/60">
                    <Icon icon="ph:file-pdf-bold" width={40} aria-hidden />
                    <p className="text-[13px]">{doc.src}</p>
                    <p className="text-[12px]">Pré-visualização de PDF indisponível no protótipo.</p>
                  </div>
                )}
              </div>
            </section>
          )
        })}
      </div>

      {/* Rodapé: verificação da seção */}
      <footer className="flex items-center gap-4 border-t border-white/10 bg-surface px-4 py-3 text-ink">
        <div className="min-w-0 flex-1 [&>div]:mt-0 [&>div]:border-t-0 [&>div]:pt-0">
          <VerificacaoSecao key={`${secao}-${d.analise.itens[secao].status}`} grupo={VERIF_ITEM_LABEL[secao]} v={d.analise.itens[secao]} editavel={editavel}
            pendencias={pendenciasDoGrupo(d, secao)} onSalvar={(st, obs) => onVerificar(secao, st, obs)} />
        </div>
        {proxima && (
          <button onClick={() => montar(proxima)} className="inline-flex shrink-0 items-center gap-1.5 text-[13px] font-semibold text-primary hover:underline dark:text-primary-300">
            {VERIF_ITEM_LABEL[proxima]} <Icon icon="ph:arrow-right-bold" width={14} aria-hidden />
          </button>
        )}
      </footer>
    </div>,
    document.body,
  )
}

/** Vídeo de apresentação. No protótipo, uma prévia com a foto do profissional
   e uma barra de reprodução simulada (o arquivo não é guardado no mock). */
function Video({ doc }: { doc: Doc }) {
  const [tocando, setTocando] = useState(false)
  const [pos, setPos] = useState(0)
  const total = doc.video?.duracao ?? 0
  useEffect(() => {
    if (!tocando || !total) return
    const t = setInterval(() => setPos((x) => { if (x + 1 >= total) { setTocando(false); return total } return x + 1 }), 1000)
    return () => clearInterval(t)
  }, [tocando, total])
  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-3 p-4">
      <div className="relative aspect-video w-full max-w-3xl overflow-hidden rounded-md bg-black shadow-2xl">
        {doc.video?.poster && <img src={doc.video.poster} alt="" className="h-full w-full object-cover opacity-75" />}
        <button type="button" onClick={() => { if (pos >= total) setPos(0); setTocando((v) => !v) }} aria-label={tocando ? 'Pausar' : 'Reproduzir'}
          className="absolute left-1/2 top-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-primary shadow-lg transition-transform hover:scale-105">
          <Icon icon={tocando ? 'ph:pause-fill' : 'ph:play-fill'} width={28} aria-hidden />
        </button>
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent px-3 pb-2.5 pt-8">
          <div className="h-1 overflow-hidden rounded-pill bg-white/25"><div className="h-full bg-primary transition-all" style={{ width: total ? `${(pos / total) * 100}%` : '0%' }} /></div>
          <div className="mt-1.5 flex items-center justify-between text-[12px] text-white/85">
            <span className="truncate">{doc.src}</span>
            <span className="shrink-0 font-mono">{fmtDur(pos)} / {fmtDur(total)}</span>
          </div>
        </div>
      </div>
      <p className="text-[12px] text-white/50">Prévia ilustrativa: no protótipo, o arquivo do vídeo não é guardado.</p>
    </div>
  )
}

function Ferramenta({ icon, rotulo, onClick }: { icon: string; rotulo: string; onClick: () => void }) {
  return (
    <button onClick={onClick} aria-label={rotulo} title={rotulo} className="flex h-7 w-7 items-center justify-center rounded-md text-white/70 transition-colors hover:bg-white/10 hover:text-white">
      <Icon icon={icon} width={15} aria-hidden />
    </button>
  )
}

/** Dados declarados pelo candidato, em letra grande, para ler ao lado do documento. */
function Dados({ doc, marcador }: { doc: Doc; marcador: (r?: Ref) => React.ReactNode }) {
  return (
    <div className="p-5">
      <div className="mx-auto max-w-md rounded-xl bg-surface p-5 text-ink">
        <p className="mb-3 flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-wide text-ink-muted"><Icon icon="ph:user-list-bold" width={14} aria-hidden /> Declarado pelo candidato</p>
        <dl className="flex flex-col gap-3.5">
          {doc.dados!.map((x, i) => (
            <div key={i}>
              <dt className="-my-1 flex min-h-7 items-center gap-0.5 text-[11px] uppercase tracking-wide text-ink-muted">{x.label}{marcador(x.ref)}</dt>
              <dd className="font-heading text-[17px] font-semibold leading-snug text-ink">{x.valor || '—'}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  )
}
