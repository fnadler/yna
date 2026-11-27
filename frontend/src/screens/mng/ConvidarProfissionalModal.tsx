import { useState } from 'react'
import { Icon } from '@iconify/react'
import { Modal } from '../../components/Modal'
import { Button } from '../../components/Button'
import { CONVITE_VALIDADE_DIAS, mngConviteProfissionalService } from '../../services/mng'
import type { MngTipoProfissional } from '../../types'

const fieldCls = 'w-full rounded border-[1.5px] border-border bg-surface px-3 py-2 text-sm text-ink outline-none focus:border-primary'
const VAZIO = { nome: '', email: '', tipo: '' }

/* Convidar profissional — o Manager informa nome, e-mail e tipo; o
   profissional recebe um link para criar o cadastro (que depois entra na
   fila de análise). Só tipos ativos podem receber convites. */
export function ConvidarProfissionalModal({ open, tipos, onClose, onEnviado }: {
  open: boolean
  tipos: Pick<MngTipoProfissional, 'id' | 'nome' | 'status'>[]
  onClose: () => void
  onEnviado: () => void
}) {
  const ativos = tipos.filter((t) => t.status === 'ativo')
  // Só vem preenchido quando há um único tipo disponível; com mais de um, o Manager escolhe.
  const tipoPadrao = ativos.length === 1 ? ativos[0].id : ''
  const [form, setForm] = useState(VAZIO)
  const [erro, setErro] = useState<string | null>(null)
  const [salvando, setSalvando] = useState(false)
  const [enviado, setEnviado] = useState(false)

  const tipo = form.tipo || tipoPadrao
  const set = <K extends keyof typeof form>(k: K, v: string) => { setForm((f) => ({ ...f, [k]: v })); setErro(null) }
  const nomeOk = form.nome.trim().split(/\s+/).length >= 2
  const emailOk = /^\S+@\S+\.\S+$/.test(form.email.trim())
  const valido = nomeOk && emailOk && tipo !== ''

  const fechar = () => { onClose(); setTimeout(() => { setForm(VAZIO); setErro(null); setEnviado(false) }, 200) }
  const enviar = async () => {
    if (!valido || salvando) return
    setSalvando(true)
    const r = await mngConviteProfissionalService.convidar({ nome: form.nome, email: form.email, tipo })
    setSalvando(false)
    if (!r.ok) { setErro(r.erro); return }
    setEnviado(true)
    onEnviado()
  }

  return (
    <Modal open={open} title="Convidar profissional" onClose={fechar}>
      {enviado ? (
        <div className="flex flex-col items-center gap-4 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-success-bg"><Icon icon="ph:paper-plane-tilt-bold" width={28} className="text-success" aria-hidden /></div>
          <div>
            <p className="font-heading text-base font-semibold text-ink">Convite enviado</p>
            <p className="mt-1 text-[13px] text-ink-secondary">
              Enviamos para <span className="font-medium text-ink">{form.email.trim()}</span> o link para criar o cadastro. O convite vale por {CONVITE_VALIDADE_DIAS} dias e você acompanha em <span className="font-medium text-ink">Convites</span>.
            </p>
          </div>
          <Button fullWidth onClick={fechar}>Concluir</Button>
        </div>
      ) : (
        <form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); enviar() }}>
          <Campo label="Nome completo" dica={form.nome.trim() && !nomeOk ? 'Informe nome e sobrenome.' : undefined}>
            <input value={form.nome} onChange={(e) => set('nome', e.target.value)} className={fieldCls} placeholder="Nome e sobrenome do profissional" autoFocus />
          </Campo>
          <Campo label="E-mail" dica={form.email.trim() && !emailOk ? 'E-mail inválido.' : undefined}>
            <input type="email" value={form.email} onChange={(e) => set('email', e.target.value)} className={fieldCls} placeholder="nome@exemplo.com" />
          </Campo>
          <Campo label="Tipo de profissional">
            {ativos.length > 0 ? (
              <div className="relative">
                <select value={tipo} onChange={(e) => set('tipo', e.target.value)} className={`${fieldCls} appearance-none pr-9 ${tipo ? '' : 'text-ink-muted'}`}>
                  {ativos.length > 1 && <option value="" disabled>Selecione o tipo</option>}
                  {ativos.map((t) => <option key={t.id} value={t.id}>{t.nome}</option>)}
                </select>
                <Icon icon="ph:caret-down-bold" width={14} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted" aria-hidden />
              </div>
            ) : (
              <p className="rounded border border-border bg-surface-2/60 px-3 py-2 text-[13px] text-ink-secondary">Nenhum tipo ativo. Ative um tipo em Gerenciar tipos para convidar.</p>
            )}
            {ativos.length > 0 && ativos.length < tipos.length && <span className="mt-1 block text-[12px] text-ink-muted">Só tipos ativos recebem convites.</span>}
          </Campo>

          {erro && (
            <div role="alert" className="flex items-start gap-2 rounded-lg bg-danger-bg px-3 py-2.5 text-[12.5px] text-danger-ink">
              <Icon icon="ph:warning-circle-bold" width={15} className="mt-0.5 shrink-0" aria-hidden /> {erro}
            </div>
          )}
          <div className="flex items-center gap-2 rounded-lg bg-surface-2/60 px-3 py-2.5 text-[12px] text-ink-secondary">
            <Icon icon="ph:envelope-simple-bold" width={15} className="shrink-0 text-primary dark:text-primary-300" aria-hidden />
            O profissional recebe um link por e-mail para criar o cadastro. O convite vale por {CONVITE_VALIDADE_DIAS} dias.
          </div>
          <div className="flex gap-2">
            <Button type="button" variant="ghost" onClick={fechar}>Cancelar</Button>
            <Button type="submit" fullWidth disabled={!valido || salvando} iconLeft="ph:paper-plane-tilt-bold">{salvando ? 'Enviando…' : 'Enviar convite'}</Button>
          </div>
        </form>
      )}
    </Modal>
  )
}

function Campo({ label, dica, children }: { label: string; dica?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[13px] font-semibold text-ink">{label}</span>
      {children}
      {dica && <span className="mt-1 block text-[12px] text-danger-ink">{dica}</span>}
    </label>
  )
}
