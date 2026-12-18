import { useRef, useState } from 'react'
import { Icon } from '@iconify/react'
import { Button } from '../../components/Button'
import { Skeleton } from '../../components/Skeleton'
import { ErrorState } from '../../components/ErrorState'
import { CamposTipoEditor } from '../../components/CamposTipo'
import { useService } from '../../hooks/useService'
import { mngProfissionalService, type MngGraduacaoUso } from '../../services/mng'
import { camposGraduacao, camposPerfil, nomesGraduacoes } from '../../data/tiposProfissional'
import type { MngCampoCadastro, MngTipoProfissional, MngTriagemPergunta } from '../../types'
import {
  CAMPO_TIPO_LABEL, CAMPO_COM_OPCOES, CAMPO_COM_PLACEHOLDER, CAMPO_VINCULAVEL, Campo, SelectNativo, OpcoesRadio, Marcar, OpcoesEditor, ItensEditor, limparLinhaLista, inputCls,
} from './tipoProfissionalUi'

/** Formulário interno aberto no modal: título do cabeçalho + voltar sem salvar. */
export interface Subtela { titulo: string; voltar: () => void }

/* Peças do cadastro de tipo de profissional (TipoProfissionalModal):
   graduações aceitas + catálogo, editor de campo específico e prévia. */

/** Campos da graduação na área, pedidos em todos os tipos (etapa Formação). */
export function GraduacaoResumo({ t }: { t: MngTipoProfissional }) {
  return (
    <div className="rounded-lg bg-surface-2 px-3.5 py-3">
      <p className="flex items-center gap-1.5 text-[12.5px] font-semibold text-ink"><Icon icon="ph:lock-simple-bold" width={13} aria-hidden /> Graduação na área · obrigatória em todos os tipos</p>
      <ul className="mt-2 flex flex-wrap gap-1.5">
        {camposGraduacao(t).map((c) => <li key={c.id} className="rounded-pill bg-surface px-2.5 py-1 text-[12px] text-ink-secondary">{c.label}{c.visibilidade === 'interno' && ' (só a YNA vê)'}</li>)}
      </ul>
      <p className="mt-2 text-[12px] text-ink-secondary">A YNA confere o diploma antes de aprovar o cadastro.</p>
    </div>
  )
}

/** Graduações vinculadas ao tipo, em lista. "Gerenciar graduações" troca a
   lista pelo catálogo, na própria etapa: marcar/desmarcar para o tipo,
   adicionar, renomear e excluir. `onGerenciando` avisa o modal para trocar
   o cabeçalho (voltar + título) enquanto o catálogo está aberto. */
export function GraduacoesAceitas({ tipoId, valor, onChange, onGerenciando }: {
  tipoId: string; valor: string[]; onChange: (v: string[]) => void; onGerenciando?: (v: Subtela | null) => void
}) {
  const [gerenciando, setGerenciandoState] = useState(false)
  const setGerenciando = (v: boolean) => { setGerenciandoState(v); onGerenciando?.(v ? { titulo: 'Graduações aceitas', voltar: () => setGerenciando(false) } : null) }
  const vinculadas = [...new Set(valor)].filter((id) => nomesGraduacoes([id]).length > 0)

  if (gerenciando) {
    return <GraduacoesCatalogo tipoId={tipoId} vinculadas={vinculadas} onFechar={(ids) => { onChange(ids); setGerenciando(false) }} />
  }
  return (
    <div>
      <h3 className="mb-1 text-[13px] font-semibold text-ink">Graduações aceitas</h3>
      <p className="mb-2.5 text-[12px] leading-snug text-ink-secondary">O profissional só consegue escolher um destes cursos no cadastro. Vincule mais de um quando outras formações também habilitarem.</p>
      {vinculadas.length === 0
        ? <p className="mb-2.5 rounded-lg border border-dashed border-border px-4 py-4 text-center text-[12.5px] text-ink-muted">Nenhuma graduação vinculada.</p>
        : (
          <ul className="mb-2.5 flex flex-col divide-y divide-border rounded-lg border border-border" aria-label="Graduações vinculadas">
            {vinculadas.map((id) => {
              const nome = nomesGraduacoes([id])[0]
              return (
                <li key={id} className="flex items-center gap-3 px-3 py-2">
                  <Icon icon="ph:graduation-cap-bold" width={16} className="shrink-0 text-primary dark:text-primary-300" aria-hidden />
                  <span className="min-w-0 flex-1 truncate text-[13.5px] text-ink">{nome}</span>
                  <button type="button" onClick={() => onChange(valor.filter((x) => x !== id))} aria-label={`Desvincular ${nome}`}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-surface-hover hover:text-danger-ink">
                    <Icon icon="ph:x-bold" width={14} aria-hidden />
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      <Button variant="secondary" size="sm" iconLeft="ph:list-checks-bold" onClick={() => setGerenciando(true)}>Gerenciar graduações</Button>
    </div>
  )
}

const normalizar = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()

/** Catálogo completo de graduações. Marcar/desmarcar vale para este tipo
   (só no "Aplicar"); adicionar, renomear e excluir mudam o catálogo na hora. */
export function GraduacoesCatalogo({ tipoId, vinculadas, onFechar }: { tipoId: string; vinculadas: string[]; onFechar: (ids: string[]) => void }) {
  const catalogo = useService(() => mngProfissionalService.graduacoes(), [])
  const [busca, setBusca] = useState('')
  const [marcadas, setMarcadas] = useState<string[]>(vinculadas)
  const [criando, setCriando] = useState(false)
  const [erroNovo, setErroNovo] = useState('')
  const [aviso, setAviso] = useState('')

  // Mantém a última lista enquanto recarrega, para não piscar após cada alteração.
  const ultima = useRef<MngGraduacaoUso[] | null>(null)
  if (catalogo.status === 'success') ultima.current = catalogo.data
  const todas = ultima.current ?? []
  const filtradas = todas.filter((g) => normalizar(g.nome).includes(normalizar(busca)))
  const nome = busca.trim()
  const jaExiste = todas.some((g) => normalizar(g.nome) === normalizar(nome))
  const alternar = (id: string) => setMarcadas((m) => (m.includes(id) ? m.filter((x) => x !== id) : [...m, id]))
  const existentes = (ids: string[]) => ids.filter((id) => todas.some((g) => g.id === id))
  const mudou = existentes(marcadas).sort().join() !== existentes(vinculadas).sort().join()

  const adicionar = async () => {
    if (nome.length < 3 || jaExiste) return
    setCriando(true)
    const r = await mngProfissionalService.criarGraduacao(nome)
    setCriando(false)
    if (!r.ok) { setErroNovo(r.erro); return }
    setMarcadas((m) => [...m, r.graduacao.id])
    setBusca(''); setErroNovo('')
    setAviso(`“${r.graduacao.nome}” adicionada ao catálogo e marcada para este tipo.`)
    catalogo.reload()
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="rounded-lg bg-surface-2 px-3 py-2.5 text-[12px] leading-snug text-ink-secondary">
        Marque as graduações aceitas por este tipo. Adicionar, renomear e excluir alteram o catálogo de todos os tipos.
      </p>

      <Campo label="Buscar ou adicionar graduação" ajuda="Não encontrou? Digite o nome completo do curso e adicione ao catálogo.">
        {(p) => (
          <input {...p} autoFocus className={inputCls} value={busca} onChange={(e) => { setBusca(e.target.value); setErroNovo('') }}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); void adicionar() } }} />
        )}
      </Campo>
      {nome.length >= 3 && !jaExiste && (
        <button type="button" onClick={() => void adicionar()} disabled={criando}
          className="-mt-2 flex w-full items-center gap-2 rounded-lg border-[1.5px] border-dashed border-primary/40 px-3 py-2.5 text-left text-[13px] font-medium text-primary transition-colors hover:bg-primary-50 disabled:opacity-50 dark:text-primary-300">
          <Icon icon="ph:plus-circle-bold" width={16} aria-hidden /> {criando ? 'Adicionando…' : <>Adicionar “{nome}” ao catálogo</>}
        </button>
      )}
      {erroNovo && <p role="alert" className="-mt-2 text-[12.5px] font-medium text-danger-ink">{erroNovo}</p>}
      <p aria-live="polite" className="sr-only">{aviso}</p>

      {catalogo.status === 'loading' && !ultima.current && <Skeleton className="h-60 w-full rounded-lg" />}
      {catalogo.status === 'error' && <ErrorState message={catalogo.message} onRetry={catalogo.reload} />}
      {ultima.current && catalogo.status !== 'error' && (
        <fieldset>
          <legend className="mb-1.5 text-[13px] font-semibold text-ink">
            Catálogo <span className="font-normal text-ink-muted">· {todas.length} graduações · {existentes(marcadas).length} marcada(s)</span>
          </legend>
          {filtradas.length > 0
            ? (
              <ul className="flex flex-col rounded-lg border border-border">
                {filtradas.map((g) => (
                  <GraduacaoLinha key={g.id} g={g} tipoId={tipoId} marcada={marcadas.includes(g.id)} onAlternar={() => alternar(g.id)}
                    onAlterada={(msg) => { setAviso(msg); catalogo.reload() }}
                    onExcluida={(msg) => { setMarcadas((m) => m.filter((x) => x !== g.id)); setAviso(msg); catalogo.reload() }} />
                ))}
              </ul>
            )
            : <p className="rounded-lg border border-dashed border-border px-4 py-4 text-center text-[12.5px] text-ink-muted">{nome ? 'Nenhuma graduação com esse nome.' : 'O catálogo está vazio.'}</p>}
        </fieldset>
      )}

      <div className="sticky bottom-0 z-10 -mx-5 mt-1 flex flex-col-reverse gap-2 border-t border-border bg-surface px-5 py-4 sm:flex-row sm:items-center lg:-mx-6 lg:px-6 sm:justify-end">
        <Button variant="ghost" onClick={() => onFechar(existentes(vinculadas))}>Cancelar</Button>
        <Button iconLeft="ph:check-bold" disabled={!mudou} onClick={() => onFechar(existentes(marcadas))}>Salvar</Button>
      </div>
    </div>
  )
}

/** Linha do catálogo: marcar para o tipo, renomear em linha, excluir com confirmação. */
function GraduacaoLinha({ g, tipoId, marcada, onAlternar, onAlterada, onExcluida }: {
  g: MngGraduacaoUso; tipoId: string; marcada: boolean; onAlternar: () => void; onAlterada: (msg: string) => void; onExcluida: (msg: string) => void
}) {
  const [modo, setModo] = useState<'ver' | 'editar' | 'excluir'>('ver')
  const [nome, setNome] = useState(g.nome)
  const [erro, setErro] = useState('')
  const [salvando, setSalvando] = useState(false)
  const outros = g.tipos.filter((t) => t.id !== tipoId)
  const btn = 'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-ink-secondary transition-colors hover:bg-surface-hover hover:text-ink'

  const cancelar = () => { setModo('ver'); setNome(g.nome); setErro('') }
  const renomear = async () => {
    if (nome.trim() === g.nome) { cancelar(); return }
    setSalvando(true)
    const r = await mngProfissionalService.renomearGraduacao(g.id, nome)
    setSalvando(false)
    if (!r.ok) { setErro(r.erro ?? 'Não foi possível renomear.'); return }
    setModo('ver'); onAlterada(`Graduação renomeada para “${nome.trim()}”.`)
  }
  const excluir = async () => {
    setSalvando(true)
    const r = await mngProfissionalService.excluirGraduacao(g.id, tipoId || undefined)
    setSalvando(false)
    if (!r.ok) { setErro(r.erro ?? 'Não foi possível excluir.'); return }
    onExcluida(`“${g.nome}” excluída do catálogo.`)
  }

  return (
    <li className="border-b border-border px-3 py-2 last:border-0">
      {modo === 'ver' && (
        <div className="flex items-center gap-1">
          <div className="min-w-0 flex-1 py-1">
            <Marcar on={marcada} onChange={onAlternar} label={g.nome} desc={outros.length ? `Também em: ${outros.map((t) => t.nome).join(', ')}` : undefined} />
          </div>
          <button type="button" onClick={() => setModo('editar')} className={btn} aria-label={`Renomear ${g.nome}`}><Icon icon="ph:pencil-simple-bold" width={15} aria-hidden /></button>
          <button type="button" onClick={() => setModo('excluir')} className={`${btn} hover:text-danger-ink`} aria-label={`Excluir ${g.nome}`}><Icon icon="ph:trash-bold" width={15} aria-hidden /></button>
        </div>
      )}

      {modo === 'editar' && (
        <div className="py-1">
          <Campo label={`Renomear “${g.nome}”`} ajuda={outros.length ? `O novo nome vale também para ${outros.map((t) => t.nome).join(', ')}.` : undefined}>
            {(p) => (
              <input {...p} autoFocus className={inputCls} value={nome} aria-invalid={!!erro} onChange={(e) => { setNome(e.target.value); setErro('') }}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); void renomear() } if (e.key === 'Escape') { e.stopPropagation(); cancelar() } }} />
            )}
          </Campo>
          {erro && <p role="alert" className="mt-1.5 text-[12.5px] font-medium text-danger-ink">{erro}</p>}
          <div className="mt-2 flex justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={cancelar}>Cancelar</Button>
            <Button size="sm" disabled={salvando || nome.trim().length < 3} onClick={() => void renomear()}>{salvando ? 'Salvando…' : 'Salvar nome'}</Button>
          </div>
        </div>
      )}

      {modo === 'excluir' && (
        <div className="py-1" role="group" aria-label={`Excluir ${g.nome}`}>
          {outros.length
            ? (
              <>
                <p className="text-[13px] text-ink"><strong className="font-semibold">Não dá para excluir “{g.nome}”.</strong> Ela está vinculada a {outros.map((t) => t.nome).join(', ')}. Desvincule nesses tipos primeiro.</p>
                <div className="mt-2 flex justify-end"><Button variant="ghost" size="sm" onClick={cancelar}>Entendi</Button></div>
              </>
            )
            : (
              <>
                <p className="text-[13px] text-ink">Excluir <strong className="font-semibold">“{g.nome}”</strong> do catálogo?{marcada && ' Ela também sai deste tipo.'}</p>
                {erro && <p role="alert" className="mt-1.5 text-[12.5px] font-medium text-danger-ink">{erro}</p>}
                <div className="mt-2 flex justify-end gap-2">
                  <Button variant="ghost" size="sm" onClick={cancelar}>Cancelar</Button>
                  <Button variant="danger" size="sm" iconLeft="ph:trash-bold" disabled={salvando} onClick={() => void excluir()}>{salvando ? 'Excluindo…' : 'Excluir'}</Button>
                </div>
              </>
            )}
        </div>
      )}
    </li>
  )
}

export function PreviaPerfil({ t }: { t: MngTipoProfissional }) {
  const [perfil, setPerfil] = useState<Record<string, string | string[]>>({})
  const onChange = (id: string, v: string | string[]) => setPerfil((p) => ({ ...p, [id]: v }))
  return (
    <div>
      <p className="mb-5 rounded-lg bg-surface-2 px-3 py-2 text-[12px] text-ink-secondary">Simulação: o que você preencher aqui não é salvo.</p>
      <h3 className="mb-3 text-[12px] font-semibold uppercase tracking-wide text-ink-muted">Perfil profissional</h3>
      <CamposTipoEditor campos={camposPerfil(t)} perfil={perfil} onChange={onChange} />
      <h3 className="mb-3 mt-8 border-t border-border pt-5 text-[12px] font-semibold uppercase tracking-wide text-ink-muted">Formação · Graduação na área</h3>
      <CamposTipoEditor campos={camposGraduacao(t)} perfil={perfil} onChange={onChange} />
    </div>
  )
}

export function CampoForm({ inicial, novo, perguntas, emUso, onSave, onCancel, onRemove }: {
  inicial: MngCampoCadastro; novo: boolean; perguntas: MngTriagemPergunta[]
  /** Campo já existente num tipo com profissionais: já há respostas. Trava o
     tipo de resposta e a remoção das opções já usadas (pontos 19–20). */
  emUso?: { opcoesFixas: number }
  onSave: (c: MngCampoCadastro) => void; onCancel: () => void; onRemove: () => void
}) {
  const [c, setC] = useState(inicial)
  const up = (p: Partial<MngCampoCadastro>) => setC((prev) => ({ ...prev, ...p }))
  // Ao virar "Itens e subitens", as opções que já existiam viram os itens.
  const mudarTipo = (tipo: MngCampoCadastro['tipo']) => setC((prev) => ({
    ...prev, tipo,
    itens: tipo === 'hierarquia' && !prev.itens?.length ? (prev.opcoes ?? []).filter((o) => o.trim()).map((nome) => ({ nome, subitens: [] })) : prev.itens,
  }))
  const vinculado = perguntas.length > 0
  const comOpcoes = CAMPO_COM_OPCOES.includes(c.tipo)
  const hierarquia = c.tipo === 'hierarquia'
  const opcoesValidas = (c.opcoes ?? []).filter((o) => o.trim())
  const itensValidos = (c.itens ?? []).filter((i) => i.nome.trim())
  const valido = c.label.trim().length >= 2 && (!comOpcoes || opcoesValidas.length >= 2) && (!hierarquia || itensValidos.filter((i) => !i.oculto).length >= 2)

  const salvar = () => {
    if (!valido) return
    onSave({
      ...c, label: c.label.trim(), ajuda: c.ajuda?.trim() || undefined,
      opcoes: comOpcoes ? opcoesValidas.map((o) => o.trim())
        : hierarquia ? itensValidos.filter((i) => !i.oculto).map((i) => limparLinhaLista(i.nome)) : undefined,
      itens: hierarquia
        ? itensValidos.map((i) => ({ nome: limparLinhaLista(i.nome), subitens: i.subitens.map(limparLinhaLista).filter(Boolean), oculto: i.oculto || undefined }))
        : undefined,
      placeholder: CAMPO_COM_PLACEHOLDER.includes(c.tipo) ? c.placeholder?.trim() || undefined : undefined,
      maxSelecao: (c.tipo === 'multiselect' || hierarquia) && c.maxSelecao ? c.maxSelecao : undefined,
      filtroManager: comOpcoes || hierarquia || c.tipo === 'boolean' ? c.filtroManager : undefined,
    })
  }

  return (
    <div className="flex flex-col gap-5">
      <Campo label="Rótulo do campo" ajuda="A pergunta como o profissional vai ler. Ex.: Abordagens que você utiliza.">
        {(p) => <input {...p} autoFocus className={inputCls} value={c.label} onChange={(e) => up({ label: e.target.value })} />}
      </Campo>

      <Campo label="Tipo de resposta" ajuda={emUso ? 'Profissionais já responderam este campo, por isso o tipo de resposta não muda. Para outro tipo, crie um campo novo.' : vinculado ? 'Este campo é usado na triagem, por isso só pode ser de seleção.' : undefined}>
        {(p) => (
          <SelectNativo {...p} disabled={!!emUso} value={c.tipo} onChange={(v) => mudarTipo(v as MngCampoCadastro['tipo'])}
            opcoes={(Object.keys(CAMPO_TIPO_LABEL) as MngCampoCadastro['tipo'][]).map((k) => ({ v: k, l: CAMPO_TIPO_LABEL[k], disabled: vinculado && !CAMPO_VINCULAVEL.includes(k) }))} />
        )}
      </Campo>

      {comOpcoes && (
        <>
          <OpcoesEditor opcoes={c.opcoes ?? []} onChange={(opcoes) => up({ opcoes })} legenda={vinculado ? 'Opções (também usadas na triagem)' : 'Opções'} fixas={emUso?.opcoesFixas ?? 0} />
          {c.tipo === 'multiselect' && (
            <Campo label="Máximo de opções marcadas" opcional ajuda="Deixe em branco para não limitar. Limitar ajuda o profissional a escolher o que é mais forte nele.">
              {(p) => <div className="w-28"><input {...p} type="number" min={1} className={`${inputCls}`} value={c.maxSelecao ?? ''} onChange={(e) => up({ maxSelecao: e.target.value ? Number(e.target.value) : undefined })} /></div>}
            </Campo>
          )}
        </>
      )}

      {hierarquia && (
        <>
          <ItensEditor itens={c.itens ?? []} onChange={(itens) => up({ itens })} fixas={emUso?.opcoesFixas ?? 0} legenda={vinculado ? 'Itens (os visíveis também são usados na triagem)' : 'Itens'} />
          <Campo label="Máximo de itens marcados" opcional ajuda="Deixe em branco para não limitar. Os subitens não contam no limite.">
            {(p) => <div className="w-28"><input {...p} type="number" min={1} className={`${inputCls}`} value={c.maxSelecao ?? ''} onChange={(e) => up({ maxSelecao: e.target.value ? Number(e.target.value) : undefined })} /></div>}
          </Campo>
        </>
      )}

      <Campo label="Texto de ajuda" opcional ajuda="Aparece abaixo do rótulo, para orientar o preenchimento.">
        {(p) => <input {...p} className={inputCls} value={c.ajuda ?? ''} onChange={(e) => up({ ajuda: e.target.value })} />}
      </Campo>
      {CAMPO_COM_PLACEHOLDER.includes(c.tipo) && (
        <Campo label="Exemplo dentro do campo" opcional ajuda="Só um exemplo de resposta. Instruções vão no texto de ajuda.">
          {(p) => <input {...p} className={inputCls} value={c.placeholder ?? ''} onChange={(e) => up({ placeholder: e.target.value })} />}
        </Campo>
      )}

      <OpcoesRadio legenda="Quem vê a resposta" valor={c.visibilidade} onChange={(visibilidade) => up({ visibilidade })} colunas={2} opcoes={[
        { v: 'publico', l: 'Perfil público', icon: 'ph:eye-bold', desc: 'Aparece para o beneficiário no perfil do profissional.' },
        { v: 'interno', l: 'Só a YNA', icon: 'ph:lock-simple-bold', desc: 'Usado na análise do cadastro. Ex.: documentos.' },
      ]} />

      <div className="flex flex-col gap-3 rounded-lg border border-border p-3.5">
        <Marcar on={c.obrigatorio} onChange={(obrigatorio) => up({ obrigatorio })} label="Obrigatório" desc="O profissional não avança sem preencher." />
        {(comOpcoes || hierarquia || c.tipo === 'boolean') && (
          <Marcar on={!!c.filtroManager} onChange={(filtroManager) => up({ filtroManager })} label="Filtro na lista de profissionais" desc="Aparece como filtro no Manager, em Profissionais e no Processo seletivo, na lista deste tipo." />
        )}
      </div>

      {vinculado && (
        <div className="rounded-lg bg-primary-50 px-3.5 py-2.5 text-[12.5px] text-ink">
          <p className="mb-1 flex items-center gap-1.5 font-semibold"><Icon icon="ph:link-bold" width={14} aria-hidden /> Usado na triagem</p>
          <ul className="list-disc pl-5 text-ink-secondary">{perguntas.map((q) => <li key={q.id}>{q.pergunta}</li>)}</ul>
        </div>
      )}

      {!valido && c.label.trim().length >= 2 && comOpcoes && <p className="-mt-2 text-[12.5px] text-warning-ink">Para salvar, informe ao menos 2 opções.</p>}
      {!valido && c.label.trim().length >= 2 && hierarquia && <p className="-mt-2 text-[12.5px] text-warning-ink">Para salvar, informe ao menos 2 itens visíveis.</p>}
      {vinculado && !novo && <p className="-mt-2 text-[12px] text-ink-muted">Para remover este campo, desligue antes as perguntas da triagem que o usam.</p>}
      {emUso && !novo && <p className="-mt-2 text-[12px] text-ink-muted">Se você remover este campo, as respostas que os profissionais já deram ficam guardadas no histórico.</p>}
      <div className="sticky bottom-0 z-10 -mx-5 mt-1 flex flex-col-reverse gap-2 border-t border-border bg-surface px-5 py-4 sm:flex-row sm:items-center lg:-mx-6 lg:px-6 sm:justify-between">
        {!novo
          ? <Button variant="ghost" iconLeft="ph:trash-bold" className="text-danger-ink" disabled={vinculado} onClick={onRemove} title={vinculado ? 'Desligue as perguntas da triagem antes de remover' : undefined}>Remover campo</Button>
          : <span />}
        <div className="flex flex-col-reverse gap-2 sm:flex-row">
          <Button variant="ghost" onClick={onCancel}>Cancelar</Button>
          <Button iconLeft="ph:check-bold" disabled={!valido} onClick={salvar}>Salvar</Button>
        </div>
      </div>
    </div>
  )
}

export function BotaoAdicionar({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="flex w-full items-center justify-center gap-1.5 rounded border-[1.5px] border-dashed border-border bg-surface px-4 py-2.5 text-[12.5px] font-medium text-ink-secondary transition-colors hover:border-primary hover:text-ink">
      <Icon icon="ph:plus-bold" width={14} aria-hidden /> {label}
    </button>
  )
}
