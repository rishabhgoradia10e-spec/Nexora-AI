import React from 'react'

interface NexoraLogoProps {
  className?: string
}

export const NexoraLogo: React.FC<NexoraLogoProps> = ({ className = 'w-8 h-8' }) => {
  return (
    <img
      src="/nexora-logo.png"
      alt="Nexora AI"
      className={`object-contain select-none ${className}`}
    />
  )
}
