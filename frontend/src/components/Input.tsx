import { useState, type InputHTMLAttributes, type ReactNode } from 'react'
import { Icon } from '@iconify/react'
import { InfoTooltip } from './InfoTooltip'

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string
  hint?: string
  error?: string
  suffix?: ReactNode
  /** Explicação em tooltip ao lado do rótulo (no lugar do `hint` abaixo do campo). */
  tooltip?: string
}

/* Campo de senha ganha o botão de mostrar/ocultar (o "olhinho"). */
export function Input({ label, hint, error, suffix: suffixProp, tooltip, className = '', id, type, ...rest }: InputProps) {
  const inputId = id ?? label.toLowerCase().replace(/\s+/g, '-')
  const [mostrar, setMostrar] = useState(false)
  const senha = type === 'password'
  const suffix = senha ? (
    <button type="button" onClick={() => setMostrar((v) => !v)} aria-label={mostrar ? `Ocultar ${label.toLowerCase()}` : `Mostrar ${label.toLowerCase()}`} aria-pressed={mostrar}
      className="flex h-8 w-8 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-surface-2 hover:text-ink">
      <Icon icon={mostrar ? 'ph:eye-slash-bold' : 'ph:eye-bold'} width={18} aria-hidden />
    </button>
  ) : suffixProp
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center gap-1">
        <label htmlFor={inputId} className="text-sm font-semibold text-ink">
          {label}
        </label>
        {tooltip && <InfoTooltip texto={tooltip} rotulo={label} />}
      </div>
      <div className="relative flex items-center">
        <input
          id={inputId}
          className={`min-h-[44px] w-full rounded border-[1.5px] border-border bg-surface px-4 py-2.5 text-sm text-ink outline-none transition-colors placeholder:text-ink-muted hover:border-border-strong focus:border-primary focus:shadow-[0_0_0_4px_rgba(71,73,168,0.12)] disabled:opacity-50 ${
            error ? 'border-danger focus:border-danger focus:shadow-[0_0_0_4px_rgba(215,90,110,0.12)]' : ''
          } ${suffix ? 'pr-12' : ''} ${className}`}
          type={senha && mostrar ? 'text' : type}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined}
          {...rest}
        />
        {suffix && (
          <div className={`absolute flex items-center text-ink-muted ${senha ? 'right-1.5' : 'right-3'}`}>{suffix}</div>
        )}
      </div>
      {hint && !error && (
        <p id={`${inputId}-hint`} className="text-xs text-ink-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${inputId}-error`} role="alert" className="text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  )
}
