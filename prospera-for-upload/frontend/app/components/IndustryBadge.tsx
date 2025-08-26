import React from 'react'

export default function IndustryBadge({ industry }: { industry: string }) {
  return (
    <span className="inline-block bg-blue-200 text-blue-800 px-2 py-1 rounded text-xs font-semibold">
      {industry}
    </span>
  )
}
