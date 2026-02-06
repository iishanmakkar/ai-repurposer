'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import Link from 'next/link'

export default function VideosList() {
  const [videos, setVideos] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadVideos()
  }, [])

  async function loadVideos() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const { data } = await supabase
      .from('videos')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })

    setVideos(data || [])
    setLoading(false)
  }

  if (loading) {
    return <div className="text-center py-8">Loading videos...</div>
  }

  if (videos.length === 0) {
    return (
      <div className="bg-white rounded-xl shadow-lg p-12 text-center">
        <div className="text-6xl mb-4">🎬</div>
        <h3 className="text-xl font-semibold mb-2">No videos yet</h3>
        <p className="text-gray-600">
          Upload your first video to get started!
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold mb-4">Your Videos</h2>
      {videos.map((video) => (
        <Link
          key={video.id}
          href={`/dashboard/video/${video.id}`}
          className="block bg-white rounded-xl shadow-lg p-6 hover:shadow-xl transition"
        >
          <div className="flex justify-between items-start">
            <div className="flex-1">
              <h3 className="font-semibold text-lg mb-2">
                {video.title || 'Untitled Video'}
              </h3>
              <p className="text-sm text-gray-600 mb-2">
                {video.youtube_url}
              </p>
              <p className="text-xs text-gray-500">
                {new Date(video.created_at).toLocaleDateString()}
              </p>
            </div>
            <div>
              {video.status === 'processing' && (
                <span className="bg-yellow-100 text-yellow-800 px-3 py-1 rounded-full text-sm">
                  Processing...
                </span>
              )}
              {video.status === 'completed' && (
                <span className="bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm">
                  Ready
                </span>
              )}
              {video.status === 'failed' && (
                <span className="bg-red-100 text-red-800 px-3 py-1 rounded-full text-sm">
                  Failed
                </span>
              )}
            </div>
          </div>
        </Link>
      ))}
    </div>
  )
}