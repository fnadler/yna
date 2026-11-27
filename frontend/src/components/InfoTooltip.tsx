import { useEffect, useId, useRef, useState } from 'react'
import { Icon } from '@iconify/react'

/* Explicação de um campo em tooltip, ao lado do rótulo — no lugar do texto
   de apoio abaixo do campo, que desalinhava formulários em duas colunas.
   Abre ao passar o mouse, ao focar pelo teclado e ao tocar (celular);
   fecha com Esc, ao tocar fora ou ao sair. */
export function InfoTooltip({ texto, rotulo }: { texto: string; rotulo: string }) {
  const [aberto, setAberto] = useState(false)
  const id = useId()
  const ref = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    if (!aberto) return
    const fora = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) setAberto(false) }
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setAberto(false) }
    document.addEventListener('pointerdown', fora)
    document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('pointerdown', fora); document.removeEventListener('keydown', esc) }
  }, [aberto])

  return (
    <span ref={ref} className="relative inline-flex align-middle" onMouseEnter={() => setAberto(true)} onMouseLeave={() => setAberto(false)}>
      <button
        type="button"
        aria-label={`Sobre o campo ${rotulo}`}
        aria-describedby={aberto ? id : undefined}
        aria-expanded={aberto}
        onClick={(e) => { e.preventDefault(); setAberto((v) => !v) }}
        onFocus={() => setAberto(true)}
        onBlur={() => setAberto(false)}
        className="flex h-5 w-5 items-center justify-center rounded-full text-ink-muted transition-colors hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary dark:hover:text-primary-300"
      >
        <Icon icon="ph:info-bold" width={15} aria-hidden />
      </button>
      {aberto && (
        <span
          id={id}
          role="tooltip"
          className="absolute bottom-full left-0 z-30 mb-2 w-64 max-w-[calc(100vw-3rem)] -translate-x-3 rounded-lg bg-ink px-3 py-2 text-[12px] font-normal leading-snug text-surface shadow-lg"
        >
          {texto}
        </span>
      )}
    </span>
  )
}
