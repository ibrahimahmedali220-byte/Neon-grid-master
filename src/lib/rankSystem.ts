// Competitive Ranked Tiers & Weekly Season System

export interface RankTier {
  id: 'bronze' | 'silver' | 'gold' | 'diamond' | 'master';
  name: string;
  icon: string;
  minRp: number;
  nextMinRp: number | null;
  textClass: string;
  badgeClass: string;
  hexColor: string;
}

export const RANK_TIERS: RankTier[] = [
  {
    id: 'bronze',
    name: 'Bronze',
    icon: '🥉',
    minRp: 0,
    nextMinRp: 1000,
    textClass: 'text-amber-500',
    badgeClass: 'bg-amber-600/20 border-amber-500/50 text-amber-400',
    hexColor: '#f59e0b',
  },
  {
    id: 'silver',
    name: 'Silver',
    icon: '🥈',
    minRp: 1000,
    nextMinRp: 1250,
    textClass: 'text-slate-300',
    badgeClass: 'bg-slate-400/20 border-slate-300/50 text-slate-200',
    hexColor: '#cbd5e1',
  },
  {
    id: 'gold',
    name: 'Gold',
    icon: '🥇',
    minRp: 1250,
    nextMinRp: 1500,
    textClass: 'text-yellow-400',
    badgeClass: 'bg-yellow-500/20 border-yellow-400/50 text-yellow-300',
    hexColor: '#facc15',
  },
  {
    id: 'diamond',
    name: 'Diamond',
    icon: '💎',
    minRp: 1500,
    nextMinRp: 1800,
    textClass: 'text-cyan-300',
    badgeClass: 'bg-cyan-400/20 border-cyan-300/60 text-cyan-300',
    hexColor: '#22d3ee',
  },
  {
    id: 'master',
    name: 'Neon Master',
    icon: '👑',
    minRp: 1800,
    nextMinRp: null,
    textClass: 'text-fuchsia-400',
    badgeClass: 'bg-fuchsia-500/20 border-fuchsia-400/60 text-fuchsia-300',
    hexColor: '#e879f9',
  },
];

export const getRankTier = (rankPoints: number): RankTier => {
  const safeRp = Math.max(0, Math.floor(rankPoints));
  for (let i = RANK_TIERS.length - 1; i >= 0; i--) {
    if (safeRp >= RANK_TIERS[i].minRp) {
      return RANK_TIERS[i];
    }
  }
  return RANK_TIERS[0];
};

export const getRankProgressPercent = (rankPoints: number): number => {
  const tier = getRankTier(rankPoints);
  if (tier.nextMinRp === null) return 100;
  const span = tier.nextMinRp - tier.minRp;
  const gained = Math.max(0, rankPoints - tier.minRp);
  return Math.min(100, Math.round((gained / span) * 100));
};

export const estimateRpFromWins = (totalWins: number, winStreak: number): number => {
  return 900 + totalWins * 18 + winStreak * 12;
};

export const calculateRankDelta = (
  result: 'win' | 'loss' | 'draw',
  opponent: 'computer' | 'friend' | 'online' | 'infinity',
  difficulty?: 'easy' | 'medium' | 'hard'
): number => {
  if (result === 'draw') return 4;
  if (result === 'loss') {
    if (opponent === 'online') return -12;
    if (opponent === 'friend') return -4;
    return -8;
  }

  // Win rewards
  if (opponent === 'online') return 35;
  if (opponent === 'infinity') {
    if (difficulty === 'hard') return 32;
    if (difficulty === 'medium') return 24;
    return 18;
  }
  if (opponent === 'computer') {
    if (difficulty === 'hard') return 30;
    if (difficulty === 'medium') return 20;
    return 14;
  }
  return 15;
};

export interface SeasonInfo {
  seasonId: string;
  seasonNumber: number;
  timeRemainingLabel: string;
}

const SEASON_EPOCH_MS = Date.UTC(2026, 0, 5, 0, 0, 0); // Monday baseline
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

export const getCurrentSeasonInfo = (): SeasonInfo => {
  const now = Date.now();
  const elapsed = Math.max(0, now - SEASON_EPOCH_MS);
  const seasonNumber = Math.floor(elapsed / WEEK_MS) + 1;
  const nextResetMs = SEASON_EPOCH_MS + seasonNumber * WEEK_MS;
  const remainingMs = Math.max(0, nextResetMs - now);

  const days = Math.floor(remainingMs / (24 * 60 * 60 * 1000));
  const hours = Math.floor((remainingMs % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000));

  return {
    seasonId: `S${seasonNumber}`,
    seasonNumber,
    timeRemainingLabel: days > 0 ? `${days}d ${hours}h left` : `${Math.max(1, hours)}h left`,
  };
};
