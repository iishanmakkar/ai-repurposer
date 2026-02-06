'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import toast from 'react-hot-toast'

interface TeamMembersProps {
  teamId: string
}

export default function TeamMembers({ teamId }: TeamMembersProps) {
  const [members, setMembers] = useState<any[]>([])
  const [currentUserId, setCurrentUserId] = useState<string | null>(null)

  useEffect(() => {
    loadMembers()
    getCurrentUser()
  }, [teamId])

  async function getCurrentUser() {
    const { data: { user } } = await supabase.auth.getUser()
    setCurrentUserId(user?.id || null)
  }

  async function loadMembers() {
    const { data } = await supabase
      .from('team_members')
      .select('*, user:auth.users(email)')
      .eq('team_id', teamId)
      .order('joined_at', { ascending: true })

    setMembers(data || [])
  }

  async function removeMember(memberId: string) {
    if (!confirm('Remove this member from the team?')) return

    try {
      const response = await fetch('/api/teams/members', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ memberId, teamId }),
      })

      const data = await response.json()
      if (!response.ok) throw new Error(data.error)

      toast.success('Member removed')
      loadMembers()
    } catch (error: any) {
      toast.error(error.message)
    }
  }

  async function updateRole(memberId: string, newRole: string) {
    try {
      const response = await fetch('/api/teams/members', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ memberId, teamId, role: newRole }),
      })

      const data = await response.json()
      if (!response.ok) throw new Error(data.error)

      toast.success('Role updated')
      loadMembers()
    } catch (error: any) {
      toast.error(error.message)
    }
  }

  return (
    <div className="bg-white rounded-xl shadow-lg p-6">
      <h3 className="text-xl font-bold mb-4">Team Members ({members.length})</h3>

      <div className="space-y-3">
        {members.map(member => (
          <div key={member.id} className="flex items-center justify-between p-3 border rounded-lg">
            <div>
              <p className="font-medium">{member.user?.email}</p>
              <p className="text-sm text-gray-600 capitalize">{member.role}</p>
            </div>

            {member.user_id !== currentUserId && member.role !== 'owner' && (
              <div className="flex items-center space-x-2">
                <select
                  value={member.role}
                  onChange={(e) => updateRole(member.id, e.target.value)}
                  className="text-sm px-2 py-1 border rounded"
                >
                  <option value="member">Member</option>
                  <option value="admin">Admin</option>
                </select>

                <button
                  onClick={() => removeMember(member.id)}
                  className="text-red-600 hover:text-red-700 text-sm"
                >
                  Remove
                </button>
              </div>
            )}

            {member.role === 'owner' && (
              <span className="text-sm text-purple-600 font-semibold">Owner</span>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}