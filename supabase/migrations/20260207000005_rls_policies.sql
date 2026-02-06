-- ============================================================
-- Row Level Security policies for core tables.
-- Ensures users can only access their own data, and that
-- sensitive fields (like credits) can only be modified by
-- server-side RPC / service role.
-- ============================================================

-- -------------------------------------------------------
-- user_credits: users can READ their own, but CANNOT
-- directly UPDATE plan/videos_remaining (only the
-- decrement_credits RPC and verify-payment route can).
-- -------------------------------------------------------
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'user_credits') THEN
    ALTER TABLE user_credits ENABLE ROW LEVEL SECURITY;

    -- Drop existing policies to avoid conflicts
    DROP POLICY IF EXISTS "Users can read own credits" ON user_credits;
    DROP POLICY IF EXISTS "Service role can manage credits" ON user_credits;

    CREATE POLICY "Users can read own credits"
      ON user_credits
      FOR SELECT
      USING (auth.uid() = user_id);

    -- Only service role (server routes) can insert/update/delete
    CREATE POLICY "Service role can manage credits"
      ON user_credits
      FOR ALL
      USING (auth.jwt() ->> 'role' = 'service_role');
  END IF;
END $$;

-- -------------------------------------------------------
-- videos: users can CRUD their own videos only
-- -------------------------------------------------------
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'videos') THEN
    ALTER TABLE videos ENABLE ROW LEVEL SECURITY;

    DROP POLICY IF EXISTS "Users can manage own videos" ON videos;

    CREATE POLICY "Users can manage own videos"
      ON videos
      FOR ALL
      USING (auth.uid() = user_id);
  END IF;
END $$;

-- -------------------------------------------------------
-- clips: users can access clips for their own videos
-- -------------------------------------------------------
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'clips') THEN
    ALTER TABLE clips ENABLE ROW LEVEL SECURITY;

    DROP POLICY IF EXISTS "Users can access own clips" ON clips;

    CREATE POLICY "Users can access own clips"
      ON clips
      FOR ALL
      USING (
        EXISTS (
          SELECT 1 FROM videos
          WHERE videos.id = clips.video_id
            AND videos.user_id = auth.uid()
        )
      );
  END IF;
END $$;

-- -------------------------------------------------------
-- social_posts: users can access posts for their own videos
-- -------------------------------------------------------
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'social_posts') THEN
    ALTER TABLE social_posts ENABLE ROW LEVEL SECURITY;

    DROP POLICY IF EXISTS "Users can access own social posts" ON social_posts;

    CREATE POLICY "Users can access own social posts"
      ON social_posts
      FOR ALL
      USING (
        EXISTS (
          SELECT 1 FROM videos
          WHERE videos.id = social_posts.video_id
            AND videos.user_id = auth.uid()
        )
      );
  END IF;
END $$;

-- -------------------------------------------------------
-- api_keys: users can manage their own API keys only
-- -------------------------------------------------------
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'api_keys') THEN
    ALTER TABLE api_keys ENABLE ROW LEVEL SECURITY;

    DROP POLICY IF EXISTS "Users can manage own API keys" ON api_keys;

    CREATE POLICY "Users can manage own API keys"
      ON api_keys
      FOR ALL
      USING (auth.uid() = user_id);
  END IF;
END $$;

-- -------------------------------------------------------
-- batches: users can access their own batches only
-- -------------------------------------------------------
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'batches') THEN
    ALTER TABLE batches ENABLE ROW LEVEL SECURITY;

    DROP POLICY IF EXISTS "Users can manage own batches" ON batches;

    CREATE POLICY "Users can manage own batches"
      ON batches
      FOR ALL
      USING (auth.uid() = user_id);
  END IF;
END $$;

-- -------------------------------------------------------
-- analytics_events: users can read their own events
-- -------------------------------------------------------
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'analytics_events') THEN
    ALTER TABLE analytics_events ENABLE ROW LEVEL SECURITY;

    DROP POLICY IF EXISTS "Users can read own analytics" ON analytics_events;
    DROP POLICY IF EXISTS "Users can insert own analytics" ON analytics_events;

    CREATE POLICY "Users can read own analytics"
      ON analytics_events
      FOR SELECT
      USING (auth.uid() = user_id);

    CREATE POLICY "Users can insert own analytics"
      ON analytics_events
      FOR INSERT
      WITH CHECK (auth.uid() = user_id);
  END IF;
END $$;

-- -------------------------------------------------------
-- api_usage: users can read their own API usage (via api_keys join)
-- -------------------------------------------------------
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'api_usage') THEN
    ALTER TABLE api_usage ENABLE ROW LEVEL SECURITY;

    DROP POLICY IF EXISTS "Users can read own API usage" ON api_usage;

    CREATE POLICY "Users can read own API usage"
      ON api_usage
      FOR SELECT
      USING (
        EXISTS (
          SELECT 1 FROM api_keys
          WHERE api_keys.id = api_usage.api_key_id
            AND api_keys.user_id = auth.uid()
        )
      );
  END IF;
END $$;
