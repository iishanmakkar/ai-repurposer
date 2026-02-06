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

/**
 * Validates that a webhook URL is safe to call.
 * Blocks non-HTTPS URLs and common internal/metadata addresses (SSRF prevention).
 */
export function isValidWebhookUrl(url: string): boolean {
  try {
    const parsed = new URL(url)

    // Only HTTPS allowed
    if (parsed.protocol !== 'https:') {
      return false
    }

    const hostname = parsed.hostname.toLowerCase()

    // Block localhost / loopback
    if (
      hostname === 'localhost' ||
      hostname === '127.0.0.1' ||
      hostname === '::1' ||
      hostname === '0.0.0.0'
    ) {
      return false
    }

    // Block common cloud metadata endpoints
    if (
      hostname === '169.254.169.254' || // AWS / GCP metadata
      hostname === '100.100.100.200' || // Alibaba metadata
      hostname === 'metadata.google.internal'
    ) {
      return false
    }

    // Block private/internal IP ranges (10.x, 172.16-31.x, 192.168.x)
    const parts = hostname.split('.')
    if (parts.length === 4 && parts.every((p) => /^\d+$/.test(p))) {
      const octets = parts.map(Number)
      if (octets[0] === 10) return false
      if (octets[0] === 172 && octets[1] >= 16 && octets[1] <= 31) return false
      if (octets[0] === 192 && octets[1] === 168) return false
    }

    return true
  } catch {
    return false
  }
}
