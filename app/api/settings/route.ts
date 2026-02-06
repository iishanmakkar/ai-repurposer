import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient, createAdminSupabaseClient } from '@/lib/supabase-server'
import { ratelimit } from '@/lib/ratelimit'

// Cancel subscription
export async function POST(request: NextRequest) {
  try {
    const supabase = await createServerSupabaseClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { success: rateLimitOk } = await ratelimit.limit(user.id)
    if (!rateLimitOk) {
      return NextResponse.json(
        { error: 'Rate limit exceeded' },
        { status: 429 }
      )
    }

    const { action } = await request.json()

    if (action === 'cancel_subscription') {
      // Server-side subscription cancellation — safe from client manipulation
      const { error } = await supabase
        .from('user_credits')
        .update({
          plan: 'free',
          videos_remaining: 0,
          updated_at: new Date().toISOString(),
        })
        .eq('user_id', user.id)

      if (error) throw error

      return NextResponse.json({ success: true, message: 'Subscription cancelled' })
    }

    if (action === 'delete_account') {
      // Use admin client for user deletion (requires service role key)
      const adminSupabase = createAdminSupabaseClient()

      // Delete user data first
      await supabase.from('api_keys').delete().eq('user_id', user.id)
      await supabase.from('user_credits').delete().eq('user_id', user.id)

      // Delete auth user via admin API
      const { error } = await adminSupabase.auth.admin.deleteUser(user.id)

      if (error) throw error

      return NextResponse.json({ success: true, message: 'Account deleted' })
    }

    return NextResponse.json(
      { error: 'Invalid action' },
      { status: 400 }
    )
  } catch (error: unknown) {
    console.error('Settings API error:', error)
    return NextResponse.json(
      { error: 'Operation failed. Please try again.' },
      { status: 500 }
    )
  }
}
