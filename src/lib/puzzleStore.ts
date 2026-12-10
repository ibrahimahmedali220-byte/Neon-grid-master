// Puzzle Store - Brain Master Challenge System
import { supabase } from '@/integrations/supabase/client';
import { updateCoins } from './progressStore';
import { addCoins, spendCoins } from './gameStore';
import { PUZZLE_QUESTIONS, type PuzzleQuestion } from './puzzleData';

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

const LOCAL_PROGRESS_KEY = 'ttt-local-puzzle-progress';
const LOCAL_DAILY_KEY = 'ttt-local-daily-completed';
const LOCAL_STREAK_KEY = 'ttt-local-puzzle-streak';

const toLocalBrainPuzzle = (q: PuzzleQuestion): BrainPuzzle => ({
  id: `local-level-${q.level}`,
  level: q.level,
  category: q.category,
  question: q.question,
  options: q.options,
  answer: q.answer,
  hint1: q.hint1,
  hint2: q.hint2,
  hint3: q.hint3,
  difficulty: q.difficulty,
  timer_seconds: q.timer_seconds,
  coins_reward: q.coins_reward,
});

const getLocalPuzzleByLevel = (level: number): BrainPuzzle | null => {
  const found = PUZZLE_QUESTIONS.find(q => q.level === level);
  return found ? toLocalBrainPuzzle(found) : null;
};

const getLocalProgress = (): UserPuzzleProgress[] => {
  try {
    const raw = localStorage.getItem(LOCAL_PROGRESS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const saveLocalProgressEntry = (entry: UserPuzzleProgress): void => {
  try {
    const list = getLocalProgress();
    const idx = list.findIndex(item => item.level === entry.level);
    if (idx >= 0) {
      list[idx] = entry;
    } else {
      list.push(entry);
    }
    list.sort((a, b) => a.level - b.level);
    localStorage.setItem(LOCAL_PROGRESS_KEY, JSON.stringify(list));
  } catch {
    // Ignore storage errors
  }
};

const getLocalStreak = (): number => {
  try {
    const val = parseInt(localStorage.getItem(LOCAL_STREAK_KEY) || '0', 10);
    return Number.isFinite(val) && val >= 0 ? val : 0;
  } catch {
    return 0;
  }
};

const setLocalStreak = (streak: number): void => {
  try {
    localStorage.setItem(LOCAL_STREAK_KEY, String(Math.max(0, streak)));
  } catch {
    // Ignore storage errors
  }
};

const isLocalPuzzleId = (id: string): boolean => id.startsWith('local-level-');

// Get all puzzles (merges cloud DB with all 500 local puzzles so no level is missing)
export const getAllPuzzles = async (): Promise<BrainPuzzle[]> => {
  const map = new Map<number, BrainPuzzle>();
  for (const q of PUZZLE_QUESTIONS) {
    map.set(q.level, toLocalBrainPuzzle(q));
  }

  const { data, error } = await supabase
    .from('brain_puzzles')
    .select('*')
    .order('level', { ascending: true });

  if (!error && data) {
    for (const p of data) {
      map.set(p.level, {
        ...p,
        options: p.options as string[] | null,
      } as BrainPuzzle);
    }
  }

  return Array.from(map.values()).sort((a, b) => a.level - b.level);
};

// Get puzzle by level (falls back to bundled 500-level puzzle bank)
export const getPuzzleByLevel = async (level: number): Promise<BrainPuzzle | null> => {
  const { data, error } = await supabase
    .from('brain_puzzles')
    .select('*')
    .eq('level', level)
    .maybeSingle();

  if (!error && data) {
    return {
      ...data,
      options: data.options as string[] | null,
    } as BrainPuzzle;
  }

  return getLocalPuzzleByLevel(level);
};

// Get user's puzzle progress (merges cloud + local progress)
export const getUserPuzzleProgress = async (): Promise<UserPuzzleProgress[]> => {
  const local = getLocalProgress();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return local;

  const { data, error } = await supabase
    .from('user_puzzle_progress')
    .select('*')
    .eq('user_id', user.id)
    .order('level', { ascending: true });

  if (error || !data) {
    return local;
  }

  const merged = new Map<number, UserPuzzleProgress>();
  for (const item of local) {
    merged.set(item.level, item);
  }
  for (const item of data as UserPuzzleProgress[]) {
    const prev = merged.get(item.level);
    merged.set(item.level, {
      ...item,
      completed: item.completed || Boolean(prev?.completed),
      skipped: item.skipped || Boolean(prev?.skipped),
    });
  }

  return Array.from(merged.values()).sort((a, b) => a.level - b.level);
};

// Get user's current level (highest unlocked, capped at 500)
export const getCurrentPuzzleLevel = async (): Promise<number> => {
  const progress = await getUserPuzzleProgress();
  if (progress.length === 0) return 1;

  const completedLevels = progress.filter(p => p.completed || p.skipped);
  if (completedLevels.length === 0) return 1;

  const highestCompleted = Math.max(...completedLevels.map(p => p.level));
  return Math.min(500, highestCompleted + 1);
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

  // Resolve puzzle from DB or local bank
  let puzzle: BrainPuzzle | null = null;
  if (!isLocalPuzzleId(puzzleId)) {
    const { data } = await supabase
      .from('brain_puzzles')
      .select('*')
      .eq('id', puzzleId)
      .maybeSingle();
    if (data) {
      puzzle = {
        ...data,
        options: data.options as string[] | null,
      } as BrainPuzzle;
    }
  }
  if (!puzzle) {
    puzzle = getLocalPuzzleByLevel(level);
  }
  if (!puzzle) return { correct: false, coinsEarned: 0, streak: 0 };

  const isCorrect = userAnswer.toLowerCase().trim() === puzzle.answer.toLowerCase().trim();

  // Always update local progress so all 500 levels unlock reliably
  const existingLocal = getLocalProgress().find(p => p.level === level);
  saveLocalProgressEntry({
    id: existingLocal?.id || `local-progress-${level}`,
    user_id: user?.id || 'local',
    puzzle_id: puzzle.id,
    level,
    completed: isCorrect || Boolean(existingLocal?.completed),
    attempts: (existingLocal?.attempts || 0) + 1,
    hints_used: existingLocal?.hints_used || 0,
    skipped: existingLocal?.skipped || false,
    coins_earned: isCorrect ? puzzle.coins_reward : (existingLocal?.coins_earned || 0),
    completed_at: isCorrect ? new Date().toISOString() : (existingLocal?.completed_at || null),
  });

  // Sync to cloud DB when authenticated and puzzle exists in DB
  if (user && !isLocalPuzzleId(puzzle.id)) {
    const { data: existingProgress } = await supabase
      .from('user_puzzle_progress')
      .select('*')
      .eq('user_id', user.id)
      .eq('level', level)
      .maybeSingle();

    if (existingProgress) {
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
      await supabase
        .from('user_puzzle_progress')
        .insert({
          user_id: user.id,
          puzzle_id: puzzle.id,
          level,
          completed: isCorrect,
          attempts: 1,
          hints_used: 0,
          coins_earned: isCorrect ? puzzle.coins_reward : 0,
          completed_at: isCorrect ? new Date().toISOString() : null,
        });
    }
  }

  let coinsEarned = 0;
  let streak = 0;

  if (isCorrect) {
    const nextLocalStreak = getLocalStreak() + 1;
    setLocalStreak(nextLocalStreak);
    streak = nextLocalStreak;
    const streakBonus = Math.floor(streak / 3) * STREAK_BONUS;
    coinsEarned = puzzle.coins_reward + streakBonus;

    if (user) {
      const leaderboardEntry = await getOrCreateLeaderboardEntry();
      if (leaderboardEntry) {
        streak = leaderboardEntry.current_streak + 1;
        setLocalStreak(streak);
        coinsEarned = puzzle.coins_reward + Math.floor(streak / 3) * STREAK_BONUS;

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

      const updated = await updateCoins(coinsEarned, 'puzzle_reward', `Brain puzzle level ${level} completed!`);
      if (!updated) {
        addCoins(coinsEarned);
      }
    } else {
      addCoins(coinsEarned);
    }
  } else {
    setLocalStreak(0);
    if (user) {
      await supabase
        .from('puzzle_leaderboard')
        .update({ current_streak: 0 })
        .eq('user_id', user.id);
    }
  }

  return { correct: isCorrect, coinsEarned, streak };
};

// Reveal hint
export const revealHint = async (
  level: number,
  hintNumber: 1 | 2 | 3
): Promise<{ success: boolean; hint: string | null }> => {
  const puzzle = await getPuzzleByLevel(level);
  if (!puzzle) return { success: false, hint: null };

  const hints = [puzzle.hint1, puzzle.hint2, puzzle.hint3];
  const hint = hints[hintNumber - 1];
  if (!hint) return { success: false, hint: null };

  const hintCost = HINT_COSTS[hintNumber - 1];
  const { data: { user } } = await supabase.auth.getUser();

  let paid = false;
  if (user) {
    const updated = await updateCoins(-hintCost, 'hint_purchase', `Hint ${hintNumber} for puzzle level ${level}`);
    paid = Boolean(updated);
  }
  if (!paid) {
    paid = spendCoins(hintCost);
  }
  if (!paid) return { success: false, hint: null };

  const existingLocal = getLocalProgress().find(p => p.level === level);
  saveLocalProgressEntry({
    id: existingLocal?.id || `local-progress-${level}`,
    user_id: user?.id || 'local',
    puzzle_id: puzzle.id,
    level,
    completed: existingLocal?.completed || false,
    attempts: existingLocal?.attempts || 0,
    hints_used: Math.max(existingLocal?.hints_used || 0, hintNumber),
    skipped: existingLocal?.skipped || false,
    coins_earned: existingLocal?.coins_earned || 0,
    completed_at: existingLocal?.completed_at || null,
  });

  if (user && !isLocalPuzzleId(puzzle.id)) {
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
  }

  return { success: true, hint };
};

// Skip level
export const skipLevel = async (level: number): Promise<boolean> => {
  const puzzle = await getPuzzleByLevel(level);
  if (!puzzle) return false;

  const { data: { user } } = await supabase.auth.getUser();

  let paid = false;
  if (user) {
    const updated = await updateCoins(-SKIP_COST, 'level_skip', `Skipped puzzle level ${level}`);
    paid = Boolean(updated);
  }
  if (!paid) {
    paid = spendCoins(SKIP_COST);
  }
  if (!paid) return false;

  const existingLocal = getLocalProgress().find(p => p.level === level);
  saveLocalProgressEntry({
    id: existingLocal?.id || `local-progress-${level}`,
    user_id: user?.id || 'local',
    puzzle_id: puzzle.id,
    level,
    completed: existingLocal?.completed || false,
    attempts: existingLocal?.attempts || 0,
    hints_used: existingLocal?.hints_used || 0,
    skipped: true,
    coins_earned: existingLocal?.coins_earned || 0,
    completed_at: existingLocal?.completed_at || null,
  });
  setLocalStreak(0);

  if (user && !isLocalPuzzleId(puzzle.id)) {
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

    await supabase
      .from('puzzle_leaderboard')
      .update({ current_streak: 0 })
      .eq('user_id', user.id);
  }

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

// Deterministic local daily challenge fallback so Daily Challenge is always available
const getLocalDailyChallenge = (today: string): DailyChallenge => {
  const dayNumber = Math.floor(new Date(today).getTime() / (1000 * 60 * 60 * 24));
  const idx = ((dayNumber % PUZZLE_QUESTIONS.length) + PUZZLE_QUESTIONS.length) % PUZZLE_QUESTIONS.length;
  const puzzle = toLocalBrainPuzzle(PUZZLE_QUESTIONS[idx]);
  return {
    id: `local-daily-${today}`,
    puzzle_id: puzzle.id,
    challenge_date: today,
    bonus_coins: 50,
    puzzle,
  };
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

  if (!error && data && data.brain_puzzles) {
    return {
      ...data,
      puzzle: data.brain_puzzles as unknown as BrainPuzzle,
    } as DailyChallenge;
  }

  return getLocalDailyChallenge(today);
};

// Check if daily challenge completed
export const isDailyChallengeCompleted = async (): Promise<boolean> => {
  const today = new Date().toISOString().split('T')[0];
  try {
    if (localStorage.getItem(LOCAL_DAILY_KEY) === today) {
      return true;
    }
  } catch {
    // Ignore storage errors
  }

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return false;

  const challenge = await getDailyChallenge();
  if (!challenge || challenge.id.startsWith('local-daily-')) return false;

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
  const today = new Date().toISOString().split('T')[0];
  const { data: { user } } = await supabase.auth.getUser();

  if (user && !challengeId.startsWith('local-daily-')) {
    const { error } = await supabase
      .from('user_daily_completions')
      .insert({
        user_id: user.id,
        daily_challenge_id: challengeId,
      });

    if (error && error.code !== '23505') {
      console.error('Error completing daily challenge:', error);
      return false;
    }
  }

  try {
    localStorage.setItem(LOCAL_DAILY_KEY, today);
  } catch {
    // Ignore storage errors
  }

  if (user) {
    const updated = await updateCoins(bonusCoins, 'daily_challenge', 'Daily challenge completed!');
    if (!updated) {
      addCoins(bonusCoins);
    }
  } else {
    addCoins(bonusCoins);
  }

  return true;
};

// Watch ad for coins reward
export const watchAdForCoins = async (): Promise<number> => {
  const coinsReward = 25;
  const { data: { user } } = await supabase.auth.getUser();
  if (user) {
    const updated = await updateCoins(coinsReward, 'ad_reward', 'Watched ad for coins');
    if (!updated) {
      addCoins(coinsReward);
    }
  } else {
    addCoins(coinsReward);
  }

  return coinsReward;
};
