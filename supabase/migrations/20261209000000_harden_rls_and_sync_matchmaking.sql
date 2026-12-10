-- Consolidate matchmaking/chat RLS policies and harden brain_puzzles & challenge_matches access

-- 1. Matchmaking queue policies (idempotent sync with Drizzle migration)
DROP POLICY IF EXISTS "Authenticated users can view queue" ON public.matchmaking_queue;
DROP POLICY IF EXISTS "Authenticated users can join queue" ON public.matchmaking_queue;
DROP POLICY IF EXISTS "Users can update their queue entry" ON public.matchmaking_queue;
DROP POLICY IF EXISTS "Users can leave queue" ON public.matchmaking_queue;
DROP POLICY IF EXISTS "Players can view their own queue entry" ON public.matchmaking_queue;
DROP POLICY IF EXISTS "Players can join their own queue" ON public.matchmaking_queue;
DROP POLICY IF EXISTS "Players can update their own queue entry" ON public.matchmaking_queue;
DROP POLICY IF EXISTS "Players can leave their own queue" ON public.matchmaking_queue;

CREATE POLICY "Players can view their own queue entry"
ON public.matchmaking_queue
FOR SELECT
TO authenticated
USING (player_id = (SELECT auth.uid())::text);

CREATE POLICY "Players can join their own queue"
ON public.matchmaking_queue
FOR INSERT
TO authenticated
WITH CHECK (player_id = (SELECT auth.uid())::text);

CREATE POLICY "Players can update their own queue entry"
ON public.matchmaking_queue
FOR UPDATE
TO authenticated
USING (player_id = (SELECT auth.uid())::text)
WITH CHECK (player_id = (SELECT auth.uid())::text);

CREATE POLICY "Players can leave their own queue"
ON public.matchmaking_queue
FOR DELETE
TO authenticated
USING (player_id = (SELECT auth.uid())::text);

-- Server-authoritative matchmaking RPC
CREATE OR REPLACE FUNCTION public.join_matchmaking(p_player_name text, p_board_size integer DEFAULT 3)
RETURNS public.matchmaking_queue
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_player_name text := nullif(btrim(p_player_name), '');
  v_opponent public.matchmaking_queue%ROWTYPE;
  v_entry public.matchmaking_queue%ROWTYPE;
  v_room_code text;
  v_board text[];
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF v_player_name IS NULL OR length(v_player_name) > 40 THEN
    RAISE EXCEPTION 'Player name must be between 1 and 40 characters';
  END IF;

  IF p_board_size IS NULL OR p_board_size NOT IN (3, 4, 5) THEN
    RAISE EXCEPTION 'Board size must be 3, 4, or 5';
  END IF;

  DELETE FROM public.matchmaking_queue
  WHERE player_id = v_user_id::text;

  SELECT *
  INTO v_opponent
  FROM public.matchmaking_queue
  WHERE status = 'waiting'
    AND player_id <> v_user_id::text
    AND player_id ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
  ORDER BY created_at ASC
  LIMIT 1
  FOR UPDATE SKIP LOCKED;

  IF FOUND THEN
    LOOP
      v_room_code := substr(upper(replace(gen_random_uuid()::text, '-', '')), 1, 6);
      EXIT WHEN NOT EXISTS (
        SELECT 1 FROM public.game_matches WHERE room_code = v_room_code
      );
    END LOOP;

    v_board := array_fill(''::text, ARRAY[p_board_size * p_board_size]);

    INSERT INTO public.game_matches (
      room_code, player_x_id, player_o_id, player_x_name, player_o_name,
      board, current_turn, status
    )
    VALUES (
      v_room_code, v_opponent.player_id::uuid, v_user_id,
      v_opponent.player_name, v_player_name, v_board, 'X', 'playing'
    );

    UPDATE public.matchmaking_queue
    SET matched_room_code = v_room_code,
        status = 'matched',
        updated_at = now()
    WHERE id = v_opponent.id;

    INSERT INTO public.matchmaking_queue (player_id, player_name, matched_room_code, status)
    VALUES (v_user_id::text, v_player_name, v_room_code, 'matched')
    RETURNING * INTO v_entry;
  ELSE
    INSERT INTO public.matchmaking_queue (player_id, player_name, status)
    VALUES (v_user_id::text, v_player_name, 'waiting')
    RETURNING * INTO v_entry;
  END IF;

  RETURN v_entry;
END;
$$;

REVOKE ALL ON FUNCTION public.join_matchmaking(text, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.join_matchmaking(text, integer) TO authenticated;

-- 2. Scoped game_matches, chat_messages, chat_requests, chat_rooms policies
DROP POLICY IF EXISTS "Authenticated users can create matches" ON public.game_matches;
DROP POLICY IF EXISTS "Players can create their own matches" ON public.game_matches;
CREATE POLICY "Players can create their own matches"
ON public.game_matches
FOR INSERT
TO authenticated
WITH CHECK (
  player_x_id = (SELECT auth.uid())
  AND player_o_id IS NULL
);

DROP POLICY IF EXISTS "Authenticated users can send messages" ON public.chat_messages;
DROP POLICY IF EXISTS "Players can send their own messages" ON public.chat_messages;
CREATE POLICY "Players can send their own messages"
ON public.chat_messages
FOR INSERT
TO authenticated
WITH CHECK (player_id = (SELECT auth.uid())::text);

DROP POLICY IF EXISTS "Anyone can create chat requests" ON public.chat_requests;
DROP POLICY IF EXISTS "Anyone can view chat requests" ON public.chat_requests;
DROP POLICY IF EXISTS "Anyone can update chat requests" ON public.chat_requests;
DROP POLICY IF EXISTS "Players can create their own chat requests" ON public.chat_requests;
DROP POLICY IF EXISTS "Players can view their chat requests" ON public.chat_requests;
DROP POLICY IF EXISTS "Recipients can respond to chat requests" ON public.chat_requests;

CREATE POLICY "Players can create their own chat requests"
ON public.chat_requests
FOR INSERT
TO authenticated
WITH CHECK (
  from_player_id = (SELECT auth.uid())::text
  AND status = 'pending'
);

CREATE POLICY "Players can view their chat requests"
ON public.chat_requests
FOR SELECT
TO authenticated
USING (
  from_player_id = (SELECT auth.uid())::text
  OR to_player_id = (SELECT auth.uid())::text
);

CREATE POLICY "Recipients can respond to chat requests"
ON public.chat_requests
FOR UPDATE
TO authenticated
USING (
  to_player_id = (SELECT auth.uid())::text
  AND status = 'pending'
)
WITH CHECK (
  to_player_id = (SELECT auth.uid())::text
  AND status IN ('accepted', 'rejected')
  AND from_player_id <> (SELECT auth.uid())::text
);

DROP POLICY IF EXISTS "Anyone can view chat rooms" ON public.chat_rooms;
DROP POLICY IF EXISTS "Anyone can create chat rooms" ON public.chat_rooms;
DROP POLICY IF EXISTS "Players can view their own chat rooms" ON public.chat_rooms;
DROP POLICY IF EXISTS "Players can create their own chat rooms" ON public.chat_rooms;

CREATE POLICY "Players can view their own chat rooms"
ON public.chat_rooms
FOR SELECT
TO authenticated
USING (created_by = (SELECT auth.uid())::text);

CREATE POLICY "Players can create their own chat rooms"
ON public.chat_rooms
FOR INSERT
TO authenticated
WITH CHECK (created_by = (SELECT auth.uid())::text);

-- 3. Restrict brain_puzzles writes strictly to admin role in app_metadata
DROP POLICY IF EXISTS "Admins can insert puzzles" ON public.brain_puzzles;
DROP POLICY IF EXISTS "Admins can update puzzles" ON public.brain_puzzles;
DROP POLICY IF EXISTS "Admins can delete puzzles" ON public.brain_puzzles;

CREATE POLICY "Admins can insert puzzles"
ON public.brain_puzzles
FOR INSERT
TO authenticated
WITH CHECK ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

CREATE POLICY "Admins can update puzzles"
ON public.brain_puzzles
FOR UPDATE
TO authenticated
USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
WITH CHECK ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

CREATE POLICY "Admins can delete puzzles"
ON public.brain_puzzles
FOR DELETE
TO authenticated
USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

-- 4. Scope challenge_matches read/write to authenticated participants & waiting rooms
DROP POLICY IF EXISTS "Anyone can view challenge matches" ON public.challenge_matches;
DROP POLICY IF EXISTS "Players can update their challenge matches" ON public.challenge_matches;

CREATE POLICY "Authenticated users can view open or own challenge matches"
ON public.challenge_matches
FOR SELECT
TO authenticated
USING (
  status = 'waiting'
  OR player_x_id = (SELECT auth.uid())
  OR player_o_id = (SELECT auth.uid())
);

CREATE POLICY "Participants can update challenge matches"
ON public.challenge_matches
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
