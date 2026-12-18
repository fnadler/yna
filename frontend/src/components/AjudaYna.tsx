import { useState } from 'react'
import { Icon } from '@iconify/react'
import { Popover } from './Popover'
import { CONTATO_YNA } from '../data/ajustesCadastro'

/* Canal de ajuda do profissional durante a entrada (convite, conta, cadastro,
   andamento): WhatsApp e e-mail da equipe de cadastro da YNA. */
export function AjudaYna({ className = '' }: { className?: string }) {
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null)
  const [aberto, setAberto] = useState(false)
  return (
    <>
      <button ref={setAnchor} type="button" onClick={() => setAberto((v) => !v)} aria-expanded={aberto}
        className={`inline-flex items-center gap-1.5 font-heading text-sm font-medium text-ink-secondary transition-colors hover:text-ink ${className}`}>
        <Icon icon="ph:question-bold" width={16} aria-hidden /> Ajuda
      </button>
      <Popover anchor={anchor} open={aberto} onClose={() => setAberto(false)} width={300} label="Fale com a YNA">
        <ContatoYna />
      </Popover>
    </>
  )
}

/** Conteúdo do contato (também usado direto nas telas de andamento). */
export function ContatoYna() {
  return (
    <div className="p-4 text-left">
      <p className="font-heading text-[14px] font-semibold text-ink">Fale com a equipe da YNA</p>
      <p className="mt-0.5 text-[12.5px] leading-snug text-ink-secondary">Dúvidas sobre o cadastro, os documentos, a entrevista ou os prazos.</p>
      <div className="mt-3 flex flex-col gap-2">
        {/* Sem link enquanto o número do WhatsApp não é confirmado. */}
        {CONTATO_YNA.whatsappLink
          ? <a href={CONTATO_YNA.whatsappLink} target="_blank" rel="noreferrer" className="flex items-center gap-2.5 rounded-lg border border-border px-3 py-2.5 text-[13px] text-ink no-underline transition-colors hover:border-primary"><WhatsApp /></a>
          : <div className="flex items-center gap-2.5 rounded-lg border border-dashed border-border px-3 py-2.5 text-[13px] text-ink"><WhatsApp /></div>}
        <a href={`mailto:${CONTATO_YNA.email}`} className="flex items-center gap-2.5 rounded-lg border border-border px-3 py-2.5 text-[13px] text-ink no-underline transition-colors hover:border-primary">
          <Icon icon="ph:envelope-simple-bold" width={18} className="shrink-0 text-primary dark:text-primary-300" aria-hidden />
          <span><span className="block font-semibold">E-mail</span><span className="text-ink-secondary">{CONTATO_YNA.email}</span></span>
        </a>
      </div>
      <p className="mt-2.5 text-[11.5px] text-ink-muted">{CONTATO_YNA.horario}.</p>
    </div>
  )
}

const WhatsApp = () => (
  <>
    <Icon icon="ph:whatsapp-logo-bold" width={18} className="shrink-0 text-success" aria-hidden />
    <span><span className="block font-semibold">WhatsApp</span><span className="text-ink-secondary">{CONTATO_YNA.whatsapp}</span></span>
  </>
)
