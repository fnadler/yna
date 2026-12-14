import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Icon } from '@iconify/react'
import { FlowCabecalho, FlowCard, FlowNav, FlowProgresso } from '../../components/CardFlow'
import { CamposTipoEditor, CampoTipoInput, CampoTipoValor, ehImagemArquivo } from '../../components/CamposTipo'
import { CapturaArquivo, Orientacoes } from '../../components/CapturaArquivo'
import { SelfieCamera } from '../../components/SelfieCamera'
import { FotoPerfil } from '../../components/FotoPerfil'
import { usePro } from '../../contexts/ProContext'
import { HOJE, SLA_ANALISE_DIAS_UTEIS, fmtData } from '../../data/ajustesCadastro'
import { ContinuarNoCelular } from '../../components/ContinuarNoCelular'
import { totalSlots } from '../../components/GradeDisponibilidade'
import { adiado, idCertificado, pendenciasCadastro, problemasEtapa } from './validacaoCadastro'
import { EnvioDepois } from '../../components/EnvioDepois'
import { ajustarGrade } from '../../data/diasAtendimento'
import { PRO_DIAS_SEMANA, PRO_NIVEIS_FORMACAO, rotuloLibras } from '../../data/proMock'
import { DadosEmpresa, Disponibilidade, GravarVideo, PerfilPublico } from './CadastroPartes'
import {
  TIPOS_DOCUMENTO, camposApresentacao, camposAtuacao, camposConta, camposExperiencia, camposGraduacao, camposHabilitacao,
  documentoTemVerso, rotuloDiploma, tipoProfissionalAtivo,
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
  { tag: 'Vídeo de apresentação', title: 'Grave o seu vídeo de apresentação', desc: 'É o primeiro contato do beneficiário com você. Pode gravar agora, pela câmera, ou enviar um vídeo pronto. Se escolher enviar depois, ele precisa ser enviado antes de você mandar o cadastro para análise.' },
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
  const { cadastro, updateCadastro, disponibilidade, setDisponibilidade, rascunho, setRascunho, setCadastroEnviado, setEtapa, setEnviadoEm } = usePro()
  const tipo = tipoProfissionalAtivo
  // "Continuar de onde parei": volta para a etapa em que o profissional parou.
  const retomar = (useLocation().state as { retomar?: boolean } | null)?.retomar
  const [step, setStepState] = useState(() => (retomar && rascunho ? Math.min(rascunho.etapa, HEAD.length - 1) : 0))
  // Tentou continuar com algo faltando: mostra a lista do que falta.
  const [tentou, setTentou] = useState(false)
  // Editando uma etapa a partir da revisão: o botão volta para a revisão.
  const [deRevisao, setDeRevisao] = useState(false)
  const avisoRef = useRef<HTMLDivElement>(null)
  const setStep = (n: number | ((s: number) => number)) => { setTentou(false); setStepState(n); window.scrollTo({ top: 0 }) }
  const revisao = step === HEAD.length
  const [f, setF] = useState<ProCadastro>(() => ({
    ...cadastro,
    // Dias e horários que o tipo não permite (ou deixou de permitir) saem da grade salva.
    disponibilidade: { ...cadastro.disponibilidade, atendimento: ajustarGrade(cadastro.disponibilidade.atendimento, tipo.diasAtendimento) },
  }))
  const set = (patch: Partial<ProCadastro>) => setF((prev) => ({ ...prev, ...patch }))
  const setPerfil = (id: string, v: string | string[] | undefined) => setF((prev) => ({ ...prev, perfil: { ...prev.perfil, [id]: v ?? '' } }))
  const val = (id: string) => { const v = f.perfil[id]; return typeof v === 'string' && v ? v : undefined }
  // "Enviar depois": o item vira pendência e bloqueia só o envio final.
  const adiar = (id: string, on: boolean) => setF((prev) => {
    const atual = (prev.adiados ?? []).filter((x) => x !== id)
    return { ...prev, adiados: on ? [...atual, id] : atual }
  })
  const depois = (id: string, rotulo: string, enviado: boolean, children: React.ReactNode) => (
    <EnvioDepois rotulo={rotulo} adiado={adiado(f, id)} enviado={enviado} onAdiar={(on) => adiar(id, on)}>{children}</EnvioDepois>
  )

  const graduacao = camposGraduacao(tipo).filter((c) => c.id !== 'grad-diploma')
  const disp = f.disponibilidade.atendimento
  const docTipo = val('id-documento-tipo')
  const dipTipo = val('grad-diploma-tipo')
  // Como o diploma é enviado (foto ou arquivo). Ao trocar, os arquivos enviados são descartados.
  // "outro": diploma do exterior (revalidado) ou declaração de conclusão (ainda sem o diploma).
  const [envioDip, setEnvioDip] = useState<'foto' | 'arquivo' | 'outro' | undefined>(() =>
    dipTipo === 'Digital' ? 'arquivo' : dipTipo === 'Impresso' ? (val('grad-diploma')?.startsWith('data:image') ? 'foto' : 'arquivo')
      : dipTipo ? 'outro' : undefined)
  const escolherEnvio = (e: 'foto' | 'arquivo' | 'outro') => {
    if (e === envioDip) return
    setEnvioDip(e)
    setF((prev) => ({ ...prev, perfil: { ...prev.perfil, 'grad-diploma-tipo': e === 'foto' ? 'Impresso' : '', 'grad-diploma': '', 'grad-diploma-verso': '', 'grad-revalidacao': '' } }))
  }
  const problemas = revisao ? [] : problemasEtapa(step, f, tipo)
  const stepOk = problemas.length === 0
  const todasOk = HEAD.every((_, i) => problemasEtapa(i, f, tipo).length === 0)
  const pendencias = pendenciasCadastro(f, tipo)
  const podeEnviar = todasOk && pendencias.length === 0

  // Salvamento automático: cada alteração fica guardada, com a etapa em que ele está.
  useEffect(() => {
    updateCadastro(f)
    setRascunho({ etapa: Math.min(step, TOTAL - 1), em: HOJE })
  }, [f, step]) // eslint-disable-line react-hooks/exhaustive-deps

  const handleBack = () => (step === 0 ? navigate('/pro/cadastro/intro') : setStep((s) => s - 1))
  const handleNext = () => {
    if (!stepOk) {
      // Em vez de um botão desabilitado: mostra o que falta e leva até a lista.
      setTentou(true)
      requestAnimationFrame(() => avisoRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }))
      return
    }
    if (deRevisao || step === TOTAL - 1) { setDeRevisao(false); setStep(TOTAL); return }
    if (!revisao) { setStep((s) => s + 1); return }
    {
      setRascunho(null)
      setCadastroEnviado(true)
      setEtapa('analise')
      setEnviadoEm(HOJE)
      // Sem empresa: o que tiver sido digitado da empresa não vai; ela vem depois, completa.
      updateCadastro(f.temCnpj === false ? { ...f, cnpj: '', razaoSocial: '', cartaoCnpj: undefined, banco: '', agencia: '', conta: '', pixChave: '' } : f)
      // Os horários do cadastro viram a agenda de atendimento.
      setDisponibilidade({ ...disponibilidade, atendimento: f.disponibilidade.atendimento })
      navigate('/pro/cadastro/processo')
    }
  }
  const ctaLabel = revisao ? 'Enviar para análise' : deRevisao ? 'Salvar e voltar à revisão' : step === TOTAL - 1 ? 'Revisar o cadastro' : 'Continuar'

  if (revisao) {
    return (
      <FlowCard key="revisao">
        <FlowProgresso passo={TOTAL} total={TOTAL} texto="Revisão" />
        <FlowCabecalho rotulo="Revisão" titulo="Confira o seu cadastro" desc="Abra cada etapa para conferir o que você preencheu. Para mudar algo, use o botão Editar da etapa." />
        {pendencias.length > 0 && (
          <div role="alert" className="mb-5 rounded-lg border border-warning/40 bg-warning-bg px-4 py-3.5">
            <p className="flex items-center gap-2 text-[13.5px] font-semibold text-warning-ink">
              <Icon icon="ph:clock-countdown-bold" width={17} aria-hidden />
              {pendencias.length === 1 ? 'Falta 1 item para enviar o cadastro' : `Faltam ${pendencias.length} itens para enviar o cadastro`}
            </p>
            <p className="mt-1 pl-[25px] text-[12.5px] leading-snug text-ink">
              Você marcou estes itens para enviar depois. Eles precisam ser enviados para o cadastro seguir para análise.
              Se precisar buscar algum documento, pode sair agora: o cadastro fica salvo e você continua de onde parou entrando com o seu e-mail e a sua senha.
            </p>
            <ul className="mt-2.5 flex flex-col gap-1.5 pl-[25px]">
              {pendencias.map((x) => (
                <li key={x.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-surface px-3 py-2">
                  <span className="text-[13px] font-medium text-ink">{x.rotulo}</span>
                  <button type="button" onClick={() => { adiar(x.id, false); setDeRevisao(true); setStep(x.etapa) }}
                    className="inline-flex items-center gap-1.5 rounded-pill border-[1.5px] border-primary/40 px-3 py-1 text-[12px] font-semibold text-primary transition-colors hover:border-primary hover:bg-primary-50 dark:text-primary-300">
                    <Icon icon="ph:upload-simple-bold" width={12} aria-hidden /> Enviar agora
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
        <Revisao f={f} onEditar={(i) => { setDeRevisao(true); setStep(i) }} />
        {!todasOk && <p role="alert" className="mt-4 rounded-lg bg-warning-bg px-3.5 py-2.5 text-[12.5px] text-warning-ink">Há etapas com informações faltando. Abra as marcadas para completar.</p>}
        <Nota icon="ph:clock-bold">Depois do envio, a equipe da YNA analisa o seu cadastro em até {SLA_ANALISE_DIAS_UTEIS} dias úteis. Se for aprovado, a próxima etapa é uma entrevista, agendada quando houver demanda por novos profissionais.</Nota>
        <FlowNav onAnterior={() => setStep(TOTAL - 1)} onProximo={handleNext} proximo="Enviar para análise" proximoIconLeft="ph:paper-plane-tilt-bold" desabilitado={!podeEnviar} />
      </FlowCard>
    )
  }

  return (
    <FlowCard key={step}>
      <FlowProgresso passo={step + 1} total={TOTAL} />
      <FlowCabecalho rotulo={HEAD[step].tag} titulo={HEAD[step].title} desc={HEAD[step].desc} />

        {/* Dados pessoais */}
        {step === 0 && (
          <div className="flex flex-col gap-5">
            {depois('foto-perfil', 'Foto de perfil', !!val('foto-perfil'), <FotoPerfil valor={val('foto-perfil')} onChange={(v) => setPerfil('foto-perfil', v)} />)}
            <Grade2 campos={camposConta(tipo)} perfil={f.perfil} onChange={setPerfil} />
          </div>
        )}

        {/* Documento com foto — RG/CNH: frente e verso; CNH digital: PDF */}
        {step === 1 && (
          <div className="flex flex-col gap-5">
            <ContinuarNoCelular etapa={step} telefone={f.telefone} />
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
        {step === 2 && (
          <div className="flex flex-col gap-5">
            <ContinuarNoCelular etapa={step} telefone={f.telefone} />
            <SelfieCamera valor={val('id-selfie')} onChange={(v) => setPerfil('id-selfie', v)} />
          </div>
        )}

        {/* Registro e graduação */}
        {step === 3 && (
          <div className="flex flex-col gap-7">
            {tipo.exigeConselho && (
              <Bloco titulo={`Registro no ${tipo.conselho}`}>
                <Grade2 campos={camposHabilitacao(tipo).filter((c) => c.tipo !== 'file')} perfil={f.perfil} onChange={setPerfil} />
                {camposHabilitacao(tipo).filter((c) => c.tipo === 'file').map((c) => (
                  <div key={c.id}>{depois(c.id, c.id === 'conselho-carteira' ? `Carteira do ${tipo.conselho}` : c.label, !!val(c.id),
                    <CampoTipoInput c={c} valor={f.perfil[c.id]} onChange={(v) => setPerfil(c.id, v)} />)}</div>
                ))}
              </Bloco>
            )}
            <Bloco titulo="Graduação">
              <Grade2 campos={graduacao} perfil={f.perfil} onChange={setPerfil} />
              <Nota icon="ph:certificate-bold">O diploma é enviado no próximo passo. Você pode tirar uma foto do diploma impresso ou enviar o PDF do diploma digital.</Nota>
            </Bloco>
          </div>
        )}

        {/* Diploma — impresso (frente e verso, com foto) ou digital (PDF) */}
        {step === 4 && depois('diploma', 'Diploma', !!val('grad-diploma'), (
          <div className="flex flex-col gap-5">
            {/* Como enviar: foto (impresso) ou arquivo (digital ou impresso digitalizado).
               Impresso sempre pede frente e verso: o registro do diploma fica no verso. */}
            <div className="grid grid-cols-2 gap-3" role="group" aria-label="Como você vai enviar o diploma?">
              <CardEscolha icon="ph:camera-bold" titulo="Tirar foto" desc="Do diploma impresso: frente e verso"
                ativo={envioDip === 'foto'} onClick={() => escolherEnvio('foto')} />
              <CardEscolha icon="ph:upload-simple-bold" titulo="Enviar arquivo" desc="Diploma digital ou digitalizado"
                ativo={envioDip === 'arquivo'} onClick={() => escolherEnvio('arquivo')} />
            </div>
            {envioDip !== 'outro' && (
              <button type="button" onClick={() => escolherEnvio('outro')} className="-mt-2 self-start text-[12.5px] font-medium text-primary hover:underline dark:text-primary-300">
                Diploma do exterior ou ainda sem o diploma?
              </button>
            )}
            {(envioDip === undefined || envioDip === 'foto') && <ContinuarNoCelular etapa={step} telefone={f.telefone} />}

            {envioDip === 'outro' && (
              <>
                <Escolha legenda="Qual é a sua situação?" opcoes={['Diploma do exterior', 'Ainda não recebi o diploma']}
                  valor={dipTipo === 'Do exterior, revalidado' ? 'Diploma do exterior' : dipTipo === 'Declaração de conclusão' ? 'Ainda não recebi o diploma' : undefined}
                  onChange={(o) => setF((prev) => ({ ...prev, perfil: { ...prev.perfil, 'grad-diploma-tipo': o === 'Diploma do exterior' ? 'Do exterior, revalidado' : 'Declaração de conclusão', 'grad-diploma': '', 'grad-diploma-verso': '', 'grad-revalidacao': '' } }))} />
                {dipTipo === 'Do exterior, revalidado' && (
                  <>
                    <Nota icon="ph:info-bold">Para atender no Brasil, o diploma do exterior precisa ser revalidado por uma universidade brasileira. Envie o diploma e o comprovante da revalidação.</Nota>
                    <CapturaArquivo titulo="Diploma" ajuda="Imagem ou PDF. Se tiver frente e verso, junte os dois no mesmo arquivo." valor={val('grad-diploma')} onChange={(v) => setPerfil('grad-diploma', v)} />
                    <CapturaArquivo titulo="Comprovante de revalidação" ajuda="O apostilamento no verso do diploma ou a certidão de revalidação da universidade." valor={val('grad-revalidacao')} onChange={(v) => setPerfil('grad-revalidacao', v)} />
                  </>
                )}
                {dipTipo === 'Declaração de conclusão' && (
                  <>
                    <Nota icon="ph:info-bold">Envie a declaração ou o certificado de conclusão do curso, emitido pela instituição, com a data da colação de grau. Quando receber o diploma, envie pela sua conta: a YNA pode pedi-lo antes de habilitar você.</Nota>
                    <CapturaArquivo titulo="Declaração de conclusão" ajuda="Imagem ou PDF." valor={val('grad-diploma')} onChange={(v) => setPerfil('grad-diploma', v)} />
                  </>
                )}
                <button type="button" onClick={() => setEnvioDip(undefined)} className="self-start text-[12.5px] font-medium text-primary hover:underline dark:text-primary-300">Voltar às opções de diploma</button>
              </>
            )}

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
        ))}

        {/* Experiência */}
        {step === 5 && (
          <div className="flex flex-col gap-7">
            <div className="flex flex-col gap-5">
              <CamposTipoEditor campos={camposExperiencia().filter((c) => c.tipo !== 'file')} perfil={f.perfil} onChange={setPerfil} />
              {camposExperiencia().filter((c) => c.tipo === 'file').map((c) => (
                <div key={c.id}>{depois(c.id, c.label, !!val(c.id), <CampoTipoInput c={c} valor={f.perfil[c.id]} onChange={(v) => setPerfil(c.id, v)} />)}</div>
              ))}
            </div>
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
                        {depois(idCertificado(item.id), 'Certificado de conclusão', !!item.comprovante,
                          <CampoTipoInput c={{ id: `comp-${item.id}`, label: 'Certificado de conclusão', tipo: 'file', obrigatorio: true, visibilidade: 'interno' }} valor={item.comprovante} onChange={(v) => up({ comprovante: (v as string) || undefined })} />)}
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
        {step === 9 && (
          <div className="flex flex-col gap-5">
            <ContinuarNoCelular etapa={step} telefone={f.telefone} />
            {depois('video', 'Vídeo de apresentação', !!f.videoApresentacao, <GravarVideo cadastro={f} atualizar={set} />)}
          </div>
        )}

        {/* Empresa e dados bancários — a única parte que pode ficar para depois */}
        {step === 10 && (
          <div className="flex flex-col gap-5">
            <DadosEmpresa cadastro={f} atualizar={set} />
            {f.temCnpj !== null && <Nota icon="ph:chats-circle-bold">Depois do envio, a equipe da YNA analisa o cadastro. Se for aprovado, a próxima etapa é uma entrevista, agendada quando houver demanda por novos profissionais.</Nota>}
          </div>
        )}
      {tentou && problemas.length > 0 && (
        <div ref={avisoRef} role="alert" className="mt-6 rounded-lg border border-warning/40 bg-warning-bg px-4 py-3">
          <p className="flex items-center gap-2 text-[13px] font-semibold text-warning-ink"><Icon icon="ph:warning-circle-bold" width={16} aria-hidden /> Para continuar, falta:</p>
          <ul className="mt-1.5 flex flex-col gap-1 pl-6 text-[12.5px] leading-snug text-ink">
            {problemas.map((x) => <li key={x} className="list-disc">{x}</li>)}
          </ul>
        </div>
      )}
      <FlowNav onAnterior={deRevisao ? () => { setDeRevisao(false); setStep(TOTAL) } : handleBack} onProximo={handleNext} proximo={ctaLabel} />
    </FlowCard>
  )
}

/* Revisão antes do envio: um resumo por etapa, com "Editar". */
function Revisao({ f, onEditar }: { f: ProCadastro; onEditar: (etapa: number) => void }) {
  const tipo = tipoProfissionalAtivo
  const p = f.perfil
  const v = (id: string) => { const x = p[id]; return Array.isArray(x) ? x.join(', ') : (x ?? '') }
  const g = f.disponibilidade.atendimento
  const dias = Object.values(g).filter((d) => d?.active && d.times.length).length
  const resumo: string[] = [
    [fmtData(v('id-nascimento')), v('id-cidade') && `${v('id-cidade')}/${v('id-uf')}`].filter(Boolean).join(' · '),
    v('id-documento-tipo') ? `${v('id-documento-tipo')}${documentoTemVerso(v('id-documento-tipo')) ? ', frente e verso' : ''}` : '',
    v('id-selfie') ? 'Selfie tirada' : '',
    [tipo.exigeConselho && v('c1') && `${tipo.conselho} ${v('c1')}/${v('c2')}`, v('grad-curso'), v('grad-instituicao')].filter(Boolean).join(' · '),
    v('grad-diploma-tipo'),
    [v('exp-anos'), f.formacoes.length ? `${f.formacoes.length} ${f.formacoes.length === 1 ? 'especialização' : 'especializações'}` : 'sem especializações'].filter(Boolean).join(' · '),
    v('c3') || v('c4'),
    ['Apresentação e "Como você trabalha"', f.libras ? rotuloLibras(f.libras) : '', f.idiomas.length ? `${f.idiomas.length} ${f.idiomas.length === 1 ? 'outro idioma' : 'outros idiomas'}` : ''].filter(Boolean).join(' · '),
    `${totalSlots(g)} horários por semana, em ${dias} ${dias === 1 ? 'dia' : 'dias'}`,
    f.videoApresentacao ? `${f.videoApresentacao.nome}` : '',
    f.temCnpj ? `${f.razaoSocial} · CNPJ ${f.cnpj}` : f.temCnpj === false ? 'Sem empresa: você informa depois da aprovação' : '',
  ]
  const problemas = HEAD.map((_, i) => problemasEtapa(i, f, tipo))
  const pendentes = HEAD.map((_, i) => pendenciasCadastro(f, tipo).filter((x) => x.etapa === i).map((x) => x.rotulo))
  // Abre de início as etapas com algo faltando; as completas ficam fechadas.
  const [abertas, setAbertas] = useState<Set<number>>(() => new Set(problemas.flatMap((x, i) => (x.length ? [i] : []))))
  const alternar = (i: number) => setAbertas((prev) => { const n = new Set(prev); if (n.has(i)) n.delete(i); else n.add(i); return n })

  return (
    <ol className="flex flex-col divide-y divide-border overflow-hidden rounded-lg border border-border">
      {HEAD.map((h, i) => {
        const ok = problemas[i].length === 0
        const pendente = ok && pendentes[i].length > 0
        const aberta = abertas.has(i)
        const painel = `revisao-etapa-${i}`
        return (
          <li key={h.tag}>
            <button type="button" aria-expanded={aberta} aria-controls={painel} onClick={() => alternar(i)}
              className={`flex w-full items-center gap-3 px-3.5 py-3 text-left transition-colors hover:bg-surface-hover ${aberta ? 'bg-surface-2/50' : ''}`}>
              <Icon icon={pendente ? 'ph:clock-countdown-fill' : ok ? 'ph:check-circle-fill' : 'ph:warning-circle-fill'} width={19} className={`shrink-0 ${ok && !pendente ? 'text-success' : 'text-warning'}`} aria-hidden />
              <span className="min-w-0 flex-1">
                <span className="block text-[13.5px] font-semibold text-ink"><span className="mr-1.5 font-mono text-[11.5px] font-normal text-ink-muted">{i + 1}.</span>{h.tag}</span>
                <span className={`block truncate text-[12.5px] ${ok && !pendente ? 'text-ink-secondary' : 'text-warning-ink'}`}>{pendente ? `Envio pendente: ${pendentes[i].join(', ')}` : ok ? (resumo[i] || 'Preenchido') : 'Falta completar'}</span>
              </span>
              <Icon icon="ph:caret-down-bold" width={14} className={`shrink-0 text-ink-muted transition-transform ${aberta ? 'rotate-180' : ''}`} aria-hidden />
            </button>
            {aberta && (
              <div id={painel} className="flex flex-col gap-4 border-t border-border bg-surface-2/30 px-3.5 pb-4 pt-3.5">
                {!ok && (
                  <ul className="flex flex-col gap-1 rounded-lg bg-warning-bg px-3.5 py-2.5 pl-8 text-[12.5px] leading-snug text-warning-ink">
                    {problemas[i].map((x) => <li key={x} className="list-disc">{x}</li>)}
                  </ul>
                )}
                <DadosEtapa i={i} f={f} />
                <button type="button" onClick={() => onEditar(i)}
                  className="inline-flex items-center gap-1.5 self-start rounded-pill border-[1.5px] border-primary/40 px-3.5 py-1.5 text-[12.5px] font-semibold text-primary transition-colors hover:border-primary hover:bg-primary-50 dark:text-primary-300">
                  <Icon icon="ph:pencil-simple-bold" width={13} aria-hidden /> Editar {h.tag.toLowerCase()}
                </button>
              </div>
            )}
          </li>
        )
      })}
    </ol>
  )
}

/* Revisão — o que foi preenchido em cada etapa, só leitura. */
const fmtMes = (m?: string) => (m && /^\d{4}-\d{2}$/.test(m) ? `${m.slice(5)}/${m.slice(0, 4)}` : m || '—')

function DadosEtapa({ i, f }: { i: number; f: ProCadastro }) {
  const tipo = tipoProfissionalAtivo
  const p = f.perfil
  const s = (id: string) => { const x = p[id]; return Array.isArray(x) ? x.join(', ') : (x ?? '') }
  const campos = (lista: MngCampoCadastro[]) => <CamposRevisao campos={lista} perfil={p} />

  if (i === 0) return (
    <>
      <Arquivos itens={[{ rotulo: 'Foto de perfil', valor: s('foto-perfil') }]} />
      {campos(camposConta(tipo))}
    </>
  )
  if (i === 1) {
    const doc = s('id-documento-tipo')
    return (
      <>
        <Dado rotulo="Documento">{doc || '—'}</Dado>
        {doc && <Arquivos itens={documentoTemVerso(doc)
          ? [{ rotulo: `Frente do ${doc}`, valor: s('id-documento') }, { rotulo: `Verso do ${doc}`, valor: s('id-documento-verso') }]
          : [{ rotulo: 'PDF da CNH digital', valor: s('id-documento') }]} />}
      </>
    )
  }
  if (i === 2) return <Arquivos itens={[{ rotulo: 'Selfie', valor: s('id-selfie') }]} />
  if (i === 3) return (
    <>
      {tipo.exigeConselho && <SubBloco titulo={`Registro no ${tipo.conselho}`}>{campos(camposHabilitacao(tipo))}</SubBloco>}
      <SubBloco titulo="Graduação">{campos(camposGraduacao(tipo).filter((c) => c.id !== 'grad-diploma'))}</SubBloco>
    </>
  )
  if (i === 4) {
    const dip = s('grad-diploma-tipo')
    const itens = dip === 'Impresso'
      ? [{ rotulo: 'Frente do diploma', valor: s('grad-diploma') }, { rotulo: 'Verso do diploma', valor: s('grad-diploma-verso') }]
      : dip === 'Do exterior, revalidado'
        ? [{ rotulo: 'Diploma', valor: s('grad-diploma') }, { rotulo: 'Comprovante de revalidação', valor: s('grad-revalidacao') }]
        : [{ rotulo: rotuloDiploma(dip), valor: s('grad-diploma') }]
    return (
      <>
        <Dado rotulo="Tipo">{dip || '—'}</Dado>
        {dip && <Arquivos itens={itens} />}
      </>
    )
  }
  if (i === 5) return (
    <>
      {campos(camposExperiencia())}
      <SubBloco titulo="Pós-graduações e especializações">
        {f.formacoes.length === 0 ? <p className="text-[13px] text-ink-muted">Nenhuma informada.</p> : (
          <ul className="flex flex-col gap-2">
            {f.formacoes.map((x) => (
              <li key={x.id} className="rounded-lg border border-border bg-surface px-3 py-2.5 text-[13px]">
                <p className="font-semibold text-ink">{x.nivel}{x.curso ? ` em ${x.curso}` : ''}</p>
                <p className="text-ink-secondary">{[x.instituicao, `${fmtMes(x.inicio)} a ${x.emAndamento ? 'em andamento' : fmtMes(x.fim)}`].filter(Boolean).join(' · ')}</p>
                {!x.emAndamento && <p className={`mt-1 flex items-center gap-1.5 text-[12px] ${x.comprovante ? 'text-ink-secondary' : 'text-warning-ink'}`}><Icon icon={x.comprovante ? 'ph:file-text-bold' : 'ph:warning-circle-bold'} width={13} aria-hidden />{x.comprovante ? `Certificado: ${ehImagemArquivo(x.comprovante) ? 'imagem enviada' : x.comprovante}` : 'Certificado não enviado'}</p>}
              </li>
            ))}
          </ul>
        )}
      </SubBloco>
    </>
  )
  if (i === 6) return campos(camposAtuacao(tipo))
  if (i === 7) return (
    <>
      {campos(camposApresentacao(tipo))}
      <Dado rotulo="Instagram">{f.instagram || '—'}</Dado>
      <Dado rotulo="Libras">{rotuloLibras(f.libras)}</Dado>
      <Dado rotulo="Outros idiomas">{f.idiomas.length ? f.idiomas.map((x) => `${x.idioma}${x.nivel ? ` (${x.nivel})` : ''}`).join(', ') : 'Nenhum'}</Dado>
    </>
  )
  if (i === 8) {
    const g = f.disponibilidade.atendimento
    const ativos = PRO_DIAS_SEMANA.filter((d) => g[d]?.active && g[d].times.length)
    return ativos.length === 0 ? <p className="text-[13px] text-ink-muted">Nenhum horário marcado.</p> : (
      <dl className="flex flex-col gap-2">
        {ativos.map((d) => (
          <div key={d} className="flex gap-3 text-[13px]">
            <dt className="w-9 shrink-0 font-semibold text-ink">{d}</dt>
            <dd className="flex flex-wrap gap-1.5">{[...g[d].times].sort().map((t) => <span key={t} className="rounded-pill bg-surface px-2 py-0.5 font-mono text-[11.5px] text-ink-secondary ring-1 ring-border">{t}</span>)}</dd>
          </div>
        ))}
        <p className="text-[12px] text-ink-muted">{totalSlots(g)} horários por semana.</p>
      </dl>
    )
  }
  if (i === 9) {
    const vid = f.videoApresentacao
    return vid
      ? <p className="flex items-center gap-2 text-[13px] text-ink"><Icon icon="ph:video-bold" width={16} className="text-primary dark:text-primary-300" aria-hidden />{vid.nome}{vid.duracao ? <span className="text-ink-muted">· {Math.floor(vid.duracao / 60)}:{String(Math.round(vid.duracao % 60)).padStart(2, '0')}</span> : null}</p>
      : <p className="text-[13px] text-warning-ink">Envio pendente. O vídeo precisa ser enviado para o cadastro seguir para análise.</p>
  }
  // Empresa e dados bancários
  if (f.temCnpj === false) return <p className="text-[13px] text-ink-secondary">Você ainda não tem empresa. Informe depois da aprovação, pela sua conta.</p>
  if (f.temCnpj === null) return <p className="text-[13px] text-ink-muted">Não informado.</p>
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2">
        <Dado rotulo="CNPJ">{f.cnpj || '—'}</Dado>
        <Dado rotulo="Razão social">{f.razaoSocial || '—'}</Dado>
        <Dado rotulo="Banco">{f.banco || '—'}</Dado>
        <Dado rotulo="Agência e conta">{[f.agencia, f.conta].filter(Boolean).join(' · ') || '—'}</Dado>
        <Dado rotulo="Chave PIX">{f.pixChave || '—'}</Dado>
      </div>
      <Arquivos itens={[{ rotulo: 'Cartão CNPJ', valor: f.cartaoCnpj ?? '' }]} />
    </>
  )
}

function Dado({ rotulo, children }: { rotulo: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <p className="mb-0.5 text-[11px] uppercase tracking-wide text-ink-muted">{rotulo}</p>
      <div className="break-words text-[13px] text-ink">{children}</div>
    </div>
  )
}
function SubBloco({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return <div className="flex flex-col gap-3"><p className="text-[12.5px] font-semibold text-ink">{titulo}</p>{children}</div>
}
/** Campos do tipo em duas colunas; textos longos e anexos ocupam a linha toda. */
function CamposRevisao({ campos, perfil }: { campos: MngCampoCadastro[]; perfil: ProCadastro['perfil'] }) {
  const arquivos = campos.filter((c) => c.tipo === 'file')
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2">
        {campos.filter((c) => c.tipo !== 'file').map((c) => (
          <div key={c.id} className={c.tipo === 'textarea' || c.tipo === 'multiselect' || c.tipo === 'hierarquia' ? 'sm:col-span-2' : ''}>
            <p className="mb-1 text-[11px] uppercase tracking-wide text-ink-muted">{c.label}</p>
            <CampoTipoValor c={c} v={perfil[c.id]} />
          </div>
        ))}
      </div>
      {arquivos.length > 0 && <Arquivos itens={arquivos.map((c) => ({ rotulo: c.label, valor: (perfil[c.id] as string) ?? '' }))} />}
    </>
  )
}
/** Anexos: imagem com prévia; PDF e outros pelo nome. */
function Arquivos({ itens }: { itens: { rotulo: string; valor: string }[] }) {
  return (
    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
      {itens.map(({ rotulo, valor }) => (
        <figure key={rotulo} className="min-w-0">
          {ehImagemArquivo(valor)
            ? <img src={valor} alt={rotulo} className="aspect-[4/3] w-full rounded-lg border border-border bg-surface object-cover" />
            : <div className={`flex aspect-[4/3] w-full flex-col items-center justify-center gap-1.5 rounded-lg border px-2 text-center ${valor ? 'border-border bg-surface text-primary dark:text-primary-300' : 'border-dashed border-warning/50 bg-warning-bg/40 text-warning-ink'}`}>
                <Icon icon={valor ? 'ph:file-text-bold' : 'ph:warning-circle-bold'} width={22} aria-hidden />
                <span className={`line-clamp-2 break-all text-[11px] ${valor ? 'text-ink-secondary' : ''}`}>{valor || 'Não enviado'}</span>
              </div>}
          <figcaption className="mt-1 truncate text-[12px] text-ink-secondary">{rotulo}</figcaption>
        </figure>
      ))}
    </div>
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
