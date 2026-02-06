import { NextResponse } from 'next/server'
import {
  createServerSupabaseClient,
  createAdminSupabaseClient,
} from '@/lib/supabase-server'

/**
 * GET /api/admin/stats — Returns platform-wide stats.
 * Only accessible to admin users (verified via user_profiles.role).
 */
export async function GET() {
  try {
    // Verify the caller is authenticated
    const supabase = await createServerSupabaseClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Verify admin role
    const { data: profile } = await supabase
      .from('user_profiles')
      .select('role')
      .eq('user_id', user.id)
      .single()

    if (!profile || profile.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    // Use admin client to bypass RLS for platform-wide counts
    const admin = createAdminSupabaseClient()

    const [
      { count: userCount },
      { count: videoCount },
      { count: paidCount },
    ] = await Promise.all([
      admin
        .from('user_credits')
        .select('*', { count: 'exact', head: true }),
      admin
        .from('videos')
        .select('*', { count: 'exact', head: true }),
      admin
        .from('user_credits')
        .select('*', { count: 'exact', head: true })
        .neq('plan', 'free'),
    ])

    return NextResponse.json({
      totalUsers: userCount || 0,
      totalVideos: videoCount || 0,
      activeSubscriptions: paidCount || 0,
      revenue: (paidCount || 0) * 999,
    })
  } catch (error: unknown) {
    console.error('Admin stats error:', error)
    return NextResponse.json(
      { error: 'Failed to load stats' },
      { status: 500 }
    )
  }
}
