-- Drop the existing UPDATE policy
DROP POLICY IF EXISTS "Players can update their own matches" ON public.game_matches;

-- Create a proper UPDATE policy that restricts to authenticated players in the match
CREATE POLICY "Players can update their own matches" 
ON public.game_matches 
FOR UPDATE 
USING (
  auth.uid() IS NOT NULL AND
  (player_x_id::text = auth.uid()::text OR player_o_id::text = auth.uid()::text OR status = 'waiting')
)
WITH CHECK (
  auth.uid() IS NOT NULL AND
  (player_x_id::text = auth.uid()::text OR player_o_id::text = auth.uid()::text OR status = 'waiting')
);

-- Create a spectator view policy (anyone can watch finished or playing games)
DROP POLICY IF EXISTS "Anyone can view matches" ON public.game_matches;
CREATE POLICY "Anyone can view matches for spectating" 
ON public.game_matches 
FOR SELECT 
USING (true);

-- Update INSERT policy to require authentication
DROP POLICY IF EXISTS "Anyone can create matches" ON public.game_matches;
CREATE POLICY "Authenticated users can create matches" 
ON public.game_matches 
FOR INSERT 
WITH CHECK (auth.uid() IS NOT NULL);

-- Allow authenticated users to delete their rooms (when leaving)
CREATE POLICY "Players can delete their waiting rooms" 
ON public.game_matches 
FOR DELETE 
USING (
  auth.uid() IS NOT NULL AND 
  player_x_id::text = auth.uid()::text AND 
  status = 'waiting'
);

-- Update matchmaking queue policies for authenticated users
DROP POLICY IF EXISTS "Anyone can join queue" ON public.matchmaking_queue;
DROP POLICY IF EXISTS "Anyone can leave queue" ON public.matchmaking_queue;
DROP POLICY IF EXISTS "Anyone can update queue" ON public.matchmaking_queue;
DROP POLICY IF EXISTS "Anyone can view queue" ON public.matchmaking_queue;

CREATE POLICY "Authenticated users can view queue" 
ON public.matchmaking_queue 
FOR SELECT 
USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can join queue" 
ON public.matchmaking_queue 
FOR INSERT 
WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Users can update their queue entry" 
ON public.matchmaking_queue 
FOR UPDATE 
USING (auth.uid() IS NOT NULL);

CREATE POLICY "Users can leave queue" 
ON public.matchmaking_queue 
FOR DELETE 
USING (auth.uid() IS NOT NULL);

-- Update chat policies for authenticated users
DROP POLICY IF EXISTS "Anyone can read chat messages" ON public.chat_messages;
DROP POLICY IF EXISTS "Anyone can send messages" ON public.chat_messages;

CREATE POLICY "Anyone can read chat messages" 
ON public.chat_messages 
FOR SELECT 
USING (true);

CREATE POLICY "Authenticated users can send messages" 
ON public.chat_messages 
FOR INSERT 
WITH CHECK (auth.uid() IS NOT NULL);

-- Create achievements table
CREATE TABLE IF NOT EXISTS public.achievements (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL,
  achievement_id text NOT NULL,
  unlocked_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE(user_id, achievement_id)
);

-- Enable RLS on achievements
ALTER TABLE public.achievements ENABLE ROW LEVEL SECURITY;

-- RLS policies for achievements
CREATE POLICY "Users can view their own achievements" 
ON public.achievements 
FOR SELECT 
USING (auth.uid()::text = user_id::text);

CREATE POLICY "Users can unlock achievements" 
ON public.achievements 
FOR INSERT 
WITH CHECK (auth.uid()::text = user_id::text);

-- Enable realtime for achievements
ALTER PUBLICATION supabase_realtime ADD TABLE public.achievements;