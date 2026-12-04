/** Só os dígitos. */
export const soDigitos = (v: string) => v.replace(/\D/g, '')

/** Máscara 000.000.000-00 enquanto digita. */
export function mascaraCpf(v: string) {
  const d = soDigitos(v).slice(0, 11)
  return d.replace(/^(\d{3})(\d)/, '$1.$2').replace(/^(\d{3})\.(\d{3})(\d)/, '$1.$2.$3').replace(/\.(\d{3})(\d)/, '.$1-$2')
}

/** CPF válido: 11 dígitos, não repetidos, com os dois dígitos verificadores corretos. */
export function cpfValido(v: string) {
  const d = soDigitos(v)
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false
  const dv = (n: number) => {
    let soma = 0
    for (let i = 0; i < n; i++) soma += Number(d[i]) * (n + 1 - i)
    const r = (soma * 10) % 11
    return r === 10 ? 0 : r
  }
  return dv(9) === Number(d[9]) && dv(10) === Number(d[10])
}

/** E-mail parcialmente oculto, para avisos de conta existente (ma•••@ex.com). */
export const emailOculto = (e: string) => e.replace(/^(.{2})[^@]*(@.*)$/, '$1•••$2')
