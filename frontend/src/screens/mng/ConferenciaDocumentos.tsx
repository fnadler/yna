import { useEffect, useMemo, useState } from 'react'
import { ehImagemArquivo } from '../../components/CamposTipo'
import { createPortal } from 'react-dom'
import { Icon } from '@iconify/react'
import { VerificacaoSecao } from './AnaliseCadastro'
import { itensVerificacao, VERIF_ITEM_LABEL } from '../../services/mng'
import { mngTiposProfissional } from '../../data/mngMock'
import { diplomaTemVerso, documentoTemVerso } from '../../data/tiposProfissional'
import type { MngProfissionalDetalhe, MngVerifItem, MngVerifStatus } from '../../types'

/* Conferência de documentos em tela cheia, por seção da análise. A tela
   divide em 1, 2 ou 3 painéis; cada painel mostra um documento (com zoom e
   rotação) ou os dados que o candidato declarou — para comparar documento
   com selfie, e dados declarados com diploma, certidão e certificados.
   A verificação da seção fica no rodapé, sem sair da tela. */

type Doc = { id: string; titulo: string; src?: string; dados?: [string, string][] }
const fmt = (iso?: string) => (iso && /^\d{4}-\d{2}-\d{2}$/.test(iso) ? iso.split('-').reverse().join('/') : iso || '—')
const fmtMes = (s: string) => (s ? s.split('-').reverse().join('/') : '')
const ehImagem = ehImagemArquivo

/** Documentos e dados de cada seção, na ordem em que fazem sentido comparar. */
export function documentosDaSecao(d: MngProfissionalDetalhe, secao: MngVerifItem): { docs: Doc[]; padrao: string[] } {
  const c = d.cadastro
  const v = (k: string) => { const x = c.perfil[k]; return Array.isArray(x) ? x.join(', ') : x ?? '' }
  const tipo = mngTiposProfissional.find((t) => t.id === d.tipo)
  const arquivo = (id: string, titulo: string, src?: string): Doc[] => (src ? [{ id, titulo, src }] : [])

  if (secao === 'identidade') {
    const docTipo = v('id-documento-tipo') || 'Documento'
    const docs: Doc[] = [
      { id: 'dados', titulo: 'Dados informados', dados: [['Nome completo', c.nomeCompleto], ['CPF', c.cpf], ['Data de nascimento', fmt(v('id-nascimento'))], ['Gênero', v('genero')], ['Cidade', `${v('id-cidade')} · ${v('id-uf')}`]] },
      ...arquivo('doc-frente', `${docTipo} · frente`, v('id-documento')),
      ...(documentoTemVerso(docTipo) ? arquivo('doc-verso', `${docTipo} · verso`, v('id-documento-verso')) : []),
      ...arquivo('selfie', 'Selfie', v('id-selfie')),
      ...arquivo('foto-perfil', 'Foto de perfil', v('foto-perfil')),
    ]
    return { docs, padrao: ['dados', 'doc-frente', 'selfie'] }
  }
  if (secao === 'habilitacao') {
    const sigla = tipo?.conselho || 'Conselho'
    const docs: Doc[] = [
      { id: 'dados', titulo: 'Dados informados', dados: [
        ['Nome completo', c.nomeCompleto],
        ...(tipo?.exigeConselho ? [[`Registro no ${sigla}`, `${v('c1')} · ${v('c2')}`], ['Inscrito desde', fmt(v('conselho-inscricao'))]] as [string, string][] : []),
        ['Curso de graduação', v('grad-curso')], ['Instituição', v('grad-instituicao')], ['Conclusão', fmt(v('grad-conclusao'))],
      ] },
      ...arquivo('diploma-frente', diplomaTemVerso(v('grad-diploma-tipo')) ? 'Diploma · frente' : 'Diploma', v('grad-diploma')),
      ...(diplomaTemVerso(v('grad-diploma-tipo')) ? arquivo('diploma-verso', 'Diploma · verso', v('grad-diploma-verso')) : []),
      ...arquivo('certidao', 'Certidão de regularidade', v('conselho-certidao')),
    ]
    return { docs, padrao: ['dados', 'diploma-frente', diplomaTemVerso(v('grad-diploma-tipo')) ? 'diploma-verso' : 'certidao'] }
  }
  if (secao === 'experiencia') {
    const docs: Doc[] = [
      { id: 'dados', titulo: 'Dados informados', dados: [
        ['Nome completo', c.nomeCompleto], ['Tempo de experiência', v('exp-anos')], ['Já atende online', v('exp-online')],
        ...c.formacoes.map((f): [string, string] => [`${f.nivel}`, `${f.curso} · ${f.instituicao} · ${fmtMes(f.inicio)} a ${f.emAndamento ? 'em andamento' : fmtMes(f.fim)}`]),
      ] },
      ...arquivo('curriculo', 'Currículo', v('exp-curriculo')),
      ...c.formacoes.flatMap((f) => arquivo(`cert-${f.id}`, `Certificado · ${f.curso}`, f.comprovante)),
    ]
    const cert = c.formacoes.find((f) => f.comprovante)
    return { docs, padrao: ['dados', cert ? `cert-${cert.id}` : 'curriculo', 'curriculo'] }
  }
  const docs: Doc[] = [
    { id: 'dados', titulo: 'Dados informados', dados: [['Candidato', c.nomeCompleto], ['CPF', c.cpf], ['CNPJ', c.cnpj], ['Razão social', c.razaoSocial]] },
    ...arquivo('cartao', 'Cartão CNPJ', c.cartaoCnpj),
  ]
  return { docs, padrao: ['dados', 'cartao'] }
}

type Painel = { doc: string; zoom: number; rot: number }
const novoPainel = (doc: string): Painel => ({ doc, zoom: 1, rot: 0 })

export function ConferenciaDocumentos({ d, abrir, editavel, onFechar, onVerificar }: {
  d: MngProfissionalDetalhe
  /** Seção (e, opcionalmente, o documento) a abrir; null fecha. */
  abrir: { secao: MngVerifItem; doc?: string } | null
  editavel: boolean
  onFechar: () => void
  onVerificar: (item: MngVerifItem, status: MngVerifStatus, obs?: string) => Promise<void>
}) {
  const secoes = itensVerificacao(d)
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
            return (
              <button key={s} onClick={() => montar(s)} aria-current={s === secao ? 'true' : undefined}
                className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[13px] font-medium transition-colors ${s === secao ? 'bg-white text-ink' : 'text-white/70 hover:text-white'}`}>
                {st === 'verificado' && <Icon icon="ph:check-circle-fill" width={14} className="text-success" aria-hidden />}
                {st === 'divergente' && <Icon icon="ph:warning-circle-fill" width={14} className="text-danger" aria-hidden />}
                {VERIF_ITEM_LABEL[s]}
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
                {doc.dados ? <Dados doc={doc} /> : ehImagem(doc.src) ? (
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
      <footer className="flex items-end gap-4 border-t border-white/10 bg-surface px-4 pb-3 text-ink">
        <div className="min-w-0 flex-1 [&>div]:mt-0 [&>div]:border-t-0">
          <VerificacaoSecao key={`${secao}-${d.analise.itens[secao].status}`} v={d.analise.itens[secao]} editavel={editavel} onSalvar={(st, obs) => onVerificar(secao, st, obs)} />
        </div>
        {proxima && (
          <button onClick={() => montar(proxima)} className="mb-1 inline-flex shrink-0 items-center gap-1.5 text-[13px] font-semibold text-primary hover:underline dark:text-primary-300">
            {VERIF_ITEM_LABEL[proxima]} <Icon icon="ph:arrow-right-bold" width={14} aria-hidden />
          </button>
        )}
      </footer>
    </div>,
    document.body,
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
function Dados({ doc }: { doc: Doc }) {
  return (
    <div className="p-5">
      <div className="mx-auto max-w-md rounded-xl bg-surface p-5 text-ink">
        <p className="mb-3 flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-wide text-ink-muted"><Icon icon="ph:user-list-bold" width={14} aria-hidden /> Declarado pelo candidato</p>
        <dl className="flex flex-col gap-3.5">
          {doc.dados!.map(([l, v], i) => (
            <div key={i}>
              <dt className="text-[11px] uppercase tracking-wide text-ink-muted">{l}</dt>
              <dd className="font-heading text-[17px] font-semibold leading-snug text-ink">{v || '—'}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  )
}
