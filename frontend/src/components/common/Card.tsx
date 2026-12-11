import React, { ReactNode } from 'react'

export interface CardProps {
  children: ReactNode
  className?: string
  hoverGlow?: boolean
  onClick?: () => void
}

export const Card: React.FC<CardProps> = ({
  children,
  className = '',
  hoverGlow = false,
  onClick,
}) => {
  return (
    <div
      onClick={onClick}
      className={`bg-[#0F182A] border border-[#1A2946] rounded-2xl p-6 shadow-card-subtle transition-all duration-200 ${
        hoverGlow
          ? 'hover:border-cyan-500/40 hover:shadow-glow-cyan-sm cursor-pointer'
          : ''
      } ${className}`}
    >
      {children}
    </div>
  )
}
