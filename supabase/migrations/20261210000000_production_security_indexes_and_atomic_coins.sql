-- Production Security Hardening, Performance Indexes, Idempotency & Atomic Row-Locked Coin Transactions

-- 1. High-impact query performance indexes
CREATE INDEX IF NOT EXISTS idx_friends_user_status ON public.friends(user_id, status);
CREATE INDEX IF NOT EXISTS idx_friends_friend_status ON public.friends(friend_id, status);
CREATE INDEX IF NOT EXISTS idx_chat_messages_room_created ON public.chat_messages(room_code, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_user_puzzle_progress_user_level ON public.user_puzzle_progress(user_id, level);
CREATE INDEX IF NOT EXISTS idx_puzzle_leaderboard_rank ON public.puzzle_leaderboard(highest_level DESC, total_completed DESC);
CREATE INDEX IF NOT EXISTS idx_user_progress_user_id ON public.user_progress(user_id);
CREATE INDEX IF NOT EXISTS idx_coin_transactions_user_created ON public.coin_transactions(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_game_matches_status_created ON public.game_matches(status, created_at DESC);

-- 2. Non-negative coin balance constraint & Idempotency key support
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'user_progress_coins_non_negative'
  ) THEN
    ALTER TABLE public.user_progress
      ADD CONSTRAINT user_progress_coins_non_negative CHECK (coins >= 0);
  END IF;
END $$;

ALTER TABLE public.coin_transactions
  ADD COLUMN IF NOT EXISTS idempotency_key text;

CREATE UNIQUE INDEX IF NOT EXISTS idx_coin_transactions_user_idempotency
  ON public.coin_transactions(user_id, idempotency_key)
  WHERE idempotency_key IS NOT NULL;

-- 3. Atomic, Row-Locked, Idempotent Coin Transaction RPC (called by server Edge Function)
CREATE OR REPLACE FUNCTION public.process_coin_transaction(
  p_user_id uuid,
  p_action text,
  p_amount integer,
  p_type text,
  p_description text,
  p_reference_id uuid DEFAULT NULL,
  p_idempotency_key text DEFAULT NULL
)
RETURNS TABLE (
  new_balance integer,
  duplicate boolean
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_existing public.coin_transactions%ROWTYPE;
  v_progress public.user_progress%ROWTYPE;
  v_new_balance integer;
  v_signed_amount integer;
BEGIN
  IF p_action NOT IN ('deduct', 'award', 'refund') THEN
    RAISE EXCEPTION 'Invalid transaction action';
  END IF;

  IF p_amount IS NULL OR p_amount < 1 OR p_amount > 10000 THEN
    RAISE EXCEPTION 'Transaction amount out of allowed range';
  END IF;

  -- Idempotency check: return previous result if this key was already processed
  IF p_idempotency_key IS NOT NULL THEN
    SELECT *
    INTO v_existing
    FROM public.coin_transactions
    WHERE user_id = p_user_id
      AND idempotency_key = p_idempotency_key
    LIMIT 1;

    IF FOUND THEN
      RETURN QUERY SELECT v_existing.balance_after, true;
      RETURN;
    END IF;
  END IF;

  -- Lock user's progress row to prevent race conditions / double-spend
  SELECT *
  INTO v_progress
  FROM public.user_progress
  WHERE user_id = p_user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'User progress not found';
  END IF;

  IF p_action = 'deduct' THEN
    IF v_progress.coins < p_amount THEN
      RAISE EXCEPTION 'Insufficient coins';
    END IF;
    v_new_balance := v_progress.coins - p_amount;
    v_signed_amount := -p_amount;
  ELSE
    v_new_balance := v_progress.coins + p_amount;
    v_signed_amount := p_amount;
  END IF;

  PERFORM set_config('app.trusted_coin_tx', 'true', true);

  UPDATE public.user_progress
  SET coins = v_new_balance,
      total_coins_earned = CASE WHEN p_action <> 'deduct' THEN total_coins_earned + p_amount ELSE total_coins_earned END,
      total_coins_spent = CASE WHEN p_action = 'deduct' THEN total_coins_spent + p_amount ELSE total_coins_spent END,
      updated_at = now()
  WHERE user_id = p_user_id;

  INSERT INTO public.coin_transactions (
    user_id,
    amount,
    transaction_type,
    reference_id,
    description,
    balance_before,
    balance_after,
    idempotency_key
  ) VALUES (
    p_user_id,
    v_signed_amount,
    p_type,
    p_reference_id,
    left(btrim(p_description), 200),
    v_progress.coins,
    v_new_balance,
    p_idempotency_key
  );

  RETURN QUERY SELECT v_new_balance, false;
END;
$$;

REVOKE ALL ON FUNCTION public.process_coin_transaction(uuid, text, integer, text, text, uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.process_coin_transaction(uuid, text, integer, text, text, uuid, text) TO service_role;

-- 4. Guard against direct browser-side coin spoofing on user_progress
CREATE OR REPLACE FUNCTION public.guard_user_progress_coin_tampering()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF current_setting('role', true) = 'service_role'
     OR current_setting('app.trusted_coin_tx', true) = 'true' THEN
    RETURN NEW;
  END IF;

  -- Prevent untrusted client sessions from arbitrarily granting themselves coins
  IF NEW.coins > OLD.coins OR NEW.total_coins_earned > OLD.total_coins_earned THEN
    RAISE EXCEPTION 'Direct client coin inflation is not allowed';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trigger_guard_user_progress_coins ON public.user_progress;
CREATE TRIGGER trigger_guard_user_progress_coins
BEFORE UPDATE ON public.user_progress
FOR EACH ROW
EXECUTE FUNCTION public.guard_user_progress_coin_tampering();

-- 5. Harden friends RLS (only recipient can accept/reject; prevent self-friending)
DROP POLICY IF EXISTS "Users can send friend requests" ON public.friends;
DROP POLICY IF EXISTS "Users can update their friend requests" ON public.friends;

CREATE POLICY "Users can send friend requests"
ON public.friends
FOR INSERT
TO authenticated
WITH CHECK (
  user_id = (SELECT auth.uid())
  AND friend_id <> (SELECT auth.uid())
  AND status = 'pending'
);

CREATE POLICY "Recipients can respond to friend requests"
ON public.friends
FOR UPDATE
TO authenticated
USING (
  friend_id = (SELECT auth.uid())
  AND status = 'pending'
)
WITH CHECK (
  friend_id = (SELECT auth.uid())
  AND user_id <> (SELECT auth.uid())
  AND status IN ('accepted', 'rejected')
);

-- 6. Harden direct_messages RLS (must be accepted friends, not blocked, and valid length)
DROP POLICY IF EXISTS "Users can send messages" ON public.direct_messages;

CREATE POLICY "Users can send messages to accepted unblocked friends"
ON public.direct_messages
FOR INSERT
TO authenticated
WITH CHECK (
  sender_id = (SELECT auth.uid())
  AND sender_id <> receiver_id
  AND length(btrim(message)) BETWEEN 1 AND 500
  AND EXISTS (
    SELECT 1 FROM public.friends f
    WHERE f.status = 'accepted'
      AND (
        (f.user_id = sender_id AND f.friend_id = receiver_id)
        OR (f.user_id = receiver_id AND f.friend_id = sender_id)
      )
  )
  AND NOT EXISTS (
    SELECT 1 FROM public.blocked_users b
    WHERE (b.blocker_id = receiver_id AND b.blocked_id = sender_id)
       OR (b.blocker_id = sender_id AND b.blocked_id = receiver_id)
  )
);

-- 7. Scope public-read tables to authenticated sessions (block unauthenticated scraping)
DROP POLICY IF EXISTS "Profiles are viewable by everyone" ON public.profiles;
CREATE POLICY "Authenticated users can view profiles"
ON public.profiles
FOR SELECT
TO authenticated
USING (true);

DROP POLICY IF EXISTS "Anyone can view matches for spectating" ON public.game_matches;
CREATE POLICY "Authenticated users can view matches"
ON public.game_matches
FOR SELECT
TO authenticated
USING (
  status = 'waiting'
  OR player_x_id = (SELECT auth.uid())
  OR player_o_id = (SELECT auth.uid())
);

DROP POLICY IF EXISTS "Players can update their own matches" ON public.game_matches;
CREATE POLICY "Players can update their own matches"
ON public.game_matches
FOR UPDATE
TO authenticated
USING (
  player_x_id = (SELECT auth.uid())
  OR player_o_id = (SELECT auth.uid())
  OR (status = 'waiting' AND player_o_id IS NULL)
)
WITH CHECK (
  player_x_id = (SELECT auth.uid())
  OR player_o_id = (SELECT auth.uid())
);

DROP POLICY IF EXISTS "Anyone can read chat messages" ON public.chat_messages;
CREATE POLICY "Authenticated users can read chat messages"
ON public.chat_messages
FOR SELECT
TO authenticated
USING (true);

DROP POLICY IF EXISTS "Players can send their own messages" ON public.chat_messages;
CREATE POLICY "Players can send their own messages"
ON public.chat_messages
FOR INSERT
TO authenticated
WITH CHECK (
  player_id = (SELECT auth.uid())::text
  AND length(btrim(message)) BETWEEN 1 AND 500
);
