'use client'

import { useState } from 'react'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'
import { isValidYoutubeUrl } from '@/lib/validation'

interface VideoUploadProps {
  onUploadComplete: () => void
}

export default function VideoUpload({ onUploadComplete }: VideoUploadProps) {
  const [youtubeUrl, setYoutubeUrl] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [progress, setProgress] = useState('')
  const [showUpgrade, setShowUpgrade] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    setProgress('Checking your credits...')
    setShowUpgrade(false)

    try {
      // Get current user
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (!user) throw new Error('Not authenticated')

      // Check user credits
      const { data: credits } = await supabase
        .from('user_credits')
        .select('*')
        .eq('user_id', user.id)
        .single()

      if (!credits) throw new Error('Credits not found')

      // 🔒 CREDIT CHECK + UX
      if (!credits.free_video_used) {
        setProgress('Processing your FREE video...')
      } else if (credits.videos_remaining > 0) {
        setProgress('Processing video...')
      } else {
        // 👉 Show upgrade UI instead of error
        setShowUpgrade(true)
        setLoading(false)
        setProgress('')
        return
      }

      // Validate YouTube URL
      if (!isValidYoutubeUrl(youtubeUrl)) {
        throw new Error('Please enter a valid YouTube URL')
      }

      setProgress('Creating video record...')

      // Create video record
      const { data: video, error: videoError } = await supabase
        .from('videos')
        .insert({
          user_id: user.id,
          youtube_url: youtubeUrl,
          status: 'processing',
        })
        .select()
        .single()

      if (videoError) throw videoError

      setProgress('Starting AI processing...')

      // Call API
      const response = await fetch('/api/process-video', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          videoId: video.id,
          youtubeUrl,
        }),
      })

      const result = await response.json()
      if (!response.ok) throw new Error(result.error)

      // Credits are decremented server-side by the API route (atomic RPC).
      // Do NOT update credits from the client — that would cause a double decrement.

      setProgress('Complete!')
      setTimeout(() => {
        onUploadComplete()
        setYoutubeUrl('')
        setProgress('')
      }, 2000)
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  // 🎉 UPGRADE CTA UI
  if (showUpgrade) {
    return (
      <div className="bg-gradient-to-r from-purple-500 to-blue-500 text-white rounded-xl p-8 text-center">
        <h3 className="text-2xl font-bold mb-4">
          🎉 You've used your free video!
        </h3>
        <p className="mb-6">
          Upgrade now to process unlimited videos every month
        </p>
        <Link
          href="/pricing"
          className="inline-block bg-white text-purple-600 px-8 py-3 rounded-lg font-semibold hover:bg-gray-100"
        >
          View Plans →
        </Link>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-xl shadow-lg p-8">
      <h2 className="text-2xl font-bold mb-6">Upload Your Video</h2>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div>
          <label className="block text-sm font-medium mb-2">
            YouTube URL
          </label>
          <input
            type="url"
            value={youtubeUrl}
            onChange={(e) => setYoutubeUrl(e.target.value)}
            placeholder="https://www.youtube.com/watch?v=..."
            className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-purple-500 outline-none"
            required
            disabled={loading}
          />
          <p className="mt-2 text-sm text-gray-500">
            Paste any YouTube video URL (public videos only)
          </p>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
            {error}
          </div>
        )}

        {progress && (
          <div className="bg-blue-50 border border-blue-200 text-blue-700 px-4 py-3 rounded-lg">
            {progress}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-purple-600 text-white py-3 rounded-lg font-semibold hover:bg-purple-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
        >
          {loading ? 'Processing...' : 'Process Video'}
        </button>
      </form>

      <div className="mt-6 p-4 bg-purple-50 rounded-lg">
        <h3 className="font-semibold mb-2">What you'll get:</h3>
        <ul className="space-y-1 text-sm text-gray-700">
          <li>✓ Full transcript</li>
          <li>✓ 5–10 viral clip suggestions with timestamps</li>
          <li>✓ Captions with hooks</li>
          <li>✓ Twitter thread</li>
          <li>✓ LinkedIn post</li>
        </ul>
      </div>
    </div>
  )
}
