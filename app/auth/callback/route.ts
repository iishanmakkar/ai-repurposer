import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase-server'

const VALID_OTP_TYPES = ['signup', 'magiclink', 'recovery', 'email', 'invite'] as const

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const token_hash = searchParams.get('token_hash')
  const type = searchParams.get('type')
  const next = searchParams.get('next') ?? '/dashboard'

  // ---------------------------------
  // OPEN REDIRECT PROTECTION
  // ---------------------------------
  // Ensure 'next' is a relative path on the same origin
  const isRelativePath = next.startsWith('/') && !next.startsWith('//')
  const safeNext = isRelativePath ? next : '/dashboard'

  // ---------------------------------
  // VALIDATE OTP TYPE
  // ---------------------------------
  if (
    token_hash &&
    type &&
    (VALID_OTP_TYPES as readonly string[]).includes(type)
  ) {
    const supabase = await createServerSupabaseClient()
    const { error } = await supabase.auth.verifyOtp({
      token_hash,
      type: type as (typeof VALID_OTP_TYPES)[number],
    })

    if (!error) {
      return NextResponse.redirect(new URL(safeNext, request.url))
    }
  }

  // Redirect to error page if verification fails
  return NextResponse.redirect(new URL('/auth/error', request.url))
}
