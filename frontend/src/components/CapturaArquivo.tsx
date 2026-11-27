import { useEffect, useRef, useState } from 'react'
import { Icon } from '@iconify/react'

/* Envio de um lado de documento (frente, verso ou arquivo único).
   No celular, "Tirar foto" abre a câmera traseira (atributo `capture`) e
   "Galeria ou arquivo" abre a galeria; no computador, só a escolha de
   arquivo. A imagem fica como data URL (protótipo, sem upload real) e é
   mostrada em prévia para a pessoa conferir antes de seguir. */

/** Dispositivo de toque (celular/tablet) — onde a câmera faz sentido. */
export function useToque() {
  const [toque, setToque] = useState(false)
  useEffect(() => {
    try { setToque(window.matchMedia('(pointer: coarse)').matches) } catch { /* sem matchMedia */ }
  }, [])
  return toque
}

const lerArquivo = (f: File) => new Promise<string>((res, rej) => {
  // PDF: guarda só o nome (não há prévia de imagem).
  if (!f.type.startsWith('image/')) { res(f.name); return }
  const r = new FileReader()
  r.onload = () => res(String(r.result))
  r.onerror = () => rej(r.error)
  r.readAsDataURL(f)
})

export function CapturaArquivo({ titulo, ajuda, valor, onChange, aceitaPdf = true, somentePdf = false }: {
  titulo: string
  ajuda?: string
  valor: string | undefined
  onChange: (v: string | undefined) => void
  aceitaPdf?: boolean
  /** Arquivo digital (ex.: CNH digital, diploma digital): só PDF, sem câmera. */
  somentePdf?: boolean
}) {
  const toque = useToque()
  const camera = useRef<HTMLInputElement>(null)
  const arquivo = useRef<HTMLInputElement>(null)
  const [erro, setErro] = useState<string | null>(null)
  const accept = somentePdf ? 'application/pdf' : aceitaPdf ? 'image/*,application/pdf' : 'image/*'

  const escolher = async (files: FileList | null) => {
    const f = files?.[0]
    if (!f) return
    if (f.size > 10 * 1024 * 1024) { setErro('O arquivo passa de 10 MB. Tente uma foto menor ou outro arquivo.'); return }
    setErro(null)
    onChange(await lerArquivo(f))
  }
  const imagem = valor?.startsWith('data:image')

  return (
    <div>
      <p className="mb-1.5 text-[13px] font-semibold text-ink">{titulo}</p>
      {ajuda && <p className="-mt-0.5 mb-2 text-[12px] leading-snug text-ink-secondary">{ajuda}</p>}

      <input ref={camera} type="file" accept="image/*" capture="environment" className="sr-only" tabIndex={-1} aria-hidden onChange={(e) => { void escolher(e.target.files); e.target.value = '' }} />
      <input ref={arquivo} type="file" accept={accept} className="sr-only" tabIndex={-1} aria-hidden onChange={(e) => { void escolher(e.target.files); e.target.value = '' }} />

      {valor ? (
        <div className="overflow-hidden rounded-lg border border-border bg-surface">
          {imagem
            ? <img src={valor} alt={`Prévia: ${titulo}`} className="max-h-64 w-full bg-surface-2 object-contain" />
            : <p className="flex items-center gap-2 px-3.5 py-3 text-[13px] text-ink"><Icon icon="ph:file-text-bold" width={18} className="text-primary dark:text-primary-300" aria-hidden /> {valor}</p>}
          <div className="flex items-center justify-between gap-2 border-t border-border px-3.5 py-2.5">
            <span className="flex items-center gap-1.5 text-[12.5px] font-medium text-success-ink"><Icon icon="ph:check-circle-bold" width={15} aria-hidden /> Enviado</span>
            <button type="button" onClick={() => (toque && !somentePdf ? camera : arquivo).current?.click()} className="inline-flex items-center gap-1 text-[12.5px] font-medium text-primary hover:underline dark:text-primary-300">
              <Icon icon="ph:arrow-counter-clockwise-bold" width={14} aria-hidden /> Refazer
            </button>
          </div>
        </div>
      ) : (
        <div className={`grid gap-2 ${toque && !somentePdf ? 'grid-cols-2' : 'grid-cols-1'}`}>
          {toque && !somentePdf && (
            <button type="button" onClick={() => camera.current?.click()} className="flex flex-col items-center gap-1.5 rounded-lg border-[1.5px] border-dashed border-primary/50 bg-primary-50/50 px-3 py-4 text-[13px] font-medium text-primary transition-colors hover:border-primary dark:text-primary-300">
              <Icon icon="ph:camera-bold" width={22} aria-hidden /> Tirar foto
            </button>
          )}
          <button type="button" onClick={() => arquivo.current?.click()} className="flex flex-col items-center gap-1.5 rounded-lg border-[1.5px] border-dashed border-border bg-surface px-3 py-4 text-[13px] font-medium text-ink-secondary transition-colors hover:border-primary hover:text-ink">
            <Icon icon={toque ? 'ph:images-bold' : 'ph:upload-simple-bold'} width={22} aria-hidden />
            {somentePdf ? 'Enviar PDF' : toque ? 'Galeria ou arquivo' : aceitaPdf ? 'Escolher imagem ou PDF' : 'Escolher imagem'}
          </button>
        </div>
      )}
      {erro && <p role="alert" className="mt-1.5 text-[12.5px] text-danger-ink">{erro}</p>}
    </div>
  )
}

/** Lista de orientações com ícone (documento, diploma, selfie). */
export function Orientacoes({ itens }: { itens: { icon: string; texto: string }[] }) {
  return (
    <ul className="grid gap-2 sm:grid-cols-2">
      {itens.map((o) => (
        <li key={o.texto} className="flex items-start gap-2.5 rounded-lg bg-surface-2/60 px-3 py-2.5 text-[12.5px] leading-snug text-ink">
          <Icon icon={o.icon} width={17} className="mt-px shrink-0 text-primary dark:text-primary-300" aria-hidden />
          {o.texto}
        </li>
      ))}
    </ul>
  )
}
