'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import Link from 'next/link'

export default function CreditsDisplay() {
  const [credits, setCredits] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadCredits()
  }, [])

  async function loadCredits() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const { data } = await supabase
      .from('user_credits')
      .select('*')
      .eq('user_id', user.id)
      .single()

    setCredits(data)
    setLoading(false)
  }

  if (loading) return <div>Loading...</div>

  const isFreeUser = !credits?.free_video_used
  const hasCredits = credits?.videos_remaining > 0

  return (
    <div className="bg-gradient-to-r from-purple-500 to-blue-500 text-white rounded-xl shadow-lg p-6">
      <div className="flex justify-between items-center">
        <div>
          <h3 className="text-lg font-semibold mb-1">Your Plan</h3>
          {isFreeUser ? (
            <div>
              <p className="text-2xl font-bold">1 FREE Video</p>
              <p className="text-sm opacity-90">No credit card required</p>
            </div>
          ) : (
            <div>
              <p className="text-2xl font-bold">{credits?.plan || 'Free'}</p>
              <p className="text-sm opacity-90">
                {hasCredits 
                  ? `${credits.videos_remaining} videos remaining`
                  : 'No credits remaining'
                }
              </p>
            </div>
          )}
        </div>
        
        {!isFreeUser && !hasCredits && (
          <Link
            href="/pricing"
            className="bg-white text-purple-600 px-6 py-2 rounded-lg font-semibold hover:bg-gray-100"
          >
            Upgrade
          </Link>
        )}
      </div>

      {!isFreeUser && (
        <div className="mt-4 pt-4 border-t border-white/20">
          <p className="text-sm opacity-90">
            Want more videos? Upgrade to process 10-100 videos/month
          </p>
        </div>
      )}
    </div>
  )
}