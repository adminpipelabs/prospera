import React from 'react'
import LeadCard from './LeadCard'

export default function OpportunityFeed({ opportunities }: { opportunities: any[] }) {
  return (
    <div className="space-y-4">
      {opportunities.map((opp, idx) => (
        <LeadCard key={opp.id || idx} opportunity={opp} />
      ))}
    </div>
  )
}
