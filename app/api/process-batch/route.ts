import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase-server'
import { ratelimit } from '@/lib/ratelimit'
import { getVideoInfo, downloadAudio, cleanupFile } from '@/lib/ai/youtube'
import { transcribeAudio } from '@/lib/ai/deepgram'
import { findViralMoments, generateSocialPosts } from '@/lib/ai/groq'
import { isValidYoutubeUrl } from '@/lib/validation'
import path from 'path'
import fs from 'fs'
import os from 'os'
import crypto from 'crypto'

export async function POST(request: NextRequest) {
  try {
    // ---------------------------------
    // AUTH
    // ---------------------------------
    const supabase = await createServerSupabaseClient()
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
    // RATE LIMIT
    // ---------------------------------
    const { success: rateLimitOk } = await ratelimit.limit(user.id)
    if (!rateLimitOk) {
      return NextResponse.json(
        { error: 'Rate limit exceeded. Please try again later.' },
        { status: 429 }
      )
    }

    const { batchId } = await request.json()

    if (!batchId) {
      return NextResponse.json(
        { error: 'batchId is required' },
        { status: 400 }
      )
    }

    // ---------------------------------
    // VERIFY BATCH OWNERSHIP
    // ---------------------------------
    const { data: batch } = await supabase
      .from('batches')
      .select('*')
      .eq('id', batchId)
      .eq('user_id', user.id)
      .single()

    if (!batch) {
      return NextResponse.json(
        { error: 'Batch not found' },
        { status: 404 }
      )
    }

    // Get all queued videos in this batch (owned by user)
    const { data: videos } = await supabase
      .from('videos')
      .select('*')
      .eq('batch_id', batchId)
      .eq('user_id', user.id)
      .eq('status', 'queued')

    if (!videos || videos.length === 0) {
      return NextResponse.json({ message: 'No videos to process' })
    }

    // ---------------------------------
    // CREDIT CHECK — ensure enough credits for the full batch
    // ---------------------------------
    const { data: credits } = await supabase
      .from('user_credits')
      .select('videos_remaining')
      .eq('user_id', user.id)
      .single()

    if (!credits || credits.videos_remaining < videos.length) {
      return NextResponse.json(
        {
          error: `Insufficient credits. You have ${
            credits?.videos_remaining ?? 0
          } but need ${videos.length}.`,
        },
        { status: 403 }
      )
    }

    // Process videos sequentially
    let completed = 0
    let failed = 0

    // Get existing completed count so retries accumulate correctly
    const existingCompleted = batch.completed_videos ?? 0
    const existingFailed = batch.failed_videos ?? 0

    for (const video of videos) {
      try {
        if (!isValidYoutubeUrl(video.youtube_url)) {
          throw new Error('Invalid YouTube URL')
        }

        await processVideo(supabase, video.id, video.youtube_url, user.id)
        completed++

        // Atomic credit decrement per video
        await supabase.rpc('decrement_credits', {
          p_user_id: user.id,
          p_amount: 1,
        })
      } catch (error) {
        console.error(`Failed to process video ${video.id}:`, error)
        failed++

        await supabase
          .from('videos')
          .update({ status: 'failed' })
          .eq('id', video.id)
          .eq('user_id', user.id)
      }

      // Update batch progress (accumulating with previous runs)
      await supabase
        .from('batches')
        .update({
          completed_videos: existingCompleted + completed,
          failed_videos: existingFailed + failed,
        })
        .eq('id', batchId)
        .eq('user_id', user.id)
    }

    // Update batch status
    await supabase
      .from('batches')
      .update({
        status: failed === videos.length ? 'failed' : 'completed',
      })
      .eq('id', batchId)
      .eq('user_id', user.id)

    return NextResponse.json({
      success: true,
      completed,
      failed,
    })
  } catch (error: unknown) {
    console.error('Batch processing error:', error)
    return NextResponse.json(
      { error: 'Batch processing failed. Please try again.' },
      { status: 500 }
    )
  }
}

// Helper function to process a single video
async function processVideo(
  supabase: Awaited<ReturnType<typeof createServerSupabaseClient>>,
  videoId: string,
  youtubeUrl: string,
  userId: string
) {
  let audioFilePath: string | null = null

  try {
    await supabase
      .from('videos')
      .update({ status: 'processing' })
      .eq('id', videoId)
      .eq('user_id', userId)

    const videoInfo = await getVideoInfo(youtubeUrl)

    await supabase
      .from('videos')
      .update({ title: videoInfo.title })
      .eq('id', videoId)
      .eq('user_id', userId)

    // Download audio with unique temp file name
    const uniqueSuffix = crypto.randomBytes(8).toString('hex')
    audioFilePath = path.join(os.tmpdir(), `${videoId}_${uniqueSuffix}.mp4`)
    await downloadAudio(youtubeUrl, audioFilePath)

    const audioBuffer = fs.readFileSync(audioFilePath)
    const { error: uploadError } = await supabase.storage
      .from('videos')
      .upload(`${videoId}/audio.mp4`, audioBuffer, {
        contentType: 'audio/mp4',
        upsert: true,
      })

    if (uploadError) throw uploadError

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
      .eq('user_id', userId)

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

    await supabase
      .from('videos')
      .update({ status: 'completed' })
      .eq('id', videoId)
      .eq('user_id', userId)

    if (audioFilePath) cleanupFile(audioFilePath)
  } catch (error) {
    if (audioFilePath) cleanupFile(audioFilePath)
    throw error
  }
}

export const maxDuration = 300
