import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Icon } from '@iconify/react'
import { FlowCabecalho, FlowCard, FlowNav, FlowProgresso } from '../../components/CardFlow'
import { CamposTipoEditor, CampoTipoInput, perfilValido } from '../../components/CamposTipo'
import { CapturaArquivo, Orientacoes } from '../../components/CapturaArquivo'
import { SelfieCamera } from '../../components/SelfieCamera'
import { FotoPerfil } from '../../components/FotoPerfil'
import { usePro } from '../../contexts/ProContext'
import { HOJE } from '../../data/ajustesCadastro'
import { PRO_NIVEIS_FORMACAO } from '../../data/proMock'
import { DadosEmpresa, Disponibilidade, GravarVideo, PerfilPublico, disponibilidadeOk, empresaOkNoCadastro, perfilPublicoOk } from './CadastroPartes'
import {
  TIPOS_DOCUMENTO, camposAtuacao, camposConta, camposExperiencia, camposGraduacao, camposHabilitacao,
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
  { tag: 'Diploma', title: 'Envie o seu diploma', desc: 'Tire uma foto do diploma impresso ou envie o arquivo. O diploma impresso precisa da frente e do verso.' },
  { tag: 'Experiência', title: 'Sua experiência', desc: 'Conte há quanto tempo você atende e envie o seu currículo e os certificados que tiver.' },
  { tag: 'Atuação', title: 'Como você atende', desc: 'Isso nos ajuda a entender o seu perfil e, depois, a indicar você para as pessoas certas.' },
  { tag: 'Seu perfil', title: 'Monte o seu perfil', desc: 'É o que o beneficiário lê antes de escolher você. Escreva como se estivesse conversando com ele.' },
  { tag: 'Disponibilidade', title: 'Quando você pode atender', desc: 'Escolha os dias e marque, de hora em hora, os horários em que você pode atender. Depois, você muda quando quiser na Agenda.' },
  { tag: 'Vídeo de apresentação', title: 'Grave o seu vídeo de apresentação', desc: 'É o primeiro contato do beneficiário com você. Pode gravar agora, pela câmera, ou enviar um vídeo pronto.' },
  { tag: 'Empresa e dados bancários', title: 'Sua empresa', desc: 'A YNA contrata profissionais como pessoa jurídica (PJ). Se ainda não tiver empresa, você pode enviar o cadastro e informar a empresa depois.' },
]
const TOTAL = HEAD.length
/** Nomes das etapas (para o aviso de cadastro em andamento). */
export const ETAPAS_CADASTRO = HEAD.map((h) => h.tag)

const ORIENTACOES_DOCUMENTO = [
  { icon: 'ph:cards-bold', texto: 'Tire o documento do plástico ou da capa.' },
  { icon: 'ph:frame-corners-bold', texto: 'Apoie em uma superfície lisa, com os quatro cantos aparecendo.' },
  { icon: 'ph:sun-bold', texto: 'Use luz natural e evite reflexos. Desligue o flash.' },
  { icon: 'ph:magnifying-glass-bold', texto: 'Confira se a foto está nítida e se dá para ler tudo.' },
]
const ORIENTACOES_FOTO_DIPLOMA = [
  { icon: 'ph:frame-corners-bold', texto: 'O diploma inteiro na foto, com as bordas aparecendo. Tire da moldura, se puder.' },
  { icon: 'ph:sun-bold', texto: 'Boa luz, sem reflexo do vidro ou do plástico. Desligue o flash.' },
  { icon: 'ph:magnifying-glass-bold', texto: 'Nome, curso, data e o registro no verso precisam estar legíveis.' },
]

/* PRO-CAD-01 — Cadastro do profissional, numa aprovação só: tudo o que a
   YNA precisa para aprovar e para o profissional começar a atender (perfil
   público, disponibilidade, vídeo, empresa e conta). Documento, selfie e
   diploma têm etapas próprias, com câmera e orientações. A empresa é a única
   parte que pode ficar para depois: sem ela, o cadastro é aprovado e o
   profissional só começa a atender quando enviar a empresa. */
export function ProCad01Wizard() {
  const navigate = useNavigate()
  const { cadastro, updateCadastro, disponibilidade, setDisponibilidade, rascunho, setRascunho, setCadastroEnviado, setEtapa } = usePro()
  const tipo = tipoProfissionalAtivo
  // "Continuar de onde parei": volta para a etapa em que o profissional parou.
  const retomar = (useLocation().state as { retomar?: boolean } | null)?.retomar
  const [step, setStep] = useState(() => (retomar && rascunho ? Math.min(rascunho.etapa, HEAD.length - 1) : 0))
  const [f, setF] = useState<ProCadastro>(cadastro)
  const set = (patch: Partial<ProCadastro>) => setF((prev) => ({ ...prev, ...patch }))
  const setPerfil = (id: string, v: string | string[] | undefined) => setF((prev) => ({ ...prev, perfil: { ...prev.perfil, [id]: v ?? '' } }))
  const val = (id: string) => { const v = f.perfil[id]; return typeof v === 'string' && v ? v : undefined }

  const graduacao = camposGraduacao(tipo).filter((c) => c.id !== 'grad-diploma')
  const disp = f.disponibilidade.atendimento
  const docTipo = val('id-documento-tipo')
  const dipTipo = val('grad-diploma-tipo')
  // Como o diploma é enviado (foto ou arquivo). Ao trocar, os arquivos enviados são descartados.
  const [envioDip, setEnvioDip] = useState<'foto' | 'arquivo' | undefined>(() =>
    dipTipo === 'Digital' ? 'arquivo' : dipTipo === 'Impresso' ? (val('grad-diploma')?.startsWith('data:image') ? 'foto' : 'arquivo') : undefined)
  const escolherEnvio = (e: 'foto' | 'arquivo') => {
    if (e === envioDip) return
    setEnvioDip(e)
    setF((prev) => ({ ...prev, perfil: { ...prev.perfil, 'grad-diploma-tipo': e === 'foto' ? 'Impresso' : '', 'grad-diploma': '', 'grad-diploma-verso': '' } }))
  }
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
    perfilPublicoOk(f),
    // Mínimo semanal do tipo, e nenhum dia ligado sem horário.
    disponibilidadeOk(disp),
    Boolean(f.videoApresentacao),
    empresaOkNoCadastro(f),
  ][step]

  const handleBack = () => (step === 0 ? navigate('/pro/cadastro/intro') : setStep((s) => s - 1))
  const handleNext = () => {
    if (!stepOk) return
    if (step < TOTAL - 1) {
      // Rascunho: o que foi preenchido fica salvo e, ao voltar, ele pode continuar daqui.
      updateCadastro(f)
      setRascunho({ etapa: step + 1, em: HOJE })
      setStep((s) => s + 1)
    } else {
      setRascunho(null)
      setCadastroEnviado(true)
      setEtapa('analise')
      // Sem empresa: o que tiver sido digitado da empresa não vai; ela vem depois, completa.
      updateCadastro(f.temCnpj === false ? { ...f, cnpj: '', razaoSocial: '', cartaoCnpj: undefined, banco: '', agencia: '', conta: '', pixChave: '' } : f)
      // Os horários do cadastro viram a agenda de atendimento.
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
            {/* Como enviar: foto (impresso) ou arquivo (digital ou impresso digitalizado).
               Impresso sempre pede frente e verso: o registro do diploma fica no verso. */}
            <div className="grid grid-cols-2 gap-3" role="group" aria-label="Como você vai enviar o diploma?">
              <CardEscolha icon="ph:camera-bold" titulo="Tirar foto" desc="Do diploma impresso: frente e verso"
                ativo={envioDip === 'foto'} onClick={() => escolherEnvio('foto')} />
              <CardEscolha icon="ph:upload-simple-bold" titulo="Enviar arquivo" desc="Diploma digital ou digitalizado"
                ativo={envioDip === 'arquivo'} onClick={() => escolherEnvio('arquivo')} />
            </div>

            {envioDip === 'foto' && (
              <>
                <Orientacoes itens={ORIENTACOES_FOTO_DIPLOMA} />
                <CapturaArquivo titulo="Frente do diploma" ajuda="O lado com o seu nome e o curso." aceitaPdf={false} valor={val('grad-diploma')} onChange={(v) => setPerfil('grad-diploma', v)} />
                <CapturaArquivo titulo="Verso do diploma" ajuda="O lado com o registro do diploma na instituição." aceitaPdf={false} valor={val('grad-diploma-verso')} onChange={(v) => setPerfil('grad-diploma-verso', v)} />
              </>
            )}

            {envioDip === 'arquivo' && (
              <>
                <Escolha legenda="Que arquivo você tem?" opcoes={['Diploma digital', 'Impresso digitalizado']} valor={dipTipo === 'Digital' ? 'Diploma digital' : dipTipo === 'Impresso' ? 'Impresso digitalizado' : undefined}
                  onChange={(v) => setF((prev) => ({ ...prev, perfil: { ...prev.perfil, 'grad-diploma-tipo': v === 'Diploma digital' ? 'Digital' : 'Impresso', 'grad-diploma': '', 'grad-diploma-verso': '' } }))} />
                {dipTipo === 'Digital' && (
                  <CapturaArquivo titulo="Diploma digital (PDF)" somentePdf ajuda="O PDF que a instituição enviou, com o QR Code de validação. Se você recebeu também um arquivo XML, não precisa enviá-lo." valor={val('grad-diploma')} onChange={(v) => setPerfil('grad-diploma', v)} />
                )}
                {dipTipo === 'Impresso' && (
                  <>
                    <Nota icon="ph:info-bold">O diploma impresso tem frente e verso, e os dois são obrigatórios: o registro do diploma fica no verso.</Nota>
                    <CapturaArquivo titulo="Frente do diploma" ajuda="Imagem ou PDF." valor={val('grad-diploma')} onChange={(v) => setPerfil('grad-diploma', v)} />
                    <CapturaArquivo titulo="Verso do diploma" ajuda="Imagem ou PDF, com o registro da instituição." valor={val('grad-diploma-verso')} onChange={(v) => setPerfil('grad-diploma-verso', v)} />
                  </>
                )}
              </>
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

        {/* Perfil público */}
        {step === 7 && <PerfilPublico cadastro={f} atualizar={set} />}

        {/* Disponibilidade (sem plantão; precisa do mínimo semanal do tipo) */}
        {step === 8 && <Disponibilidade value={disp} onChange={(atendimento) => set({ disponibilidade: { ...f.disponibilidade, atendimento } })} />}

        {/* Vídeo de apresentação */}
        {step === 9 && <GravarVideo cadastro={f} atualizar={set} />}

        {/* Empresa e dados bancários — a única parte que pode ficar para depois */}
        {step === 10 && (
          <div className="flex flex-col gap-5">
            <DadosEmpresa cadastro={f} atualizar={set} />
            {f.temCnpj !== null && <Nota icon="ph:chats-circle-bold">Depois do envio, a equipe da YNA analisa o cadastro e entra em contato para agendar uma entrevista com você.</Nota>}
          </div>
        )}
      <FlowNav onAnterior={handleBack} onProximo={handleNext} proximo={ctaLabel} proximoIconLeft={isLast ? 'ph:paper-plane-tilt-bold' : undefined} desabilitado={!stepOk} />
    </FlowCard>
  )
}

/** Escolha principal em card com ícone (mesmo padrão do envio do vídeo). */
function CardEscolha({ icon, titulo, desc, ativo, onClick }: { icon: string; titulo: string; desc: string; ativo: boolean; onClick: () => void }) {
  return (
    <button type="button" aria-pressed={ativo} onClick={onClick}
      className={`group flex flex-col items-center gap-2.5 rounded-xl border-[1.5px] px-3 py-5 text-center transition-colors focus-visible:border-primary ${ativo ? 'border-primary bg-primary-50/60' : 'border-border bg-surface hover:border-primary hover:bg-primary-50/50'}`}>
      <span className={`flex h-12 w-12 items-center justify-center rounded-full transition-colors ${ativo ? 'bg-primary text-white' : 'bg-primary-50 text-primary group-hover:bg-primary group-hover:text-white dark:text-primary-300'}`}>
        <Icon icon={icon} width={24} aria-hidden />
      </span>
      <span>
        <span className="block font-heading text-[14.5px] font-semibold text-ink">{titulo}</span>
        <span className="mt-0.5 block text-[12px] leading-snug text-ink-secondary">{desc}</span>
      </span>
    </button>
  )
}

/** Escolha única em botões (tipo de documento, tipo de arquivo do diploma). */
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
