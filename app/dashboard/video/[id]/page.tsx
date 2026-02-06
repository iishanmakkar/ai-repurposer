'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useParams, useRouter } from 'next/navigation'
import toast from 'react-hot-toast'

export default function VideoResultsPage() {
  const params = useParams()
  const router = useRouter()
  const videoId = params.id as string

  const [video, setVideo] = useState<any>(null)
  const [clips, setClips] = useState<any[]>([])
  const [posts, setPosts] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [copiedId, setCopiedId] = useState<string | null>(null)

  useEffect(() => {
    loadVideoData()
  }, [videoId])

  async function loadVideoData() {
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) return

    // Ownership enforced: filter by user_id
    const { data: videoData } = await supabase
      .from('videos')
      .select('*')
      .eq('id', videoId)
      .eq('user_id', user.id)
      .single()

    setVideo(videoData)

    if (!videoData) {
      setLoading(false)
      return
    }

    const { data: clipsData } = await supabase
      .from('clips')
      .select('*')
      .eq('video_id', videoId)
      .order('start_time', { ascending: true })

    setClips(clipsData || [])

    const { data: postsData } = await supabase
      .from('social_posts')
      .select('*')
      .eq('video_id', videoId)

    setPosts(postsData || [])
    setLoading(false)
  }

  function formatTime(seconds: number) {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  function copyToClipboard(text: string, id: string) {
    navigator.clipboard.writeText(text)
    setCopiedId(id)
    setTimeout(() => setCopiedId(null), 2000)
  }

  // ================= EXPORT PPT =================
  async function handleExportPPT() {
    try {
      toast.loading('Generating PowerPoint...', { id: 'ppt' })

      const response = await fetch('/api/export-ppt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ videoId }),
      })

      if (!response.ok) throw new Error('Export failed')

      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)

      const a = document.createElement('a')
      a.href = url
      a.download = `${video.title}.pptx`
      document.body.appendChild(a)
      a.click()

      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)

      toast.success('PowerPoint downloaded!', { id: 'ppt' })
    } catch {
      toast.error('Failed to export PowerPoint', { id: 'ppt' })
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
      </div>
    )
  }

  if (!video) return <div>Video not found</div>

  if (video.status === 'processing') {
    return (
      <div className="text-center py-20">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto mb-4"></div>
        <p className="text-xl font-semibold">Processing your video...</p>
        <button
          onClick={loadVideoData}
          className="mt-4 text-purple-600 hover:text-purple-700"
        >
          Refresh
        </button>
      </div>
    )
  }

  if (video.status === 'failed') {
    return (
      <div className="bg-red-50 border border-red-200 rounded-xl p-8 text-center">
        <p className="text-red-700 text-xl font-semibold mb-2">
          Processing Failed
        </p>
        <button
          onClick={() => router.push('/dashboard')}
          className="mt-4 bg-red-600 text-white px-6 py-2 rounded-lg"
        >
          Back to Dashboard
        </button>
      </div>
    )
  }

  const twitterPost = posts.find((p) => p.platform === 'twitter')
  const linkedinPost = posts.find((p) => p.platform === 'linkedin')

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      {/* ================= HEADER ================= */}
      <div className="flex justify-between items-center">
        <button
          onClick={() => router.push('/dashboard')}
          className="text-purple-600 hover:text-purple-700"
        >
          &larr; Back to Dashboard
        </button>

        <button
          onClick={handleExportPPT}
          className="bg-orange-600 text-white px-6 py-2 rounded-lg hover:bg-orange-700 flex items-center space-x-2"
        >
          <span>Export to PowerPoint</span>
        </button>
      </div>

      <div>
        <h1 className="text-3xl font-bold">{video.title}</h1>
        <a
          href={video.youtube_url}
          target="_blank"
          rel="noopener noreferrer"
          className="text-sm text-blue-600 hover:underline"
        >
          {video.youtube_url}
        </a>
      </div>

      {/* ================= SUMMARY ================= */}
      {video.summary && (
        <div className="bg-gradient-to-br from-blue-50 to-purple-50 rounded-xl shadow-lg p-6">
          <h2 className="text-2xl font-bold mb-4">Video Summary</h2>

          {video.tldr && (
            <div className="mb-6 bg-white rounded-lg p-4">
              <h3 className="font-semibold mb-2">TL;DR</h3>
              <p>{video.tldr}</p>
            </div>
          )}

          {(() => {
            const s = video.summary
            return (
              <div className="space-y-4">
                {s.mainTopic && (
                  <div className="bg-white p-4 rounded">
                    <h3 className="font-semibold mb-1">Main Topic</h3>
                    <p>{s.mainTopic}</p>
                  </div>
                )}

                {Array.isArray(s.keyPoints) && s.keyPoints.length > 0 && (
                  <div className="bg-white p-4 rounded">
                    <h3 className="font-semibold mb-1">Key Points</h3>
                    <ul className="list-disc list-inside">
                      {s.keyPoints.map((p: string, i: number) => (
                        <li key={i}>{p}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {Array.isArray(s.keyTakeaways) &&
                  s.keyTakeaways.length > 0 && (
                    <div className="bg-white p-4 rounded">
                      <h3 className="font-semibold mb-1">Key Takeaways</h3>
                      <ul className="list-disc list-inside">
                        {s.keyTakeaways.map((p: string, i: number) => (
                          <li key={i}>{p}</li>
                        ))}
                      </ul>
                    </div>
                  )}
              </div>
            )
          })()}
        </div>
      )}

      {/* ================= CLIPS ================= */}
      <div>
        <h2 className="text-2xl font-bold mb-4">
          {clips.length} Viral Clips
        </h2>

        {clips.map((clip) => (
          <div key={clip.id} className="bg-white p-6 rounded-xl shadow mb-4">
            <div className="flex justify-between mb-2">
              <span className="text-sm bg-purple-100 px-3 py-1 rounded">
                {formatTime(clip.start_time)} &ndash;{' '}
                {formatTime(clip.end_time)}
              </span>
              <button
                onClick={() => copyToClipboard(clip.caption, clip.id)}
                className="text-sm text-purple-600"
              >
                {copiedId === clip.id ? 'Copied' : 'Copy'}
              </button>
            </div>
            <h3 className="font-semibold">{clip.caption}</h3>
            <p className="text-sm text-gray-600">{clip.hook}</p>
          </div>
        ))}
      </div>

      {/* ================= SOCIAL POSTS ================= */}
      <div className="grid md:grid-cols-2 gap-6">
        {twitterPost && (
          <div className="bg-white p-6 rounded-xl shadow">
            <h2 className="font-bold mb-3">Twitter Thread</h2>
            {(() => {
              try {
                const tweets = JSON.parse(twitterPost.content)
                return Array.isArray(tweets)
                  ? tweets.map((t: string, i: number) => (
                      <p
                        key={i}
                        className="bg-gray-50 p-3 rounded mb-2 text-sm"
                      >
                        {t}
                      </p>
                    ))
                  : null
              } catch {
                return (
                  <p className="bg-gray-50 p-3 rounded text-sm">
                    {twitterPost.content}
                  </p>
                )
              }
            })()}
          </div>
        )}

        {linkedinPost && (
          <div className="bg-white p-6 rounded-xl shadow">
            <h2 className="font-bold mb-3">LinkedIn Post</h2>
            <pre className="whitespace-pre-wrap bg-gray-50 p-4 rounded text-sm">
              {linkedinPost.content}
            </pre>
          </div>
        )}
      </div>

      {/* ================= TRANSCRIPT ================= */}
      {video.transcript && (
        <div className="bg-white p-6 rounded-xl shadow">
          <h2 className="font-bold mb-3">Full Transcript</h2>
          <div className="max-h-96 overflow-y-auto bg-gray-50 p-4 rounded text-sm">
            {video.transcript}
          </div>
        </div>
      )}
    </div>
  )
}
