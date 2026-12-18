import { LogoYna } from './YnaLogo'
import { EMAIL_REMETENTE, type EmailMontado } from '../data/emailsProfissional'
import { fmtData } from '../data/ajustesCadastro'

/* Prévia de um e-mail ao profissional, como chega na caixa de entrada:
   cabeçalho (de, para, assunto, data) e o corpo no layout da marca. */
export function EmailPreview({ email, para, em, agendado, equipe, convidado }: { email: EmailMontado; /** Ainda não criou a conta. */ convidado?: boolean; para: string; em?: string; agendado?: boolean; /** E-mail interno, a usuários do Manager. */ equipe?: boolean }) {
  return (
    <div className="overflow-hidden rounded-lg border border-border bg-surface">
      <dl className="grid grid-cols-[64px_1fr] gap-x-3 gap-y-1 border-b border-border bg-surface-2/60 px-4 py-3 text-[12.5px]">
        <dt className="text-ink-muted">De</dt><dd className="truncate text-ink">{EMAIL_REMETENTE}</dd>
        <dt className="text-ink-muted">Para</dt><dd className="truncate text-ink">{para}</dd>
        {em && <><dt className="text-ink-muted">{agendado ? 'Agendado' : 'Enviado'}</dt><dd className="text-ink">{fmtData(em)}</dd></>}
        <dt className="text-ink-muted">Assunto</dt><dd className="font-semibold text-ink">{email.assunto}</dd>
      </dl>
      {/* Corpo — fundo claro fixo, como num cliente de e-mail */}
      <div className="bg-[#f4f2fa] px-3 py-5 sm:px-6">
        <div className="mx-auto max-w-[520px] rounded-lg bg-white px-6 py-6 text-[#1f1b2d] shadow-xs">
          <LogoYna className="mb-5 h-7 text-[#4749a8]" />
          <div className="flex flex-col gap-3.5 text-[14px] leading-relaxed">
            {email.blocos.map((b, i) => {
              if (b.tipo === 'p') return <p key={i}>{b.texto}</p>
              if (b.tipo === 'lista') return (
                <ul key={i} className="flex flex-col gap-2.5 rounded-lg border border-[#e7e3f3] bg-[#faf9fd] px-4 py-3.5">
                  {b.itens.map((it, j) => (
                    <li key={j} className="flex gap-2.5">
                      <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-[#4749a8]" aria-hidden />
                      <span><strong className="font-semibold">{it.titulo}:</strong> {it.texto}</span>
                    </li>
                  ))}
                </ul>
              )
              if (b.tipo === 'recado') return (
                <div key={i} className="rounded-lg border-l-[3px] border-[#4749a8] bg-[#f1f0fb] px-4 py-3">
                  <p className="mb-0.5 text-[12px] font-semibold uppercase tracking-wide text-[#4749a8]">{b.titulo}</p>
                  <p className="whitespace-pre-line">{b.texto}</p>
                </div>
              )
              if (b.tipo === 'assinatura') return (
                <p key={i} className="pt-1">Atenciosamente,<br /><strong className="font-semibold">Equipe YNA</strong></p>
              )
              if (b.tipo === 'botao') return (
                <p key={i} className="py-1"><span className="inline-block rounded-full bg-[#4749a8] px-6 py-3 text-[14px] font-semibold text-white">{b.texto}</span></p>
              )
              if (b.tipo === 'link') return <p key={i} className="text-[12.5px] text-[#6b6680] underline">{b.texto}</p>
              return <p key={i} className="border-t border-[#ece9f5] pt-3.5 text-[12.5px] leading-snug text-[#6b6680]">{b.texto}</p>
            })}
          </div>
        </div>
        <p className="mx-auto mt-3 max-w-[520px] text-center text-[11px] text-[#8a85a0]">YNA Care Hub · {equipe ? 'Você recebe este e-mail porque é usuário do Manager da YNA.' : convidado ? 'Você recebe este e-mail porque foi convidado(a) para se cadastrar na YNA.' : 'Você recebe este e-mail porque se cadastrou como profissional na YNA.'}</p>
      </div>
    </div>
  )
}
