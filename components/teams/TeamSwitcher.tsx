'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import CreateTeamModal from './CreateTeamModal'

export default function TeamSwitcher() {
  const [teams, setTeams] = useState<any[]>([])
  const [currentTeam, setCurrentTeam] = useState<any>(null)
  const [showCreate, setShowCreate] = useState(false)
  const [showDropdown, setShowDropdown] = useState(false)

  useEffect(() => {
    loadTeams()
  }, [])

  async function loadTeams() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    // Get user's teams
    const { data: memberships } = await supabase
      .from('team_members')
      .select('*, team:teams(*)')
      .eq('user_id', user.id)

    const userTeams = memberships?.map(m => m.team) || []
    setTeams(userTeams)

    // Set current team (first team or personal)
    if (userTeams.length > 0) {
      setCurrentTeam(userTeams[0])
    }
  }

  return (
    <>
      <div className="relative">
        <button
          onClick={() => setShowDropdown(!showDropdown)}
          className="flex items-center space-x-2 px-4 py-2 bg-white border rounded-lg hover:bg-gray-50"
        >
          <span className="font-medium">
            {currentTeam ? currentTeam.name : 'Personal'}
          </span>
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </button>

        {showDropdown && (
          <div className="absolute top-full mt-2 w-64 bg-white border rounded-lg shadow-xl z-50">
            <div className="p-2">
              <button
                onClick={() => {
                  setCurrentTeam(null)
                  setShowDropdown(false)
                }}
                className={`w-full text-left px-3 py-2 rounded hover:bg-gray-50 ${
                  !currentTeam ? 'bg-purple-50 text-purple-600' : ''
                }`}
              >
                👤 Personal
              </button>

              {teams.map(team => (
                <button
                  key={team.id}
                  onClick={() => {
                    setCurrentTeam(team)
                    setShowDropdown(false)
                  }}
                  className={`w-full text-left px-3 py-2 rounded hover:bg-gray-50 ${
                    currentTeam?.id === team.id ? 'bg-purple-50 text-purple-600' : ''
                  }`}
                >
                  👥 {team.name}
                </button>
              ))}

              <div className="border-t mt-2 pt-2">
                <button
                  onClick={() => {
                    setShowCreate(true)
                    setShowDropdown(false)
                  }}
                  className="w-full text-left px-3 py-2 rounded hover:bg-gray-50 text-purple-600"
                >
                  ➕ Create Team
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {showCreate && (
        <CreateTeamModal
          onClose={() => setShowCreate(false)}
          onCreated={loadTeams}
        />
      )}
    </>
  )
}