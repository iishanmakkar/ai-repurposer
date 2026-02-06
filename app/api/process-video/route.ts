import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase-server'
import { videoRatelimit } from '@/lib/ratelimit'
import { trackEvent } from '@/lib/analytics'
import {
  getVideoInfo,
  downloadAudio,
  cleanupFile,
} from '@/lib/ai/youtube'
import { transcribeAudio } from '@/lib/ai/deepgram'
import {
  findViralMoments,
  generateSocialPosts,
  generateVideoSummary,
  generateTLDR,
} from '@/lib/ai/groq'
import path from 'path'
import fs from 'fs'
import os from 'os'
import crypto from 'crypto'
import { isValidYoutubeUrl } from '@/lib/validation'

export async function POST(request: NextRequest) {
  let audioFilePath: string | null = null
  const startTime = Date.now()

  // Parse body once up front so we can reference it in the catch block
  let body: { videoId?: string; youtubeUrl?: string } = {}
  // Declare supabase outside try so the catch block can reuse it
  let supabase: Awaited<ReturnType<typeof createServerSupabaseClient>> | null = null

  try {
    body = await request.json()
    const { videoId, youtubeUrl } = body

    // ---------------------------------
    // AUTH
    // ---------------------------------
    supabase = await createServerSupabaseClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // ---------------------------------
    // INPUT VALIDATION
    // ---------------------------------
    if (!videoId || !youtubeUrl) {
      return NextResponse.json(
        { error: 'videoId and youtubeUrl are required' },
        { status: 400 }
      )
    }

    if (!isValidYoutubeUrl(youtubeUrl)) {
      return NextResponse.json(
        { error: 'Invalid YouTube URL' },
        { status: 400 }
      )
    }

    // ---------------------------------
    // RATE LIMIT
    // ---------------------------------
    const { success } = await videoRatelimit.limit(user.id)
    if (!success) {
      return NextResponse.json(
        { error: 'Rate limit exceeded. Please try again later.' },
        { status: 429 }
      )
    }

    // ---------------------------------
    // ANALYTICS: UPLOAD
    // ---------------------------------
    await trackEvent('video_upload', {
      userId: user.id,
      videoId,
      youtubeUrl,
    }, { supabaseClient: supabase, userId: user.id })

    // ---------------------------------
    // VIDEO INFO
    // ---------------------------------
    const videoInfo = await getVideoInfo(youtubeUrl)

    // ---------------------------------
    // ANALYTICS: PROCESSING STARTED
    // ---------------------------------
    await trackEvent('video_processing_started', {
      userId: user.id,
      videoId,
      duration: videoInfo.duration,
    }, { supabaseClient: supabase, userId: user.id })

    // ---------------------------------
    // PLAN CHECK
    // ---------------------------------
    const { data: credits } = await supabase
      .from('user_credits')
      .select('plan, videos_remaining')
      .eq('user_id', user.id)
      .single()

    const maxDuration =
      credits?.plan === 'free'
        ? 600
        : credits?.plan === 'starter'
        ? 1800
        : credits?.plan === 'creator'
        ? 3600
        : 7200

    if (videoInfo.duration > maxDuration) {
      throw new Error(
        `Video too long. Max duration: ${Math.floor(
          maxDuration / 60
        )} minutes`
      )
    }

    // ---------------------------------
    // CREDIT CHECK + ATOMIC DECREMENT
    // ---------------------------------
    if (!credits || credits.videos_remaining < 1) {
      return NextResponse.json(
        { error: 'Insufficient credits. Please upgrade your plan.' },
        { status: 403 }
      )
    }

    const { error: decrementError } = await supabase.rpc(
      'decrement_credits',
      { p_user_id: user.id, p_amount: 1 }
    )

    if (decrementError) {
      return NextResponse.json(
        { error: 'Failed to reserve credit. Please try again.' },
        { status: 500 }
      )
    }

    // ---------------------------------
    // VERIFY VIDEO OWNERSHIP
    // ---------------------------------
    await supabase
      .from('videos')
      .update({
        title: videoInfo.title,
        status: 'processing',
      })
      .eq('id', videoId)
      .eq('user_id', user.id)

    // ---------------------------------
    // DOWNLOAD AUDIO (unique temp file)
    // ---------------------------------
    const uniqueSuffix = crypto.randomBytes(8).toString('hex')
    audioFilePath = path.join(os.tmpdir(), `${videoId}_${uniqueSuffix}.mp4`)
    await downloadAudio(youtubeUrl, audioFilePath)

    // ---------------------------------
    // UPLOAD AUDIO
    // ---------------------------------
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

    // ---------------------------------
    // TRANSCRIBE
    // ---------------------------------
    const { transcript } = await transcribeAudio(publicUrl)

    await supabase
      .from('videos')
      .update({ transcript })
      .eq('id', videoId)
      .eq('user_id', user.id)

    // ---------------------------------
    // VIRAL MOMENTS
    // ---------------------------------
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

    // ---------------------------------
    // ANALYTICS: CLIPS GENERATED
    // ---------------------------------
    await trackEvent('clips_generated', {
      userId: user.id,
      videoId,
      clipCount: viralMoments.length,
    }, { supabaseClient: supabase, userId: user.id })

    // ---------------------------------
    // SOCIAL POSTS
    // ---------------------------------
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

    // ---------------------------------
    // SUMMARY + TLDR
    // ---------------------------------
    const summary = await generateVideoSummary(
      transcript,
      videoInfo.title
    )
    const tldr = await generateTLDR(transcript)

    await supabase
      .from('videos')
      .update({
        summary,
        tldr,
      })
      .eq('id', videoId)
      .eq('user_id', user.id)

    // ---------------------------------
    // COMPLETE
    // ---------------------------------
    await supabase
      .from('videos')
      .update({ status: 'completed' })
      .eq('id', videoId)
      .eq('user_id', user.id)

    // ---------------------------------
    // ANALYTICS: COMPLETED
    // ---------------------------------
    await trackEvent('video_processing_completed', {
      userId: user.id,
      videoId,
      processingTime: Date.now() - startTime,
    }, { supabaseClient: supabase, userId: user.id })

    if (audioFilePath) cleanupFile(audioFilePath)

    return NextResponse.json({
      success: true,
      clips: viralMoments.length,
    })
  } catch (error: unknown) {
    console.error('Video processing error:', error)

    // Use the body parsed at the top — no second request.json() call
    if (body.videoId && supabase) {
      try {
        await supabase
          .from('videos')
          .update({ status: 'failed' })
          .eq('id', body.videoId)
      } catch {
        // Best-effort status update
      }
    }

    if (audioFilePath) cleanupFile(audioFilePath)

    const message =
      error instanceof Error ? error.message : 'Video processing failed'

    // Only return safe, expected error messages
    const safeMessages = [
      'Video too long',
      'Insufficient credits',
      'Invalid YouTube URL',
      'Failed to fetch video information',
    ]
    const isSafe = safeMessages.some((m) => message.includes(m))

    return NextResponse.json(
      { error: isSafe ? message : 'Video processing failed. Please try again.' },
      { status: 400 }
    )
  }
}

export const maxDuration = 300
