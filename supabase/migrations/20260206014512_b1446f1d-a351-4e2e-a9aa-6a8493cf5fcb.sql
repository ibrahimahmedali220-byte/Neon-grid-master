-- User Progress Table (Level & Coins System)
CREATE TABLE public.user_progress (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL UNIQUE,
    current_level integer NOT NULL DEFAULT 1,
    level_progress integer NOT NULL DEFAULT 0,
    total_xp integer NOT NULL DEFAULT 0,
    coins integer NOT NULL DEFAULT 100,
    total_coins_earned integer NOT NULL DEFAULT 0,
    total_coins_spent integer NOT NULL DEFAULT 0,
    games_won integer NOT NULL DEFAULT 0,
    games_played integer NOT NULL DEFAULT 0,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.user_progress ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view their own progress"
ON public.user_progress FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own progress"
ON public.user_progress FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own progress"
ON public.user_progress FOR UPDATE
USING (auth.uid() = user_id);

-- Challenge Board Types
CREATE TYPE public.challenge_tier AS ENUM ('bronze', 'silver', 'gold');

-- Challenge Matches Table
CREATE TABLE public.challenge_matches (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    room_code varchar NOT NULL UNIQUE,
    tier challenge_tier NOT NULL,
    entry_fee integer NOT NULL,
    prize integer NOT NULL,
    player_x_id uuid NOT NULL,
    player_x_name varchar NOT NULL,
    player_o_id uuid,
    player_o_name varchar,
    player_x_paid boolean NOT NULL DEFAULT false,
    player_o_paid boolean NOT NULL DEFAULT false,
    board text[] NOT NULL DEFAULT ARRAY['', '', '', '', '', '', '', '', ''],
    current_turn varchar NOT NULL DEFAULT 'X',
    winner varchar,
    status varchar NOT NULL DEFAULT 'waiting',
    coins_distributed boolean NOT NULL DEFAULT false,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.challenge_matches ENABLE ROW LEVEL SECURITY;

-- RLS Policies for challenge matches
CREATE POLICY "Anyone can view challenge matches"
ON public.challenge_matches FOR SELECT
USING (true);

CREATE POLICY "Authenticated users can create challenge matches"
ON public.challenge_matches FOR INSERT
WITH CHECK (auth.uid() IS NOT NULL AND auth.uid() = player_x_id);

CREATE POLICY "Players can update their challenge matches"
ON public.challenge_matches FOR UPDATE
USING (
    auth.uid() IS NOT NULL AND 
    (player_x_id = auth.uid() OR player_o_id = auth.uid() OR status = 'waiting')
);

-- Coin Transactions Table (Audit Trail)
CREATE TABLE public.coin_transactions (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL,
    amount integer NOT NULL,
    transaction_type varchar NOT NULL,
    reference_id uuid,
    description text,
    balance_before integer NOT NULL,
    balance_after integer NOT NULL,
    created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.coin_transactions ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view their own transactions"
ON public.coin_transactions FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "System can insert transactions"
ON public.coin_transactions FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Function to update timestamp
CREATE OR REPLACE FUNCTION public.update_user_progress_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Triggers
CREATE TRIGGER update_user_progress_updated_at
BEFORE UPDATE ON public.user_progress
FOR EACH ROW
EXECUTE FUNCTION public.update_user_progress_timestamp();

CREATE TRIGGER update_challenge_matches_updated_at
BEFORE UPDATE ON public.challenge_matches
FOR EACH ROW
EXECUTE FUNCTION public.update_game_match_timestamp();

-- Enable realtime for challenge matches
ALTER PUBLICATION supabase_realtime ADD TABLE public.challenge_matches;

-- Create index for faster lookups
CREATE INDEX idx_user_progress_user_id ON public.user_progress(user_id);
CREATE INDEX idx_challenge_matches_room_code ON public.challenge_matches(room_code);
CREATE INDEX idx_challenge_matches_status ON public.challenge_matches(status);
CREATE INDEX idx_coin_transactions_user_id ON public.coin_transactions(user_id);