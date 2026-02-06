import { Ratelimit } from '@upstash/ratelimit'
import { Redis } from '@upstash/redis'

// ---------------------------------------------------------------------------
// Graceful degradation: when Upstash Redis env vars are not configured,
// rate limiting is effectively disabled (all requests are allowed).
// This avoids build-time and runtime crashes in development / CI.
// ---------------------------------------------------------------------------

const hasRedisConfig =
  !!process.env.UPSTASH_REDIS_REST_URL && !!process.env.UPSTASH_REDIS_REST_TOKEN

function createRedisOrNull() {
  if (!hasRedisConfig) return null
  return Redis.fromEnv()
}

/** No-op limiter returned when Redis is not available. */
const noopLimiter = {
  async limit(_identifier: string) {
    return { success: true, limit: 0, remaining: 0, reset: 0 }
  },
}

const redis = createRedisOrNull()

// General rate limiter: 10 requests per 10 seconds
export const ratelimit = redis
  ? new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(10, '10 s'),
      analytics: true,
    })
  : noopLimiter

// Video processing rate limiter: 3 videos per hour per user
export const videoRatelimit = redis
  ? new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(3, '1 h'),
      analytics: true,
    })
  : noopLimiter