-- Brain Puzzles table
CREATE TABLE public.brain_puzzles (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  level INTEGER NOT NULL UNIQUE,
  category TEXT NOT NULL CHECK (category IN ('logic', 'math', 'visual', 'word', 'memory', 'pattern')),
  question TEXT NOT NULL,
  options JSONB DEFAULT NULL,
  answer TEXT NOT NULL,
  hint1 TEXT,
  hint2 TEXT,
  hint3 TEXT,
  difficulty TEXT NOT NULL DEFAULT 'easy' CHECK (difficulty IN ('easy', 'medium', 'hard', 'expert')),
  timer_seconds INTEGER DEFAULT NULL,
  coins_reward INTEGER NOT NULL DEFAULT 10,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- User puzzle progress table
CREATE TABLE public.user_puzzle_progress (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  puzzle_id UUID REFERENCES public.brain_puzzles(id) ON DELETE CASCADE,
  level INTEGER NOT NULL,
  completed BOOLEAN NOT NULL DEFAULT false,
  attempts INTEGER NOT NULL DEFAULT 0,
  hints_used INTEGER NOT NULL DEFAULT 0,
  skipped BOOLEAN NOT NULL DEFAULT false,
  coins_earned INTEGER NOT NULL DEFAULT 0,
  completed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id, level)
);

-- Puzzle leaderboard table
CREATE TABLE public.puzzle_leaderboard (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE,
  username TEXT NOT NULL,
  avatar_url TEXT,
  total_completed INTEGER NOT NULL DEFAULT 0,
  current_streak INTEGER NOT NULL DEFAULT 0,
  best_streak INTEGER NOT NULL DEFAULT 0,
  total_coins_earned INTEGER NOT NULL DEFAULT 0,
  highest_level INTEGER NOT NULL DEFAULT 0,
  last_played TIMESTAMP WITH TIME ZONE DEFAULT now(),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Daily challenges table
CREATE TABLE public.daily_challenges (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  puzzle_id UUID REFERENCES public.brain_puzzles(id) ON DELETE CASCADE,
  challenge_date DATE NOT NULL UNIQUE DEFAULT CURRENT_DATE,
  bonus_coins INTEGER NOT NULL DEFAULT 50,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- User daily challenge completions
CREATE TABLE public.user_daily_completions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  daily_challenge_id UUID REFERENCES public.daily_challenges(id) ON DELETE CASCADE,
  completed_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id, daily_challenge_id)
);

-- Enable RLS
ALTER TABLE public.brain_puzzles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_puzzle_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.puzzle_leaderboard ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_challenges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_daily_completions ENABLE ROW LEVEL SECURITY;

-- Brain puzzles - everyone can read
CREATE POLICY "Anyone can view puzzles"
ON public.brain_puzzles FOR SELECT
USING (true);

-- User puzzle progress policies
CREATE POLICY "Users can view their own progress"
ON public.user_puzzle_progress FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own progress"
ON public.user_puzzle_progress FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own progress"
ON public.user_puzzle_progress FOR UPDATE
USING (auth.uid() = user_id);

-- Puzzle leaderboard policies
CREATE POLICY "Anyone can view leaderboard"
ON public.puzzle_leaderboard FOR SELECT
USING (true);

CREATE POLICY "Users can insert their own leaderboard entry"
ON public.puzzle_leaderboard FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own leaderboard entry"
ON public.puzzle_leaderboard FOR UPDATE
USING (auth.uid() = user_id);

-- Daily challenges - everyone can read
CREATE POLICY "Anyone can view daily challenges"
ON public.daily_challenges FOR SELECT
USING (true);

-- User daily completions policies
CREATE POLICY "Users can view their own completions"
ON public.user_daily_completions FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own completions"
ON public.user_daily_completions FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Enable realtime for leaderboard
ALTER PUBLICATION supabase_realtime ADD TABLE public.puzzle_leaderboard;

-- Create timestamp update trigger for user_puzzle_progress
CREATE TRIGGER update_user_puzzle_progress_timestamp
BEFORE UPDATE ON public.user_puzzle_progress
FOR EACH ROW
EXECUTE FUNCTION public.update_user_progress_timestamp();

-- Create timestamp update trigger for puzzle_leaderboard
CREATE TRIGGER update_puzzle_leaderboard_timestamp
BEFORE UPDATE ON public.puzzle_leaderboard
FOR EACH ROW
EXECUTE FUNCTION public.update_user_progress_timestamp();