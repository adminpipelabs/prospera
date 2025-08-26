import React from 'react'

export default function IndustrySettings({ industries, onChange }: { industries: string[], onChange: (inds: string[]) => void }) {
  return (
    <div>
      <h3 className="font-semibold mb-2">Industries</h3>
      <div className="flex flex-wrap gap-2">
        {industries.map(ind => (
          <span key={ind} className="bg-blue-100 text-blue-700 px-2 py-1 rounded text-xs">{ind}</span>
        ))}
      </div>
      {/* Add controls for editing if needed */}
    </div>
  )
}
