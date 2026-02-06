import { createClient } from '@supabase/supabase-js'

// ============================================================
// Browser client (for 'use client' components)
// Uses the anon key — safe to expose to the browser.
// ============================================================
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

export const supabase = createClient(supabaseUrl, supabaseAnonKey)
