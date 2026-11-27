import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Icon } from '@iconify/react'
import { Button } from '../../components/Button'
import { FlowCabecalho, FlowCard, FlowNav, FlowProgresso } from '../../components/CardFlow'
import { CamposTipoEditor, CampoTipoInput, perfilValido } from '../../components/CamposTipo'
import { CapturaArquivo, Orientacoes } from '../../components/CapturaArquivo'
import { SelfieCamera } from '../../components/SelfieCamera'
import { FotoPerfil } from '../../components/FotoPerfil'
import { GradeDisponibilidade, totalSlots } from '../../components/GradeDisponibilidade'
import { usePro } from '../../contexts/ProContext'
import { PRO_NIVEIS_FORMACAO, PRO_DIAS_SEMANA } from '../../data/proMock'
import {
  TIPOS_DIPLOMA, TIPOS_DOCUMENTO, camposAtuacao, camposConta, camposExperiencia, camposGraduacao, camposHabilitacao,
  diplomaTemVerso, documentoTemVerso, tipoProfissionalAtivo,
} from '../../data/tiposProfissional'
import type { MngCampoCadastro, ProCadastro, ProFormacao } from '../../types'

const uid = () => Math.random().toString(36).slice(2, 9)
const inputCls = 'w-full rounded border-[1.5px] border-border bg-surface px-3.5 py-2.5 text-sm text-ink outline-none focus:border-primary'

/* Cabeçalho de conteúdo por passo (dentro do card). */
const HEAD: { tag: string; title: string; desc: string }[] = [
  { tag: 'Dados pessoais', title: 'Conte um pouco sobre você', desc: 'A foto aparece no seu perfil. A data de nascimento e a cidade ficam só com a equipe da YNA.' },
  { tag: 'Documento com foto', title: 'Envie um documento com foto', desc: 'Usamos o documento para confirmar a sua identidade. Só a equipe da YNA tem acesso.' },
  { tag: 'Selfie', title: 'Agora, uma selfie', desc: 'Vamos comparar a selfie com a foto do documento. Ela é tirada na hora, pela câmera.' },
  { tag: 'Registro e graduação', title: 'Sua habilitação', desc: 'Registro no conselho e a graduação que habilita você. A equipe da YNA confere cada informação.' },
  { tag: 'Diploma', title: 'Envie o seu diploma', desc: 'Pode ser a foto do diploma impresso ou o arquivo do diploma digital.' },
  { tag: 'Experiência', title: 'Sua experiência', desc: 'Conte há quanto tempo você atende e envie o seu currículo e os certificados que tiver.' },
  { tag: 'Atuação', title: 'Como você atende', desc: 'Isso nos ajuda a entender o seu perfil e, depois, a indicar você para as pessoas certas.' },
  { tag: 'Empresa', title: 'Sua empresa', desc: 'A YNA contrata profissionais como pessoa jurídica (PJ). Se ainda não tiver CNPJ, você pode seguir e abrir depois.' },
  { tag: 'Disponibilidade', title: 'Quando você pode atender', desc: 'Escolha os dias e marque, de hora em hora, os horários em que você pode atender. Depois, diga se pode fazer plantão.' },
]
const TOTAL = HEAD.length

const ORIENTACOES_DOCUMENTO = [
  { icon: 'ph:cards-bold', texto: 'Tire o documento do plástico ou da capa.' },
  { icon: 'ph:frame-corners-bold', texto: 'Apoie em uma superfície lisa, com os quatro cantos aparecendo.' },
  { icon: 'ph:sun-bold', texto: 'Use luz natural e evite reflexos. Desligue o flash.' },
  { icon: 'ph:magnifying-glass-bold', texto: 'Confira se a foto está nítida e se dá para ler tudo.' },
]
const ORIENTACOES_DIPLOMA = [
  { icon: 'ph:frame-corners-bold', texto: 'O diploma inteiro na foto, com as bordas aparecendo.' },
  { icon: 'ph:sun-bold', texto: 'Boa luz, sem reflexo do vidro ou da moldura.' },
  { icon: 'ph:magnifying-glass-bold', texto: 'Nome, curso, data e registro precisam estar legíveis.' },
  { icon: 'ph:file-pdf-bold', texto: 'Diploma digital: envie o PDF que você recebeu da instituição.' },
]

/* PRO-CAD-01 — Cadastro do profissional como TRIAGEM: só o que a YNA precisa
   para aprovar ou não o candidato. Documento, selfie e diploma têm etapas
   próprias, com câmera (no celular) e orientações. Dados bancários e o
   perfil público ficam para a ativação, depois da aprovação. */
export function ProCad01Wizard() {
  const navigate = useNavigate()
  const { cadastro, updateCadastro, disponibilidade, setDisponibilidade } = usePro()
  const tipo = tipoProfissionalAtivo
  const [step, setStep] = useState(0)
  const [f, setF] = useState<ProCadastro>(cadastro)
  const set = (patch: Partial<ProCadastro>) => setF((prev) => ({ ...prev, ...patch }))
  const setPerfil = (id: string, v: string | string[] | undefined) => setF((prev) => ({ ...prev, perfil: { ...prev.perfil, [id]: v ?? '' } }))
  const val = (id: string) => { const v = f.perfil[id]; return typeof v === 'string' && v ? v : undefined }

  const graduacao = camposGraduacao(tipo).filter((c) => c.id !== 'grad-diploma')
  const disp = f.disponibilidade.atendimento
  const docTipo = val('id-documento-tipo')
  const dipTipo = val('grad-diploma-tipo')
  const stepOk = [
    perfilValido(camposConta(tipo), f.perfil) && Boolean(val('foto-perfil')),
    Boolean(docTipo && val('id-documento') && (!documentoTemVerso(docTipo) || val('id-documento-verso'))),
    Boolean(val('id-selfie')),
    perfilValido([...camposHabilitacao(tipo), ...graduacao], f.perfil),
    Boolean(dipTipo && val('grad-diploma') && (!diplomaTemVerso(dipTipo) || val('grad-diploma-verso'))),
    perfilValido(camposExperiencia(), f.perfil) && f.formacoes.every((x) => x.curso.trim() && x.instituicao.trim() && x.inicio
      // Concluído: precisa da data de fim e do certificado. Em andamento: nenhum dos dois.
      && (x.emAndamento || (x.fim && x.comprovante))),
    perfilValido(camposAtuacao(tipo), f.perfil),
    f.temCnpj === false || (f.temCnpj === true && Boolean(f.cnpj.trim() && f.razaoSocial.trim() && f.cartaoCnpj)),
    // Mínimo semanal do tipo, e nenhum dia ligado sem horário.
    totalSlots(disp) >= Math.max(1, tipo.horasMinSemana) && PRO_DIAS_SEMANA.every((d) => !disp[d]?.active || disp[d].times.length > 0),
  ][step]

  const handleBack = () => (step === 0 ? navigate('/pro/cadastro/intro') : setStep((s) => s - 1))
  const handleNext = () => {
    if (!stepOk) return
    if (step < TOTAL - 1) setStep((s) => s + 1)
    else {
      updateCadastro(f)
      // Os horários do cadastro viram a agenda de atendimento, confirmada na ativação.
      setDisponibilidade({ ...disponibilidade, atendimento: f.disponibilidade.atendimento })
      navigate('/pro/cadastro/processo')
    }
  }
  const isLast = step === TOTAL - 1
  const ctaLabel = isLast ? 'Enviar para análise' : 'Continuar'

  return (
    <FlowCard key={step}>
      <FlowProgresso passo={step + 1} total={TOTAL} />
      <FlowCabecalho rotulo={HEAD[step].tag} titulo={HEAD[step].title} desc={HEAD[step].desc} />

        {/* Dados pessoais */}
        {step === 0 && (
          <div className="flex flex-col gap-5">
            <FotoPerfil valor={val('foto-perfil')} onChange={(v) => setPerfil('foto-perfil', v)} />
            <Grade2 campos={camposConta(tipo)} perfil={f.perfil} onChange={setPerfil} />
          </div>
        )}

        {/* Documento com foto — RG/CNH: frente e verso; CNH digital: PDF */}
        {step === 1 && (
          <div className="flex flex-col gap-5">
            <Escolha legenda="Qual documento você vai enviar?" opcoes={[...TIPOS_DOCUMENTO]} valor={docTipo}
              onChange={(v) => setF((prev) => ({ ...prev, perfil: { ...prev.perfil, 'id-documento-tipo': v, 'id-documento': '', 'id-documento-verso': '' } }))} />
            {docTipo && documentoTemVerso(docTipo) && (
              <>
                <Orientacoes itens={ORIENTACOES_DOCUMENTO} />
                <CapturaArquivo titulo={`Frente do ${docTipo}`} ajuda="O lado com a sua foto." aceitaPdf={false} valor={val('id-documento')} onChange={(v) => setPerfil('id-documento', v)} />
                <CapturaArquivo titulo={`Verso do ${docTipo}`} aceitaPdf={false} valor={val('id-documento-verso')} onChange={(v) => setPerfil('id-documento-verso', v)} />
              </>
            )}
            {docTipo === 'CNH digital' && (
              <CapturaArquivo titulo="PDF da CNH digital" ajuda="No app Carteira Digital de Trânsito, toque em Exportar e salve o PDF." somentePdf valor={val('id-documento')} onChange={(v) => setPerfil('id-documento', v)} />
            )}
          </div>
        )}

        {/* Selfie ao vivo */}
        {step === 2 && <SelfieCamera valor={val('id-selfie')} onChange={(v) => setPerfil('id-selfie', v)} />}

        {/* Registro e graduação */}
        {step === 3 && (
          <div className="flex flex-col gap-7">
            {tipo.exigeConselho && (
              <Bloco titulo={`Registro no ${tipo.conselho}`}>
                <Grade2 campos={camposHabilitacao(tipo).filter((c) => c.tipo !== 'file')} perfil={f.perfil} onChange={setPerfil} />
                <CamposTipoEditor campos={camposHabilitacao(tipo).filter((c) => c.tipo === 'file')} perfil={f.perfil} onChange={setPerfil} />
              </Bloco>
            )}
            <Bloco titulo="Graduação">
              <Grade2 campos={graduacao} perfil={f.perfil} onChange={setPerfil} />
              <Nota icon="ph:certificate-bold">O diploma é enviado no próximo passo. Você pode tirar uma foto do diploma impresso ou enviar o PDF do diploma digital.</Nota>
            </Bloco>
          </div>
        )}

        {/* Diploma — impresso (frente e verso, com foto) ou digital (PDF) */}
        {step === 4 && (
          <div className="flex flex-col gap-5">
            <Escolha legenda="Como é o seu diploma?" opcoes={[...TIPOS_DIPLOMA]} valor={dipTipo}
              onChange={(v) => setF((prev) => ({ ...prev, perfil: { ...prev.perfil, 'grad-diploma-tipo': v, 'grad-diploma': '', 'grad-diploma-verso': '' } }))} />
            {dipTipo && <Orientacoes itens={ORIENTACOES_DIPLOMA.filter((o) => (dipTipo === 'Digital') === (o.icon === 'ph:file-pdf-bold'))} />}
            {dipTipo === 'Impresso' && (
              <>
                <CapturaArquivo titulo="Frente do diploma" valor={val('grad-diploma')} onChange={(v) => setPerfil('grad-diploma', v)} />
                <CapturaArquivo titulo="Verso do diploma" ajuda="Com o registro da instituição." valor={val('grad-diploma-verso')} onChange={(v) => setPerfil('grad-diploma-verso', v)} />
              </>
            )}
            {dipTipo === 'Digital' && (
              <CapturaArquivo titulo="Diploma digital" somentePdf valor={val('grad-diploma')} onChange={(v) => setPerfil('grad-diploma', v)} />
            )}
          </div>
        )}

        {/* Experiência */}
        {step === 5 && (
          <div className="flex flex-col gap-7">
            <CamposTipoEditor campos={camposExperiencia()} perfil={f.perfil} onChange={setPerfil} />
            <ListaGrupo
              titulo="Pós-graduações e especializações (opcional)"
              itens={f.formacoes}
              onAdd={() => set({ formacoes: [...f.formacoes, { id: uid(), nivel: 'Especialização', curso: '', instituicao: '', inicio: '', fim: '', emAndamento: false }] })}
              onRemove={(id) => set({ formacoes: f.formacoes.filter((x) => x.id !== id) })}
              render={(item) => {
                const up = (patch: Partial<ProFormacao>) => set({ formacoes: f.formacoes.map((x) => (x.id === item.id ? { ...x, ...patch } : x)) })
                return (
                  <>
                    <div className="flex flex-col gap-3">
                      <Campo label="Nível">
                        <div className="relative">
                          <select className={`${inputCls} appearance-none pr-10`} value={item.nivel} onChange={(e) => up({ nivel: e.target.value })}>
                            {PRO_NIVEIS_FORMACAO.filter((n) => n !== 'Graduação').map((n) => <option key={n}>{n}</option>)}
                          </select>
                          <Icon icon="ph:caret-down-bold" width={14} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-ink-muted" aria-hidden />
                        </div>
                      </Campo>
                      <Campo label="Curso"><input className={inputCls} value={item.curso} onChange={(e) => up({ curso: e.target.value })} placeholder="Ex.: Terapia Cognitivo-Comportamental" /></Campo>
                      <Campo label="Instituição"><input className={inputCls} value={item.instituicao} onChange={(e) => up({ instituicao: e.target.value })} placeholder="Ex.: PUC-SP" /></Campo>
                    </div>
                    <Periodo inicio={item.inicio} fim={item.fim} emAndamento={item.emAndamento} onChange={(p) => up(p.emAndamento ? { ...p, comprovante: undefined } : p)} />
                    {!item.emAndamento && (
                      <div className="mt-3">
                        <CampoTipoInput c={{ id: `comp-${item.id}`, label: 'Certificado de conclusão', tipo: 'file', obrigatorio: true, visibilidade: 'interno' }} valor={item.comprovante} onChange={(v) => up({ comprovante: (v as string) || undefined })} />
                      </div>
                    )}
                  </>
                )
              }}
            />
          </div>
        )}

        {/* Atuação (campos específicos do tipo) */}
        {step === 6 && <CamposTipoEditor campos={camposAtuacao(tipo)} perfil={f.perfil} onChange={setPerfil} />}

        {/* Empresa */}
        {step === 7 && (
          <div className="flex flex-col gap-4">
            <fieldset>
              <legend className="mb-1.5 text-[13px] font-semibold text-ink">Você já tem empresa (CNPJ)?</legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {([[true, 'Sim, já tenho CNPJ', 'ph:buildings-bold'], [false, 'Ainda não tenho', 'ph:hourglass-medium-bold']] as const).map(([v, l, icon]) => (
                  <button key={l} type="button" aria-pressed={f.temCnpj === v} onClick={() => set({ temCnpj: v })}
                    className={`flex items-center gap-2.5 rounded-lg border-[1.5px] px-4 py-3 text-left font-heading text-sm font-medium transition-colors ${f.temCnpj === v ? 'border-primary bg-primary-50 text-primary dark:text-primary-300' : 'border-border bg-surface text-ink-secondary hover:border-border-strong hover:text-ink'}`}>
                    <Icon icon={icon} width={18} aria-hidden /> {l}
                  </button>
                ))}
              </div>
            </fieldset>
            {f.temCnpj === true && (
              <>
                <Campo label="CNPJ"><input className={inputCls} value={f.cnpj} onChange={(e) => set({ cnpj: e.target.value })} inputMode="numeric" placeholder="00.000.000/0000-00" /></Campo>
                <Campo label="Razão social"><input className={inputCls} value={f.razaoSocial} onChange={(e) => set({ razaoSocial: e.target.value })} placeholder="Como consta no cartão CNPJ" /></Campo>
                <CampoTipoInput c={{ id: 'cartao-cnpj', label: 'Cartão CNPJ', tipo: 'file', obrigatorio: true, visibilidade: 'interno', ajuda: 'Comprovante de inscrição e situação cadastral, emitido no site da Receita Federal.' }} valor={f.cartaoCnpj} onChange={(v) => set({ cartaoCnpj: (v as string) || undefined })} />
                <Nota icon="ph:info-bold">A empresa precisa estar ativa e ter você como sócio ou titular. MEI não é aceito para profissões regulamentadas. Os dados bancários são pedidos depois da aprovação.</Nota>
              </>
            )}
            {f.temCnpj === false && (
              <div className="rounded-lg border border-border bg-surface p-4">
                <p className="flex items-center gap-2 text-[13.5px] font-semibold text-ink"><Icon icon="ph:handshake-bold" width={17} className="text-primary dark:text-primary-300" aria-hidden /> Tudo bem, você pode seguir</p>
                <p className="mt-1.5 text-[13px] leading-relaxed text-ink-secondary">Você pode enviar o cadastro e ser aprovado agora. Para começar a atender, a empresa precisa estar aberta. Nosso parceiro contábil ajuda você a abrir o CNPJ.</p>
                <Button variant="secondary" size="sm" className="mt-3" iconLeft="ph:arrow-square-out-bold" onClick={() => { /* parceiro contábil (contato fora da plataforma) */ }}>Falar com o parceiro contábil</Button>
              </div>
            )}
          </div>
        )}

        {/* Disponibilidade */}
        {step === 8 && (
          <div className="flex flex-col gap-4">
            <GradeDisponibilidade minimoHoras={tipo.horasMinSemana} value={disp} onChange={(atendimento) => set({ disponibilidade: { ...f.disponibilidade, atendimento } })} />
            <div>
              <p className="mb-1.5 text-[13px] font-semibold text-ink">Disponibilidade para plantão (emergências)</p>
              <div className="flex gap-1 rounded-lg bg-surface-2 p-1 sm:max-w-xs">
                {([[true, 'Sim'], [false, 'Não']] as const).map(([v, l]) => (
                  <button key={l} onClick={() => set({ disponibilidade: { ...f.disponibilidade, plantao: v } })}
                    className={`flex-1 rounded-lg px-3 py-2 font-heading text-sm font-semibold transition-all ${f.disponibilidade.plantao === v ? 'bg-surface text-ink shadow-xs' : 'text-ink-secondary hover:text-ink'}`}>{l}</button>
                ))}
              </div>
            </div>
            <Nota icon="ph:chats-circle-bold">Depois do envio, a equipe da YNA analisa o cadastro e entra em contato para agendar uma entrevista com você.</Nota>
          </div>
        )}
      <FlowNav onAnterior={handleBack} onProximo={handleNext} proximo={ctaLabel} proximoIconLeft={isLast ? 'ph:paper-plane-tilt-bold' : undefined} desabilitado={!stepOk} />
    </FlowCard>
  )
}

/** Escolha única em botões (tipo de documento, formato do diploma). */
function Escolha({ legenda, opcoes, valor, onChange }: { legenda: string; opcoes: string[]; valor: string | undefined; onChange: (v: string) => void }) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-[13px] font-semibold text-ink">{legenda}</legend>
      <div className={`grid gap-2 ${opcoes.length === 3 ? 'grid-cols-3' : 'grid-cols-2'}`}>
        {opcoes.map((o) => (
          <button key={o} type="button" aria-pressed={valor === o} onClick={() => onChange(o)}
            className={`rounded-lg border-[1.5px] px-3 py-2.5 font-heading text-sm font-medium transition-colors ${valor === o ? 'border-primary bg-primary-50 text-primary dark:text-primary-300' : 'border-border bg-surface text-ink-secondary hover:border-border-strong hover:text-ink'}`}>
            {o}
          </button>
        ))}
      </div>
    </fieldset>
  )
}

/** Campos curtos lado a lado (data, cidade, UF, número de registro…). */
function Grade2({ campos, perfil, onChange }: { campos: MngCampoCadastro[]; perfil: ProCadastro['perfil']; onChange: (id: string, v: string | string[]) => void }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {campos.map((c) => <CampoTipoInput key={c.id} c={c} valor={perfil[c.id]} onChange={(v) => onChange(c.id, v)} ajudaTooltip />)}
    </div>
  )
}
function Bloco({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-4">
      <h2 className="border-b border-border pb-2 font-heading text-[15px] font-semibold text-ink">{titulo}</h2>
      {children}
    </section>
  )
}
function Nota({ icon, children }: { icon: string; children: React.ReactNode }) {
  return (
    <p className="flex items-start gap-2 rounded-lg bg-surface-2/60 px-3.5 py-2.5 text-[12.5px] leading-snug text-ink-secondary">
      <Icon icon={icon} width={15} className="mt-px shrink-0 text-primary dark:text-primary-300" aria-hidden />
      <span>{children}</span>
    </p>
  )
}

function Campo({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block"><span className="mb-1.5 block text-[13px] font-semibold text-ink">{label}</span>{children}</label>
}


function Periodo({ inicio, fim, emAndamento, onChange }: { inicio: string; fim: string; emAndamento: boolean; onChange: (p: { inicio?: string; fim?: string; emAndamento?: boolean }) => void }) {
  return (
    <div className="mt-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block"><span className="mb-1.5 block text-[13px] font-semibold text-ink">Início</span><input type="month" className={inputCls} value={inicio} onChange={(e) => onChange({ inicio: e.target.value })} /></label>
        <label className="block"><span className="mb-1.5 block text-[13px] font-semibold text-ink">Conclusão</span><input type="month" className={inputCls} value={emAndamento ? '' : fim} disabled={emAndamento} onChange={(e) => onChange({ fim: e.target.value })} /></label>
      </div>
      <label className="mt-2 inline-flex items-center gap-2 text-[12.5px] text-ink">
        <input type="checkbox" checked={emAndamento} onChange={(e) => onChange({ emAndamento: e.target.checked, fim: e.target.checked ? '' : fim })} className="h-4 w-4 rounded border-border text-primary focus:ring-primary" />
        Em andamento
      </label>
    </div>
  )
}

function ListaGrupo<T extends { id: string }>({ titulo, itens, onAdd, onRemove, render }: {
  titulo: string; itens: T[]; onAdd: () => void; onRemove: (id: string) => void; render: (item: T) => React.ReactNode
}) {
  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-[13px] font-semibold text-ink">{titulo}</h3>
        <button onClick={onAdd} className="inline-flex items-center gap-1 text-[12.5px] font-medium text-primary hover:underline dark:text-primary-300"><Icon icon="ph:plus-bold" width={13} aria-hidden /> Adicionar</button>
      </div>
      {itens.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border px-4 py-4 text-center text-[12.5px] text-ink-muted">Nenhum item adicionado.</p>
      ) : (
        <div className="flex flex-col gap-3">
          {itens.map((item) => (
            <div key={item.id} className="rounded-lg border border-border bg-surface-2/40 p-3">
              <div className="mb-2 flex justify-end">
                <button onClick={() => onRemove(item.id)} className="text-ink-muted hover:text-danger-ink" aria-label="Remover"><Icon icon="ph:trash-bold" width={15} aria-hidden /></button>
              </div>
              {render(item)}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
