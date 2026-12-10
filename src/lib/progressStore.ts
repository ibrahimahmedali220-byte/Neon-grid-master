// Progress Store - Level and Coin System with Backend Sync
import { supabase, isSupabaseConfigured } from '@/integrations/supabase/client';
import { getGameState, syncCoinsFromCloud, type LeaderboardEntry } from '@/lib/gameStore';
import {
  fetchWithResilience,
  generateIdempotencyKey,
  generateSecureRoomCode,
  isValidUuid,
  sanitizeTextInput,
} from '@/lib/resilience';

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
  if (!isSupabaseConfigured) return null;
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;

    const { data, error } = await supabase
      .from('user_progress')
      .select('*')
      .eq('user_id', user.id)
      .maybeSingle();

    if (error && error.code !== 'PGRST116') {
      return null;
    }

    if (!data) {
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
        return null;
      }

      return newProgress as UserProgress;
    }

    return data as UserProgress;
  } catch {
    return null;
  }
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

  const newXp = progress.total_xp + xpAmount;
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
    })
    .eq('user_id', progress.user_id)
    .select()
    .single();

  if (error) {
    console.error('Error updating XP:', error);
    return { progress: null, leveledUp: false, newLevel: 0, coinsEarned: 0 };
  }

  let latestProgress = data as UserProgress;

  // Award level-up coins through the server-verified transaction pipeline
  if (totalCoinsEarned > 0) {
    const rewarded = await updateCoins(
      totalCoinsEarned,
      'level_reward',
      `Level ${newLevel} reached!`
    );
    if (rewarded) {
      latestProgress = {
        ...latestProgress,
        coins: rewarded.coins,
        total_coins_earned: rewarded.total_coins_earned,
      };
    }
  }

  return { 
    progress: latestProgress, 
    leveledUp, 
    newLevel,
    coinsEarned: totalCoinsEarned 
  };
};

// Update coins via server-verified Edge Function (blocks bypass when server rejects)
export const updateCoins = async (
  amount: number,
  type: string,
  description: string,
  referenceId?: string
): Promise<UserProgress | null> => {
  if (!Number.isInteger(amount) || amount === 0 || Math.abs(amount) > 10000) {
    return null;
  }
  if (referenceId !== undefined && !isValidUuid(referenceId)) {
    return null;
  }

  const progress = await getUserProgress();
  if (!progress) return null;

  const newBalance = progress.coins + amount;
  if (newBalance < 0) return null; // Prevent negative balance

  const deterministicKey = referenceId && ['challenge_entry', 'challenge_win', 'challenge_refund'].includes(type)
    ? `${type}:${referenceId}:${progress.user_id}`
    : generateIdempotencyKey(type);

  // Server-side edge function is the authoritative path for all coin mutations
  let edgeFunctionUnavailable = false;
  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (session?.access_token && import.meta.env.VITE_SUPABASE_URL) {
      const action = amount < 0 ? 'deduct' : type.includes('refund') ? 'refund' : 'award';
      const resp = await fetchWithResilience(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/coin-transaction`,
        {
          method: 'POST',
          timeoutMs: 10_000,
          maxRetries: 2,
          circuitKey: 'coin-transaction',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({
            action,
            amount: Math.abs(amount),
            type,
            description: sanitizeTextInput(description, 200),
            matchId: referenceId,
            idempotencyKey: deterministicKey,
          }),
        }
      );

      if (resp.ok) {
        const result = await resp.json();
        if (result?.success && typeof result.newBalance === 'number') {
          syncCoinsFromCloud(result.newBalance);
          return {
            ...progress,
            coins: result.newBalance,
            total_coins_earned: amount > 0 ? progress.total_coins_earned + amount : progress.total_coins_earned,
            total_coins_spent: amount < 0 ? progress.total_coins_spent + Math.abs(amount) : progress.total_coins_spent,
          };
        }
      }

      // If the server explicitly rejected the request (4xx except 404), do NOT bypass it with direct writes
      if (resp.status >= 400 && resp.status < 500 && resp.status !== 404) {
        return null;
      }
      edgeFunctionUnavailable = true;
    } else {
      edgeFunctionUnavailable = true;
    }
  } catch {
    edgeFunctionUnavailable = true;
  }

  // Only allow direct DB deduction fallback if Edge Function is not deployed yet;
  // direct coin awards are blocked by DB trigger when migrations are applied.
  if (!edgeFunctionUnavailable || amount > 0) {
    return null;
  }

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
    .eq('coins', progress.coins)
    .select()
    .single();

  if (error) {
    return null;
  }

  syncCoinsFromCloud(newBalance);
  return data as UserProgress;
};

// Client-side direct coin_transactions inserts are intentionally removed;
// audit logs are written atomically by the server Edge Function / DB RPC.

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
  return generateSecureRoomCode(6);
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
  const safeName = sanitizeTextInput(playerName, 40) || 'Player';

  const { data, error } = await supabase
    .from('challenge_matches')
    .insert({
      room_code: roomCode,
      tier,
      entry_fee: tierInfo.entryFee,
      prize: tierInfo.prize,
      player_x_id: user.id,
      player_x_name: safeName,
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

  // Prevent double payment
  if ((isPlayerX && match.player_x_paid) || (!isPlayerX && match.player_o_paid)) {
    if (match.player_x_paid && match.player_o_paid && match.status !== 'playing') {
      await startChallengeMatch(matchId);
    }
    return true;
  }

  // Deduct coins
  const updated = await updateCoins(
    -match.entry_fee,
    'challenge_entry',
    `Entry fee for ${match.tier} challenge`,
    matchId
  );

  if (!updated) return false;

  // Mark as paid and start match if both players have now paid
  const bothPaid = isPlayerX ? Boolean(match.player_o_paid) : Boolean(match.player_x_paid);
  const updatePayload: Record<string, unknown> = isPlayerX
    ? { player_x_paid: true }
    : { player_o_paid: true };
  if (bothPaid && match.player_o_id) {
    updatePayload.status = 'playing';
  }

  await supabase
    .from('challenge_matches')
    .update(updatePayload)
    .eq('id', matchId);

  return true;
};

export const joinChallengeMatch = async (
  roomCode: string,
  playerName: string
): Promise<ChallengeMatch | null> => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const normalizedCode = roomCode.trim().toUpperCase();
  if (normalizedCode.length !== 6) return null;

  // Get match
  const { data: match } = await supabase
    .from('challenge_matches')
    .select('*')
    .eq('room_code', normalizedCode)
    .eq('status', 'waiting')
    .maybeSingle();

  if (!match || match.player_x_id === user.id || match.player_o_id) return null;

  // Check if user has enough coins
  const progress = await getUserProgress();
  if (!progress || progress.coins < match.entry_fee) return null;

  const safeName = sanitizeTextInput(playerName, 40) || 'Player';

  // Join match atomically with waiting + empty-seat guard against race conditions
  const { data, error } = await supabase
    .from('challenge_matches')
    .update({
      player_o_id: user.id,
      player_o_name: safeName,
      status: 'ready',
    })
    .eq('id', match.id)
    .eq('status', 'waiting')
    .is('player_o_id', null)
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

  // Claim distribution atomically first so parallel requests cannot double-pay
  const { data: claimed, error: claimError } = await supabase
    .from('challenge_matches')
    .update({
      coins_distributed: true,
      winner: match.winner || (match.player_x_id === winnerId ? 'X' : 'O'),
      status: 'completed'
    })
    .eq('id', matchId)
    .eq('coins_distributed', false)
    .select('id');

  if (claimError || !claimed || claimed.length === 0) return false;

  await updateCoins(
    match.prize,
    'challenge_win',
    `Won ${match.tier} challenge!`,
    matchId
  );

  return true;
};

export const refundChallenge = async (matchId: string): Promise<boolean> => {
  if (!isValidUuid(matchId)) return false;

  const { data: match } = await supabase
    .from('challenge_matches')
    .select('*')
    .eq('id', matchId)
    .single();

  if (!match || match.coins_distributed) return false;
  if (match.status === 'completed' && match.winner && match.winner !== 'draw') return false;

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return false;

  const isPlayerX = match.player_x_id === user.id;
  const isPlayerO = match.player_o_id === user.id;
  if (!isPlayerX && !isPlayerO) return false;

  const hasPaid = isPlayerX ? match.player_x_paid : match.player_o_paid;
  if (!hasPaid) return false;

  const refunded = await updateCoins(
    match.entry_fee,
    'challenge_refund',
    `Refund for cancelled ${match.tier} challenge`,
    matchId
  );

  return Boolean(refunded);
};

export const getAvailableChallenges = async (
  tier?: 'bronze' | 'silver' | 'gold'
): Promise<ChallengeMatch[]> => {
  let query = supabase
    .from('challenge_matches')
    .select('*')
    .eq('status', 'waiting')
    .order('created_at', { ascending: false })
    .limit(50);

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

export const getChallengeMatchById = async (matchId: string): Promise<ChallengeMatch | null> => {
  const { data, error } = await supabase
    .from('challenge_matches')
    .select('*')
    .eq('id', matchId)
    .maybeSingle();

  if (error || !data) return null;
  return data as ChallengeMatch;
};

// Fetch real player leaderboard from Supabase (puzzle_leaderboard + profiles + current user)
export const fetchRealLeaderboard = async (): Promise<LeaderboardEntry[]> => {
  const localState = getGameState();
  if (!isSupabaseConfigured) {
    return [
      {
        id: 'current',
        name: localState.userName,
        winStreak: localState.bestWinStreak,
        totalWins: localState.totalWins,
        rankPoints: localState.rankPoints,
        isCurrentUser: true,
      },
    ];
  }

  try {
    const { data: { user } } = await supabase.auth.getUser();
    const { data: puzzleRows } = await supabase
      .from('puzzle_leaderboard')
      .select('user_id, username, best_streak, total_completed')
      .order('best_streak', { ascending: false })
      .order('total_completed', { ascending: false })
      .limit(20);

    const entries: LeaderboardEntry[] = (puzzleRows || []).map((row) => ({
      id: row.user_id,
      name: row.username || 'Player',
      winStreak: row.best_streak || 0,
      totalWins: row.total_completed || 0,
      isCurrentUser: user ? row.user_id === user.id : false,
    }));

    const hasCurrentUser = entries.some((e) => e.isCurrentUser);
    if (!hasCurrentUser) {
      entries.push({
        id: user?.id || 'current',
        name: localState.userName,
        winStreak: localState.bestWinStreak,
        totalWins: localState.totalWins,
        isCurrentUser: true,
      });
    } else {
      for (const entry of entries) {
        if (entry.isCurrentUser) {
          entry.winStreak = Math.max(entry.winStreak, localState.bestWinStreak);
          entry.totalWins = Math.max(entry.totalWins, localState.totalWins);
          entry.name = localState.userName;
        }
      }
    }

    entries.sort((a, b) => b.winStreak - a.winStreak || b.totalWins - a.totalWins);
    return entries.slice(0, 10);
  } catch {
    return [
      {
        id: 'current',
        name: localState.userName,
        winStreak: localState.bestWinStreak,
        totalWins: localState.totalWins,
        isCurrentUser: true,
      },
    ];
  }
};
