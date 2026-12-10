// Puzzle Store - Brain Master Challenge System
import { supabase } from '@/integrations/supabase/client';
import { updateCoins } from './progressStore';

export interface BrainPuzzle {
  id: string;
  level: number;
  category: 'logic' | 'math' | 'visual' | 'word' | 'memory' | 'pattern';
  question: string;
  options: string[] | null;
  answer: string;
  hint1: string | null;
  hint2: string | null;
  hint3: string | null;
  difficulty: 'easy' | 'medium' | 'hard' | 'expert';
  timer_seconds: number | null;
  coins_reward: number;
}

export interface UserPuzzleProgress {
  id: string;
  user_id: string;
  puzzle_id: string;
  level: number;
  completed: boolean;
  attempts: number;
  hints_used: number;
  skipped: boolean;
  coins_earned: number;
  completed_at: string | null;
}

export interface PuzzleLeaderboardEntry {
  id: string;
  user_id: string;
  username: string;
  avatar_url: string | null;
  total_completed: number;
  current_streak: number;
  best_streak: number;
  total_coins_earned: number;
  highest_level: number;
  last_played: string;
}

export interface DailyChallenge {
  id: string;
  puzzle_id: string;
  challenge_date: string;
  bonus_coins: number;
  puzzle?: BrainPuzzle;
}

// Hint costs
export const HINT_COSTS = [10, 20, 30]; // Cost for hint 1, 2, 3
export const SKIP_COST = 50;
export const STREAK_BONUS = 5; // Extra coins per streak level

// Get all puzzles
export const getAllPuzzles = async (): Promise<BrainPuzzle[]> => {
  const { data, error } = await supabase
    .from('brain_puzzles')
    .select('*')
    .order('level', { ascending: true });

  if (error) {
    console.error('Error fetching puzzles:', error);
    return [];
  }

  return (data || []).map(p => ({
    ...p,
    options: p.options as string[] | null
  })) as BrainPuzzle[];
};

// Get puzzle by level
export const getPuzzleByLevel = async (level: number): Promise<BrainPuzzle | null> => {
  const { data, error } = await supabase
    .from('brain_puzzles')
    .select('*')
    .eq('level', level)
    .maybeSingle();

  if (error) {
    console.error('Error fetching puzzle:', error);
    return null;
  }

  if (!data) return null;

  return {
    ...data,
    options: data.options as string[] | null
  } as BrainPuzzle;
};

// Get user's puzzle progress
export const getUserPuzzleProgress = async (): Promise<UserPuzzleProgress[]> => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];

  const { data, error } = await supabase
    .from('user_puzzle_progress')
    .select('*')
    .eq('user_id', user.id)
    .order('level', { ascending: true });

  if (error) {
    console.error('Error fetching progress:', error);
    return [];
  }

  return (data || []) as UserPuzzleProgress[];
};

// Get user's current level (highest unlocked)
export const getCurrentPuzzleLevel = async (): Promise<number> => {
  const progress = await getUserPuzzleProgress();
  if (progress.length === 0) return 1;

  const completedLevels = progress.filter(p => p.completed || p.skipped);
  if (completedLevels.length === 0) return 1;

  const highestCompleted = Math.max(...completedLevels.map(p => p.level));
  return highestCompleted + 1;
};

// Check answer
export const checkAnswer = async (
  puzzleId: string,
  level: number,
  userAnswer: string
): Promise<{
  correct: boolean;
  coinsEarned: number;
  streak: number;
}> => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { correct: false, coinsEarned: 0, streak: 0 };

  // Get the puzzle
  const { data: puzzle } = await supabase
    .from('brain_puzzles')
    .select('*')
    .eq('id', puzzleId)
    .single();

  if (!puzzle) return { correct: false, coinsEarned: 0, streak: 0 };

  const isCorrect = userAnswer.toLowerCase().trim() === puzzle.answer.toLowerCase().trim();

  // Get or create progress
  const { data: existingProgress } = await supabase
    .from('user_puzzle_progress')
    .select('*')
    .eq('user_id', user.id)
    .eq('level', level)
    .maybeSingle();

  if (existingProgress) {
    // Update attempts
    await supabase
      .from('user_puzzle_progress')
      .update({
        attempts: existingProgress.attempts + 1,
        completed: isCorrect || existingProgress.completed,
        coins_earned: isCorrect ? puzzle.coins_reward : existingProgress.coins_earned,
        completed_at: isCorrect ? new Date().toISOString() : existingProgress.completed_at,
      })
      .eq('id', existingProgress.id);
  } else {
    // Create new progress
    await supabase
      .from('user_puzzle_progress')
      .insert({
        user_id: user.id,
        puzzle_id: puzzleId,
        level,
        completed: isCorrect,
        attempts: 1,
        hints_used: 0,
        coins_earned: isCorrect ? puzzle.coins_reward : 0,
        completed_at: isCorrect ? new Date().toISOString() : null,
      });
  }

  let coinsEarned = 0;
  let streak = 0;

  if (isCorrect) {
    // Update leaderboard
    const leaderboardEntry = await getOrCreateLeaderboardEntry();
    if (leaderboardEntry) {
      streak = leaderboardEntry.current_streak + 1;
      const streakBonus = Math.floor(streak / 3) * STREAK_BONUS;
      coinsEarned = puzzle.coins_reward + streakBonus;

      await supabase
        .from('puzzle_leaderboard')
        .update({
          total_completed: leaderboardEntry.total_completed + 1,
          current_streak: streak,
          best_streak: Math.max(leaderboardEntry.best_streak, streak),
          total_coins_earned: leaderboardEntry.total_coins_earned + coinsEarned,
          highest_level: Math.max(leaderboardEntry.highest_level, level),
          last_played: new Date().toISOString(),
        })
        .eq('user_id', user.id);
    }

    // Add coins to user
    await updateCoins(coinsEarned, 'puzzle_reward', `Brain puzzle level ${level} completed!`);
  } else {
    // Reset streak on wrong answer
    await supabase
      .from('puzzle_leaderboard')
      .update({ current_streak: 0 })
      .eq('user_id', user.id);
  }

  return { correct: isCorrect, coinsEarned, streak };
};

// Use hint
export const useHint = async (
  level: number,
  hintNumber: 1 | 2 | 3
): Promise<{ success: boolean; hint: string | null }> => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { success: false, hint: null };

  const hintCost = HINT_COSTS[hintNumber - 1];

  // Deduct coins
  const updated = await updateCoins(-hintCost, 'hint_purchase', `Hint ${hintNumber} for puzzle`);
  if (!updated) return { success: false, hint: null };

  // Get puzzle hint
  const puzzle = await getPuzzleByLevel(level);
  if (!puzzle) return { success: false, hint: null };

  const hints = [puzzle.hint1, puzzle.hint2, puzzle.hint3];
  const hint = hints[hintNumber - 1];

  // Update progress
  const { data: progress } = await supabase
    .from('user_puzzle_progress')
    .select('*')
    .eq('user_id', user.id)
    .eq('level', level)
    .maybeSingle();

  if (progress) {
    await supabase
      .from('user_puzzle_progress')
      .update({ hints_used: Math.max(progress.hints_used, hintNumber) })
      .eq('id', progress.id);
  }

  return { success: true, hint };
};

// Skip level
export const skipLevel = async (level: number): Promise<boolean> => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return false;

  // Deduct coins
  const updated = await updateCoins(-SKIP_COST, 'level_skip', `Skipped puzzle level ${level}`);
  if (!updated) return false;

  // Get puzzle
  const puzzle = await getPuzzleByLevel(level);
  if (!puzzle) return false;

  // Update or create progress
  const { data: existingProgress } = await supabase
    .from('user_puzzle_progress')
    .select('*')
    .eq('user_id', user.id)
    .eq('level', level)
    .maybeSingle();

  if (existingProgress) {
    await supabase
      .from('user_puzzle_progress')
      .update({ skipped: true })
      .eq('id', existingProgress.id);
  } else {
    await supabase
      .from('user_puzzle_progress')
      .insert({
        user_id: user.id,
        puzzle_id: puzzle.id,
        level,
        completed: false,
        attempts: 0,
        hints_used: 0,
        skipped: true,
        coins_earned: 0,
      });
  }

  // Reset streak
  await supabase
    .from('puzzle_leaderboard')
    .update({ current_streak: 0 })
    .eq('user_id', user.id);

  return true;
};

// Get or create leaderboard entry
export const getOrCreateLeaderboardEntry = async (): Promise<PuzzleLeaderboardEntry | null> => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: existing } = await supabase
    .from('puzzle_leaderboard')
    .select('*')
    .eq('user_id', user.id)
    .maybeSingle();

  if (existing) return existing as PuzzleLeaderboardEntry;

  // Get profile for username
  const { data: profile } = await supabase
    .from('profiles')
    .select('username, avatar_url')
    .eq('user_id', user.id)
    .maybeSingle();

  const { data: newEntry, error } = await supabase
    .from('puzzle_leaderboard')
    .insert({
      user_id: user.id,
      username: profile?.username || 'Player',
      avatar_url: profile?.avatar_url,
      total_completed: 0,
      current_streak: 0,
      best_streak: 0,
      total_coins_earned: 0,
      highest_level: 0,
    })
    .select()
    .single();

  if (error) {
    console.error('Error creating leaderboard entry:', error);
    return null;
  }

  return newEntry as PuzzleLeaderboardEntry;
};

// Get leaderboard
export const getPuzzleLeaderboard = async (limit: number = 100): Promise<PuzzleLeaderboardEntry[]> => {
  const { data, error } = await supabase
    .from('puzzle_leaderboard')
    .select('*')
    .order('highest_level', { ascending: false })
    .order('total_completed', { ascending: false })
    .limit(limit);

  if (error) {
    console.error('Error fetching leaderboard:', error);
    return [];
  }

  return (data || []) as PuzzleLeaderboardEntry[];
};

// Get today's daily challenge
export const getDailyChallenge = async (): Promise<DailyChallenge | null> => {
  const today = new Date().toISOString().split('T')[0];

  const { data, error } = await supabase
    .from('daily_challenges')
    .select(`
      *,
      brain_puzzles (*)
    `)
    .eq('challenge_date', today)
    .maybeSingle();

  if (error || !data) {
    return null;
  }

  return {
    ...data,
    puzzle: data.brain_puzzles as unknown as BrainPuzzle
  } as DailyChallenge;
};

// Check if daily challenge completed
export const isDailyChallengeCompleted = async (): Promise<boolean> => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return false;

  const challenge = await getDailyChallenge();
  if (!challenge) return false;

  const { data } = await supabase
    .from('user_daily_completions')
    .select('id')
    .eq('user_id', user.id)
    .eq('daily_challenge_id', challenge.id)
    .maybeSingle();

  return !!data;
};

// Complete daily challenge
export const completeDailyChallenge = async (challengeId: string, bonusCoins: number): Promise<boolean> => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return false;

  const { error } = await supabase
    .from('user_daily_completions')
    .insert({
      user_id: user.id,
      daily_challenge_id: challengeId,
    });

  if (error) {
    console.error('Error completing daily challenge:', error);
    return false;
  }

  // Add bonus coins
  await updateCoins(bonusCoins, 'daily_challenge', 'Daily challenge completed!');

  return true;
};

// Watch ad for coins reward
export const watchAdForCoins = async (): Promise<number> => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return 0;

  const coinsReward = 25;
  await updateCoins(coinsReward, 'ad_reward', 'Watched ad for coins');
  
  return coinsReward;
};
