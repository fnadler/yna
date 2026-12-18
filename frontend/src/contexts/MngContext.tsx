import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { MngGestor, MngNotificacao, MngPermissao } from '../types'
import { mngGestorAtual, mngGestores, mngNotificacoes } from '../data/mngMock'
import { ehSuperAdmin, temPermissao } from '../data/permissoes'
import { definirUsuarioAtual } from '../services/mng'

/* Estado do Manager / Backoffice YNA (Fluxo 4). Isolado dos demais perfis.
   ThemeContext continua compartilhado. */

interface MngContextValue {
  gestor: MngGestor
  isSuperAdmin: boolean
  pode: (p: MngPermissao) => boolean
  /** Protótipo: usar o Manager como outro usuário, para conferir as permissões. */
  simulando: boolean
  verComo: (id: string | null) => void
  notificacoes: MngNotificacao[]
  unreadNotifs: number
  marcarLida: (id: string) => void
}

const MngContext = createContext<MngContextValue | null>(null)

export function MngProvider({ children }: { children: ReactNode }) {
  const [usuarioId, setUsuarioId] = useState(mngGestorAtual.id)
  const gestor = mngGestores.find((g) => g.id === usuarioId) ?? mngGestorAtual
  const verComo = (id: string | null) => {
    const g = mngGestores.find((x) => x.id === id) ?? mngGestorAtual
    definirUsuarioAtual(g)
    setUsuarioId(g.id)
  }
  // Ao sair do Manager, a simulação termina.
  useEffect(() => () => definirUsuarioAtual(mngGestorAtual), [])
  const [notificacoes, setNotificacoes] = useState<MngNotificacao[]>(mngNotificacoes)
  const unreadNotifs = notificacoes.filter((n) => !n.lida).length
  const marcarLida = (id: string) => setNotificacoes((prev) => prev.map((n) => (n.id === id ? { ...n, lida: true } : n)))
  const isSuperAdmin = ehSuperAdmin(gestor)

  return (
    <MngContext.Provider value={{ gestor, isSuperAdmin, pode: (p) => temPermissao(gestor, p), simulando: gestor.id !== mngGestorAtual.id, verComo, notificacoes, unreadNotifs, marcarLida }}>
      {children}
    </MngContext.Provider>
  )
}

export function useMng() {
  const ctx = useContext(MngContext)
  if (!ctx) throw new Error('useMng must be inside MngProvider')
  return ctx
}
