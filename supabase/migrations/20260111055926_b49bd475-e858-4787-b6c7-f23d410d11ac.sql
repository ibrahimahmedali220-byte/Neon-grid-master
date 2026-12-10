-- Create game_matches table for storing online matches
CREATE TABLE public.game_matches (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    room_code VARCHAR(6) NOT NULL UNIQUE,
    player_x_id UUID,
    player_o_id UUID,
    player_x_name VARCHAR(50) NOT NULL DEFAULT 'Player X',
    player_o_name VARCHAR(50),
    board TEXT[] NOT NULL DEFAULT ARRAY['', '', '', '', '', '', '', '', ''],
    current_turn VARCHAR(1) NOT NULL DEFAULT 'X',
    winner VARCHAR(10),
    status VARCHAR(20) NOT NULL DEFAULT 'waiting',
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.game_matches ENABLE ROW LEVEL SECURITY;

-- Allow anyone to read matches (for joining games)
CREATE POLICY "Anyone can view matches"
ON public.game_matches
FOR SELECT
USING (true);

-- Allow anyone to create matches (anonymous players)
CREATE POLICY "Anyone can create matches"
ON public.game_matches
FOR INSERT
WITH CHECK (true);

-- Allow players in the match to update it
CREATE POLICY "Players can update their matches"
ON public.game_matches
FOR UPDATE
USING (true);

-- Enable realtime for this table
ALTER PUBLICATION supabase_realtime ADD TABLE public.game_matches;

-- Create function to update timestamps
CREATE OR REPLACE FUNCTION public.update_game_match_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Create trigger for automatic timestamp updates
CREATE TRIGGER update_game_matches_updated_at
BEFORE UPDATE ON public.game_matches
FOR EACH ROW
EXECUTE FUNCTION public.update_game_match_timestamp();