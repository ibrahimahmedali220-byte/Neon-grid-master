-- Create chat rooms table for different chat types
CREATE TABLE public.chat_rooms (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'general' CHECK (type IN ('general', 'primary', 'request')),
  created_by TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create chat requests table
CREATE TABLE public.chat_requests (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  from_player_id TEXT NOT NULL,
  from_player_name TEXT NOT NULL,
  to_player_id TEXT NOT NULL,
  to_player_name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'rejected')),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Add room_type to chat_messages if not exists
ALTER TABLE public.chat_messages ADD COLUMN IF NOT EXISTS room_type TEXT DEFAULT 'general';

-- Enable RLS
ALTER TABLE public.chat_rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_requests ENABLE ROW LEVEL SECURITY;

-- Policies for chat_rooms (public read/write for now)
CREATE POLICY "Anyone can view chat rooms" ON public.chat_rooms FOR SELECT USING (true);
CREATE POLICY "Anyone can create chat rooms" ON public.chat_rooms FOR INSERT WITH CHECK (true);

-- Policies for chat_requests
CREATE POLICY "Anyone can view chat requests" ON public.chat_requests FOR SELECT USING (true);
CREATE POLICY "Anyone can create chat requests" ON public.chat_requests FOR INSERT WITH CHECK (true);
CREATE POLICY "Anyone can update chat requests" ON public.chat_requests FOR UPDATE USING (true);

-- Enable realtime for new tables
ALTER PUBLICATION supabase_realtime ADD TABLE public.chat_rooms;
ALTER PUBLICATION supabase_realtime ADD TABLE public.chat_requests;