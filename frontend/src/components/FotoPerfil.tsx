import { useRef, useState } from 'react'
import { Icon } from '@iconify/react'
import { useToque } from './CapturaArquivo'

/* Foto de perfil do profissional — a que os beneficiários veem. No celular,
   pode tirar na hora (câmera frontal) ou escolher da galeria; no computador,
   escolher o arquivo. A imagem é recortada em quadrado (centro) e reduzida
   para 512 px antes de guardar (data URL, protótipo sem upload real). */

const recortar = (f: File) => new Promise<string>((res, rej) => {
  const url = URL.createObjectURL(f)
  const img = new Image()
  img.onload = () => {
    const lado = Math.min(img.width, img.height)
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 512
    canvas.getContext('2d')?.drawImage(img, (img.width - lado) / 2, (img.height - lado) / 2, lado, lado, 0, 0, 512, 512)
    URL.revokeObjectURL(url)
    res(canvas.toDataURL('image/jpeg', 0.88))
  }
  img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('imagem inválida')) }
  img.src = url
})

export function FotoPerfil({ valor, onChange }: { valor: string | undefined; onChange: (v: string | undefined) => void }) {
  const toque = useToque()
  const camera = useRef<HTMLInputElement>(null)
  const galeria = useRef<HTMLInputElement>(null)
  const [erro, setErro] = useState<string | null>(null)

  const escolher = async (files: FileList | null) => {
    const f = files?.[0]
    if (!f) return
    if (!f.type.startsWith('image/')) { setErro('Escolha uma imagem (JPG ou PNG).'); return }
    try { setErro(null); onChange(await recortar(f)) } catch { setErro('Não conseguimos abrir esta imagem. Tente outra.') }
  }
  const botao = 'inline-flex items-center gap-1.5 rounded-pill border-[1.5px] px-3.5 py-1.5 text-[13px] font-medium transition-colors'

  return (
    <div>
      <p className="mb-1.5 text-[13px] font-semibold text-ink">Foto de perfil</p>
      <div className="flex items-center gap-4 rounded-lg border border-border bg-surface p-4">
        <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-full bg-surface-2 text-ink-muted ring-4 ring-primary-50">
          {valor ? <img src={valor} alt="Sua foto de perfil" className="h-full w-full object-cover" /> : <Icon icon="ph:user-bold" width={40} aria-hidden />}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[12.5px] leading-snug text-ink-secondary">É a foto que os beneficiários veem. Rosto bem visível, de frente, com boa luz e fundo neutro.</p>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {toque && (
              <button type="button" onClick={() => camera.current?.click()} className={`${botao} border-primary/50 text-primary hover:bg-primary-50 dark:text-primary-300`}>
                <Icon icon="ph:camera-bold" width={15} aria-hidden /> Tirar foto
              </button>
            )}
            <button type="button" onClick={() => galeria.current?.click()} className={`${botao} border-border text-ink-secondary hover:border-primary hover:text-ink`}>
              <Icon icon={toque ? 'ph:images-bold' : 'ph:upload-simple-bold'} width={15} aria-hidden /> {valor ? 'Trocar foto' : toque ? 'Galeria' : 'Escolher foto'}
            </button>
            {valor && (
              <button type="button" onClick={() => onChange(undefined)} className="inline-flex items-center gap-1 px-1 text-[12.5px] font-medium text-ink-muted hover:text-danger-ink">
                <Icon icon="ph:trash-bold" width={14} aria-hidden /> Remover
              </button>
            )}
          </div>
        </div>
      </div>
      <input ref={camera} type="file" accept="image/*" capture="user" className="sr-only" tabIndex={-1} aria-hidden onChange={(e) => { void escolher(e.target.files); e.target.value = '' }} />
      <input ref={galeria} type="file" accept="image/*" className="sr-only" tabIndex={-1} aria-hidden onChange={(e) => { void escolher(e.target.files); e.target.value = '' }} />
      {erro && <p role="alert" className="mt-1.5 text-[12.5px] text-danger-ink">{erro}</p>}
    </div>
  )
}
