import type { ReactNode } from 'react'
import { Outlet } from 'react-router-dom'
import { Button } from './Button'
import { TopoSaida } from './TopoSaida'

/* Composição de fluxo em card — a mesma do questionário e da criação de
   conta do colaborador (NR1BenQuestionario, ColCriarConta): fundo em
   gradiente, `TopoSaida` (logo + Sair) como única coisa fora do card, e um
   card branco centralizado com progresso, título, conteúdo e navegação
   (Anterior/Continuar) todos dentro dele. Usada no onboarding e no
   cadastro do profissional. */

/** Layout de rota: gradiente + TopoSaida + coluna central. Sem `exitTo`, só a logo. */
export function CardLayout({ exitTo, exitLabel, ajuda }: { exitTo?: string; exitLabel?: string; ajuda?: boolean }) {
  return (
    <CardPagina exitTo={exitTo} exitLabel={exitLabel} ajuda={ajuda}>
      <Outlet />
    </CardPagina>
  )
}

/** A mesma composição, para telas fora de um layout de rota. `overflow-x-clip`
    (e não hidden) para elementos sticky funcionarem com a rolagem da página. */
export function CardPagina({ exitTo, exitLabel, ajuda, children }: { exitTo?: string; exitLabel?: string; ajuda?: boolean; children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col items-center overflow-x-clip bg-yna-gradient px-5 py-6 lg:py-10">
      <TopoSaida exitTo={exitTo} exitLabel={exitLabel} ajuda={ajuda} className="mb-4 max-w-xl lg:mb-6" />
      <div className="w-full max-w-xl">{children}</div>
    </div>
  )
}

/** O card branco. Passe `key` (ex.: o passo) para animar a troca de conteúdo. */
export function FlowCard({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`w-full animate-yna-slide-up rounded-2xl border border-border bg-surface p-6 shadow md:p-9 ${className}`}>
      {children}
    </div>
  )
}

/** Progresso — "Passo X de N", barra e percentual (mesmo formato do colaborador). */
/** `texto` substitui o "Passo X de N" (ex.: "Pendência 1 de 2"). */
export function FlowProgresso({ passo, total, rotulo, texto }: { passo: number; total: number; rotulo?: string; texto?: string }) {
  const pct = Math.round((passo / total) * 100)
  return (
    <div className="mb-6">
      <span className="text-[13px] font-medium text-ink-secondary">{texto ?? `Passo ${passo} de ${total}`}{rotulo ? ` · ${rotulo}` : ''}</span>
      <div className="mt-2 h-2 overflow-hidden rounded-pill bg-surface-2" role="progressbar" aria-valuemin={1} aria-valuemax={total} aria-valuenow={passo} aria-label={texto ?? `Passo ${passo} de ${total}`}>
        <div className="h-full rounded-pill bg-gradient-to-r from-primary to-pink transition-all duration-500" style={{ width: `${pct}%` }} />
      </div>
      <p className="mt-1 text-right font-mono text-[12px] font-semibold text-primary dark:text-primary-300">{pct}%</p>
    </div>
  )
}

/** Cabeçalho do conteúdo: rótulo, título e descrição. */
export function FlowCabecalho({ rotulo, titulo, desc }: { rotulo?: string; titulo: ReactNode; desc?: ReactNode }) {
  return (
    <div className="mb-6">
      {rotulo && <p className="mb-1 text-sm font-medium text-primary dark:text-primary-300">{rotulo}</p>}
      <h1 className="font-heading text-[19px] font-semibold leading-snug text-ink md:text-[21px]">{titulo}</h1>
      {desc && <p className="mt-2 text-[14px] leading-relaxed text-ink-secondary">{desc}</p>}
    </div>
  )
}

/** Navegação dentro do card: Anterior (secundário) + ação principal, lado a lado. */
export function FlowNav({ onAnterior, onProximo, proximo = 'Continuar', proximoIcon = 'ph:arrow-right-bold', proximoIconLeft, desabilitado, anteriorDesabilitado }: {
  onAnterior?: () => void
  onProximo: () => void
  proximo?: string
  proximoIcon?: string
  proximoIconLeft?: string
  desabilitado?: boolean
  anteriorDesabilitado?: boolean
}) {
  return (
    <div className="mt-8 flex gap-3">
      {onAnterior && (
        <Button variant="secondary" className="flex-1" iconLeft="ph:arrow-left-bold" disabled={anteriorDesabilitado} onClick={onAnterior}>
          Anterior
        </Button>
      )}
      <Button className="flex-1" iconLeft={proximoIconLeft} iconRight={proximoIconLeft ? undefined : proximoIcon} disabled={desabilitado} onClick={onProximo}>
        {proximo}
      </Button>
    </div>
  )
}
