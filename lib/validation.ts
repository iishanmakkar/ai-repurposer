/**
 * Validates that a URL is a legitimate YouTube URL.
 */
export function isValidYoutubeUrl(url: string): boolean {
  try {
    const parsed = new URL(url)
    const allowedHosts = [
      'www.youtube.com',
      'youtube.com',
      'm.youtube.com',
      'youtu.be',
      'www.youtube-nocookie.com',
    ]
    return allowedHosts.includes(parsed.hostname)
  } catch {
    return false
  }
}

/**
 * Validates that required environment variables are present.
 * Call at app startup or in critical paths.
 */
export function validateEnv(requiredVars: string[]): void {
  const missing = requiredVars.filter((v) => !process.env[v])
  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variables: ${missing.join(', ')}`
    )
  }
}

/**
 * Sanitise a number from an untrusted source (e.g. LLM output)
 * to prevent injection when interpolated into shell commands.
 */
export function sanitizeNumber(value: unknown): number {
  const num = Number(value)
  if (!Number.isFinite(num)) {
    throw new Error(`Invalid number: ${value}`)
  }
  return num
}
