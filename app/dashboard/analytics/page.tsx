'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { getDailyStats, getUserAnalytics } from '@/lib/analytics'

export default function AnalyticsPage() {
  const [stats, setStats] = useState<any>(null)
  const [dailyData, setDailyData] = useState<any[]>([])
  const [timeRange, setTimeRange] = useState(30) // days
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadAnalytics()
  }, [timeRange])

  async function loadAnalytics() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const [analyticsData, dailyStats] = await Promise.all([
      getUserAnalytics(user.id),
      getDailyStats(user.id, timeRange)
    ])

    setStats(analyticsData)
    setDailyData(dailyStats)
    setLoading(false)
  }

  if (loading) {
    return <div>Loading analytics...</div>
  }

  // Calculate growth
  const previousPeriodVideos = dailyData.slice(0, Math.floor(dailyData.length / 2))
    .reduce((sum, day) => sum + day.videos_processed, 0)
  const currentPeriodVideos = dailyData.slice(Math.floor(dailyData.length / 2))
    .reduce((sum, day) => sum + day.videos_processed, 0)
  const growth = previousPeriodVideos > 0 
    ? ((currentPeriodVideos - previousPeriodVideos) / previousPeriodVideos) * 100 
    : 0

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-4xl font-bold mb-2">Analytics Dashboard</h1>
          <p className="text-gray-600">
            Track your usage and performance metrics.
          </p>
        </div>

        <select
          value={timeRange}
          onChange={(e) => setTimeRange(Number(e.target.value))}
          className="px-4 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 outline-none"
        >
          <option value={7}>Last 7 days</option>
          <option value={30}>Last 30 days</option>
          <option value={90}>Last 90 days</option>
        </select>
      </div>

      {/* KPI Cards */}
      <div className="grid md:grid-cols-4 gap-6">
        <div className="bg-gradient-to-br from-blue-500 to-blue-600 text-white rounded-xl p-6">
          <p className="text-blue-100 mb-1">Total Videos</p>
          <p className="text-4xl font-bold mb-2">{stats.totalVideos}</p>
          <p className="text-sm text-blue-100">All time</p>
        </div>

        <div className="bg-gradient-to-br from-green-500 to-green-600 text-white rounded-xl p-6">
          <p className="text-green-100 mb-1">This Month</p>
          <p className="text-4xl font-bold mb-2">{stats.monthVideos}</p>
          <p className="text-sm text-green-100">
            {growth > 0 ? '↑' : '↓'} {Math.abs(growth).toFixed(1)}% vs last period
          </p>
        </div>

        <div className="bg-gradient-to-br from-purple-500 to-purple-600 text-white rounded-xl p-6">
          <p className="text-purple-100 mb-1">Total Clips</p>
          <p className="text-4xl font-bold mb-2">{stats.totalClips}</p>
          <p className="text-sm text-purple-100">
            Avg {stats.totalVideos > 0 ? (stats.totalClips / stats.totalVideos).toFixed(1) : 0} per video
          </p>
        </div>

        <div className="bg-gradient-to-br from-orange-500 to-orange-600 text-white rounded-xl p-6">
          <p className="text-orange-100 mb-1">Time Saved</p>
          <p className="text-4xl font-bold mb-2">{stats.totalVideos * 8}h</p>
          <p className="text-sm text-orange-100">
            ≈ ₹{(stats.totalVideos * 4000).toLocaleString()} saved
          </p>
        </div>
      </div>

      {/* Chart */}
      <div className="bg-white rounded-xl shadow-lg p-6">
        <h2 className="text-2xl font-bold mb-6">Videos Processed Over Time</h2>
        
        <div className="h-64 flex items-end justify-between space-x-2">
          {dailyData.map((day, i) => {
            const maxValue = Math.max(...dailyData.map(d => d.videos_processed), 1)
            const height = (day.videos_processed / maxValue) * 100
            
            return (
              <div key={i} className="flex-1 flex flex-col items-center">
                <div
                  className="w-full bg-purple-500 rounded-t hover:bg-purple-600 transition-all cursor-pointer"
                  style={{ height: `${height}%` }}
                  title={`${day.videos_processed} videos on ${new Date(day.date).toLocaleDateString()}`}
                />
                <p className="text-xs text-gray-500 mt-2">
                  {new Date(day.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                </p>
              </div>
            )
          })}
        </div>
      </div>

      {/* Clips Chart */}
      <div className="bg-white rounded-xl shadow-lg p-6">
        <h2 className="text-2xl font-bold mb-6">Clips Generated</h2>
        
        <div className="h-64 flex items-end justify-between space-x-2">
          {dailyData.map((day, i) => {
            const maxValue = Math.max(...dailyData.map(d => d.clips_generated), 1)
            const height = (day.clips_generated / maxValue) * 100
            
            return (
              <div key={i} className="flex-1 flex flex-col items-center">
                <div
                  className="w-full bg-green-500 rounded-t hover:bg-green-600 transition-all cursor-pointer"
                  style={{ height: `${height}%` }}
                  title={`${day.clips_generated} clips on ${new Date(day.date).toLocaleDateString()}`}
                />
                <p className="text-xs text-gray-500 mt-2">
                  {new Date(day.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                </p>
              </div>
            )
          })}
        </div>
      </div>

      {/* Recent Activity */}
      <div className="bg-white rounded-xl shadow-lg p-6">
        <h2 className="text-2xl font-bold mb-6">Recent Activity</h2>
        
        <div className="space-y-3">
          {stats.recentVideos.map((video: any) => (
            <div key={video.id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50">
              <div className="flex-1">
                <p className="font-medium">{video.title || 'Untitled'}</p>
                <p className="text-sm text-gray-600">
                  {new Date(video.created_at).toLocaleDateString()} at {new Date(video.created_at).toLocaleTimeString()}
                </p>
              </div>
              <span className={`px-3 py-1 rounded-full text-sm ${
                video.status === 'completed' ? 'bg-green-100 text-green-800' :
                video.status === 'processing' ? 'bg-yellow-100 text-yellow-800' :
                'bg-red-100 text-red-800'
              }`}>
                {video.status}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Performance Insights */}
      <div className="grid md:grid-cols-2 gap-6">
        <div className="bg-gradient-to-br from-indigo-50 to-purple-50 rounded-xl p-6">
          <h3 className="text-xl font-bold mb-4">💡 Insights</h3>
          <ul className="space-y-3">
            <li className="flex items-start space-x-2">
              <span className="text-green-500">✓</span>
              <span className="text-sm">
                Your content creation is {growth > 0 ? 'growing' : 'stable'} compared to last period
              </span>
            </li>
            <li className="flex items-start space-x-2">
              <span className="text-green-500">✓</span>
              <span className="text-sm">
                Average {stats.totalVideos > 0 ? (stats.totalClips / stats.totalVideos).toFixed(1) : 0} clips per video - 
                {stats.totalVideos > 0 && stats.totalClips / stats.totalVideos > 7 ? ' excellent!' : ' keep improving!'}
              </span>
            </li>
            <li className="flex items-start space-x-2">
              <span className="text-green-500">✓</span>
              <span className="text-sm">
                You've saved approximately {stats.totalVideos * 8} hours of manual editing work
              </span>
            </li>
          </ul>
        </div>

        <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl p-6">
          <h3 className="text-xl font-bold mb-4">🎯 Recommendations</h3>
          <ul className="space-y-3">
            {stats.monthVideos < 10 && (
              <li className="flex items-start space-x-2">
                <span className="text-blue-500">→</span>
                <span className="text-sm">
                  Process more videos this month to maximize your subscription value
                </span>
              </li>
            )}
            <li className="flex items-start space-x-2">
              <span className="text-blue-500">→</span>
              <span className="text-sm">
                Try batch processing to handle multiple videos at once
              </span>
            </li>
            <li className="flex items-start space-x-2">
              <span className="text-blue-500">→</span>
              <span className="text-sm">
                Use the API to integrate with your existing workflow
              </span>
            </li>
          </ul>
        </div>
      </div>

      {/* Export Options */}
      <div className="bg-white rounded-xl shadow-lg p-6">
        <h2 className="text-2xl font-bold mb-4">Export Analytics</h2>
        <p className="text-gray-600 mb-4">
          Download your analytics data for further analysis.
        </p>
        <div className="flex space-x-3">
          <button className="bg-purple-600 text-white px-6 py-2 rounded-lg hover:bg-purple-700">
            Export as CSV
          </button>
          <button className="bg-gray-600 text-white px-6 py-2 rounded-lg hover:bg-gray-700">
            Export as PDF
          </button>
        </div>
      </div>
    </div>
  )
}