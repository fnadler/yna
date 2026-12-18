import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { BottomNav } from './BottomNav'
import { MngSidebar } from './MngSidebar'
import type { NavItem } from './BottomNav'
import { useMng } from '../contexts/MngContext'
import { acessaProcesso } from '../data/permissoes'

/* Layout da área logada do Manager / Backoffice YNA. Mesmo sistema dos demais
   perfis (sidebar desktop + top-bar/bottom-nav mobile + animação de rota). */
const mngSidebarItems: NavItem[] = [
  { icon: 'ph:squares-four-bold', label: 'Visão geral', to: '/mng/home' },
  { icon: 'ph:buildings-bold', label: 'Empresas', to: '/mng/empresas' },
  { icon: 'ph:identification-badge-bold', label: 'Profissionais', to: '/mng/profissionais' },
  { icon: 'ph:user-plus-bold', label: 'Processo seletivo', to: '/mng/processo-seletivo' },
  { icon: 'ph:shield-check-bold', label: 'Modelos de avaliação NR-1', to: '/mng/nr1/modelos' },
  { icon: 'ph:certificate-bold', label: 'Núcleo obrigatório', to: '/mng/nr1/nucleo' },
  { icon: 'ph:warning-diamond-bold', label: 'Fatores de risco', to: '/mng/nr1/fatores' },
  { icon: 'ph:identification-card-bold', label: 'Tipos de profissional', to: '/mng/tipos-profissional' },
  { icon: 'ph:users-three-bold', label: 'Usuários', to: '/mng/gestores' },
]

const mngBottomItems: NavItem[] = [
  { icon: 'ph:squares-four-bold', label: 'Visão', to: '/mng/home' },
  { icon: 'ph:buildings-bold', label: 'Empresas', to: '/mng/empresas' },
  { icon: 'ph:identification-badge-bold', label: 'Profis.', to: '/mng/profissionais' },
  { icon: 'ph:shield-check-bold', label: 'NR-1', to: '/mng/nr1/modelos' },
  { icon: 'ph:dots-three-circle-bold', label: 'Mais', to: '/mng/mais' },
]

export function MngAppLayout() {
  const location = useLocation()
  const navigate = useNavigate()
  const { gestor, pode, simulando, verComo } = useMng()
  // O menu mostra só os módulos que a pessoa pode abrir.
  const visivel = ({ to }: NavItem) => (to === '/mng/profissionais' ? pode('profissionais.ver')
    : to === '/mng/processo-seletivo' ? acessaProcesso(gestor)
    : to === '/mng/tipos-profissional' ? pode('tipos.ver') : true)
  return (
    <div className="flex h-dvh overflow-hidden bg-page lg:flex-row">
      <MngSidebar items={mngSidebarItems.filter(visivel)} />
      <div className="relative flex flex-1 flex-col overflow-hidden">
        {simulando && (
          <div role="status" className="flex shrink-0 flex-wrap items-center justify-center gap-x-3 gap-y-1 bg-ink px-4 py-2 text-[12.5px] text-surface">
            <span>Protótipo: você está vendo o Manager como <strong className="font-semibold">{gestor.nome}</strong>.</span>
            <button type="button" onClick={() => { verComo(null); navigate('/mng/gestores') }} className="font-semibold underline">Voltar ao Super-Admin</button>
          </div>
        )}
        <main className="flex-1 overflow-y-auto">
          <div key={location.pathname} className="h-full animate-yna-enter">
            <Outlet />
          </div>
        </main>
        <BottomNav items={mngBottomItems.filter(visivel)} />
      </div>
    </div>
  )
}
