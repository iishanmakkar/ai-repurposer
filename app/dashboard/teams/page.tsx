'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import InviteMember from '@/components/teams/InviteMember'
import TeamMembers from '@/components/teams/TeamMembers'
import { useRouter } from 'next/navigation'

export default function TeamsPage() {
  const router = useRouter()
  const [teams, setTeams] = useState<any[]>([])
  const [selectedTeam, setSelectedTeam] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadTeams()
  }, [])

  async function loadTeams() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const { data: memberships } = await supabase
      .from('team_members')
      .select('*, team:teams(*)')
      .eq('user_id', user.id)

    const userTeams = memberships?.map(m => ({
      ...m.team,
      userRole: m.role
    })) || []
    
    setTeams(userTeams)
    if (userTeams.length > 0) {
      setSelectedTeam(userTeams[0])
    }
    setLoading(false)
  }

  if (loading) {
    return <div>Loading...</div>
  }

  if (teams.length === 0) {
    return (
      <div className="max-w-4xl mx-auto text-center py-16">
        <h1 className="text-4xl font-bold mb-4">Teams</h1>
        <p className="text-gray-600 mb-8">
          You're not part of any team yet. Create one to collaborate!
        </p>
        <button
          onClick={() => router.push('/dashboard')}
          className="bg-purple-600 text-white px-6 py-3 rounded-lg hover:bg-purple-700"
        >
          Back to Dashboard
        </button>
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      <h1 className="text-4xl font-bold">Team Management</h1>

      {/* Team Selector */}
      <div className="bg-white rounded-xl shadow-lg p-6">
        <label className="block text-sm font-medium mb-2">Select Team</label>
        <select
          value={selectedTeam?.id || ''}
          onChange={(e) => {
            const team = teams.find(t => t.id === e.target.value)
            setSelectedTeam(team)
          }}
          className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 outline-none"
        >
          {teams.map(team => (
            <option key={team.id} value={team.id}>
              {team.name} ({team.userRole})
            </option>
          ))}
        </select>
      </div>

      {selectedTeam && (
        <>
          {/* Team Info */}
          <div className="bg-gradient-to-r from-purple-500 to-blue-500 text-white rounded-xl shadow-lg p-6">
            <h2 className="text-2xl font-bold mb-2">{selectedTeam.name}</h2>
            <div className="flex space-x-6 text-sm">
              <div>
                <p className="opacity-90">Plan</p>
                <p className="font-semibold capitalize">{selectedTeam.plan}</p>
              </div>
              <div>
                <p className="opacity-90">Videos Remaining</p>
                <p className="font-semibold">{selectedTeam.videos_remaining}</p>
              </div>
              <div>
                <p className="opacity-90">Your Role</p>
                <p className="font-semibold capitalize">{selectedTeam.userRole}</p>
              </div>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-8">
            {/* Invite Member */}
            {(selectedTeam.userRole === 'owner' || selectedTeam.userRole === 'admin') && (
              <InviteMember 
                teamId={selectedTeam.id}
                onInvited={() => {}}
              />
            )}

            {/* Team Members */}
            <TeamMembers teamId={selectedTeam.id} />
          </div>
        </>
      )}
    </div>
  )
}