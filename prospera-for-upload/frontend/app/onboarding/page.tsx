'use client'
import { useState } from 'react'
import axios from 'axios'

export default function OnboardingPage() {
  const [url, setUrl] = useState('')
  const [profile, setProfile] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const res = await axios.post(`${process.env.NEXT_PUBLIC_API_URL}/api/company/analyze-url`, { url })
      setProfile(res.data)
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Analysis failed')
    }
    setLoading(false)
  }

  return (
    <div className="max-w-md mx-auto mt-20 p-6 bg-white rounded shadow">
      <h1 className="text-2xl font-bold mb-4">Company Onboarding</h1>
      <form onSubmit={handleAnalyze} className="space-y-4">
        <input
          type="url"
          placeholder="Company Website URL"
          className="w-full border p-2 rounded"
          value={url}
          onChange={e => setUrl(e.target.value)}
          required
        />
        <button type="submit" className="w-full bg-blue-600 text-white p-2 rounded" disabled={loading}>
          {loading ? 'Analyzing...' : 'Analyze'}
        </button>
      </form>
      {error && <p className="mt-4 text-center text-red-500">{error}</p>}
      {profile && (
        <div className="mt-6">
          <h2 className="text-lg font-semibold">Detected Profile</h2>
          <pre className="bg-gray-100 p-2 rounded mt-2">{JSON.stringify(profile, null, 2)}</pre>
        </div>
      )}
    </div>
  )
}
