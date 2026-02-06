import { supabase } from './supabase'

type SupabaseClient = { from: (table: string) => any; auth: { getUser: () => any } }

/**
 * Tracks an analytics event.
 *
 * @param eventType - The event name.
 * @param eventData - Optional JSON payload.
 * @param options.supabaseClient - Pass a server Supabase client when calling
 *   from a Route Handler. Falls back to the browser client (only works in
 *   client components).
 * @param options.userId - When provided, skips the getUser() call. Use this
 *   when you already know the user id from the server auth check.
 */
export async function trackEvent(
  eventType: string,
  eventData?: any,
  options?: { supabaseClient?: SupabaseClient; userId?: string }
) {
  try {
    const client = (options?.supabaseClient ?? supabase) as SupabaseClient
    let userId = options?.userId

    if (!userId) {
      const { data: { user } } = await client.auth.getUser()
      if (!user) return
      userId = user.id
    }

    await client
      .from('analytics_events')
      .insert({
        user_id: userId,
        event_type: eventType,
        event_data: eventData
      })
  } catch (error) {
    console.error('Analytics tracking error:', error)
  }
}

export async function getDailyStats(userId: string, days: number = 30) {
  const { data } = await supabase
    .from('analytics_daily')
    .select('*')
    .eq('user_id', userId)
    .gte('date', new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString())
    .order('date', { ascending: true })

  return data || []
}

export async function getUserAnalytics(userId: string) {
  // Get total stats
  const { count: totalVideos } = await supabase
    .from('videos')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', userId)

  const { count: totalClips } = await supabase
    .from('clips')
    .select('*', { count: 'exact', head: true })
    .in('video_id', await (async () => {
      const { data } = await supabase
        .from('videos')
        .select('id')
        .eq('user_id', userId)
      return (data || []).map((v: { id: string }) => v.id)
    })())

  // Get this month stats
  const startOfMonth = new Date()
  startOfMonth.setDate(1)
  startOfMonth.setHours(0, 0, 0, 0)

  const { count: monthVideos } = await supabase
    .from('videos')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', userId)
    .gte('created_at', startOfMonth.toISOString())

  // Get recent activity
  const { data: recentVideos } = await supabase
    .from('videos')
    .select('id, title, status, created_at')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(10)

  return {
    totalVideos: totalVideos || 0,
    totalClips: totalClips || 0,
    monthVideos: monthVideos || 0,
    recentVideos: recentVideos || []
  }
}