import { Icon } from '@iconify/react'

/* "Enviar depois": envolve o envio de um arquivo que nem sempre está à mão
   (diploma, carteira do conselho, currículo...). Ao adiar, o envio some e
   fica um alerta: o item é pendência e o cadastro só vai para análise
   quando ele for enviado. "Enviar agora" traz o envio de volta. */
export function EnvioDepois({ rotulo, adiado, enviado, onAdiar, children }: {
  rotulo: string
  adiado: boolean
  /** Já tem arquivo: não oferece o "Enviar depois". */
  enviado: boolean
  onAdiar: (adiar: boolean) => void
  children: React.ReactNode
}) {
  if (adiado) {
    return (
      <div role="alert" className="rounded-lg border border-warning/40 bg-warning-bg px-4 py-3">
        <p className="flex items-center gap-2 text-[13px] font-semibold text-warning-ink">
          <Icon icon="ph:clock-countdown-bold" width={16} aria-hidden /> {rotulo}: envio pendente
        </p>
        <p className="mt-1 pl-6 text-[12.5px] leading-snug text-ink">
          Você pode seguir com as outras etapas, mas o cadastro só pode ser enviado para análise depois que você enviar este item.
          Se sair agora, é só entrar com o seu e-mail e a sua senha para continuar de onde parou.
        </p>
        <button type="button" onClick={() => onAdiar(false)}
          className="ml-6 mt-2.5 inline-flex items-center gap-1.5 rounded-pill border-[1.5px] border-primary/40 px-3.5 py-1.5 text-[12.5px] font-semibold text-primary transition-colors hover:border-primary hover:bg-primary-50 dark:text-primary-300">
          <Icon icon="ph:upload-simple-bold" width={13} aria-hidden /> Enviar agora
        </button>
      </div>
    )
  }
  return (
    <div className="flex flex-col gap-2">
      {children}
      {!enviado && (
        <button type="button" onClick={() => onAdiar(true)}
          className="inline-flex items-center gap-1.5 self-start text-[12.5px] font-medium text-primary hover:underline dark:text-primary-300">
          <Icon icon="ph:clock-bold" width={13} aria-hidden /> Não tenho agora, enviar depois
        </button>
      )}
    </div>
  )
}
