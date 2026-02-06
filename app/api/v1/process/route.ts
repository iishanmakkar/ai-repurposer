import { NextRequest, NextResponse } from 'next/server'
import { validateApiKey } from '@/lib/api-keys'
import { createServerSupabaseClient, createAdminSupabaseClient } from '@/lib/supabase-server'
import { ratelimit } from '@/lib/ratelimit'
import { getVideoInfo, downloadAudio, cleanupFile } from '@/lib/ai/youtube'
import { transcribeAudio } from '@/lib/ai/deepgram'
import {
  findViralMoments,
  generateSocialPosts,
  generateVideoSummary,
  generateTLDR,
} from '@/lib/ai/groq'
import { isValidYoutubeUrl } from '@/lib/validation'
import path from 'path'
import fs from 'fs'
import os from 'os'
import crypto from 'crypto'

export async function POST(request: NextRequest) {
  try {
    // Get API key from header
    const apiKey = request.headers.get('X-API-Key')

    if (!apiKey) {
      return NextResponse.json(
        { error: 'API key required' },
        { status: 401 }
      )
    }

    // Validate API key (uses admin client to bypass RLS — no user session)
    const adminClient = createAdminSupabaseClient()
    const keyData = await validateApiKey(apiKey, adminClient)

    if (!keyData) {
      return NextResponse.json(
        { error: 'Invalid API key' },
        { status: 401 }
      )
    }

    // Rate limit by API key user
    const { success: rateLimitOk } = await ratelimit.limit(
      `api_${keyData.user_id}`
    )
    if (!rateLimitOk) {
      return NextResponse.json(
        { error: 'Rate limit exceeded. Please try again later.' },
        { status: 429 }
      )
    }

    // Get request data
    const { youtube_url, webhook_url } = await request.json()

    if (!youtube_url) {
      return NextResponse.json(
        { error: 'youtube_url is required' },
        { status: 400 }
      )
    }

    if (!isValidYoutubeUrl(youtube_url)) {
      return NextResponse.json(
        { error: 'Invalid YouTube URL' },
        { status: 400 }
      )
    }

    // Check + atomically decrement user credits
    const supabase = await createServerSupabaseClient()

    const { data: credits } = await supabase
      .from('user_credits')
      .select('videos_remaining')
      .eq('user_id', keyData.user_id)
      .single()

    if (!credits || credits.videos_remaining < 1) {
      return NextResponse.json(
        { error: 'Insufficient credits' },
        { status: 403 }
      )
    }

    const { error: decrementError } = await supabase.rpc(
      'decrement_credits',
      { p_user_id: keyData.user_id, p_amount: 1 }
    )

    if (decrementError) {
      return NextResponse.json(
        { error: 'Failed to reserve credit' },
        { status: 500 }
      )
    }

    // Create video record
    const { data: video, error: videoError } = await supabase
      .from('videos')
      .insert({
        user_id: keyData.user_id,
        youtube_url: youtube_url,
        status: 'processing',
      })
      .select()
      .single()

    if (videoError) throw videoError

    // Track API usage
    await supabase.from('api_usage').insert({
      api_key_id: keyData.id,
      endpoint: '/v1/process',
    })

    // Process inline (awaited) — not fire-and-forget
    processVideoInline(supabase, video.id, youtube_url, webhook_url).catch(
      async (err) => {
        console.error(`V1 API processing failed for ${video.id}:`, err)
        await supabase
          .from('videos')
          .update({ status: 'failed' })
          .eq('id', video.id)
      }
    )

    return NextResponse.json({
      success: true,
      video_id: video.id,
      status: 'processing',
      message: 'Video processing started',
    })
  } catch (error: unknown) {
    console.error('API error:', error)
    return NextResponse.json(
      { error: 'An internal error occurred. Please try again.' },
      { status: 500 }
    )
  }
}

// Get video status
export async function GET(request: NextRequest) {
  try {
    const apiKey = request.headers.get('X-API-Key')

    if (!apiKey) {
      return NextResponse.json(
        { error: 'API key required' },
        { status: 401 }
      )
    }

    const adminClient = createAdminSupabaseClient()
    const keyData = await validateApiKey(apiKey, adminClient)
    if (!keyData) {
      return NextResponse.json(
        { error: 'Invalid API key' },
        { status: 401 }
      )
    }

    const { searchParams } = new URL(request.url)
    const videoId = searchParams.get('video_id')

    if (!videoId) {
      return NextResponse.json(
        { error: 'video_id required' },
        { status: 400 }
      )
    }

    const supabase = await createServerSupabaseClient()

    // Ownership enforced by user_id filter
    const { data: video } = await supabase
      .from('videos')
      .select('*, clips(*), social_posts(*)')
      .eq('id', videoId)
      .eq('user_id', keyData.user_id)
      .single()

    if (!video) {
      return NextResponse.json(
        { error: 'Video not found' },
        { status: 404 }
      )
    }

    return NextResponse.json(video)
  } catch (error: unknown) {
    return NextResponse.json(
      { error: 'An internal error occurred.' },
      { status: 500 }
    )
  }
}

// Inline video processing
async function processVideoInline(
  supabase: Awaited<ReturnType<typeof createServerSupabaseClient>>,
  videoId: string,
  youtubeUrl: string,
  webhookUrl?: string
) {
  let audioFilePath: string | null = null

  try {
    const videoInfo = await getVideoInfo(youtubeUrl)

    await supabase
      .from('videos')
      .update({ title: videoInfo.title })
      .eq('id', videoId)

    const uniqueSuffix = crypto.randomBytes(8).toString('hex')
    audioFilePath = path.join(
      os.tmpdir(),
      `${videoId}_${uniqueSuffix}.mp4`
    )
    await downloadAudio(youtubeUrl, audioFilePath)

    const audioBuffer = fs.readFileSync(audioFilePath)
    await supabase.storage
      .from('videos')
      .upload(`${videoId}/audio.mp4`, audioBuffer, {
        contentType: 'audio/mp4',
        upsert: true,
      })

    const {
      data: { publicUrl },
    } = supabase.storage
      .from('videos')
      .getPublicUrl(`${videoId}/audio.mp4`)

    const { transcript } = await transcribeAudio(publicUrl)

    await supabase
      .from('videos')
      .update({ transcript })
      .eq('id', videoId)

    const viralMoments = await findViralMoments(transcript)

    for (const moment of viralMoments) {
      await supabase.from('clips').insert({
        video_id: videoId,
        start_time: moment.start_time,
        end_time: moment.end_time,
        caption: moment.hook,
        hook: moment.reason,
      })
    }

    const socialPosts = await generateSocialPosts(
      transcript,
      videoInfo.title
    )

    if (socialPosts.twitter) {
      await supabase.from('social_posts').insert({
        video_id: videoId,
        platform: 'twitter',
        content: JSON.stringify(socialPosts.twitter),
      })
    }

    if (socialPosts.linkedin) {
      await supabase.from('social_posts').insert({
        video_id: videoId,
        platform: 'linkedin',
        content: socialPosts.linkedin,
      })
    }

    const summary = await generateVideoSummary(
      transcript,
      videoInfo.title
    )
    const tldr = await generateTLDR(transcript)

    await supabase
      .from('videos')
      .update({ summary, tldr, status: 'completed' })
      .eq('id', videoId)

    if (audioFilePath) cleanupFile(audioFilePath)

    // Notify webhook if provided
    if (webhookUrl) {
      try {
        await fetch(webhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            video_id: videoId,
            status: 'completed',
          }),
        })
      } catch (e) {
        console.error('Webhook notification failed:', e)
      }
    }
  } catch (error) {
    if (audioFilePath) cleanupFile(audioFilePath)
    throw error
  }
}

export const maxDuration = 300
