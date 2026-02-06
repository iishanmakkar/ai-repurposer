import crypto from 'crypto'

export function generateApiKey(): { key: string; hash: string; prefix: string } {
  // Generate random key
  const key = `sk_${crypto.randomBytes(32).toString('hex')}`
  
  // Hash for storage
  const hash = crypto
    .createHash('sha256')
    .update(key)
    .digest('hex')
  
  // Prefix for display
  const prefix = key.substring(0, 12)
  
  return { key, hash, prefix }
}

export function hashApiKey(key: string): string {
  return crypto
    .createHash('sha256')
    .update(key)
    .digest('hex')
}

/**
 * Validates an API key against the database.
 * Requires a supabase client that can read all `api_keys` rows
 * (admin/service-role client) because there is no authenticated
 * user session when validating an incoming API key.
 */
export async function validateApiKey(
  key: string,
  supabaseClient: { from: (table: string) => any }
): Promise<any> {
  const hash = hashApiKey(key)
  
  const { data: apiKey } = await supabaseClient
    .from('api_keys')
    .select('*, user:user_id(*)')
    .eq('key_hash', hash)
    .eq('is_active', true)
    .single()
  
  if (!apiKey) return null
  
  // Check expiration
  if (apiKey.expires_at && new Date(apiKey.expires_at) < new Date()) {
    return null
  }
  
  // Update last used
  await supabaseClient
    .from('api_keys')
    .update({ last_used_at: new Date().toISOString() })
    .eq('id', apiKey.id)
  
  return apiKey
}