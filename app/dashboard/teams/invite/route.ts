import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase-server'
import { ratelimit } from '@/lib/ratelimit'
import { hashApiKey } from '@/lib/api-keys'
import crypto from 'crypto'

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

    const { teamId, email, role } = await request.json()

    if (!teamId || !email || !role) {
      return NextResponse.json(
        { error: 'teamId, email, and role are required' },
        { status: 400 }
      )
    }

    // Check if user is admin of the team
    const { data: membership } = await supabase
      .from('team_members')
      .select('role')
      .eq('team_id', teamId)
      .eq('user_id', user.id)
      .single()

    if (!membership || !['owner', 'admin'].includes(membership.role)) {
      return NextResponse.json(
        { error: 'Insufficient permissions' },
        { status: 403 }
      )
    }

    // Check if already invited
    const { data: existingInvite } = await supabase
      .from('team_invitations')
      .select('*')
      .eq('team_id', teamId)
      .eq('email', email)
      .is('accepted_at', null)
      .single()

    if (existingInvite) {
      return NextResponse.json(
        { error: 'Already invited' },
        { status: 400 }
      )
    }

    // Create invitation with hashed token
    const token = crypto.randomBytes(32).toString('hex')
    const tokenHash = hashApiKey(token) // reuse SHA-256 hashing
    const expiresAt = new Date()
    expiresAt.setDate(expiresAt.getDate() + 7) // 7 days

    const { error } = await supabase.from('team_invitations').insert({
      team_id: teamId,
      email: email,
      role: role,
      invited_by: user.id,
      token_hash: tokenHash, // store hash, not plaintext
      expires_at: expiresAt.toISOString(),
    })

    if (error) throw error

    // Build invite link with the raw token (sent to invitee)
    const siteUrl =
      process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'
    const inviteLink = `${siteUrl}/teams/accept?token=${token}`

    return NextResponse.json({
      success: true,
      inviteLink,
    })
  } catch (error: unknown) {
    console.error('Invite error:', error)
    return NextResponse.json(
      { error: 'Failed to send invitation. Please try again.' },
      { status: 500 }
    )
  }
}
