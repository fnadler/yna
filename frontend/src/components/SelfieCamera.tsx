import { useEffect, useRef, useState } from 'react'
import { Icon } from '@iconify/react'
import { Button } from './Button'
import { Orientacoes } from './CapturaArquivo'

/* Selfie ao vivo para a verificação de identidade. Sem envio de arquivo:
   a foto é tirada na hora, pela câmera frontal (getUserMedia), com moldura
   para o rosto. Fluxo: orientações → câmera → conferir (refazer, ou seguir
   pelo "Continuar" do cadastro, que é a confirmação).
   A câmera só funciona em contexto seguro (https ou localhost).
   Roadmap: prova de vida e comparação facial automáticas (PRO-RM-01). */

type Fase = 'orientacoes' | 'camera' | 'pronta' | 'erro'

export const ORIENTACOES_SELFIE = [
  { icon: 'ph:sun-bold', texto: 'Fique em um lugar bem iluminado, com a luz de frente para o rosto.' },
  { icon: 'ph:user-focus-bold', texto: 'Rosto inteiro dentro da moldura, olhando para a câmera.' },
  { icon: 'ph:sunglasses-bold', texto: 'Sem óculos escuros, boné, chapéu, máscara ou fone.' },
  { icon: 'ph:users-three-bold', texto: 'Só você na foto, sem outras pessoas em volta.' },
  { icon: 'ph:smiley-blank-bold', texto: 'Expressão neutra, sem filtros ou efeitos.' },
  { icon: 'ph:device-mobile-camera-bold', texto: 'Segure a câmera firme, na altura dos olhos.' },
]

export function SelfieCamera({ valor, onChange }: { valor: string | undefined; onChange: (v: string | undefined) => void }) {
  const [fase, setFase] = useState<Fase>(valor ? 'pronta' : 'orientacoes')
  const [foto, setFoto] = useState<string | undefined>(valor)
  const [erro, setErro] = useState('')
  const video = useRef<HTMLVideoElement>(null)
  const stream = useRef<MediaStream | null>(null)

  const parar = () => { stream.current?.getTracks().forEach((t) => t.stop()); stream.current = null }
  useEffect(() => parar, [])

  const abrirCamera = async () => {
    setErro('')
    if (!navigator.mediaDevices?.getUserMedia) {
      setErro('Este navegador não dá acesso à câmera. Abra o cadastro no celular, pelo navegador padrão.')
      setFase('erro')
      return
    }
    try {
      stream.current = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 960 } }, audio: false })
      setFase('camera')
    } catch (e) {
      const nome = e instanceof DOMException ? e.name : ''
      setErro(nome === 'NotAllowedError'
        ? 'Você não permitiu o uso da câmera. Libere o acesso nas configurações do navegador e tente de novo.'
        : 'Não encontramos uma câmera neste dispositivo. Continue o cadastro pelo celular.')
      setFase('erro')
    }
  }
  // Liga o vídeo quando o elemento aparece.
  useEffect(() => {
    if (fase === 'camera' && video.current && stream.current) {
      video.current.srcObject = stream.current
      void video.current.play().catch(() => { /* autoplay bloqueado: o usuário toca no vídeo */ })
    }
  }, [fase])

  const capturar = () => {
    const v = video.current
    if (!v || !v.videoWidth) return
    const canvas = document.createElement('canvas')
    canvas.width = v.videoWidth
    canvas.height = v.videoHeight
    canvas.getContext('2d')?.drawImage(v, 0, 0)
    const imagem = canvas.toDataURL('image/jpeg', 0.9)
    setFoto(imagem)
    onChange(imagem)
    parar()
    setFase('pronta')
  }
  const refazer = () => { setFoto(undefined); onChange(undefined); void abrirCamera() }

  if (fase === 'orientacoes') {
    return (
      <div className="flex flex-col gap-4">
        <Orientacoes itens={ORIENTACOES_SELFIE} />
        <Button fullWidth size="lg" iconLeft="ph:camera-bold" onClick={() => void abrirCamera()}>Abrir a câmera</Button>
        <p className="text-center text-[12px] text-ink-muted">A selfie é tirada na hora. Não é possível enviar uma foto da galeria.</p>
      </div>
    )
  }

  if (fase === 'erro') {
    return (
      <div className="flex flex-col gap-3">
        <div role="alert" className="flex items-start gap-2.5 rounded-lg border border-warning/30 bg-warning-bg px-4 py-3 text-[13px] leading-snug text-ink">
          <Icon icon="ph:camera-slash-bold" width={18} className="mt-px shrink-0 text-warning-ink" aria-hidden /> {erro}
        </div>
        <Button variant="secondary" iconLeft="ph:arrow-counter-clockwise-bold" onClick={() => void abrirCamera()}>Tentar de novo</Button>
      </div>
    )
  }

  if (fase === 'camera') {
    return (
      <div className="flex flex-col gap-3">
        <div className="relative mx-auto aspect-[3/4] w-full max-w-sm overflow-hidden rounded-2xl bg-ink">
          {/* Espelhado na prévia, como um espelho; a foto salva não é espelhada. */}
          <video ref={video} playsInline muted className="h-full w-full -scale-x-100 object-cover" />
          {/* Moldura do rosto */}
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="h-[62%] w-[58%] rounded-[50%] border-[3px] border-white/90 shadow-[0_0_0_9999px_rgba(31,27,45,0.45)]" />
          </div>
          <p className="pointer-events-none absolute inset-x-0 bottom-3 text-center text-[12.5px] font-medium text-white drop-shadow">Encaixe o rosto na moldura</p>
        </div>
        <Button fullWidth size="lg" iconLeft="ph:aperture-bold" onClick={capturar}>Tirar foto</Button>
        <button type="button" onClick={() => { parar(); setFase('orientacoes') }} className="text-[12.5px] font-medium text-ink-secondary hover:text-ink">Ver as orientações de novo</button>
      </div>
    )
  }

  // conferir | pronta
  return (
    <div className="flex flex-col gap-3">
      {foto?.startsWith('data:image')
        ? <img src={foto} alt="Sua selfie" className="mx-auto aspect-[3/4] w-full max-w-sm -scale-x-100 rounded-2xl bg-surface-2 object-cover" />
        : <div className="mx-auto flex aspect-[3/4] w-full max-w-sm items-center justify-center rounded-2xl bg-surface-2 text-ink-muted"><Icon icon="ph:user-focus-bold" width={48} aria-hidden /></div>}
      <div className="flex items-start gap-3 rounded-lg bg-surface-2/60 px-3.5 py-3 text-[12.5px] leading-snug">
        <div className="min-w-0 flex-1">
          <p className="mb-0.5 font-semibold text-ink">Confira antes de continuar</p>
          <p className="text-ink-secondary">O rosto está nítido, bem iluminado e inteiro? Sem óculos escuros, boné ou outras pessoas na foto?</p>
        </div>
        <button type="button" onClick={refazer} className="inline-flex shrink-0 items-center gap-1 font-medium text-primary hover:underline dark:text-primary-300">
          <Icon icon="ph:arrow-counter-clockwise-bold" width={14} aria-hidden /> Refazer foto
        </button>
      </div>
    </div>
  )
}
