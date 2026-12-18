import type { ReactNode } from 'react'
import { Icon } from '@iconify/react'
import { MngTopBar } from './MngTopBar'
import { PAGE_MAX_W } from '../lib/layout'
import { useMng } from '../contexts/MngContext'
import { acessaProcesso } from '../data/permissoes'
import type { MngPermissao } from '../types'

export function SemAcesso() {
  return (
    <div className="min-h-full bg-yna-gradient-soft dark:[background-image:var(--yna-gradient-dark)]">
      <div className={`mx-auto ${PAGE_MAX_W} px-5 lg:px-8 pt-0 lg:pt-9 pb-10`}>
        <MngTopBar />
        <div className="mt-2 flex flex-col items-center rounded-lg border border-border bg-surface px-6 py-14 text-center lg:mt-0">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-surface-2 text-ink-secondary"><Icon icon="ph:lock-simple-bold" width={22} aria-hidden /></div>
          <h1 className="mt-4 font-heading text-base font-semibold text-ink">Você não tem acesso a esta área</h1>
          <p className="mt-1 max-w-sm text-[13px] leading-relaxed text-ink-secondary">O acesso depende das suas permissões. Se precisar, peça a um Super-Admin.</p>
        </div>
      </div>
    </div>
  )
}

/** Só mostra a tela a quem tem a permissão. `entrevistador`: também abre para
    quem conduz entrevistas, e a própria tela limita o que aparece. */
export function ExigePermissao({ permissao, entrevistador, children }: { permissao: MngPermissao; entrevistador?: boolean; children: ReactNode }) {
  const { gestor, pode } = useMng()
  return pode(permissao) || (entrevistador && acessaProcesso(gestor)) ? <>{children}</> : <SemAcesso />
}
