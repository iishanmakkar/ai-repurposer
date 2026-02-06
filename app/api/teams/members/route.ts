import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase-server'

/**
 * DELETE /api/teams/members — Remove a member from a team.
 * Only team owners/admins may remove members.
 */
export async function DELETE(request: NextRequest) {
  try {
    const supabase = await createServerSupabaseClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { memberId, teamId } = await request.json()

    if (!memberId || !teamId) {
      return NextResponse.json(
        { error: 'memberId and teamId are required' },
        { status: 400 }
      )
    }

    // Verify caller is owner or admin of the team
    const { data: callerMembership } = await supabase
      .from('team_members')
      .select('role')
      .eq('team_id', teamId)
      .eq('user_id', user.id)
      .single()

    if (
      !callerMembership ||
      !['owner', 'admin'].includes(callerMembership.role)
    ) {
      return NextResponse.json(
        { error: 'Insufficient permissions' },
        { status: 403 }
      )
    }

    // Prevent removing the owner
    const { data: targetMember } = await supabase
      .from('team_members')
      .select('role, user_id')
      .eq('id', memberId)
      .eq('team_id', teamId)
      .single()

    if (!targetMember) {
      return NextResponse.json(
        { error: 'Member not found' },
        { status: 404 }
      )
    }

    if (targetMember.role === 'owner') {
      return NextResponse.json(
        { error: 'Cannot remove the team owner' },
        { status: 403 }
      )
    }

    // Delete the member
    const { error } = await supabase
      .from('team_members')
      .delete()
      .eq('id', memberId)
      .eq('team_id', teamId)

    if (error) throw error

    return NextResponse.json({ success: true })
  } catch (error: unknown) {
    console.error('Remove member error:', error)
    return NextResponse.json(
      { error: 'Failed to remove member. Please try again.' },
      { status: 500 }
    )
  }
}

/**
 * PATCH /api/teams/members — Update a member's role.
 * Only team owners/admins may update roles.
 */
export async function PATCH(request: NextRequest) {
  try {
    const supabase = await createServerSupabaseClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { memberId, teamId, role } = await request.json()

    if (!memberId || !teamId || !role) {
      return NextResponse.json(
        { error: 'memberId, teamId, and role are required' },
        { status: 400 }
      )
    }

    const allowedRoles = ['member', 'admin']
    if (!allowedRoles.includes(role)) {
      return NextResponse.json(
        { error: 'Invalid role. Allowed: member, admin' },
        { status: 400 }
      )
    }

    // Verify caller is owner or admin of the team
    const { data: callerMembership } = await supabase
      .from('team_members')
      .select('role')
      .eq('team_id', teamId)
      .eq('user_id', user.id)
      .single()

    if (
      !callerMembership ||
      !['owner', 'admin'].includes(callerMembership.role)
    ) {
      return NextResponse.json(
        { error: 'Insufficient permissions' },
        { status: 403 }
      )
    }

    // Prevent changing the owner's role
    const { data: targetMember } = await supabase
      .from('team_members')
      .select('role')
      .eq('id', memberId)
      .eq('team_id', teamId)
      .single()

    if (!targetMember) {
      return NextResponse.json(
        { error: 'Member not found' },
        { status: 404 }
      )
    }

    if (targetMember.role === 'owner') {
      return NextResponse.json(
        { error: 'Cannot change the owner role' },
        { status: 403 }
      )
    }

    // Update role
    const { error } = await supabase
      .from('team_members')
      .update({ role })
      .eq('id', memberId)
      .eq('team_id', teamId)

    if (error) throw error

    return NextResponse.json({ success: true })
  } catch (error: unknown) {
    console.error('Update role error:', error)
    return NextResponse.json(
      { error: 'Failed to update role. Please try again.' },
      { status: 500 }
    )
  }
}
