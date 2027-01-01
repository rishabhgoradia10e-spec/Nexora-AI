import React, { ButtonHTMLAttributes, ReactNode } from 'react'

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger'
  size?: 'sm' | 'md' | 'lg'
  theme?: 'dark' | 'light'
  icon?: ReactNode
  iconPosition?: 'left' | 'right'
  loading?: boolean
}

export const Button: React.FC<ButtonProps> = ({
  children,
  variant = 'primary',
  size = 'md',
  theme = 'dark',
  icon,
  iconPosition = 'left',
  loading = false,
  className = '',
  disabled,
  ...props
}) => {
  const baseStyles =
    theme === 'light'
      ? 'inline-flex items-center justify-center font-medium rounded-lg transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-[#1F6F5C]/40 focus:ring-offset-2 focus:ring-offset-[#FAFAF8] disabled:opacity-50 disabled:cursor-not-allowed select-none'
      : 'inline-flex items-center justify-center font-medium rounded-xl transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-[#0B1220] disabled:opacity-50 disabled:cursor-not-allowed select-none'

  const darkVariants = {
    primary:
      'bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold shadow-glow-cyan-sm hover:shadow-glow-cyan focus:ring-cyan-400 active:scale-[0.98]',
    secondary:
      'bg-[#142038] hover:bg-[#1A2946] text-slate-100 border border-[#1E2D4A] hover:border-cyan-500/40 focus:ring-sky-500 active:scale-[0.98]',
    outline:
      'bg-transparent hover:bg-cyan-500/10 text-cyan-400 border border-cyan-500/40 hover:border-cyan-400 focus:ring-cyan-400',
    ghost:
      'bg-transparent hover:bg-[#142038] text-slate-300 hover:text-white focus:ring-slate-500',
    danger:
      'bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/30 focus:ring-rose-500',
  }

  const lightVariants = {
    primary:
      'bg-[#1F6F5C] hover:bg-[#185849] text-white font-semibold border border-[#1F6F5C]',
    secondary:
      'bg-white hover:bg-[#F3F3EF] text-[#1A1A1A] border border-[#E5E5E0]',
    outline:
      'bg-transparent hover:bg-[#1F6F5C]/5 text-[#1F6F5C] border border-[#1F6F5C]',
    ghost:
      'bg-transparent hover:bg-[#EFEFEA] text-[#1A1A1A]',
    danger:
      'bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200',
  }

  const variants = theme === 'light' ? lightVariants : darkVariants

  const sizes = {
    sm: 'text-xs px-3 py-1.5 gap-1.5',
    md: 'text-sm px-4 py-2.5 gap-2',
    lg: 'text-sm px-5 py-3 gap-2',
  }

  return (
    <button
      className={`${baseStyles} ${variants[variant]} ${sizes[size]} ${className}`}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? (
        <svg
          className="animate-spin -ml-1 mr-2 h-4 w-4 text-current"
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
        >
          <circle
            className="opacity-25"
            cx="12"
            cy="12"
            r="10"
            stroke="currentColor"
            strokeWidth="4"
          />
          <path
            className="opacity-75"
            fill="currentColor"
            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
          />
        </svg>
      ) : (
        icon && iconPosition === 'left' && <span className="inline-flex shrink-0">{icon}</span>
      )}
      <span>{children}</span>
      {!loading && icon && iconPosition === 'right' && (
        <span className="inline-flex shrink-0">{icon}</span>
      )}
    </button>
  )
}
