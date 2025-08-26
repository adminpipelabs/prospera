'use client'
import { useEffect, useState } from 'react'
import axios from 'axios'
import CompanyOverview from '../components/CompanyOverview'

export default function CompanyPage() {
  const [profile, setProfile] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const fetchProfile = async () => {
      setLoading(true)
      setError('')
      try {
        const res = await axios.get(`${process.env.NEXT_PUBLIC_API_URL}/api/company/profile`)
        setProfile(res.data)
      } catch (err: any) {
        setError(err.response?.data?.detail || 'Failed to load company profile')
      }
      setLoading(false)
    }
    fetchProfile()
  }, [])

  return (
    <div className="max-w-2xl mx-auto mt-10">
      <h1 className="text-2xl font-bold mb-6">Company Profile</h1>
      {loading && <p>Loading...</p>}
      {error && <p className="text-red-500">{error}</p>}
      {profile && <CompanyOverview profile={profile} />}
    </div>
  )
}
