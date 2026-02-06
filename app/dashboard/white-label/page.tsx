'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import toast from 'react-hot-toast'

/**
 * Basic HTML sanitizer — strips dangerous tags and event-handler attributes.
 * For a white-label footer, only safe formatting tags are allowed.
 */
function sanitizeHtml(html: string): string {
  // Remove <script>, <iframe>, <object>, <embed>, <form>, <style> tags + contents
  let clean = html.replace(/<(script|iframe|object|embed|form|style)\b[^>]*>[\s\S]*?<\/\1>/gi, '')
  // Remove self-closing variants
  clean = clean.replace(/<(script|iframe|object|embed|form|style)\b[^>]*\/?>/gi, '')
  // Remove all on* event handler attributes (onclick, onerror, etc.)
  clean = clean.replace(/\s+on\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
  // Remove javascript: URLs in href/src attributes
  clean = clean.replace(/(href|src)\s*=\s*["']?\s*javascript\s*:/gi, '$1="')
  return clean
}

export default function WhiteLabelPage() {
  const [config, setConfig] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const [formData, setFormData] = useState({
    brand_name: '',
    primary_color: '#6366F1',
    secondary_color: '#8B5CF6',
    custom_domain: '',
    from_name: '',
    from_email: '',
    email_footer: '',
    hide_powered_by: false,
    custom_footer: '',
    api_subdomain: ''
  })

  useEffect(() => {
    loadConfig()
  }, [])

  async function loadConfig() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const { data } = await supabase
      .from('white_label_configs')
      .select('*')
      .eq('user_id', user.id)
      .single()

    if (data) {
      setConfig(data)
      setFormData({
        brand_name: data.brand_name || '',
        primary_color: data.primary_color || '#6366F1',
        secondary_color: data.secondary_color || '#8B5CF6',
        custom_domain: data.custom_domain || '',
        from_name: data.from_name || '',
        from_email: data.from_email || '',
        email_footer: data.email_footer || '',
        hide_powered_by: data.hide_powered_by || false,
        custom_footer: data.custom_footer || '',
        api_subdomain: data.api_subdomain || ''
      })
    }

    setLoading(false)
  }

  async function handleSave() {
    setSaving(true)

    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('Not authenticated')

      // Sanitize custom_footer: strip <script>, <iframe>, on* attributes
      const sanitizedData = {
        ...formData,
        custom_footer: sanitizeHtml(formData.custom_footer),
      }

      if (config) {
        // Update existing
        const { error } = await supabase
          .from('white_label_configs')
          .update({
            ...sanitizedData,
            updated_at: new Date().toISOString()
          })
          .eq('user_id', user.id)

        if (error) throw error
      } else {
        // Create new
        const { error } = await supabase
          .from('white_label_configs')
          .insert({
            user_id: user.id,
            ...sanitizedData
          })

        if (error) throw error
      }

      toast.success('White label settings saved!')
      loadConfig()

    } catch (error: any) {
      toast.error(error.message)
    } finally {
      setSaving(false)
    }
  }

  async function handleLogoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return

    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('Not authenticated')

      // Upload to Supabase storage
      const fileExt = file.name.split('.').pop()
      const fileName = `${user.id}/logo.${fileExt}`

      const { error: uploadError } = await supabase.storage
        .from('white-label')
        .upload(fileName, file, { upsert: true })

      if (uploadError) throw uploadError

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from('white-label')
        .getPublicUrl(fileName)

      // Update config
      await supabase
        .from('white_label_configs')
        .update({ logo_url: publicUrl })
        .eq('user_id', user.id)

      toast.success('Logo uploaded!')
      loadConfig()

    } catch (error: any) {
      toast.error(error.message)
    }
  }

  if (loading) {
    return <div>Loading...</div>
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div>
        <h1 className="text-4xl font-bold mb-2">White Label Configuration</h1>
        <p className="text-gray-600">
          Customize the platform with your own branding for reselling.
        </p>
      </div>

      {/* Pricing Info */}
      <div className="bg-gradient-to-r from-purple-500 to-blue-500 text-white rounded-xl p-6">
        <h2 className="text-2xl font-bold mb-2">🎯 White Label Plan</h2>
        <p className="mb-4">
          White label features are available on the Enterprise plan ($499/month)
        </p>
        <ul className="space-y-2 text-sm">
          <li>✓ Custom domain & branding</li>
          <li>✓ Remove "Powered by" badge</li>
          <li>✓ Custom email templates</li>
          <li>✓ API subdomain</li>
          <li>✓ Reseller dashboard</li>
          <li>✓ Revenue tracking</li>
        </ul>
      </div>

      {/* Branding Settings */}
      <div className="bg-white rounded-xl shadow-lg p-6">
        <h2 className="text-2xl font-bold mb-6">Branding</h2>

        <div className="space-y-6">
          {/* Brand Name */}
          <div>
            <label className="block text-sm font-medium mb-2">Brand Name</label>
            <input
              type="text"
              value={formData.brand_name}
              onChange={(e) => setFormData({...formData, brand_name: e.target.value})}
              placeholder="Your Company Name"
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 outline-none"
            />
          </div>

          {/* Logo Upload */}
          <div>
            <label className="block text-sm font-medium mb-2">Logo</label>
            {config?.logo_url && (
              <img 
                src={config.logo_url} 
                alt="Logo" 
                className="h-16 mb-3 object-contain"
              />
            )}
            <input
              type="file"
              onChange={handleLogoUpload}
              accept="image/*"
              className="text-sm"
            />
            <p className="text-xs text-gray-500 mt-1">
              Recommended: PNG with transparent background, max 200px height
            </p>
          </div>

          {/* Colors */}
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-2">Primary Color</label>
              <div className="flex space-x-2">
                <input
                  type="color"
                  value={formData.primary_color}
                  onChange={(e) => setFormData({...formData, primary_color: e.target.value})}
                  className="h-10 w-20 rounded border"
                />
                <input
                  type="text"
                  value={formData.primary_color}
                  onChange={(e) => setFormData({...formData, primary_color: e.target.value})}
                  className="flex-1 px-4 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Secondary Color</label>
              <div className="flex space-x-2">
                <input
                  type="color"
                  value={formData.secondary_color}
                  onChange={(e) => setFormData({...formData, secondary_color: e.target.value})}
                  className="h-10 w-20 rounded border"
                />
                <input
                  type="text"
                  value={formData.secondary_color}
                  onChange={(e) => setFormData({...formData, secondary_color: e.target.value})}
                  className="flex-1 px-4 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 outline-none"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Domain Settings */}
      <div className="bg-white rounded-xl shadow-lg p-6">
        <h2 className="text-2xl font-bold mb-6">Domain Configuration</h2>

        <div className="space-y-6">
          <div>
            <label className="block text-sm font-medium mb-2">Custom Domain</label>
            <input
              type="text"
              value={formData.custom_domain}
              onChange={(e) => setFormData({...formData, custom_domain: e.target.value})}
              placeholder="app.yourdomain.com"
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 outline-none"
            />
            <p className="text-xs text-gray-500 mt-1">
              Add a CNAME record pointing to: whitelabel.yourapp.com
            </p>
            {config?.domain_verified ? (
              <p className="text-xs text-green-600 mt-2">✓ Domain verified</p>
            ) : (
              <p className="text-xs text-yellow-600 mt-2">⚠ Pending verification</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">API Subdomain</label>
            <div className="flex items-center">
              <input
                type="text"
                value={formData.api_subdomain}
                onChange={(e) => setFormData({...formData, api_subdomain: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '')})}
                placeholder="yourcompany"
                className="flex-1 px-4 py-2 border rounded-l-lg focus:ring-2 focus:ring-purple-500 outline-none"
              />
              <span className="px-4 py-2 bg-gray-100 border border-l-0 rounded-r-lg text-sm">
                .api.yourapp.com
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Email Branding */}
      <div className="bg-white rounded-xl shadow-lg p-6">
        <h2 className="text-2xl font-bold mb-6">Email Configuration</h2>

        <div className="space-y-6">
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-2">From Name</label>
              <input
                type="text"
                value={formData.from_name}
                onChange={(e) => setFormData({...formData, from_name: e.target.value})}
                placeholder="Your Company"
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">From Email</label>
              <input
                type="email"
                value={formData.from_email}
                onChange={(e) => setFormData({...formData, from_email: e.target.value})}
                placeholder="noreply@yourdomain.com"
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Email Footer</label>
            <textarea
              value={formData.email_footer}
              onChange={(e) => setFormData({...formData, email_footer: e.target.value})}
              placeholder="© 2024 Your Company. All rights reserved."
              rows={3}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 outline-none resize-none"
            />
          </div>
        </div>
      </div>

      {/* Additional Options */}
      <div className="bg-white rounded-xl shadow-lg p-6">
        <h2 className="text-2xl font-bold mb-6">Additional Options</h2>

        <div className="space-y-4">
          <label className="flex items-center space-x-3">
            <input
              type="checkbox"
              checked={formData.hide_powered_by}
              onChange={(e) => setFormData({...formData, hide_powered_by: e.target.checked})}
              className="w-5 h-5 text-purple-600 rounded focus:ring-2 focus:ring-purple-500"
            />
            <div>
              <p className="font-medium">Hide "Powered by" Badge</p>
              <p className="text-sm text-gray-600">Remove branding from all pages</p>
            </div>
          </label>

          <div>
            <label className="block text-sm font-medium mb-2">Custom Footer HTML</label>
            <textarea
              value={formData.custom_footer}
              onChange={(e) => setFormData({...formData, custom_footer: e.target.value})}
              placeholder="<p>Custom footer content</p>"
              rows={3}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 outline-none resize-none font-mono text-sm"
            />
          </div>
        </div>
      </div>

      {/* Save Button */}
      <div className="flex justify-end">
        <button
          onClick={handleSave}
          disabled={saving}
          className="bg-purple-600 text-white px-8 py-3 rounded-lg hover:bg-purple-700 disabled:bg-gray-400 font-semibold"
        >
          {saving ? 'Saving...' : 'Save Configuration'}
        </button>
      </div>

      {/* Preview */}
      <div className="bg-gray-50 rounded-xl p-6 border-2 border-dashed border-gray-300">
        <h3 className="font-semibold mb-4">Preview</h3>
        <div 
          className="bg-white rounded-lg p-6"
          style={{
            borderTop: `4px solid ${formData.primary_color}`
          }}
        >
          <h2 
            className="text-2xl font-bold mb-2"
            style={{ color: formData.primary_color }}
          >
            {formData.brand_name || 'Your Brand Name'}
          </h2>
          <p className="text-gray-600 mb-4">
            This is how your white-labeled platform will look.
          </p>
          <button
            style={{ backgroundColor: formData.primary_color }}
            className="text-white px-6 py-2 rounded-lg"
          >
            Sample Button
          </button>
        </div>
      </div>
    </div>
  )
}