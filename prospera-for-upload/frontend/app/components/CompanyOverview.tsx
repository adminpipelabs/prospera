import React from 'react'

export default function CompanyOverview({ profile }: { profile: any }) {
  return (
    <div className="bg-white rounded shadow p-4">
      <h2 className="font-bold text-lg mb-2">{profile.name || profile.website_url}</h2>
      <div className="mb-2">
        <span className="font-semibold">Industry:</span> {profile.detected_industry}
      </div>
      <div className="mb-2">
        <span className="font-semibold">Target Markets:</span> {profile.target_markets}
      </div>
      <div className="mb-2">
        <span className="font-semibold">Company Size:</span> {profile.company_size}
      </div>
      <div>
        <span className="font-semibold">Analysis Data:</span>
        <pre className="bg-gray-100 p-2 rounded mt-1 text-xs">{profile.analysis_data}</pre>
      </div>
    </div>
  )
}
