// Progress Store - Level and Coin System with Backend Sync
import { supabase } from '@/integrations/supabase/client';

export interface UserProgress {
  id: string;
  user_id: string;
  current_level: number;
  level_progress: number;
  total_xp: number;
  coins: number;
  total_coins_earned: number;
  total_coins_spent: number;
  games_won: number;
  games_played: number;
}

export interface ChallengeMatch {
  id: string;
  room_code: string;
  tier: 'bronze' | 'silver' | 'gold';
  entry_fee: number;
  prize: number;
  player_x_id: string;
  player_x_name: string;
  player_o_id: string | null;
  player_o_name: string | null;
  player_x_paid: boolean;
  player_o_paid: boolean;
  board: string[];
  current_turn: string;
  winner: string | null;
  status: string;
  coins_distributed: boolean;
  created_at: string;
  updated_at: string;
}

export interface ChallengeTier {
  id: 'bronze' | 'silver' | 'gold';
  name: string;
  icon: string;
  entryFee: number;
  prize: number;
  color: string;
  glowColor: string;
}

export const CHALLENGE_TIERS: ChallengeTier[] = [
  {
    id: 'bronze',
    name: 'Bronze Board',
    icon: '🏆',
    entryFee: 50,
    prize: 100,
    color: '#CD7F32',
    glowColor: 'rgba(205, 127, 50, 0.5)',
  },
  {
    id: 'silver',
    name: 'Silver Board',
    icon: '🥈',
    entryFee: 500,
    prize: 1000,
    color: '#C0C0C0',
    glowColor: 'rgba(192, 192, 192, 0.5)',
  },
  {
    id: 'gold',
    name: 'Gold Board',
    icon: '🥇',
    entryFee: 1000,
    prize: 2000,
    color: '#FFD700',
    glowColor: 'rgba(255, 215, 0, 0.5)',
  },
];

// XP required per level (increases progressively)
export const getXpForLevel = (level: number): number => {
  return Math.floor(100 * Math.pow(1.2, level - 1));
};

// Coins reward per level completion
export const getCoinsForLevel = (level: number): number => {
  return 10 + Math.floor(level / 5) * 5; // 10 coins base, +5 every 5 levels
};

// Get or create user progress
export const getUserProgress = async (): Promise<UserProgress | null> => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data, error } = await supabase
    .from('user_progress')
    .select('*')
    .eq('user_id', user.id)
    .maybeSingle();

  if (error && error.code !== 'PGRST116') {
    console.error('Error fetching user progress:', error);
    return null;
  }

  if (!data) {
    // Create new progress entry
    const { data: newProgress, error: insertError } = await supabase
      .from('user_progress')
      .insert({
        user_id: user.id,
        current_level: 1,
        level_progress: 0,
        total_xp: 0,
        coins: 100,
        total_coins_earned: 100,
        total_coins_spent: 0,
        games_won: 0,
        games_played: 0,
      })
      .select()
      .single();

    if (insertError) {
      console.error('Error creating user progress:', insertError);
      return null;
    }

    return newProgress as UserProgress;
  }

  return data as UserProgress;
};

// Add XP and handle level up
export const addXp = async (xpAmount: number): Promise<{ 
  progress: UserProgress | null; 
  leveledUp: boolean; 
  newLevel: number;
  coinsEarned: number;
}> => {
  const progress = await getUserProgress();
  if (!progress) return { progress: null, leveledUp: false, newLevel: 0, coinsEarned: 0 };

  let newXp = progress.total_xp + xpAmount;
  let newLevel = progress.current_level;
  let newProgress = progress.level_progress + xpAmount;
  let leveledUp = false;
  let totalCoinsEarned = 0;

  // Check for level ups
  let xpNeeded = getXpForLevel(newLevel);
  while (newProgress >= xpNeeded) {
    newProgress -= xpNeeded;
    newLevel++;
    leveledUp = true;
    const coinsForLevel = getCoinsForLevel(newLevel - 1);
    totalCoinsEarned += coinsForLevel;
    xpNeeded = getXpForLevel(newLevel);
  }

  const { data, error } = await supabase
    .from('user_progress')
    .update({
      current_level: newLevel,
      level_progress: newProgress,
      total_xp: newXp,
      coins: progress.coins + totalCoinsEarned,
      total_coins_earned: progress.total_coins_earned + totalCoinsEarned,
    })
    .eq('user_id', progress.user_id)
    .select()
    .single();

  if (error) {
    console.error('Error updating XP:', error);
    return { progress: null, leveledUp: false, newLevel: 0, coinsEarned: 0 };
  }

  // Log coin transaction if coins were earned
  if (totalCoinsEarned > 0) {
    await logCoinTransaction(
      progress.user_id,
      totalCoinsEarned,
      'level_reward',
      null,
      `Level ${newLevel} reached!`,
      progress.coins,
      progress.coins + totalCoinsEarned
    );
  }

  return { 
    progress: data as UserProgress, 
    leveledUp, 
    newLevel,
    coinsEarned: totalCoinsEarned 
  };
};

// Update coins with transaction logging
export const updateCoins = async (
  amount: number,
  type: string,
  description: string,
  referenceId?: string
): Promise<UserProgress | null> => {
  const progress = await getUserProgress();
  if (!progress) return null;

  const newBalance = progress.coins + amount;
  if (newBalance < 0) return null; // Prevent negative balance

  const updateData: Partial<UserProgress> = {
    coins: newBalance,
  };

  if (amount > 0) {
    updateData.total_coins_earned = progress.total_coins_earned + amount;
  } else {
    updateData.total_coins_spent = progress.total_coins_spent + Math.abs(amount);
  }

  const { data, error } = await supabase
    .from('user_progress')
    .update(updateData)
    .eq('user_id', progress.user_id)
    .select()
    .single();

  if (error) {
    console.error('Error updating coins:', error);
    return null;
  }

  // Log transaction
  await logCoinTransaction(
    progress.user_id,
    amount,
    type,
    referenceId || null,
    description,
    progress.coins,
    newBalance
  );

  return data as UserProgress;
};

// Log coin transaction
const logCoinTransaction = async (
  userId: string,
  amount: number,
  type: string,
  referenceId: string | null,
  description: string,
  balanceBefore: number,
  balanceAfter: number
) => {
  await supabase.from('coin_transactions').insert({
    user_id: userId,
    amount,
    transaction_type: type,
    reference_id: referenceId,
    description,
    balance_before: balanceBefore,
    balance_after: balanceAfter,
  });
};

// Record game result and add XP
export const recordGameResult = async (
  won: boolean
): Promise<{
  progress: UserProgress | null;
  leveledUp: boolean;
  newLevel: number;
  coinsEarned: number;
  xpGained: number;
}> => {
  const progress = await getUserProgress();
  if (!progress) return { progress: null, leveledUp: false, newLevel: 0, coinsEarned: 0, xpGained: 0 };

  // Update games count
  await supabase
    .from('user_progress')
    .update({
      games_played: progress.games_played + 1,
      games_won: won ? progress.games_won + 1 : progress.games_won,
    })
    .eq('user_id', progress.user_id);

  // Calculate XP (more for winning)
  const xpGained = won ? 25 : 10;
  const result = await addXp(xpGained);

  return {
    ...result,
    xpGained,
  };
};

// Challenge Match Functions
const generateRoomCode = (): string => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
};

export const createChallengeMatch = async (
  tier: 'bronze' | 'silver' | 'gold',
  playerName: string
): Promise<ChallengeMatch | null> => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const tierInfo = CHALLENGE_TIERS.find(t => t.id === tier);
  if (!tierInfo) return null;

  // Check if user has enough coins
  const progress = await getUserProgress();
  if (!progress || progress.coins < tierInfo.entryFee) return null;

  const roomCode = generateRoomCode();

  const { data, error } = await supabase
    .from('challenge_matches')
    .insert({
      room_code: roomCode,
      tier,
      entry_fee: tierInfo.entryFee,
      prize: tierInfo.prize,
      player_x_id: user.id,
      player_x_name: playerName,
      player_x_paid: false,
      status: 'waiting',
    })
    .select()
    .single();

  if (error) {
    console.error('Error creating challenge match:', error);
    return null;
  }

  return data as ChallengeMatch;
};

export const payEntryFee = async (matchId: string, isPlayerX: boolean): Promise<boolean> => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return false;

  // Get match details
  const { data: match } = await supabase
    .from('challenge_matches')
    .select('*')
    .eq('id', matchId)
    .single();

  if (!match) return false;

  // Deduct coins
  const updated = await updateCoins(
    -match.entry_fee,
    'challenge_entry',
    `Entry fee for ${match.tier} challenge`,
    matchId
  );

  if (!updated) return false;

  // Mark as paid
  const updateField = isPlayerX ? 'player_x_paid' : 'player_o_paid';
  await supabase
    .from('challenge_matches')
    .update({ [updateField]: true })
    .eq('id', matchId);

  return true;
};

export const joinChallengeMatch = async (
  roomCode: string,
  playerName: string
): Promise<ChallengeMatch | null> => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  // Get match
  const { data: match } = await supabase
    .from('challenge_matches')
    .select('*')
    .eq('room_code', roomCode.toUpperCase())
    .eq('status', 'waiting')
    .maybeSingle();

  if (!match) return null;

  // Check if user has enough coins
  const progress = await getUserProgress();
  if (!progress || progress.coins < match.entry_fee) return null;

  // Join match
  const { data, error } = await supabase
    .from('challenge_matches')
    .update({
      player_o_id: user.id,
      player_o_name: playerName,
      status: 'ready',
    })
    .eq('id', match.id)
    .select()
    .single();

  if (error) {
    console.error('Error joining challenge match:', error);
    return null;
  }

  return data as ChallengeMatch;
};

export const startChallengeMatch = async (matchId: string): Promise<boolean> => {
  const { data: match } = await supabase
    .from('challenge_matches')
    .select('*')
    .eq('id', matchId)
    .single();

  if (!match || !match.player_x_paid || !match.player_o_paid) return false;

  await supabase
    .from('challenge_matches')
    .update({ status: 'playing' })
    .eq('id', matchId);

  return true;
};

export const distributeChallengeWinnings = async (
  matchId: string,
  winnerId: string,
  winnerName: string
): Promise<boolean> => {
  const { data: match } = await supabase
    .from('challenge_matches')
    .select('*')
    .eq('id', matchId)
    .single();

  if (!match || match.coins_distributed) return false;

  // Award prize to winner
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || user.id !== winnerId) return false;

  await updateCoins(
    match.prize,
    'challenge_win',
    `Won ${match.tier} challenge!`,
    matchId
  );

  // Mark as distributed
  await supabase
    .from('challenge_matches')
    .update({ 
      coins_distributed: true,
      winner: winnerName,
      status: 'completed'
    })
    .eq('id', matchId);

  return true;
};

export const refundChallenge = async (matchId: string): Promise<boolean> => {
  const { data: match } = await supabase
    .from('challenge_matches')
    .select('*')
    .eq('id', matchId)
    .single();

  if (!match || match.coins_distributed) return false;

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return false;

  // Refund based on who paid
  const isPlayerX = match.player_x_id === user.id;
  const hasPaid = isPlayerX ? match.player_x_paid : match.player_o_paid;

  if (hasPaid) {
    await updateCoins(
      match.entry_fee,
      'challenge_refund',
      `Refund for cancelled ${match.tier} challenge`,
      matchId
    );
  }

  return true;
};

export const getAvailableChallenges = async (
  tier?: 'bronze' | 'silver' | 'gold'
): Promise<ChallengeMatch[]> => {
  let query = supabase
    .from('challenge_matches')
    .select('*')
    .eq('status', 'waiting')
    .order('created_at', { ascending: false });

  if (tier) {
    query = query.eq('tier', tier);
  }

  const { data, error } = await query;

  if (error) {
    console.error('Error fetching challenges:', error);
    return [];
  }

  return (data || []) as ChallengeMatch[];
};

export const subscribeToChallengeMatch = (
  matchId: string,
  callback: (match: ChallengeMatch) => void
) => {
  return supabase
    .channel(`challenge_match_${matchId}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'challenge_matches',
        filter: `id=eq.${matchId}`,
      },
      (payload) => {
        callback(payload.new as ChallengeMatch);
      }
    )
    .subscribe();
};
