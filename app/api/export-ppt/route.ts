import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase-server'
import { createPowerPointFromVideo } from '@/lib/powerpoint'
import { ratelimit } from '@/lib/ratelimit'

export async function POST(request: NextRequest) {
  try {
    const supabase = await createServerSupabaseClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Rate limit
    const { success: rateLimitOk } = await ratelimit.limit(user.id)
    if (!rateLimitOk) {
      return NextResponse.json(
        { error: 'Rate limit exceeded. Please try again later.' },
        { status: 429 }
      )
    }

    const { videoId } = await request.json()

    if (!videoId) {
      return NextResponse.json(
        { error: 'videoId is required' },
        { status: 400 }
      )
    }

    // Get video data — ownership enforced by user_id filter
    const { data: video, error } = await supabase
      .from('videos')
      .select('*, clips(*)')
      .eq('id', videoId)
      .eq('user_id', user.id)
      .single()

    if (error || !video) {
      return NextResponse.json({ error: 'Video not found' }, { status: 404 })
    }

    // Generate PowerPoint
    const pptBuffer = await createPowerPointFromVideo({
      title: video.title,
      transcript: video.transcript,
      summary: video.summary,
      clips: video.clips,
    })

    // Sanitise filename
    const safeTitle = (video.title || 'export').replace(/[^a-z0-9]/gi, '_')

    return new NextResponse(pptBuffer as unknown as BodyInit, {
      headers: {
        'Content-Type':
          'application/vnd.openxmlformats-officedocument.presentationml.presentation',
        'Content-Disposition': `attachment; filename="${safeTitle}.pptx"`,
      },
    })
  } catch (error: unknown) {
    console.error('PPT export error:', error)
    return NextResponse.json(
      { error: 'Failed to export PowerPoint. Please try again.' },
      { status: 500 }
    )
  }
}
