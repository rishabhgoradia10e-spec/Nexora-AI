import { InputHTMLAttributes, ReactNode, forwardRef, useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
  helperText?: string
  leftIcon?: ReactNode
  rightIcon?: ReactNode
  theme?: 'dark' | 'light'
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  (
    {
      label,
      error,
      helperText,
      leftIcon,
      rightIcon,
      theme = 'dark',
      className = '',
      id,
      type,
      ...props
    },
    ref
  ) => {
    const [showPassword, setShowPassword] = useState(false)
    const isPassword = type === 'password'
    const resolvedType = isPassword ? (showPassword ? 'text' : 'password') : type
    const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined)

    const effectiveRightIcon = isPassword ? (
      <button
        type="button"
        onClick={() => setShowPassword((prev) => !prev)}
        className={`${
          theme === 'light'
            ? 'text-neutral-500 hover:text-[#1F6F5C]'
            : 'text-slate-400 hover:text-cyan-400'
        } transition-colors focus:outline-none`}
        aria-label={showPassword ? 'Hide password' : 'Show password'}
        title={showPassword ? 'Hide password' : 'Show password'}
      >
        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
      </button>
    ) : (
      rightIcon
    )

    const isLight = theme === 'light'

    return (
      <div className="w-full space-y-1.5">
        {label && (
          <label
            htmlFor={inputId}
            className={`block text-xs font-semibold tracking-wide ${
              isLight ? 'text-[#1A1A1A]' : 'uppercase tracking-wider text-slate-300'
            }`}
          >
            {label}
          </label>
        )}
        <div className="relative">
          {leftIcon && (
            <div
              className={`absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none ${
                isLight ? 'text-neutral-500' : 'text-slate-400'
              }`}
            >
              {leftIcon}
            </div>
          )}
          <input
            id={inputId}
            ref={ref}
            type={resolvedType}
            className={`w-full ${
              isLight
                ? `bg-white border ${
                    error
                      ? 'border-rose-500 focus:border-rose-500 focus:ring-rose-500/15'
                      : 'border-[#E5E5E0] focus:border-[#1F6F5C] focus:ring-[#1F6F5C]/15'
                  } rounded-lg py-2.5 text-sm text-[#1A1A1A] placeholder-neutral-400`
                : `bg-[#070B14] border ${
                    error
                      ? 'border-rose-500/80 focus:border-rose-500 focus:ring-rose-500/20'
                      : 'border-[#1E2D4A] focus:border-cyan-500/70 focus:ring-cyan-500/20'
                  } rounded-xl py-2.5 text-sm text-slate-100 placeholder-slate-500`
            } transition-colors focus:outline-none focus:ring-2 ${
              leftIcon ? 'pl-10' : 'pl-3.5'
            } ${effectiveRightIcon ? 'pr-10' : 'pr-3.5'} ${className}`}
            {...props}
          />
          {effectiveRightIcon && (
            <div
              className={`absolute inset-y-0 right-0 pr-3 flex items-center z-10 ${
                isLight ? 'text-neutral-500' : 'text-slate-400'
              }`}
            >
              {effectiveRightIcon}
            </div>
          )}
        </div>
        {error && (
          <p className={`text-xs font-medium ${isLight ? 'text-rose-600' : 'text-rose-400'}`}>
            {error}
          </p>
        )}
        {!error && helperText && (
          <p className={`text-xs ${isLight ? 'text-neutral-500' : 'text-slate-500'}`}>
            {helperText}
          </p>
        )}
      </div>
    )
  }
)

Input.displayName = 'Input'
