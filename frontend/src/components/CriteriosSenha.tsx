import { Icon } from '@iconify/react'

/** Critérios da senha de acesso. Cada um vira um item da lista que vai sendo
   marcado enquanto a pessoa digita. */
export const CRITERIOS_SENHA: { id: string; texto: string; ok: (s: string) => boolean }[] = [
  { id: 'tamanho', texto: 'Pelo menos 8 caracteres', ok: (s) => s.length >= 8 },
  { id: 'caixa', texto: 'Uma letra maiúscula e uma minúscula', ok: (s) => /\p{Lu}/u.test(s) && /\p{Ll}/u.test(s) },
  { id: 'numero', texto: 'Um número', ok: (s) => /\d/.test(s) },
  { id: 'especial', texto: 'Um caractere especial (! @ # $ %)', ok: (s) => /[^\p{L}\d\s]/u.test(s) },
]

export const senhaForte = (s: string) => CRITERIOS_SENHA.every((c) => c.ok(s))

/** Lista de critérios abaixo dos campos de senha. `confirmacao`: inclui o
   item de as duas senhas serem iguais. */
export function CriteriosSenha({ senha, confirmacao }: { senha: string; confirmacao?: string }) {
  const itens = [
    ...CRITERIOS_SENHA.map((c) => ({ id: c.id, texto: c.texto, ok: c.ok(senha) })),
    ...(confirmacao !== undefined ? [{ id: 'iguais', texto: 'As duas senhas são iguais', ok: senha.length > 0 && senha === confirmacao }] : []),
  ]
  const cumpridos = itens.filter((i) => i.ok).length
  return (
    <div className="-mt-2">
      <p className="mb-1.5 text-[12.5px] font-semibold text-ink">A senha precisa ter:</p>
      <ul className="flex flex-col gap-1" aria-label="Critérios da senha">
        {itens.map((i) => (
          <li key={i.id} className={`flex items-center gap-1.5 text-[12.5px] transition-colors ${i.ok ? 'text-success-ink' : 'text-ink-secondary'}`}>
            <Icon icon={i.ok ? 'ph:check-circle-fill' : 'ph:circle-bold'} width={15} className={`shrink-0 ${i.ok ? 'text-success' : 'text-ink-muted'}`} aria-hidden />
            <span>{i.texto}<span className="sr-only">{i.ok ? ': cumprido' : ': pendente'}</span></span>
          </li>
        ))}
      </ul>
      {/* Leitor de tela: anuncia o progresso sem repetir a lista a cada tecla. */}
      <p className="sr-only" aria-live="polite">{cumpridos} de {itens.length} critérios cumpridos</p>
    </div>
  )
}
