import React from 'react'

export default function LeadCard({ opportunity }: { opportunity: any }) {
  return (
    <div className="bg-white rounded shadow p-4 flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <span className="font-bold text-lg">{opportunity.title}</span>
        {opportunity.industry && (
          <span className="ml-2 px-2 py-1 bg-blue-100 text-blue-700 rounded text-xs">
            {opportunity.industry}
          </span>
        )}
      </div>
      <p>{opportunity.description}</p>
      <div className="flex flex-wrap gap-2 text-sm">
        {opportunity.contact_email && (
          <span className="bg-gray-100 px-2 py-1 rounded">Contact: {opportunity.contact_email}</span>
        )}
        {opportunity.confidence_score && (
          <span className="bg-green-100 px-2 py-1 rounded">Score: {opportunity.confidence_score}</span>
        )}
        {opportunity.source && (
          <span className="bg-yellow-100 px-2 py-1 rounded">Source: {opportunity.source}</span>
        )}
      </div>
    </div>
  )
}
