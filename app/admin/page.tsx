'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'

export default function AdminPage() {
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalVideos: 0,
    activeSubscriptions: 0,
    revenue: 0,
  })
  const [authorized, setAuthorized] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    checkAdminAndLoad()
  }, [])

  async function checkAdminAndLoad() {
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      setLoading(false)
      return
    }

    // Double-check admin role on client side
    // (middleware already enforces this, but defense-in-depth)
    const { data: profile } = await supabase
      .from('user_profiles')
      .select('role')
      .eq('user_id', user.id)
      .single()

    if (!profile || profile.role !== 'admin') {
      setLoading(false)
      return
    }

    setAuthorized(true)
    await loadStats()
  }

  async function loadStats() {
    const { count: userCount } = await supabase
      .from('user_credits')
      .select('*', { count: 'exact', head: true })

    const { count: videoCount } = await supabase
      .from('videos')
      .select('*', { count: 'exact', head: true })

    const { count: paidCount } = await supabase
      .from('user_credits')
      .select('*', { count: 'exact', head: true })
      .neq('plan', 'free')

    setStats({
      totalUsers: userCount || 0,
      totalVideos: videoCount || 0,
      activeSubscriptions: paidCount || 0,
      revenue: (paidCount || 0) * 999,
    })
    setLoading(false)
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl">Loading...</div>
      </div>
    )
  }

  if (!authorized) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-red-600 mb-2">
            Access Denied
          </h1>
          <p className="text-gray-600">
            You do not have permission to view this page.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-4xl font-bold mb-8">Admin Dashboard</h1>

        <div className="grid md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-xl shadow p-6">
            <p className="text-gray-600 mb-2">Total Users</p>
            <p className="text-4xl font-bold text-purple-600">
              {stats.totalUsers}
            </p>
          </div>

          <div className="bg-white rounded-xl shadow p-6">
            <p className="text-gray-600 mb-2">Total Videos</p>
            <p className="text-4xl font-bold text-blue-600">
              {stats.totalVideos}
            </p>
          </div>

          <div className="bg-white rounded-xl shadow p-6">
            <p className="text-gray-600 mb-2">Active Subs</p>
            <p className="text-4xl font-bold text-green-600">
              {stats.activeSubscriptions}
            </p>
          </div>

          <div className="bg-white rounded-xl shadow p-6">
            <p className="text-gray-600 mb-2">Monthly Revenue</p>
            <p className="text-4xl font-bold text-yellow-600">
              ₹{stats.revenue}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
