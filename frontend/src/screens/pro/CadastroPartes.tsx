import { useEffect, useMemo, useRef, useState } from 'react'
import { Icon } from '@iconify/react'
import { Button } from '../../components/Button'
import { Modal } from '../../components/Modal'
import { CamposTipoEditor, CampoTipoInput, perfilValido } from '../../components/CamposTipo'
import { GradeDisponibilidade, totalSlots } from '../../components/GradeDisponibilidade'
import { VideoApresentacao } from '../../components/VideoApresentacao'
import { usePro } from '../../contexts/ProContext'
import { HOJE, fmtData } from '../../data/ajustesCadastro'
import { PRO_IDIOMAS, PRO_LIBRAS, librasRespondida, PRO_NIVEIS_IDIOMA, PRO_DIAS_SEMANA } from '../../data/proMock'
import { camposApresentacao, tipoProfissionalAtivo } from '../../data/tiposProfissional'
import { BANCOS, rotuloBanco } from '../../data/bancos'
import type { ProCadastro, ProDiaDisponibilidade, ProIdioma } from '../../types'

/* Partes do cadastro do profissional usadas no cadastro único e no envio da
   empresa depois da aprovação: perfil público, disponibilidade, vídeo de
   apresentação, empresa e dados bancários, e a chamada do parceiro contábil. */

const inputCls = 'w-full rounded border-[1.5px] border-border bg-surface px-3.5 py-2.5 text-sm text-ink outline-none focus:border-primary'
type Atualizar = (patch: Partial<ProCadastro>) => void

/* ── Perfil público (apresentação, Instagram, Libras e idiomas) ── */
export const perfilPublicoOk = (c: ProCadastro) => perfilValido(camposApresentacao(tipoProfissionalAtivo), c.perfil) && librasRespondida(c.libras)
  // Idioma adicionado precisa estar completo.
  && c.idiomas.every((i) => i.idioma && i.nivel)
export function PerfilPublico({ cadastro: c, atualizar }: { cadastro: ProCadastro; atualizar: Atualizar }) {
  const setPerfil = (id: string, v: string | string[]) => atualizar({ perfil: { ...c.perfil, [id]: v } })
  const setIdiomas = (idiomas: ProIdioma[]) => atualizar({ idiomas })
  return (
    <div className="flex flex-col gap-5">
      <CamposTipoEditor campos={camposApresentacao(tipoProfissionalAtivo)} perfil={c.perfil} onChange={setPerfil} />
      <Campo label="Instagram (opcional)"><input className={inputCls} value={c.instagram} onChange={(e) => atualizar({ instagram: e.target.value })} placeholder="@seuperfil" /></Campo>
      {/* Libras — pergunta própria (obrigatória), antes dos outros idiomas. */}
      <fieldset>
        <legend className="mb-1.5 text-[13px] font-semibold text-ink">Você é fluente em Libras?</legend>
        <div className="flex flex-col gap-2">
          {PRO_LIBRAS.map((o) => {
            const on = c.libras === o.v
            return (
              <button key={o.v} type="button" role="radio" aria-checked={on} onClick={() => atualizar({ libras: o.v })}
                className={`flex items-center gap-3 rounded-lg border-[1.5px] px-3.5 py-2.5 text-left text-[13.5px] transition-colors ${on ? 'border-primary bg-primary-50 text-ink' : 'border-border bg-surface text-ink-secondary hover:border-border-strong hover:text-ink'}`}>
                <span className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-[1.5px] ${on ? 'border-primary' : 'border-border-strong'}`}>{on && <span className="h-2 w-2 rounded-full bg-primary" />}</span>
                {o.l}
              </button>
            )
          })}
        </div>
      </fieldset>
      {/* Idiomas — mesmo padrão das especializações: vazio → "Adicionar" abre um item para preencher. */}
      <div>
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-[13px] font-semibold text-ink">Outros idiomas em que você atende (opcional)</h3>
          <button type="button" onClick={() => setIdiomas([...c.idiomas, { id: Math.random().toString(36).slice(2, 9), idioma: '', nivel: '' }])} className="inline-flex items-center gap-1 text-[12.5px] font-medium text-primary hover:underline dark:text-primary-300"><Icon icon="ph:plus-bold" width={13} aria-hidden /> Adicionar</button>
        </div>
        {c.idiomas.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border px-4 py-4 text-center text-[12.5px] text-ink-muted">Nenhum idioma adicionado.</p>
        ) : (
          <div className="flex flex-col gap-3">
            {c.idiomas.map((it) => {
              const up = (patch: Partial<ProIdioma>) => setIdiomas(c.idiomas.map((x) => (x.id === it.id ? { ...x, ...patch } : x)))
              // Um idioma por item: os já escolhidos em outros itens saem da lista.
              const usados = c.idiomas.filter((x) => x.id !== it.id).map((x) => x.idioma)
              return (
                <div key={it.id} className="rounded-lg border border-border bg-surface-2/40 p-3">
                  <div className="mb-2 flex justify-end">
                    <button type="button" onClick={() => setIdiomas(c.idiomas.filter((x) => x.id !== it.id))} className="text-ink-muted hover:text-danger-ink" aria-label="Remover idioma"><Icon icon="ph:trash-bold" width={15} aria-hidden /></button>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Campo label="Idioma"><Seletor rotulo="Idioma" value={it.idioma} placeholder="Escolha o idioma" onChange={(idioma) => up({ idioma })} opcoes={PRO_IDIOMAS.filter((o) => !usados.includes(o))} /></Campo>
                    <Campo label="Nível"><Seletor rotulo="Nível" value={it.nivel} placeholder="Escolha o nível" onChange={(nivel) => up({ nivel })} opcoes={PRO_NIVEIS_IDIOMA} /></Campo>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}

/* ── Disponibilidade (só atendimento; precisa do mínimo semanal do tipo) ── */
type Grade = Record<string, ProDiaDisponibilidade>
export const disponibilidadeOk = (g: Grade) =>
  totalSlots(g) >= Math.max(1, tipoProfissionalAtivo.horasMinSemana) && PRO_DIAS_SEMANA.every((x) => !g[x]?.active || g[x].times.length > 0)
export function Disponibilidade({ value, onChange }: { value: Grade; onChange: (g: Grade) => void }) {
  const min = tipoProfissionalAtivo.horasMinSemana
  const total = totalSlots(value)
  const diaVazio = PRO_DIAS_SEMANA.find((x) => value[x]?.active && !value[x].times.length)
  // O erro de mínimo só aparece depois que ele começou a marcar horários.
  const erroMinimo = total > 0 && total < min
  return (
    <div>
      <GradeDisponibilidade dias={tipoProfissionalAtivo.diasAtendimento} minimoHoras={min} maximoDia={tipoProfissionalAtivo.horasMaxDia} value={value} onChange={onChange} />
      {erroMinimo && (
        <Alerta>A disponibilidade mínima para {tipoProfissionalAtivo.nome.toLowerCase()}s é de {min} horas por semana. Marque mais {min - total} {min - total === 1 ? 'horário' : 'horários'} para continuar.</Alerta>
      )}
      {!erroMinimo && diaVazio && <Alerta>{diaVazio} está marcado, mas sem horários. Escolha os horários ou desmarque o dia.</Alerta>}
    </div>
  )
}
function Alerta({ children }: { children: React.ReactNode }) {
  return (
    <p role="alert" className="mt-3 flex items-start gap-2 rounded-lg border border-danger/25 bg-danger-bg px-3.5 py-2.5 text-[13px] text-danger-ink">
      <Icon icon="ph:warning-circle-bold" width={17} className="mt-px shrink-0" aria-hidden />
      <span>{children}</span>
    </p>
  )
}

/* ── Vídeo de apresentação ── */
const ORIENTACOES_VIDEO = [
  { icon: 'ph:frame-corners-bold', t: 'Enquadramento', d: 'Rosto centralizado, do peito para cima, com espaço acima da cabeça.' },
  { icon: 'ph:sun-bold', t: 'Iluminação', d: 'Luz natural de frente; evite janelas atrás de você.' },
  { icon: 'ph:device-mobile-bold', t: 'Orientação', d: 'Celular na horizontal (deitado), em boa resolução.' },
  { icon: 'ph:armchair-bold', t: 'Cenário', d: 'Fundo neutro e organizado, sem barulho.' },
  { icon: 'ph:timer-bold', t: 'Duração', d: 'Entre 1 minuto e 1 minuto e meio.' },
]
const ROTEIRO_VIDEO = ['Seu nome e formação', 'Suas áreas de saber e abordagem', 'Como são as suas sessões (qual metodologia você usa?)', 'Uma mensagem de acolhimento para quem procura ajuda']

export function GravarVideo({ cadastro, atualizar }: { cadastro: ProCadastro; atualizar: Atualizar }) {
  const [modelo, setModelo] = useState(false)
  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-3">
        <p className="text-[13px] font-semibold text-ink">Antes de gravar</p>
        <Button size="sm" variant="secondary" iconLeft="ph:play-circle-bold" className="shrink-0" onClick={() => setModelo(true)}>Ver modelo</Button>
      </div>
      <ul className="flex flex-col divide-y divide-border rounded-lg border border-border">
        {ORIENTACOES_VIDEO.map((o) => (
          <li key={o.t} className="flex items-start gap-3 px-3.5 py-2.5">
            <Icon icon={o.icon} width={18} className="mt-0.5 shrink-0 text-primary dark:text-primary-300" aria-hidden />
            <p className="text-[13px] leading-snug text-ink"><span className="font-semibold">{o.t}:</span> <span className="text-ink-secondary">{o.d}</span></p>
          </li>
        ))}
      </ul>

      <p className="mb-2 mt-5 text-[13px] font-semibold text-ink">O que dizer</p>
      <ol className="flex flex-col gap-1.5">
        {ROTEIRO_VIDEO.map((r, i) => (
          <li key={i} className="flex items-center gap-2.5 text-[13px] text-ink">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary-50 font-mono text-[10px] font-bold text-primary dark:text-primary-300">{i + 1}</span>{r}
          </li>
        ))}
      </ol>

      <div className="mt-5">
        <VideoApresentacao valor={cadastro.videoApresentacao} onChange={(v) => atualizar({ videoApresentacao: v })} />
      </div>
      <VideoModelo open={modelo} onClose={() => setModelo(false)} />
    </div>
  )
}

/** Vídeo de exemplo (no protótipo, uma prévia ilustrativa com o roteiro marcado no tempo). */
function VideoModelo({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [tocando, setTocando] = useState(false)
  const marcas = [['0:00', 'Nome e formação'], ['0:15', 'Áreas de saber e abordagem'], ['0:40', 'Como são as sessões e a metodologia'], ['1:05', 'Mensagem de acolhimento']]
  return (
    <Modal open={open} title="Vídeo de exemplo" onClose={() => { setTocando(false); onClose() }} size="lg">
      <div className="flex flex-col gap-4">
        <button type="button" onClick={() => setTocando((v) => !v)} className="group relative aspect-video w-full overflow-hidden rounded-lg bg-ink" aria-label={tocando ? 'Pausar' : 'Reproduzir'}>
          <img src="/images/profissionais/p-1.jpg" alt="" className="h-full w-full object-cover opacity-80" />
          <span className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
          <span className="absolute left-1/2 top-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-primary shadow-lg transition-transform group-hover:scale-105">
            <Icon icon={tocando ? 'ph:pause-fill' : 'ph:play-fill'} width={28} aria-hidden />
          </span>
          <span className="absolute bottom-3 left-4 right-4 flex items-center gap-3 text-white">
            <span className="text-[13px] font-semibold">Mariana Lopes · Psicóloga</span>
            <span className="ml-auto font-mono text-[12px]">1:24</span>
          </span>
          {tocando && <span className="absolute bottom-0 left-0 h-1 w-1/3 bg-primary" />}
        </button>
        <p className="text-[12px] text-ink-muted">Prévia ilustrativa. O vídeo de exemplo da YNA entra aqui.</p>
        <div>
          <p className="mb-2 text-[13px] font-semibold text-ink">O roteiro, no tempo</p>
          <ul className="flex flex-col divide-y divide-border rounded-lg border border-border">
            {marcas.map(([t, l]) => (
              <li key={t} className="flex items-center gap-3 px-3.5 py-2 text-[13px]"><span className="w-10 shrink-0 font-mono text-ink-muted">{t}</span><span className="text-ink">{l}</span></li>
            ))}
          </ul>
        </div>
        <Button fullWidth onClick={onClose}>Entendi</Button>
      </div>
    </Modal>
  )
}

/* ── Empresa e dados bancários ──
   A YNA contrata como PJ. Quem ainda não tem empresa pode enviar o cadastro
   e ser aprovado; só começa a atender quando enviar a empresa e a YNA
   conferir. Nos dois casos, o parceiro contábil é oferecido. */
export const empresaCompleta = (c: ProCadastro) => c.temCnpj === true
  && Boolean(c.cnpj.trim() && c.razaoSocial.trim() && c.cartaoCnpj && c.banco.trim() && c.agencia.trim() && c.conta.trim() && c.pixChave.trim())
/** No cadastro, "ainda não tenho" também vale: a empresa vem depois. */
export const empresaOkNoCadastro = (c: ProCadastro) => c.temCnpj === false || empresaCompleta(c)

export function DadosEmpresa({ cadastro: c, atualizar, comEscolha = true }: { cadastro: ProCadastro; atualizar: Atualizar; comEscolha?: boolean }) {
  return (
    <div className="flex flex-col gap-6">
      {comEscolha && (
        <fieldset>
          <legend className="mb-1.5 text-[13px] font-semibold text-ink">Você já tem empresa (CNPJ)?</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {([[true, 'Sim, já tenho CNPJ', 'ph:buildings-bold'], [false, 'Ainda não tenho', 'ph:hourglass-medium-bold']] as const).map(([v, l, icon]) => (
              <button key={l} type="button" aria-pressed={c.temCnpj === v} onClick={() => atualizar({ temCnpj: v })}
                className={`flex items-center gap-2.5 rounded-lg border-[1.5px] px-4 py-3 text-left font-heading text-sm font-medium transition-colors ${c.temCnpj === v ? 'border-primary bg-primary-50 text-primary dark:text-primary-300' : 'border-border bg-surface text-ink-secondary hover:border-border-strong hover:text-ink'}`}>
                <Icon icon={icon} width={18} aria-hidden /> {l}
              </button>
            ))}
          </div>
        </fieldset>
      )}

      {c.temCnpj === false && (
        <>
          <p className="flex items-start gap-2 rounded-lg bg-surface-2/60 px-3.5 py-2.5 text-[13px] leading-snug text-ink-secondary">
            <Icon icon="ph:check-circle-bold" width={16} className="mt-px shrink-0 text-success-ink" aria-hidden />
            <span><strong className="font-semibold text-ink">Você pode enviar o cadastro assim.</strong> A YNA analisa tudo agora. Se você for aprovado na análise e na entrevista, só fica faltando a empresa para começar a atender.</span>
          </p>
          <ParceiroContabil semEmpresa />
        </>
      )}

      {c.temCnpj === true && (
        <>
          <section className="flex flex-col gap-4">
            <h2 className="border-b border-border pb-2 font-heading text-[15px] font-semibold text-ink">Empresa</h2>
            <Campo label="CNPJ"><input className={inputCls} value={c.cnpj} onChange={(e) => atualizar({ cnpj: e.target.value })} inputMode="numeric" placeholder="00.000.000/0000-00" /></Campo>
            <Campo label="Razão social"><input className={inputCls} value={c.razaoSocial} onChange={(e) => atualizar({ razaoSocial: e.target.value })} placeholder="Como consta no cartão CNPJ" /></Campo>
            <CampoTipoInput c={{ id: 'cartao-cnpj', label: 'Cartão CNPJ', tipo: 'file', obrigatorio: true, visibilidade: 'interno', ajuda: 'Comprovante de inscrição e situação cadastral, emitido no site da Receita Federal.' }} valor={c.cartaoCnpj} onChange={(v) => atualizar({ cartaoCnpj: (v as string) || undefined })} />
            <Nota icon="ph:info-bold">A empresa precisa estar ativa e ter você como sócio ou titular. MEI não é aceito para profissões regulamentadas.</Nota>
          </section>
          <section className="flex flex-col gap-4">
            <div className="border-b border-border pb-2">
              <h2 className="font-heading text-[15px] font-semibold text-ink">Conta para os pagamentos</h2>
              <p className="mt-0.5 text-[12.5px] text-ink-secondary">A conta precisa estar no nome da empresa. É para ela que a YNA faz os pagamentos.</p>
            </div>
            <SeletorBanco valor={c.banco} onChange={(banco) => atualizar({ banco })} />
            <div className="grid gap-4 sm:grid-cols-2">
              <Campo label="Agência (sem dígito)"><input className={inputCls} inputMode="numeric" value={c.agencia} onChange={(e) => atualizar({ agencia: e.target.value })} placeholder="0001" /></Campo>
              <Campo label="Conta com dígito"><input className={inputCls} inputMode="numeric" value={c.conta} onChange={(e) => atualizar({ conta: e.target.value })} placeholder="12345-6" /></Campo>
            </div>
            <Campo label="Chave PIX da empresa"><input className={inputCls} value={c.pixChave} onChange={(e) => atualizar({ pixChave: e.target.value })} placeholder="CNPJ, e-mail, telefone ou chave aleatória" /></Campo>
          </section>
          <ParceiroContabil />
        </>
      )}
    </div>
  )
}

/* ── Parceiro contábil (Dr. Finanças) ──
   Abre a página do parceiro em outra aba: o cadastro continua aqui, do jeito
   que ficou. Argumentos tirados da página do parceiro para a rede YNA.
   Antes de sair, o profissional dá ciência de que abrir empresa não garante a
   contratação; a data fica no cadastro (cienciaParceiroEm). */
export const URL_PARCEIRO_CONTABIL = 'https://drfinancas.com/parceiros-yna/'
export function ParceiroContabil({ semEmpresa = false }: { semEmpresa?: boolean }) {
  const [saida, setSaida] = useState(false)
  const pontos = semEmpresa
    ? [
        { icon: 'ph:calculator-bold', texto: 'Mostra se abrir uma empresa compensa para você. No CPF, o imposto sobre os atendimentos pode chegar a 27,5%.' },
        { icon: 'ph:buildings-bold', texto: 'Ajuda a abrir a empresa e cuida da contabilidade, com notas fiscais e guias pela plataforma.' },
        { icon: 'ph:timer-bold', texto: 'O pedido leva menos de 2 minutos. Um especialista entra em contato com a sua análise.' },
      ]
    : [
        { icon: 'ph:calculator-bold', texto: 'Mostra se você está pagando o imposto certo, como o Fator R no Simples Nacional.' },
        { icon: 'ph:arrows-left-right-bold', texto: 'Se fizer sentido trocar de contabilidade, ele conversa direto com a sua contabilidade atual.' },
      ]
  return (
    <div className={`rounded-lg border p-4 ${semEmpresa ? 'border-primary/25 bg-primary-50/60' : 'border-border bg-surface'}`}>
      <div className="flex items-center gap-2">
        <span className="rounded-pill bg-surface px-2 py-0.5 text-[10.5px] font-semibold uppercase tracking-wide text-primary ring-1 ring-primary/20 dark:text-primary-300">Parceiro YNA</span>
        <span className="font-heading text-[13px] font-semibold text-ink">Dr. Finanças</span>
      </div>
      <p className="mt-2.5 font-heading text-[15px] font-semibold leading-snug text-ink">
        {semEmpresa ? 'Ainda não tem empresa? Comece por um diagnóstico gratuito.' : 'Diagnóstico tributário gratuito para a rede YNA'}
      </p>
      <p className="mt-1 text-[13px] leading-relaxed text-ink-secondary">
        A YNA fechou uma parceria com o Dr. Finanças, contabilidade digital feita para a saúde. O diagnóstico é gratuito e sem compromisso de contratar.
      </p>
      <ul className="mt-3 flex flex-col gap-2">
        {pontos.map((p) => (
          <li key={p.texto} className="flex items-start gap-2.5 text-[13px] leading-snug text-ink">
            <Icon icon={p.icon} width={16} className="mt-px shrink-0 text-primary dark:text-primary-300" aria-hidden />{p.texto}
          </li>
        ))}
      </ul>
      {semEmpresa && (
        <p className="mt-3 flex items-start gap-2 rounded-lg border border-warning/30 bg-warning-bg px-3 py-2.5 text-[12.5px] leading-snug text-ink">
          <Icon icon="ph:warning-circle-bold" width={16} className="mt-px shrink-0 text-warning-ink" aria-hidden />
          <span><strong className="font-semibold">Abrir empresa não garante a sua contratação pela YNA.</strong> Ela depende da aprovação do cadastro, da entrevista e da demanda por profissionais.</span>
        </p>
      )}
      <button type="button" onClick={() => setSaida(true)}
        className="mt-4 inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-pill border-[1.5px] border-primary-200 bg-surface px-4 font-heading text-[13px] font-semibold text-primary transition-colors hover:border-primary hover:bg-primary-50 dark:border-border-strong dark:text-primary-300 sm:w-auto">
        Quero meu diagnóstico gratuito <Icon icon="ph:arrow-right-bold" width={14} aria-hidden />
      </button>
      <p className="mt-2 text-[12px] leading-snug text-ink-muted">Abre em uma nova aba. Seu cadastro continua aqui, do jeito que você deixou. A YNA não tem acesso aos dados que você enviar ao parceiro.</p>
      {saida && <SaidaParceiro onClose={() => setSaida(false)} />}
    </div>
  )
}

/** Confirmação antes de ir para a página do parceiro, com a ciência das condições. */
function SaidaParceiro({ onClose }: { onClose: () => void }) {
  const { cadastro, updateCadastro, etapa } = usePro()
  const [ciente, setCiente] = useState(!!cadastro.cienciaParceiroEm)
  // Quem já passou pela análise e pela entrevista vê o texto da situação dele.
  const aprovado = etapa === 'empresa-pendente'
  const seguir = () => {
    if (!cadastro.cienciaParceiroEm) updateCadastro({ cienciaParceiroEm: HOJE })
    window.open(URL_PARCEIRO_CONTABIL, '_blank', 'noopener,noreferrer')
    onClose()
  }
  const condicoes = aprovado
    ? ['O seu cadastro foi aprovado, mas você só fica habilitado depois que a YNA conferir a empresa e a conta.', 'Os atendimentos dependem da demanda dos beneficiários. A YNA não garante uma quantidade mínima.']
    : ['O envio do cadastro não garante que você vai atender pela YNA.', 'O seu cadastro ainda passa pela análise da equipe e por uma entrevista.', 'A contratação também depende de haver demanda por novos profissionais.']
  return (
    <Modal open title="Você vai para a página do Dr. Finanças" onClose={onClose}>
      <div className="flex flex-col gap-4 text-left">
        <p className="text-[13.5px] leading-relaxed text-ink-secondary">A página do parceiro abre em uma nova aba. Os serviços são contratados direto com o Dr. Finanças, sem participação da YNA. Antes de seguir, leia com atenção:</p>
        <ul className="flex flex-col gap-2 rounded-lg border border-warning/30 bg-warning-bg px-3.5 py-3">
          {[...condicoes, 'Abrir uma empresa é uma decisão sua, e os custos são de sua responsabilidade.'].map((t) => (
            <li key={t} className="flex items-start gap-2 text-[13px] leading-snug text-ink"><Icon icon="ph:warning-circle-bold" width={15} className="mt-px shrink-0 text-warning-ink" aria-hidden />{t}</li>
          ))}
        </ul>
        <label className="flex cursor-pointer items-start gap-3 text-[13.5px] leading-snug text-ink">
          <input type="checkbox" checked={ciente} onChange={(e) => setCiente(e.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-primary" />
          <span>Li e entendi que abrir uma empresa não obriga a YNA a me contratar nem gera responsabilidade da YNA pelos custos.
            {cadastro.cienciaParceiroEm && <span className="block text-[12px] text-ink-muted">Ciência registrada em {fmtData(cadastro.cienciaParceiroEm)}.</span>}
          </span>
        </label>
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="ghost" onClick={onClose}>Voltar</Button>
          <Button iconRight="ph:arrow-square-out-bold" disabled={!ciente} onClick={seguir}>Ir para o Dr. Finanças</Button>
        </div>
      </div>
    </Modal>
  )
}

/** Banco com busca por código ou nome, na lista de bancos com código de compensação. */
function SeletorBanco({ valor, onChange }: { valor: string; onChange: (v: string) => void }) {
  const [busca, setBusca] = useState('')
  const [aberto, setAberto] = useState(false)
  const caixa = useRef<HTMLDivElement>(null)
  const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  const lista = useMemo(() => BANCOS.filter((b) => !busca.trim() || b.codigo.includes(busca.trim()) || norm(b.nome).includes(norm(busca.trim()))), [busca])
  useEffect(() => {
    if (!aberto) return
    const fora = (e: MouseEvent) => { if (!caixa.current?.contains(e.target as Node)) setAberto(false) }
    document.addEventListener('mousedown', fora)
    return () => document.removeEventListener('mousedown', fora)
  }, [aberto])
  const escolher = (v: string) => { onChange(v); setBusca(''); setAberto(false) }

  return (
    <div ref={caixa} className="relative">
      <label htmlFor="banco" className="mb-1.5 block text-[13px] font-semibold text-ink">Banco</label>
      <div className="relative">
        <Icon icon="ph:bank-bold" width={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted" aria-hidden />
        <input id="banco" role="combobox" aria-expanded={aberto} aria-controls="lista-bancos" autoComplete="off"
          className={`${inputCls} pl-10 pr-10`} placeholder="Busque pelo código ou pelo nome"
          value={aberto ? busca : valor} onFocus={() => setAberto(true)}
          onChange={(e) => { setBusca(e.target.value); setAberto(true) }}
          onKeyDown={(e) => { if (e.key === 'Enter' && lista[0]) { e.preventDefault(); escolher(rotuloBanco(lista[0])) } if (e.key === 'Escape') setAberto(false) }} />
        <Icon icon="ph:caret-down-bold" width={14} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-ink-muted" aria-hidden />
      </div>
      {aberto && (
        <ul id="lista-bancos" role="listbox" className="absolute z-20 mt-1 max-h-64 w-full overflow-auto rounded-lg border border-border bg-surface py-1 shadow-lg">
          {lista.length ? lista.map((b) => {
            const r = rotuloBanco(b)
            return (
              <li key={b.codigo} role="option" aria-selected={valor === r}>
                <button type="button" onClick={() => escolher(r)} className={`flex w-full items-center gap-3 px-3.5 py-2 text-left text-[13.5px] hover:bg-surface-hover ${valor === r ? 'bg-primary-50' : ''}`}>
                  <span className="w-9 shrink-0 font-mono text-[12.5px] text-ink-muted">{b.codigo}</span>
                  <span className="text-ink">{b.nome}</span>
                </button>
              </li>
            )
          }) : <li className="px-3.5 py-3 text-[13px] text-ink-muted">Nenhum banco encontrado. Confira o código no aplicativo do seu banco.</li>}
        </ul>
      )}
    </div>
  )
}

/** Lista nativa com a seta afastada da borda. */
function Seletor({ value, onChange, opcoes, rotulo, placeholder }: { value: string; onChange: (v: string) => void; opcoes: string[]; rotulo: string; placeholder?: string }) {
  return (
    <div className="relative min-w-0 flex-1">
      <select aria-label={rotulo} className={`${inputCls} appearance-none pr-10 ${value ? '' : 'text-ink-muted'}`} value={value} onChange={(e) => onChange(e.target.value)}>
        {placeholder && <option value="" disabled>{placeholder}</option>}
        {opcoes.map((o) => <option key={o} className="text-ink">{o}</option>)}
      </select>
      <Icon icon="ph:caret-down-bold" width={14} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-ink-muted" aria-hidden />
    </div>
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
