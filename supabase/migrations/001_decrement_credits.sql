-- Atomic credit decrement function.
-- Used by API route handlers to avoid read-then-write race conditions.
-- Raises an exception when the user has insufficient credits.
CREATE OR REPLACE FUNCTION decrement_credits(p_user_id UUID, p_amount INT)
RETURNS VOID AS $$
BEGIN
  UPDATE user_credits
  SET videos_remaining = videos_remaining - p_amount,
      updated_at = NOW()
  WHERE user_id = p_user_id
    AND videos_remaining >= p_amount;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Insufficient credits';
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
