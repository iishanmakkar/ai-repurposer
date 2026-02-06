'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'

export default function UsageChart() {
  const [stats, setStats] = useState({
    videosThisMonth: 0,
    totalVideos: 0,
    hoursProcessed: 0
  })

  useEffect(() => {
    loadStats()
  }, [])

  async function loadStats() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    // Get videos this month
    const startOfMonth = new Date()
    startOfMonth.setDate(1)
    startOfMonth.setHours(0, 0, 0, 0)

    const { count: monthCount } = await supabase
      .from('videos')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .gte('created_at', startOfMonth.toISOString())

    // Get all videos
    const { count: totalCount } = await supabase
      .from('videos')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', user.id)

    setStats({
      videosThisMonth: monthCount || 0,
      totalVideos: totalCount || 0,
      hoursProcessed: Math.floor((totalCount || 0) * 0.25) // Estimate
    })
  }

  return (
    <div className="bg-white rounded-xl shadow-lg p-6">
      <h2 className="text-2xl font-bold mb-6">Your Usage</h2>
      
      <div className="grid grid-cols-3 gap-4">
        <div className="text-center">
          <p className="text-4xl font-bold text-purple-600">
            {stats.videosThisMonth}
          </p>
          <p className="text-sm text-gray-600 mt-1">Videos This Month</p>
        </div>

        <div className="text-center">
          <p className="text-4xl font-bold text-blue-600">
            {stats.totalVideos}
          </p>
          <p className="text-sm text-gray-600 mt-1">Total Videos</p>
        </div>

        <div className="text-center">
          <p className="text-4xl font-bold text-green-600">
            {stats.hoursProcessed}
          </p>
          <p className="text-sm text-gray-600 mt-1">Hours Saved</p>
        </div>
      </div>
    </div>
  )
}