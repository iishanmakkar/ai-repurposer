'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import toast from 'react-hot-toast'

export default function ApiKeysPage() {
  const [keys, setKeys] = useState<any[]>([])
  const [newKeyName, setNewKeyName] = useState('')
  const [showNewKey, setShowNewKey] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    loadKeys()
  }, [])

  async function loadKeys() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const { data } = await supabase
      .from('api_keys')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })

    setKeys(data || [])
  }

  async function createKey() {
    if (!newKeyName.trim()) {
      toast.error('Please enter a key name')
      return
    }

    setLoading(true)

    try {
      const response = await fetch('/api/create-api-key', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newKeyName }),
      })

      const data = await response.json()
      if (!response.ok) throw new Error(data.error)

      setShowNewKey(data.key)
      setNewKeyName('')
      loadKeys()
      toast.success('API key created!')
    } catch (error: any) {
      toast.error(error.message)
    } finally {
      setLoading(false)
    }
  }

  async function deleteKey(keyId: string) {
    if (!confirm('Are you sure? This cannot be undone.')) return

    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      // Ownership enforced: only delete keys belonging to the current user
      await supabase
        .from('api_keys')
        .delete()
        .eq('id', keyId)
        .eq('user_id', user.id)

      loadKeys()
      toast.success('API key deleted')
    } catch {
      toast.error('Failed to delete key')
    }
  }

  function copyToClipboard(text: string) {
    navigator.clipboard.writeText(text)
    toast.success('Copied to clipboard!')
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div>
        <h1 className="text-4xl font-bold mb-2">API Keys</h1>
        <p className="text-gray-600">
          Create and manage API keys to integrate with your applications.
        </p>
      </div>

      {/* New key (shown once) */}
      {showNewKey && (
        <div className="bg-green-50 border border-green-200 rounded-xl p-6">
          <h3 className="font-semibold text-green-800 mb-2">
            ✓ API Key Created Successfully
          </h3>
          <p className="text-sm text-green-700 mb-4">
            Copy this key now. You won&apos;t be able to see it again!
          </p>

          <div className="bg-white p-4 rounded-lg font-mono text-sm break-all">
            {showNewKey}
          </div>

          <button
            onClick={() => copyToClipboard(showNewKey)}
            className="mt-3 text-green-600 hover:text-green-700 text-sm font-semibold"
          >
            Copy to Clipboard
          </button>

          <button
            onClick={() => setShowNewKey(null)}
            className="mt-3 ml-4 text-gray-600 hover:text-gray-700 text-sm"
          >
            Close
          </button>
        </div>
      )}

      {/* Create key */}
      <div className="bg-white rounded-xl shadow-lg p-6">
        <h2 className="text-xl font-bold mb-4">Create New API Key</h2>
        <div className="flex space-x-3">
          <input
            type="text"
            value={newKeyName}
            onChange={(e) => setNewKeyName(e.target.value)}
            placeholder="e.g., Production App"
            className="flex-1 px-4 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 outline-none"
          />
          <button
            onClick={createKey}
            disabled={loading}
            className="bg-purple-600 text-white px-6 py-2 rounded-lg hover:bg-purple-700 disabled:bg-gray-400"
          >
            {loading ? 'Creating...' : 'Create Key'}
          </button>
        </div>
      </div>

      {/* Existing keys */}
      <div className="space-y-4">
        <h2 className="text-2xl font-bold">Your API Keys</h2>

        {keys.length === 0 ? (
          <div className="bg-gray-50 rounded-xl p-8 text-center text-gray-600">
            No API keys yet. Create one to get started.
          </div>
        ) : (
          keys.map((key) => (
            <div key={key.id} className="bg-white rounded-xl shadow p-6">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="font-semibold text-lg">{key.name}</h3>
                  <p className="text-sm text-gray-600 font-mono">
                    {key.key_prefix}...
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    Created {new Date(key.created_at).toLocaleDateString()}
                    {key.last_used_at && (
                      <> • Last used {new Date(key.last_used_at).toLocaleDateString()}</>
                    )}
                  </p>
                </div>

                <button
                  onClick={() => deleteKey(key.id)}
                  className="text-red-600 hover:text-red-700 text-sm"
                >
                  Delete
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* API Docs */}
      <div className="bg-blue-50 border border-blue-200 rounded-xl p-6">
        <h3 className="font-semibold text-blue-800 mb-2">
          📖 API Documentation
        </h3>
        <p className="text-blue-700 text-sm mb-3">
          View our API documentation to learn how to integrate.
        </p>

        <a
          href="/docs/api"
          className="text-blue-600 hover:text-blue-700 font-semibold text-sm"
        >
          View Documentation →
        </a>
      </div>
    </div>
  )
}
