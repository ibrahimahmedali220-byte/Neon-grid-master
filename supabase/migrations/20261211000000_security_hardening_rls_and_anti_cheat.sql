-- Comprehensive Security Hardening Migration:
-- Anti-cheat triggers, strict RLS policies, immutable financial/match fields, and safe avatar storage restrictions.

-- ============================================================================
-- 1. Lock down coin_transactions: clients may only READ their own audit logs.
--    All inserts must originate from service_role / process_coin_transaction().
-- ============================================================================
DROP POLICY IF EXISTS "System can insert transactions" ON public.coin_transactions;

-- ============================================================================
-- 2. Harden user_progress against forged inserts and direct stat/coin tampering
-- ============================================================================
CREATE OR REPLACE FUNCTION public.guard_user_progress_insert()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF current_setting('role', true) = 'service_role' THEN
    RETURN NEW;
  END IF;

  -- Enforce legitimate clean starting progress for client-created rows
  IF NEW.user_id <> auth.uid() THEN
    RAISE EXCEPTION 'Unauthorized progress insert';
  END IF;

  NEW.current_level := 1;
  NEW.level_progress := 0;
  NEW.total_xp := 0;
  NEW.coins := LEAST(GREATEST(COALESCE(NEW.coins, 100), 0), 100);
  NEW.total_coins_earned := NEW.coins;
  NEW.total_coins_spent := 0;
  NEW.games_won := 0;
  NEW.games_played := 0;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trigger_guard_user_progress_insert ON public.user_progress;
CREATE TRIGGER trigger_guard_user_progress_insert
BEFORE INSERT ON public.user_progress
FOR EACH ROW
EXECUTE FUNCTION public.guard_user_progress_insert();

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

  -- Prevent reassigning ownership
  IF NEW.user_id <> OLD.user_id THEN
    RAISE EXCEPTION 'Cannot change progress ownership';
  END IF;

  -- Prevent negative balances or direct client coin inflation
  IF NEW.coins < 0 OR NEW.coins > OLD.coins OR NEW.total_coins_earned > OLD.total_coins_earned THEN
    RAISE EXCEPTION 'Direct client coin inflation is not allowed';
  END IF;

  -- Prevent impossible single-request jumps in XP, level, or win/play counts
  IF NEW.total_xp < OLD.total_xp OR (NEW.total_xp - OLD.total_xp) > 100 THEN
    RAISE EXCEPTION 'Invalid XP update';
  END IF;

  IF NEW.current_level < OLD.current_level OR (NEW.current_level - OLD.current_level) > 2 THEN
    RAISE EXCEPTION 'Invalid level update';
  END IF;

  IF NEW.games_played < OLD.games_played OR (NEW.games_played - OLD.games_played) > 1 THEN
    RAISE EXCEPTION 'Invalid games_played update';
  END IF;

  IF NEW.games_won < OLD.games_won OR (NEW.games_won - OLD.games_won) > 1 THEN
    RAISE EXCEPTION 'Invalid games_won update';
  END IF;

  IF NEW.games_won > NEW.games_played THEN
    RAISE EXCEPTION 'Wins cannot exceed games played';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trigger_guard_user_progress_coins ON public.user_progress;
CREATE TRIGGER trigger_guard_user_progress_coins
BEFORE UPDATE ON public.user_progress
FOR EACH ROW
EXECUTE FUNCTION public.guard_user_progress_coin_tampering();

-- ============================================================================
-- 3. Harden puzzle_leaderboard against forged scores & malicious avatar URLs
-- ============================================================================
CREATE OR REPLACE FUNCTION public.guard_puzzle_leaderboard_integrity()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF current_setting('role', true) = 'service_role' THEN
    RETURN NEW;
  END IF;

  -- Validate safe avatar URL scheme if provided
  IF NEW.avatar_url IS NOT NULL AND NEW.avatar_url <> '' AND NEW.avatar_url !~* '^https?://' THEN
    RAISE EXCEPTION 'Invalid avatar URL scheme';
  END IF;

  IF TG_OP = 'INSERT' THEN
    IF NEW.user_id <> auth.uid() THEN
      RAISE EXCEPTION 'Unauthorized leaderboard insert';
    END IF;
    NEW.total_completed := 0;
    NEW.current_streak := 0;
    NEW.best_streak := 0;
    NEW.total_coins_earned := 0;
    NEW.highest_level := 0;
    RETURN NEW;
  END IF;

  -- UPDATE integrity checks
  IF NEW.user_id <> OLD.user_id THEN
    RAISE EXCEPTION 'Cannot change leaderboard ownership';
  END IF;

  IF NEW.highest_level < 0 OR NEW.highest_level > 500 THEN
    RAISE EXCEPTION 'Invalid highest_level range';
  END IF;

  IF NEW.total_completed < OLD.total_completed OR (NEW.total_completed - OLD.total_completed) > 1 THEN
    RAISE EXCEPTION 'Invalid puzzle completion increment';
  END IF;

  IF NEW.current_streak < 0 OR (NEW.current_streak - OLD.current_streak) > 1 THEN
    RAISE EXCEPTION 'Invalid streak increment';
  END IF;

  IF NEW.best_streak < OLD.best_streak OR NEW.best_streak > GREATEST(OLD.best_streak, NEW.current_streak) THEN
    RAISE EXCEPTION 'Invalid best_streak update';
  END IF;

  IF NEW.total_coins_earned < OLD.total_coins_earned OR (NEW.total_coins_earned - OLD.total_coins_earned) > 100 THEN
    RAISE EXCEPTION 'Invalid leaderboard coin increment';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trigger_guard_puzzle_leaderboard ON public.puzzle_leaderboard;
CREATE TRIGGER trigger_guard_puzzle_leaderboard
BEFORE INSERT OR UPDATE ON public.puzzle_leaderboard
FOR EACH ROW
EXECUTE FUNCTION public.guard_puzzle_leaderboard_integrity();

-- ============================================================================
-- 4. Harden challenge_matches against fake tiers/prizes & match tampering
-- ============================================================================
CREATE OR REPLACE FUNCTION public.guard_challenge_matches_integrity()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
BEGIN
  IF current_setting('role', true) = 'service_role' THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    -- Enforce exact authorized tier -> entry_fee -> prize tuples
    IF NOT (
      (NEW.tier = 'bronze' AND NEW.entry_fee = 50 AND NEW.prize = 100) OR
      (NEW.tier = 'silver' AND NEW.entry_fee = 500 AND NEW.prize = 1000) OR
      (NEW.tier = 'gold' AND NEW.entry_fee = 1000 AND NEW.prize = 2000)
    ) THEN
      RAISE EXCEPTION 'Invalid challenge tier fee/prize configuration';
    END IF;

    -- Force clean waiting initial state
    NEW.player_x_id := v_uid;
    NEW.player_o_id := NULL;
    NEW.player_o_name := NULL;
    NEW.player_x_paid := false;
    NEW.player_o_paid := false;
    NEW.winner := NULL;
    NEW.status := 'waiting';
    NEW.coins_distributed := false;
    RETURN NEW;
  END IF;

  -- Immutable match terms on UPDATE
  IF NEW.tier <> OLD.tier
     OR NEW.entry_fee <> OLD.entry_fee
     OR NEW.prize <> OLD.prize
     OR NEW.room_code <> OLD.room_code
     OR NEW.player_x_id <> OLD.player_x_id THEN
    RAISE EXCEPTION 'Challenge match terms cannot be modified';
  END IF;

  -- Prevent hijacking opponent seat once claimed
  IF OLD.player_o_id IS NOT NULL AND NEW.player_o_id IS DISTINCT FROM OLD.player_o_id THEN
    RAISE EXCEPTION 'Opponent seat is already taken';
  END IF;

  -- Prevent self-play in a challenge match
  IF NEW.player_o_id IS NOT NULL AND NEW.player_o_id = OLD.player_x_id THEN
    RAISE EXCEPTION 'Cannot join your own challenge match';
  END IF;

  -- Prevent forging another player's payment status or un-paying
  IF NEW.player_x_paid IS DISTINCT FROM OLD.player_x_paid THEN
    IF v_uid <> OLD.player_x_id OR NOT NEW.player_x_paid THEN
      RAISE EXCEPTION 'Unauthorized player_x_paid modification';
    END IF;
  END IF;

  IF NEW.player_o_paid IS DISTINCT FROM OLD.player_o_paid THEN
    IF v_uid <> COALESCE(NEW.player_o_id, OLD.player_o_id) OR NOT NEW.player_o_paid THEN
      RAISE EXCEPTION 'Unauthorized player_o_paid modification';
    END IF;
  END IF;

  -- Prevent altering match result or reverting distribution after completion
  IF OLD.coins_distributed AND NOT NEW.coins_distributed THEN
    RAISE EXCEPTION 'Cannot revert coins_distributed flag';
  END IF;

  IF OLD.status = 'completed' AND (NEW.winner IS DISTINCT FROM OLD.winner OR NEW.status <> 'completed') THEN
    RAISE EXCEPTION 'Completed match result is immutable';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trigger_guard_challenge_matches ON public.challenge_matches;
CREATE TRIGGER trigger_guard_challenge_matches
BEFORE INSERT OR UPDATE ON public.challenge_matches
FOR EACH ROW
EXECUTE FUNCTION public.guard_challenge_matches_integrity();

-- ============================================================================
-- 5. Harden direct_messages UPDATE so receiver can ONLY mark messages as read
-- ============================================================================
CREATE OR REPLACE FUNCTION public.guard_direct_messages_update()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF current_setting('role', true) = 'service_role' THEN
    RETURN NEW;
  END IF;

  IF NEW.sender_id <> OLD.sender_id
     OR NEW.receiver_id <> OLD.receiver_id
     OR NEW.message <> OLD.message
     OR NEW.created_at <> OLD.created_at THEN
    RAISE EXCEPTION 'Direct message content and metadata are immutable';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trigger_guard_direct_messages_update ON public.direct_messages;
CREATE TRIGGER trigger_guard_direct_messages_update
BEFORE UPDATE ON public.direct_messages
FOR EACH ROW
EXECUTE FUNCTION public.guard_direct_messages_update();

-- ============================================================================
-- 6. Harden profiles against player_id tampering and unsafe avatar_url schemes
-- ============================================================================
CREATE OR REPLACE FUNCTION public.guard_profiles_integrity()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF current_setting('role', true) = 'service_role' THEN
    RETURN NEW;
  END IF;

  IF NEW.avatar_url IS NOT NULL AND NEW.avatar_url <> '' AND NEW.avatar_url !~* '^https?://' THEN
    RAISE EXCEPTION 'Invalid avatar URL scheme';
  END IF;

  IF TG_OP = 'UPDATE' THEN
    IF NEW.user_id <> OLD.user_id OR NEW.player_id <> OLD.player_id THEN
      RAISE EXCEPTION 'Profile identity fields are immutable';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trigger_guard_profiles_integrity ON public.profiles;
CREATE TRIGGER trigger_guard_profiles_integrity
BEFORE INSERT OR UPDATE ON public.profiles
FOR EACH ROW
EXECUTE FUNCTION public.guard_profiles_integrity();

-- ============================================================================
-- 7. Scope chat_messages strictly to participants of the match/chat room
-- ============================================================================
DROP POLICY IF EXISTS "Authenticated users can read chat messages" ON public.chat_messages;
CREATE POLICY "Match participants can read room chat messages"
ON public.chat_messages
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.game_matches gm
    WHERE gm.room_code = chat_messages.room_code
      AND (gm.player_x_id = (SELECT auth.uid()) OR gm.player_o_id = (SELECT auth.uid()))
  )
  OR EXISTS (
    SELECT 1 FROM public.chat_rooms cr
    WHERE cr.room_code = chat_messages.room_code
      AND cr.created_by = (SELECT auth.uid())::text
  )
);

DROP POLICY IF EXISTS "Players can send their own messages" ON public.chat_messages;
CREATE POLICY "Match participants can send room chat messages"
ON public.chat_messages
FOR INSERT
TO authenticated
WITH CHECK (
  player_id = (SELECT auth.uid())::text
  AND length(btrim(message)) BETWEEN 1 AND 500
  AND (
    EXISTS (
      SELECT 1 FROM public.game_matches gm
      WHERE gm.room_code = chat_messages.room_code
        AND (gm.player_x_id = (SELECT auth.uid()) OR gm.player_o_id = (SELECT auth.uid()))
    )
    OR EXISTS (
      SELECT 1 FROM public.chat_rooms cr
      WHERE cr.room_code = chat_messages.room_code
        AND cr.created_by = (SELECT auth.uid())::text
    )
  )
);

-- ============================================================================
-- 8. Harden avatars storage bucket: 2MB limit & raster images only (blocks SVG XSS)
-- ============================================================================
UPDATE storage.buckets
SET file_size_limit = 2097152,
    allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']
WHERE id = 'avatars';
