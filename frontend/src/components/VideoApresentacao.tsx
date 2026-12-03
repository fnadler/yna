import { useEffect, useRef, useState } from 'react'
import { Icon } from '@iconify/react'
import { Button } from './Button'
import { useToque } from './CapturaArquivo'

/* Vídeo de apresentação do profissional.
   - Sem vídeo: dois cards clicáveis, "Gravar agora" e "Enviar um vídeo".
     No celular, gravar abre a câmera do aparelho; no computador, grava aqui
     mesmo, pela webcam (prévia ao vivo → gravar → parar).
   - Com vídeo: prévia, nome, duração e "Trocar vídeo".
   A duração recomendada é de 60 a 90 segundos (aviso, sem bloquear); a
   gravação para sozinha em 2 minutos. */
export interface VideoValor { nome: string; duracao?: number }

const MAX_SEGUNDOS = 120
const fmtDuracao = (s?: number) => (s === undefined ? '' : `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`)

export function VideoApresentacao({ valor, onChange }: { valor?: VideoValor; onChange: (v: VideoValor | undefined) => void }) {
  const toque = useToque()
  const gravarArquivo = useRef<HTMLInputElement>(null)
  const enviar = useRef<HTMLInputElement>(null)
  const [url, setUrl] = useState<string | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const [webcam, setWebcam] = useState(false)
  useEffect(() => () => { if (url) URL.revokeObjectURL(url) }, [url])

  const usarArquivo = (f: File | Blob, nome: string, duracao?: number) => {
    setErro(null)
    const u = URL.createObjectURL(f)
    setUrl(u)
    if (duracao !== undefined) { onChange({ nome, duracao }); return }
    // Lê a duração do arquivo antes de guardar.
    const v = document.createElement('video')
    v.preload = 'metadata'
    v.onloadedmetadata = () => onChange({ nome, duracao: Number.isFinite(v.duration) ? v.duration : undefined })
    v.onerror = () => onChange({ nome })
    v.src = u
  }
  const escolher = (files: FileList | null) => {
    const f = files?.[0]
    if (!f) return
    if (!f.type.startsWith('video/')) { setErro('Escolha um arquivo de vídeo (MP4, MOV ou WEBM).'); return }
    if (f.size > 200 * 1024 * 1024) { setErro('O vídeo tem mais de 200 MB. Grave com uma resolução menor e tente de novo.'); return }
    usarArquivo(f, f.name)
  }
  const gravar = () => { setErro(null); if (toque) gravarArquivo.current?.click(); else setWebcam(true) }
  const inputs = (
    <>
      <input ref={gravarArquivo} type="file" accept="video/*" capture="user" className="sr-only" tabIndex={-1} aria-hidden onChange={(e) => { escolher(e.target.files); e.target.value = '' }} />
      <input ref={enviar} type="file" accept="video/*" className="sr-only" tabIndex={-1} aria-hidden onChange={(e) => { escolher(e.target.files); e.target.value = '' }} />
    </>
  )

  if (webcam) {
    return (
      <GravadorWebcam
        onCancelar={() => setWebcam(false)}
        onPronto={(blob, duracao) => { setWebcam(false); usarArquivo(blob, `apresentacao-gravada.${blob.type.includes('mp4') ? 'mp4' : 'webm'}`, duracao) }}
        onErro={(m) => { setWebcam(false); setErro(m) }}
      />
    )
  }

  if (valor) {
    const d = valor.duracao
    const fora = d !== undefined && (d < 60 || d > 90)
    return (
      <div className="rounded-xl border border-success/40 bg-surface p-3">
        {url
          ? <video src={url} controls playsInline className="aspect-video w-full rounded-lg bg-ink object-contain" />
          : <div className="flex aspect-video w-full items-center justify-center rounded-lg bg-surface-2 text-ink-muted"><Icon icon="ph:film-strip-bold" width={36} aria-hidden /></div>}
        <div className="mt-2.5 flex items-center gap-3">
          <Icon icon="ph:check-circle-fill" width={20} className="shrink-0 text-success" aria-hidden />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13.5px] font-semibold text-ink">{valor.nome}</p>
            <p className="text-[12px] text-ink-secondary">{d !== undefined ? `Duração: ${fmtDuracao(d)}` : 'Vídeo enviado'}</p>
          </div>
          <button type="button" onClick={() => { setUrl(null); onChange(undefined) }} className="inline-flex shrink-0 items-center gap-1 text-[13px] font-medium text-primary hover:underline dark:text-primary-300">
            <Icon icon="ph:arrow-counter-clockwise-bold" width={14} aria-hidden /> Trocar vídeo
          </button>
        </div>
        {fora && <p className="mt-2 rounded-lg bg-warning-bg px-3 py-2 text-[12.5px] text-warning-ink">O ideal é entre 1 minuto e 1 minuto e meio. Você pode seguir assim ou gravar de novo.</p>}
        {inputs}
      </div>
    )
  }

  return (
    <div>
      <div className="grid grid-cols-2 gap-3">
        <CardOpcao icon="ph:video-camera-bold" titulo="Gravar agora" desc={toque ? 'Pela câmera do celular' : 'Pela câmera do computador'} onClick={gravar} />
        <CardOpcao icon="ph:upload-simple-bold" titulo="Enviar um vídeo" desc="MP4, MOV ou WEBM, até 200 MB" onClick={() => enviar.current?.click()} />
      </div>
      {erro && <p role="alert" className="mt-2 text-[12.5px] font-medium text-danger-ink">{erro}</p>}
      {inputs}
    </div>
  )
}

/** Opção grande e clicável (diferente dos botões de navegação do fluxo). */
function CardOpcao({ icon, titulo, desc, onClick }: { icon: string; titulo: string; desc: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick}
      className="group flex flex-col items-center gap-2.5 rounded-xl border-[1.5px] border-border bg-surface px-3 py-5 text-center transition-colors hover:border-primary hover:bg-primary-50/50 focus-visible:border-primary">
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-primary-50 text-primary transition-colors group-hover:bg-primary group-hover:text-white dark:text-primary-300">
        <Icon icon={icon} width={24} aria-hidden />
      </span>
      <span>
        <span className="block font-heading text-[14.5px] font-semibold text-ink">{titulo}</span>
        <span className="mt-0.5 block text-[12px] leading-snug text-ink-secondary">{desc}</span>
      </span>
    </button>
  )
}

/** Gravação pela webcam, na própria tela: prévia ao vivo, gravar e parar. */
function GravadorWebcam({ onCancelar, onPronto, onErro }: { onCancelar: () => void; onPronto: (b: Blob, duracao: number) => void; onErro: (m: string) => void }) {
  const video = useRef<HTMLVideoElement>(null)
  const stream = useRef<MediaStream | null>(null)
  const gravador = useRef<MediaRecorder | null>(null)
  const partes = useRef<Blob[]>([])
  const inicio = useRef(0)
  const [pronto, setPronto] = useState(false)
  const [gravando, setGravando] = useState(false)
  const [segundos, setSegundos] = useState(0)

  useEffect(() => {
    let ativo = true
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      onErro('Este navegador não grava vídeo. Use a opção "Enviar um vídeo" ou grave pelo celular.')
      return
    }
    navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1280 }, height: { ideal: 720 } }, audio: true })
      .then((s) => {
        if (!ativo) { s.getTracks().forEach((t) => t.stop()); return }
        stream.current = s
        if (video.current) { video.current.srcObject = s; void video.current.play().catch(() => {}) }
        setPronto(true)
      })
      .catch((e) => onErro(e instanceof DOMException && e.name === 'NotAllowedError'
        ? 'Você não permitiu o uso da câmera e do microfone. Libere o acesso no navegador ou envie um vídeo.'
        : 'Não encontramos câmera ou microfone neste computador. Envie um vídeo ou grave pelo celular.'))
    return () => { ativo = false; stream.current?.getTracks().forEach((t) => t.stop()) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Cronômetro; para sozinho no limite.
  useEffect(() => {
    if (!gravando) return
    const t = window.setInterval(() => {
      const s = (Date.now() - inicio.current) / 1000
      setSegundos(s)
      if (s >= MAX_SEGUNDOS) parar()
    }, 250)
    return () => window.clearInterval(t)
  }, [gravando]) // eslint-disable-line react-hooks/exhaustive-deps

  const comecar = () => {
    if (!stream.current) return
    const tipo = ['video/webm;codecs=vp9,opus', 'video/webm', 'video/mp4'].find((m) => MediaRecorder.isTypeSupported(m))
    const r = new MediaRecorder(stream.current, tipo ? { mimeType: tipo } : undefined)
    partes.current = []
    r.ondataavailable = (e) => { if (e.data.size) partes.current.push(e.data) }
    r.onstop = () => {
      const blob = new Blob(partes.current, { type: r.mimeType || 'video/webm' })
      stream.current?.getTracks().forEach((t) => t.stop())
      onPronto(blob, (Date.now() - inicio.current) / 1000)
    }
    gravador.current = r
    inicio.current = Date.now()
    setSegundos(0)
    r.start(500)
    setGravando(true)
  }
  const parar = () => { if (gravador.current?.state === 'recording') gravador.current.stop(); setGravando(false) }

  return (
    <div className="rounded-xl border border-border bg-surface p-3">
      <div className="relative overflow-hidden rounded-lg bg-ink">
        {/* Espelhado na prévia, como um espelho; o arquivo gravado não é espelhado. */}
        <video ref={video} muted playsInline className="aspect-video w-full -scale-x-100 object-cover" />
        {!pronto && <span className="absolute inset-0 flex items-center justify-center text-[13px] text-white/80">Abrindo a câmera…</span>}
        {gravando && (
          <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-pill bg-black/55 px-2.5 py-1 font-mono text-[12.5px] text-white">
            <span className="h-2 w-2 animate-pulse rounded-full bg-danger" /> {fmtDuracao(segundos)}
          </span>
        )}
        {gravando && segundos >= 60 && segundos <= 90 && (
          <span className="absolute right-3 top-3 rounded-pill bg-success/85 px-2.5 py-1 text-[11.5px] font-medium text-white">Boa duração</span>
        )}
      </div>
      <div className="mt-3 flex items-center justify-between gap-3">
        <button type="button" onClick={() => { parar(); onCancelar() }} className="text-[13px] font-medium text-ink-secondary hover:text-ink">Cancelar</button>
        {gravando
          ? <Button variant="danger" iconLeft="ph:stop-fill" onClick={parar}>Parar gravação</Button>
          : <Button iconLeft="ph:record-fill" disabled={!pronto} onClick={comecar}>Começar a gravar</Button>}
      </div>
      <p className="mt-2 text-[12px] text-ink-muted">Fale olhando para a câmera. A gravação para sozinha em 2 minutos.</p>
    </div>
  )
}
