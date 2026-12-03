import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

/* Popover ancorado num elemento: abre por cima da tela (portal), abaixo do
   gatilho ou acima dele quando não cabe; acompanha rolagem e redimensionamento.
   Fecha com Esc ou clique fora. */
export function Popover({ anchor, open, onClose, children, width = 360, label }: {
  anchor: HTMLElement | null; open: boolean; onClose: () => void; children: ReactNode; width?: number; label: string
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [pos, setPos] = useState<{ top: number; left: number; acima: boolean } | null>(null)

  useLayoutEffect(() => {
    if (!open || !anchor) return
    const calc = () => {
      const r = anchor.getBoundingClientRect()
      const vw = window.innerWidth, vh = window.innerHeight
      const w = Math.min(width, vw - 24)
      const h = ref.current?.offsetHeight ?? 0
      const left = Math.min(Math.max(12, r.left + r.width / 2 - w / 2), vw - w - 12)
      const abaixo = r.bottom + 8 + h <= vh - 12 || r.top - 8 - h < 12
      setPos({ top: abaixo ? r.bottom + 8 : r.top - 8 - h, left, acima: !abaixo })
    }
    calc()
    // Segunda medida, depois que o conteúdo pinta (altura real).
    const raf = requestAnimationFrame(calc)
    window.addEventListener('scroll', calc, true)
    window.addEventListener('resize', calc)
    return () => { cancelAnimationFrame(raf); window.removeEventListener('scroll', calc, true); window.removeEventListener('resize', calc) }
  }, [open, anchor, width, children])

  useEffect(() => {
    if (!open) return
    const fora = (e: MouseEvent) => {
      const t = e.target as Node
      if (ref.current?.contains(t) || anchor?.contains(t)) return
      // Cliques num modal aberto por cima do popover não o fecham (o modal
      // que contém o próprio gatilho, como a conferência em tela cheia, sim).
      const modal = (t as Element).closest?.('[role=dialog][aria-modal=true]')
      if (modal && anchor && !modal.contains(anchor)) return
      onClose()
    }
    // Esc fecha só o popover (captura: roda antes do Esc da tela por baixo).
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); onClose(); anchor?.focus() } }
    document.addEventListener('mousedown', fora)
    document.addEventListener('keydown', esc, true)
    return () => { document.removeEventListener('mousedown', fora); document.removeEventListener('keydown', esc, true) }
  }, [open, anchor, onClose])

  if (!open || !anchor) return null
  return createPortal(
    <div ref={ref} role="dialog" aria-label={label}
      style={{ top: pos?.top ?? -9999, left: pos?.left ?? -9999, width: Math.min(width, window.innerWidth - 24) }}
      className="fixed z-[85] rounded-xl border border-border bg-surface p-3.5 text-left shadow-xl animate-yna-slide-up">
      {children}
    </div>,
    document.body,
  )
}
