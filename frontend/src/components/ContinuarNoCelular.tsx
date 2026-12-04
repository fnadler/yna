import { useEffect, useState } from 'react'
import { Icon } from '@iconify/react'
import QRCode from 'qrcode'

/* Etapas com câmera (documento, selfie, diploma, vídeo): no computador, o
   profissional pode continuar no celular pelo QR Code ou por um link no
   WhatsApp. Abre na mesma etapa, com o que já foi preenchido. Só aparece em
   telas largas (no celular não faz sentido). */
export function ContinuarNoCelular({ etapa, telefone }: { etapa: number; telefone?: string }) {
  const [aberto, setAberto] = useState(false)
  const [qr, setQr] = useState<string | null>(null)
  const [enviado, setEnviado] = useState(false)
  useEffect(() => {
    if (!aberto) return
    let cancelado = false
    QRCode.toDataURL(`${window.location.origin}/pro/entrar?continuar=${etapa}`, { margin: 1, width: 168 }).then((url) => { if (!cancelado) setQr(url) })
    return () => { cancelado = true }
  }, [aberto, etapa])
  const fone = telefone?.replace(/(\(\d{2}\)\s?\d)\d+(-\d{4})$/, '$1••••$2')

  return (
    <div className="hidden rounded-lg border border-border bg-surface-2/50 md:block">
      <button type="button" onClick={() => setAberto((v) => !v)} aria-expanded={aberto} className="flex w-full items-center gap-2.5 px-3.5 py-3 text-left">
        <Icon icon="ph:device-mobile-camera-bold" width={18} className="shrink-0 text-primary dark:text-primary-300" aria-hidden />
        <span className="flex-1 text-[13px] text-ink"><span className="font-semibold">Está no computador?</span> Continue esta etapa no celular.</span>
        <Icon icon={aberto ? 'ph:caret-up-bold' : 'ph:caret-down-bold'} width={14} className="text-ink-muted" aria-hidden />
      </button>
      {aberto && (
        <div className="flex items-start gap-4 border-t border-border px-3.5 py-3.5">
          <div className="flex h-[168px] w-[168px] shrink-0 items-center justify-center rounded-lg bg-white p-1">
            {qr ? <img src={qr} alt="QR Code para continuar no celular" className="h-full w-full" /> : <Icon icon="ph:spinner-gap-bold" width={20} className="animate-spin text-ink-muted" aria-hidden />}
          </div>
          <div className="flex flex-col gap-2.5 text-[12.5px] leading-snug text-ink-secondary">
            <p>Aponte a câmera do celular para o código. Você entra na sua conta e volta direto para esta etapa: o que já preencheu está salvo.</p>
            {telefone && (enviado
              ? <p role="status" className="rounded-lg bg-success-bg px-3 py-2 text-success-ink">Enviamos o link para o seu WhatsApp {fone}.</p>
              : <button type="button" onClick={() => setEnviado(true)} className="inline-flex items-center gap-1.5 self-start font-medium text-primary hover:underline dark:text-primary-300">
                  <Icon icon="ph:whatsapp-logo-bold" width={15} aria-hidden /> Receber o link no WhatsApp
                </button>)}
            <p className="text-[11.5px] text-ink-muted">Depois de terminar no celular, você pode voltar ao computador quando quiser.</p>
          </div>
        </div>
      )}
    </div>
  )
}
