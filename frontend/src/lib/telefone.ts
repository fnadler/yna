import { soDigitos } from './cpf'

/** Máscara de telefone enquanto digita: fixo (00) 0000-0000 com 10 dígitos,
   celular (00) 00000-0000 com 11. Até o 10º dígito usa o formato do fixo;
   no 11º passa para o do celular. */
export function mascaraTelefone(v: string) {
  const d = soDigitos(v).slice(0, 11)
  if (d.length === 0) return ''
  if (d.length <= 2) return `(${d}`
  const ddd = d.slice(0, 2)
  const resto = d.slice(2)
  const meio = d.length === 11 ? 5 : 4
  return resto.length <= meio ? `(${ddd}) ${resto}` : `(${ddd}) ${resto.slice(0, meio)}-${resto.slice(meio)}`
}

/** Telefone brasileiro plausível: DDD sem zero; fixo com 10 dígitos começando
   em 2 a 5; celular com 11 dígitos começando em 9. */
export function telefoneValido(v: string) {
  const d = soDigitos(v)
  if (!/^[1-9][1-9]/.test(d)) return false
  if (d.length === 10) return /^[2-5]$/.test(d[2])
  if (d.length === 11) return d[2] === '9'
  return false
}
