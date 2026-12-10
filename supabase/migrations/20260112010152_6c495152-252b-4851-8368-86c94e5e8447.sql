-- Create chat_messages table for in-game chat
CREATE TABLE public.chat_messages (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  room_code VARCHAR NOT NULL,
  player_id VARCHAR NOT NULL,
  player_name VARCHAR NOT NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;

-- Policies for chat
CREATE POLICY "Anyone can read chat messages" 
ON public.chat_messages 
FOR SELECT 
USING (true);

CREATE POLICY "Anyone can send messages" 
ON public.chat_messages 
FOR INSERT 
WITH CHECK (true);

-- Create matchmaking_queue table
CREATE TABLE public.matchmaking_queue (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  player_id VARCHAR NOT NULL UNIQUE,
  player_name VARCHAR NOT NULL,
  matched_room_code VARCHAR,
  status VARCHAR NOT NULL DEFAULT 'waiting',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.matchmaking_queue ENABLE ROW LEVEL SECURITY;

-- Policies for matchmaking
CREATE POLICY "Anyone can view queue" 
ON public.matchmaking_queue 
FOR SELECT 
USING (true);

CREATE POLICY "Anyone can join queue" 
ON public.matchmaking_queue 
FOR INSERT 
WITH CHECK (true);

CREATE POLICY "Anyone can update queue" 
ON public.matchmaking_queue 
FOR UPDATE 
USING (true);

CREATE POLICY "Anyone can leave queue" 
ON public.matchmaking_queue 
FOR DELETE 
USING (true);

-- Trigger for matchmaking updated_at
CREATE TRIGGER update_matchmaking_queue_timestamp
BEFORE UPDATE ON public.matchmaking_queue
FOR EACH ROW
EXECUTE FUNCTION public.update_game_match_timestamp();

-- Enable realtime for both tables
ALTER PUBLICATION supabase_realtime ADD TABLE public.chat_messages;
ALTER PUBLICATION supabase_realtime ADD TABLE public.matchmaking_queue;