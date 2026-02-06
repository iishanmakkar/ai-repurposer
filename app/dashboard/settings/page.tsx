'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useRouter } from 'next/navigation'
import toast from 'react-hot-toast'

export default function SettingsPage() {
  const router = useRouter()
  const [user, setUser] = useState<any>(null)
  const [credits, setCredits] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadUserData()
  }, [])

  async function loadUserData() {
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) return

    setUser(user)

    const { data: creditsData } = await supabase
      .from('user_credits')
      .select('*')
      .eq('user_id', user.id)
      .single()

    setCredits(creditsData)
    setLoading(false)
  }

  async function handleCancelSubscription() {
    if (!confirm('Are you sure you want to cancel your subscription?'))
      return

    try {
      const response = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'cancel_subscription' }),
      })

      const data = await response.json()
      if (!response.ok) throw new Error(data.error)

      toast.success('Subscription cancelled')
      loadUserData()
    } catch (error: any) {
      toast.error(error.message || 'Failed to cancel subscription')
    }
  }

  async function handleDeleteAccount() {
    const confirmation = prompt(
      'Type "DELETE" to confirm account deletion'
    )
    if (confirmation !== 'DELETE') return

    try {
      const response = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'delete_account' }),
      })

      const data = await response.json()
      if (!response.ok) throw new Error(data.error)

      toast.success('Account deleted')
      router.push('/')
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete account')
    }
  }

  if (loading) {
    return <div>Loading...</div>
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <h1 className="text-4xl font-bold">Settings</h1>

      {/* Account Info */}
      <div className="bg-white rounded-xl shadow-lg p-6">
        <h2 className="text-2xl font-bold mb-4">Account Information</h2>
        <div className="space-y-3">
          <div>
            <label className="text-sm text-gray-600">Email</label>
            <p className="font-semibold">{user?.email}</p>
          </div>
          <div>
            <label className="text-sm text-gray-600">Plan</label>
            <p className="font-semibold capitalize">
              {credits?.plan || 'Free'}
            </p>
          </div>
          <div>
            <label className="text-sm text-gray-600">
              Videos Remaining
            </label>
            <p className="font-semibold">
              {credits?.videos_remaining || 0}
            </p>
          </div>
        </div>
      </div>

      {/* Subscription Management */}
      {credits?.plan !== 'free' && (
        <div className="bg-white rounded-xl shadow-lg p-6">
          <h2 className="text-2xl font-bold mb-4">Subscription</h2>
          <p className="text-gray-600 mb-4">
            You&apos;re currently on the{' '}
            <strong>{credits.plan}</strong> plan.
          </p>
          <button
            onClick={handleCancelSubscription}
            className="bg-red-600 text-white px-6 py-2 rounded-lg hover:bg-red-700"
          >
            Cancel Subscription
          </button>
        </div>
      )}

      {/* Danger Zone */}
      <div className="bg-red-50 border border-red-200 rounded-xl p-6">
        <h2 className="text-2xl font-bold text-red-800 mb-4">
          Danger Zone
        </h2>
        <p className="text-red-700 mb-4">
          Once you delete your account, there is no going back. This
          action cannot be undone.
        </p>
        <button
          onClick={handleDeleteAccount}
          className="bg-red-600 text-white px-6 py-2 rounded-lg hover:bg-red-700"
        >
          Delete Account
        </button>
      </div>
    </div>
  )
}
