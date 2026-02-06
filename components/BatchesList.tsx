'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import Link from 'next/link'

export default function BatchesList() {
  const [batches, setBatches] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadBatches()
    
    // Set up real-time subscription for batch updates
    const channel = supabase
      .channel('batches')
      .on('postgres_changes', 
        { event: '*', schema: 'public', table: 'batches' },
        () => loadBatches()
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [])

  async function loadBatches() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const { data } = await supabase
      .from('batches')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(10)

    setBatches(data || [])
    setLoading(false)
  }

  if (loading) {
    return <div>Loading batches...</div>
  }

  if (batches.length === 0) {
    return null
  }

  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold">Recent Batches</h2>
      {batches.map((batch) => {
        const progress = batch.total_videos > 0 
          ? Math.round(((batch.completed_videos + batch.failed_videos) / batch.total_videos) * 100)
          : 0

        return (
          <Link
            key={batch.id}
            href={`/dashboard/batch/${batch.id}`}
            className="block bg-white rounded-xl shadow-lg p-6 hover:shadow-xl transition"
          >
            <div className="flex justify-between items-start mb-4">
              <div>
                <h3 className="font-semibold text-lg">{batch.name}</h3>
                <p className="text-sm text-gray-600">
                  {batch.total_videos} videos • {new Date(batch.created_at).toLocaleDateString()}
                </p>
              </div>
              <div>
                {batch.status === 'processing' && (
                  <span className="bg-yellow-100 text-yellow-800 px-3 py-1 rounded-full text-sm">
                    Processing...
                  </span>
                )}
                {batch.status === 'completed' && (
                  <span className="bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm">
                    Completed
                  </span>
                )}
                {batch.status === 'failed' && (
                  <span className="bg-red-100 text-red-800 px-3 py-1 rounded-full text-sm">
                    Failed
                  </span>
                )}
              </div>
            </div>

            {/* Progress Bar */}
            <div className="mb-2">
              <div className="flex justify-between text-sm text-gray-600 mb-1">
                <span>Progress</span>
                <span>{progress}%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className="bg-purple-600 h-2 rounded-full transition-all"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>

            <div className="flex space-x-4 text-sm">
              <span className="text-green-600">
                ✓ {batch.completed_videos} completed
              </span>
              {batch.failed_videos > 0 && (
                <span className="text-red-600">
                  ✗ {batch.failed_videos} failed
                </span>
              )}
              {batch.status === 'processing' && (
                <span className="text-gray-600">
                  ⏳ {batch.total_videos - batch.completed_videos - batch.failed_videos} pending
                </span>
              )}
            </div>
          </Link>
        )
      })}
    </div>
  )
}