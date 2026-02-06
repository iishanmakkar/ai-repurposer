'use client'

import { useState } from 'react'
import { supabase } from '@/lib/supabase'
import toast from 'react-hot-toast'

interface BatchUploadProps {
  onComplete: () => void
}

export default function BatchUpload({ onComplete }: BatchUploadProps) {
  const [urls, setUrls] = useState('')
  const [batchName, setBatchName] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleBatchSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)

    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('Not authenticated')

      // Parse URLs (one per line)
      const videoUrls = urls
        .split('\n')
        .map(url => url.trim())
        .filter(url => url.length > 0)

      if (videoUrls.length === 0) {
        throw new Error('Please enter at least one video URL')
      }

      if (videoUrls.length > 50) {
        throw new Error('Maximum 50 videos per batch')
      }

      // Check credits
      const { data: credits } = await supabase
        .from('user_credits')
        .select('*')
        .eq('user_id', user.id)
        .single()

      if (!credits || credits.videos_remaining < videoUrls.length) {
        throw new Error(`Not enough credits. You need ${videoUrls.length} videos but have ${credits?.videos_remaining || 0}`)
      }

      toast.loading('Creating batch...', { id: 'batch' })

      // Create batch
      const { data: batch, error: batchError } = await supabase
        .from('batches')
        .insert({
          user_id: user.id,
          name: batchName || `Batch ${new Date().toLocaleDateString()}`,
          total_videos: videoUrls.length,
          status: 'processing'
        })
        .select()
        .single()

      if (batchError) throw batchError

      // Create video records
      const videoRecords = videoUrls.map(url => ({
        user_id: user.id,
        youtube_url: url,
        batch_id: batch.id,
        status: 'queued'
      }))

      const { error: videosError } = await supabase
        .from('videos')
        .insert(videoRecords)

      if (videosError) throw videosError

      // Start processing in background
      fetch('/api/process-batch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ batchId: batch.id })
      })

      toast.success(`Batch created with ${videoUrls.length} videos!`, { id: 'batch' })
      
      setUrls('')
      setBatchName('')
      onComplete()

    } catch (error: any) {
      toast.error(error.message, { id: 'batch' })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="bg-white rounded-xl shadow-lg p-8">
      <h2 className="text-2xl font-bold mb-6">Batch Upload</h2>
      <p className="text-gray-600 mb-4">
        Process multiple videos at once. Enter one YouTube URL per line.
      </p>

      <form onSubmit={handleBatchSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium mb-2">
            Batch Name (Optional)
          </label>
          <input
            type="text"
            value={batchName}
            onChange={(e) => setBatchName(e.target.value)}
            placeholder="e.g., Weekly Content Batch"
            className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 outline-none"
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-2">
            YouTube URLs (one per line, max 50)
          </label>
          <textarea
            value={urls}
            onChange={(e) => setUrls(e.target.value)}
            placeholder="https://www.youtube.com/watch?v=...
https://www.youtube.com/watch?v=...
https://www.youtube.com/watch?v=..."
            rows={10}
            className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-purple-500 outline-none font-mono text-sm resize-none"
            required
          />
          <p className="text-sm text-gray-500 mt-1">
            {urls.split('\n').filter(u => u.trim().length > 0).length} videos
          </p>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-purple-600 text-white py-3 rounded-lg font-semibold hover:bg-purple-700 disabled:bg-gray-400"
        >
          {loading ? 'Creating Batch...' : 'Start Batch Processing'}
        </button>
      </form>
    </div>
  )
}