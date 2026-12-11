import React from 'react'
import { Info } from 'lucide-react'

interface SamplePreviewBannerProps {
  moduleName: string
  description?: string
}

export const SamplePreviewBanner: React.FC<SamplePreviewBannerProps> = ({
  moduleName,
  description = 'This module displays sample preview data. Live backend persistence will be connected in an upcoming phase.',
}) => {
  return (
    <div className="flex items-start sm:items-center gap-3 px-4 py-3 rounded-xl bg-[#0F182A] border border-cyan-500/25 text-xs text-slate-300">
      <Info className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5 sm:mt-0" />
      <div className="flex-1 min-w-0">
        <span className="font-semibold text-cyan-300 uppercase tracking-wider text-[11px] mr-2">
          Sample Preview
        </span>
        <span className="text-slate-300">
          {moduleName}: {description}
        </span>
      </div>
    </div>
  )
}
