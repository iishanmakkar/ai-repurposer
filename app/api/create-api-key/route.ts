import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase-server'
import { generateApiKey } from '@/lib/api-keys'
import { ratelimit } from '@/lib/ratelimit'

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

    const { name } = await request.json()

    if (!name || typeof name !== 'string' || name.trim().length === 0) {
      return NextResponse.json(
        { error: 'A key name is required' },
        { status: 400 }
      )
    }

    const { key, hash, prefix } = generateApiKey()

    const { error } = await supabase.from('api_keys').insert({
      user_id: user.id,
      key_hash: hash,
      key_prefix: prefix,
      name: name.trim(),
    })

    if (error) throw error

    return NextResponse.json({ key })
  } catch (error: unknown) {
    console.error('Create API key error:', error)
    return NextResponse.json(
      { error: 'Failed to create API key. Please try again.' },
      { status: 500 }
    )
  }
}
