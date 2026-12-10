// Game Store - LocalStorage based persistence
import { calculateRankDelta, getCurrentSeasonInfo } from '@/lib/rankSystem';
import { sanitizeTextInput } from '@/lib/resilience';

export interface GameHistory {
  id: string;
  result: 'win' | 'loss' | 'draw';
  opponent: 'computer' | 'friend' | 'online' | 'infinity';
  difficulty?: 'easy' | 'medium' | 'hard';
  date: string;
}

export interface StoreItem {
  id: string;
  name: string;
  type: 'x-color' | 'o-color' | 'board-theme' | 'sound-pack' | 'avatar';
  price: number;
  color?: string;
  theme?: string;
  soundPack?: string;
  avatar?: string;
  owned: boolean;
}

export interface Task {
  id: string;
  name: string;
  description: string;
  target: number;
  current: number;
  reward: number;
  completed: boolean;
  type: 'wins' | 'plays' | 'daily';
}

export type DailyMissionKind = 'win_any' | 'play_ai' | 'play_infinity' | 'solve_puzzle' | 'play_online';

export interface DailyMission {
  id: string;
  title: string;
  description: string;
  kind: DailyMissionKind;
  target: number;
  current: number;
  reward: number;
  claimed: boolean;
}

export interface SessionWins {
  player: number;
  opponent: number;
}

export interface LeaderboardEntry {
  id: string;
  name: string;
  winStreak: number;
  totalWins: number;
  rankPoints?: number;
  isCurrentUser?: boolean;
}

export interface GameState {
  coins: number;
  userName: string;
  totalGames: number;
  totalWins: number;
  currentWinStreak: number;
  bestWinStreak: number;
  gameHistory: GameHistory[];
  storeItems: StoreItem[];
  selectedXColor: string;
  selectedOColor: string;
  selectedTheme: string;
  selectedSoundPack: string;
  selectedAvatar: string;
  tasks: Task[];
  lastDailyBonus: string | null;
  loginStreak: number;
  lastStreakDate: string | null;
  dailyMissionsDate: string | null;
  dailyMissions: DailyMission[];
  rankPoints: number;
  seasonId: string;
  seasonWins: number;
  seasonGames: number;
  referralCode: string;
  referralCount: number;
  redeemedReferralCode: string | null;
  sessionWins: SessionWins;
}

const DEFAULT_STORE_ITEMS: StoreItem[] = [
  // =================== X Colors ===================
  { id: 'x-cyan', name: 'Cyber Cyan', type: 'x-color', price: 0, color: '#00FFFF', owned: true },
  { id: 'x-pink', name: 'Neon Pink', type: 'x-color', price: 50, color: '#FF00FF', owned: false },
  { id: 'x-green', name: 'Matrix Green', type: 'x-color', price: 75, color: '#00FF88', owned: false },
  { id: 'x-orange', name: 'Sunset Orange', type: 'x-color', price: 100, color: '#FF6600', owned: false },
  { id: 'x-gold', name: 'Royal Gold', type: 'x-color', price: 150, color: '#FFD700', owned: false },
  { id: 'x-ice', name: 'Ice Blue', type: 'x-color', price: 120, color: '#87CEEB', owned: false },
  { id: 'x-lime', name: 'Toxic Lime', type: 'x-color', price: 130, color: '#32CD32', owned: false },
  { id: 'x-ruby', name: 'Ruby Red', type: 'x-color', price: 175, color: '#E0115F', owned: false },
  { id: 'x-violet', name: 'Ultra Violet', type: 'x-color', price: 200, color: '#8A2BE2', owned: false },
  { id: 'x-plasma', name: 'Plasma Core', type: 'x-color', price: 350, color: '#00CED1', owned: false },
  { id: 'x-ember', name: 'Ember Flame', type: 'x-color', price: 250, color: '#FF4500', owned: false },
  { id: 'x-electric', name: 'Electric Yellow', type: 'x-color', price: 160, color: '#FFFF33', owned: false },
  { id: 'x-sapphire', name: 'Sapphire Blue', type: 'x-color', price: 180, color: '#0F52BA', owned: false },
  { id: 'x-cherry', name: 'Cherry Blossom', type: 'x-color', price: 140, color: '#FFB7C5', owned: false },
  { id: 'x-teal', name: 'Deep Teal', type: 'x-color', price: 190, color: '#008080', owned: false },
  { id: 'x-peach', name: 'Neon Peach', type: 'x-color', price: 110, color: '#FF9966', owned: false },
  { id: 'x-arctic', name: 'Arctic White', type: 'x-color', price: 220, color: '#F0F8FF', owned: false },
  { id: 'x-crimson', name: 'Crimson Blaze', type: 'x-color', price: 275, color: '#DC143C', owned: false },
  { id: 'x-jade', name: 'Jade Stone', type: 'x-color', price: 200, color: '#00A86B', owned: false },
  { id: 'x-neonblue', name: 'Neon Blue', type: 'x-color', price: 165, color: '#4D4DFF', owned: false },
  { id: 'x-rose', name: 'Rose Glow', type: 'x-color', price: 145, color: '#FF007F', owned: false },
  { id: 'x-turquoise', name: 'Turquoise Dream', type: 'x-color', price: 210, color: '#40E0D0', owned: false },
  { id: 'x-amber', name: 'Amber Fire', type: 'x-color', price: 155, color: '#FFBF00', owned: false },
  { id: 'x-indigo', name: 'Indigo Night', type: 'x-color', price: 230, color: '#4B0082', owned: false },
  { id: 'x-coral', name: 'Living Coral', type: 'x-color', price: 135, color: '#FF6F61', owned: false },

  // =================== O Colors ===================
  { id: 'o-pink', name: 'Hot Pink', type: 'o-color', price: 0, color: '#FF1493', owned: true },
  { id: 'o-purple', name: 'Electric Purple', type: 'o-color', price: 50, color: '#9933FF', owned: false },
  { id: 'o-blue', name: 'Ocean Blue', type: 'o-color', price: 75, color: '#0099FF', owned: false },
  { id: 'o-red', name: 'Crimson Red', type: 'o-color', price: 100, color: '#FF0044', owned: false },
  { id: 'o-white', name: 'Pure White', type: 'o-color', price: 150, color: '#FFFFFF', owned: false },
  { id: 'o-coral', name: 'Coral Reef', type: 'o-color', price: 120, color: '#FF7F50', owned: false },
  { id: 'o-mint', name: 'Mint Fresh', type: 'o-color', price: 130, color: '#98FF98', owned: false },
  { id: 'o-aqua', name: 'Deep Aqua', type: 'o-color', price: 175, color: '#00BFFF', owned: false },
  { id: 'o-magenta', name: 'Magenta Burst', type: 'o-color', price: 200, color: '#FF00FF', owned: false },
  { id: 'o-sunset', name: 'Sunset Glow', type: 'o-color', price: 300, color: '#FF6B6B', owned: false },
  { id: 'o-crystal', name: 'Crystal Clear', type: 'o-color', price: 350, color: '#E0FFFF', owned: false },
  { id: 'o-lavender', name: 'Lavender Dream', type: 'o-color', price: 250, color: '#E6E6FA', owned: false },
  { id: 'o-lemon', name: 'Lemon Zest', type: 'o-color', price: 110, color: '#FFF44F', owned: false },
  { id: 'o-sky', name: 'Sky Breeze', type: 'o-color', price: 140, color: '#87CEFA', owned: false },
  { id: 'o-rose', name: 'Rose Gold', type: 'o-color', price: 185, color: '#B76E79', owned: false },
  { id: 'o-neongreen', name: 'Neon Green', type: 'o-color', price: 160, color: '#39FF14', owned: false },
  { id: 'o-tangerine', name: 'Tangerine Pop', type: 'o-color', price: 125, color: '#FF9500', owned: false },
  { id: 'o-silver', name: 'Silver Chrome', type: 'o-color', price: 220, color: '#C0C0C0', owned: false },
  { id: 'o-emerald', name: 'Emerald Shine', type: 'o-color', price: 195, color: '#50C878', owned: false },
  { id: 'o-blush', name: 'Blush Glow', type: 'o-color', price: 135, color: '#DE5D83', owned: false },
  { id: 'o-arctic', name: 'Arctic Frost', type: 'o-color', price: 210, color: '#B0E0E6', owned: false },
  { id: 'o-flame', name: 'Flame Orange', type: 'o-color', price: 170, color: '#E25822', owned: false },
  { id: 'o-grape', name: 'Grape Juice', type: 'o-color', price: 155, color: '#6F2DA8', owned: false },
  { id: 'o-bubblegum', name: 'Bubblegum', type: 'o-color', price: 115, color: '#FF69B4', owned: false },
  { id: 'o-tiffany', name: 'Tiffany Blue', type: 'o-color', price: 240, color: '#0ABAB5', owned: false },

  // =================== Board Themes ===================
  { id: 'theme-default', name: 'Classic Neon', type: 'board-theme', price: 0, theme: 'default', owned: true },
  { id: 'theme-purple', name: 'Purple Haze', type: 'board-theme', price: 100, theme: 'purple', owned: false },
  { id: 'theme-green', name: 'Toxic Green', type: 'board-theme', price: 100, theme: 'green', owned: false },
  { id: 'theme-fire', name: 'Fire Storm', type: 'board-theme', price: 200, theme: 'fire', owned: false },
  { id: 'theme-ice', name: 'Frozen Ice', type: 'board-theme', price: 175, theme: 'ice', owned: false },
  { id: 'theme-galaxy', name: 'Galaxy Nebula', type: 'board-theme', price: 250, theme: 'galaxy', owned: false },
  { id: 'theme-ocean', name: 'Deep Ocean', type: 'board-theme', price: 225, theme: 'ocean', owned: false },
  { id: 'theme-sunset', name: 'Sunset Beach', type: 'board-theme', price: 200, theme: 'sunset', owned: false },
  { id: 'theme-midnight', name: 'Midnight Dark', type: 'board-theme', price: 300, theme: 'midnight', owned: false },
  { id: 'theme-neonwave', name: 'Neon Wave', type: 'board-theme', price: 350, theme: 'neonwave', owned: false },
  { id: 'theme-retro', name: 'Retro 80s', type: 'board-theme', price: 275, theme: 'retro', owned: false },
  { id: 'theme-matrix', name: 'Matrix Code', type: 'board-theme', price: 400, theme: 'matrix', owned: false },
  { id: 'theme-aurora', name: 'Aurora Borealis', type: 'board-theme', price: 325, theme: 'aurora', owned: false },
  { id: 'theme-lava', name: 'Lava Flow', type: 'board-theme', price: 280, theme: 'lava', owned: false },
  { id: 'theme-diamond', name: 'Diamond Frost', type: 'board-theme', price: 375, theme: 'diamond', owned: false },
  { id: 'theme-tropical', name: 'Tropical Paradise', type: 'board-theme', price: 230, theme: 'tropical', owned: false },
  { id: 'theme-darkrose', name: 'Dark Rose', type: 'board-theme', price: 260, theme: 'darkrose', owned: false },
  { id: 'theme-cyber', name: 'Cyberpunk City', type: 'board-theme', price: 350, theme: 'cyber', owned: false },
  { id: 'theme-pastel', name: 'Pastel Dream', type: 'board-theme', price: 190, theme: 'pastel', owned: false },
  { id: 'theme-blood', name: 'Blood Moon', type: 'board-theme', price: 300, theme: 'blood', owned: false },

  // =================== Sound Packs ===================
  { id: 'sound-default', name: 'Classic Beeps', type: 'sound-pack', price: 0, soundPack: 'default', owned: true },
  { id: 'sound-retro', name: 'Retro Arcade', type: 'sound-pack', price: 75, soundPack: 'retro', owned: false },
  { id: 'sound-scifi', name: 'Sci-Fi Blaster', type: 'sound-pack', price: 100, soundPack: 'scifi', owned: false },
  { id: 'sound-nature', name: 'Nature Zen', type: 'sound-pack', price: 100, soundPack: 'nature', owned: false },
  { id: 'sound-electronic', name: 'Electronic', type: 'sound-pack', price: 150, soundPack: 'electronic', owned: false },
  { id: 'sound-8bit', name: '8-Bit Chiptune', type: 'sound-pack', price: 125, soundPack: '8bit', owned: false },
  { id: 'sound-dubstep', name: 'Dubstep Bass', type: 'sound-pack', price: 175, soundPack: 'dubstep', owned: false },
  { id: 'sound-orchestral', name: 'Epic Orchestra', type: 'sound-pack', price: 200, soundPack: 'orchestral', owned: false },
  { id: 'sound-glitch', name: 'Glitch FX', type: 'sound-pack', price: 225, soundPack: 'glitch', owned: false },
  { id: 'sound-laser', name: 'Laser Show', type: 'sound-pack', price: 250, soundPack: 'laser', owned: false },
  { id: 'sound-cyberpunk', name: 'Cyberpunk 2099', type: 'sound-pack', price: 300, soundPack: 'cyberpunk', owned: false },
  { id: 'sound-lofi', name: 'Lo-Fi Chill', type: 'sound-pack', price: 175, soundPack: 'lofi', owned: false },
  { id: 'sound-horror', name: 'Horror FX', type: 'sound-pack', price: 200, soundPack: 'horror', owned: false },
  { id: 'sound-japanese', name: 'Japanese Zen', type: 'sound-pack', price: 225, soundPack: 'japanese', owned: false },
  { id: 'sound-space', name: 'Space Ambient', type: 'sound-pack', price: 250, soundPack: 'space', owned: false },
  { id: 'sound-metal', name: 'Heavy Metal', type: 'sound-pack', price: 175, soundPack: 'metal', owned: false },
  { id: 'sound-pop', name: 'Pop Vibes', type: 'sound-pack', price: 150, soundPack: 'pop', owned: false },
  { id: 'sound-tribal', name: 'Tribal Drums', type: 'sound-pack', price: 200, soundPack: 'tribal', owned: false },
  { id: 'sound-jazz', name: 'Smooth Jazz', type: 'sound-pack', price: 225, soundPack: 'jazz', owned: false },
  { id: 'sound-hiphop', name: 'Hip Hop Beats', type: 'sound-pack', price: 275, soundPack: 'hiphop', owned: false },

  // =================== Avatars ===================
  { id: 'avatar-default', name: 'Player', type: 'avatar', price: 0, avatar: '👤', owned: true },
  { id: 'avatar-robot', name: 'Robot', type: 'avatar', price: 50, avatar: '🤖', owned: false },
  { id: 'avatar-ninja', name: 'Ninja', type: 'avatar', price: 75, avatar: '🥷', owned: false },
  { id: 'avatar-wizard', name: 'Wizard', type: 'avatar', price: 100, avatar: '🧙', owned: false },
  { id: 'avatar-alien', name: 'Alien', type: 'avatar', price: 100, avatar: '👽', owned: false },
  { id: 'avatar-dragon', name: 'Dragon', type: 'avatar', price: 150, avatar: '🐉', owned: false },
  { id: 'avatar-crown', name: 'Royal', type: 'avatar', price: 200, avatar: '👑', owned: false },
  { id: 'avatar-fire', name: 'Fire Lord', type: 'avatar', price: 250, avatar: '🔥', owned: false },
  { id: 'avatar-ghost', name: 'Ghost', type: 'avatar', price: 125, avatar: '👻', owned: false },
  { id: 'avatar-devil', name: 'Dark Devil', type: 'avatar', price: 175, avatar: '😈', owned: false },
  { id: 'avatar-cat', name: 'Cool Cat', type: 'avatar', price: 150, avatar: '😸', owned: false },
  { id: 'avatar-skull', name: 'Skull King', type: 'avatar', price: 200, avatar: '💀', owned: false },
  { id: 'avatar-unicorn', name: 'Unicorn', type: 'avatar', price: 225, avatar: '🦄', owned: false },
  { id: 'avatar-phoenix', name: 'Phoenix', type: 'avatar', price: 275, avatar: '🦅', owned: false },
  { id: 'avatar-diamond', name: 'Diamond VIP', type: 'avatar', price: 350, avatar: '💎', owned: false },
  { id: 'avatar-star', name: 'Superstar', type: 'avatar', price: 300, avatar: '⭐', owned: false },
  { id: 'avatar-thunder', name: 'Thunder God', type: 'avatar', price: 400, avatar: '⚡', owned: false },
  { id: 'avatar-snowman', name: 'Frosty', type: 'avatar', price: 175, avatar: '☃️', owned: false },
  { id: 'avatar-panda', name: 'Panda Master', type: 'avatar', price: 225, avatar: '🐼', owned: false },
  { id: 'avatar-fox', name: 'Sly Fox', type: 'avatar', price: 200, avatar: '🦊', owned: false },
  { id: 'avatar-wolf', name: 'Lone Wolf', type: 'avatar', price: 250, avatar: '🐺', owned: false },
  { id: 'avatar-lion', name: 'Lion King', type: 'avatar', price: 325, avatar: '🦁', owned: false },
  { id: 'avatar-eagle', name: 'Golden Eagle', type: 'avatar', price: 275, avatar: '🦅', owned: false },
  { id: 'avatar-shark', name: 'Great Shark', type: 'avatar', price: 300, avatar: '🦈', owned: false },
  { id: 'avatar-octopus', name: 'Kraken', type: 'avatar', price: 350, avatar: '🐙', owned: false },
  { id: 'avatar-space', name: 'Space Explorer', type: 'avatar', price: 400, avatar: '🚀', owned: false },
  { id: 'avatar-heart', name: 'Love Master', type: 'avatar', price: 175, avatar: '❤️', owned: false },
  { id: 'avatar-music', name: 'DJ Master', type: 'avatar', price: 200, avatar: '🎵', owned: false },
  { id: 'avatar-samurai', name: 'Samurai', type: 'avatar', price: 275, avatar: '⚔️', owned: false },
  { id: 'avatar-pirate', name: 'Pirate King', type: 'avatar', price: 250, avatar: '🏴‍☠️', owned: false },
  { id: 'avatar-clown', name: 'Joker', type: 'avatar', price: 150, avatar: '🤡', owned: false },
  { id: 'avatar-angel', name: 'Angel', type: 'avatar', price: 300, avatar: '😇', owned: false },
  { id: 'avatar-tiger', name: 'Tiger Strike', type: 'avatar', price: 275, avatar: '🐯', owned: false },
  { id: 'avatar-bear', name: 'Grizzly Bear', type: 'avatar', price: 225, avatar: '🐻', owned: false },
  { id: 'avatar-monkey', name: 'Monkey King', type: 'avatar', price: 200, avatar: '🐵', owned: false },
  { id: 'avatar-penguin', name: 'Cool Penguin', type: 'avatar', price: 175, avatar: '🐧', owned: false },
  { id: 'avatar-butterfly', name: 'Butterfly', type: 'avatar', price: 150, avatar: '🦋', owned: false },
  { id: 'avatar-moon', name: 'Moon Walker', type: 'avatar', price: 325, avatar: '🌙', owned: false },
  { id: 'avatar-sun', name: 'Sun God', type: 'avatar', price: 350, avatar: '☀️', owned: false },
  { id: 'avatar-crystal', name: 'Crystal Mage', type: 'avatar', price: 300, avatar: '🔮', owned: false },
  { id: 'avatar-trophy', name: 'Champion', type: 'avatar', price: 400, avatar: '🏆', owned: false },
  { id: 'avatar-cake', name: 'Party Time', type: 'avatar', price: 125, avatar: '🎂', owned: false },
  { id: 'avatar-rainbow', name: 'Rainbow', type: 'avatar', price: 225, avatar: '🌈', owned: false },
  { id: 'avatar-tornado', name: 'Tornado', type: 'avatar', price: 275, avatar: '🌪️', owned: false },
  { id: 'avatar-comet', name: 'Comet', type: 'avatar', price: 350, avatar: '☄️', owned: false },
];

const DEFAULT_TASKS: Task[] = [
  { id: 'win-3', name: 'Winner', description: 'Win 3 games', target: 3, current: 0, reward: 10, completed: false, type: 'wins' },
  { id: 'play-5', name: 'Player', description: 'Play 5 games', target: 5, current: 0, reward: 5, completed: false, type: 'plays' },
  { id: 'win-10', name: 'Champion', description: 'Win 10 games', target: 10, current: 0, reward: 25, completed: false, type: 'wins' },
  { id: 'play-20', name: 'Dedicated', description: 'Play 20 games', target: 20, current: 0, reward: 15, completed: false, type: 'plays' },
];

export const STREAK_REWARDS = [10, 15, 25, 35, 50, 75, 150] as const;

const getTodayKey = (): string => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const getYesterdayKey = (): string => {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const DAILY_MISSION_POOL: Omit<DailyMission, 'current' | 'claimed'>[] = [
  { id: 'dm-win-2', title: 'Daily Victor', description: 'Win 2 matches in any mode', kind: 'win_any', target: 2, reward: 25 },
  { id: 'dm-ai-2', title: 'AI Challenger', description: 'Play 2 VS Computer matches', kind: 'play_ai', target: 2, reward: 20 },
  { id: 'dm-inf-1', title: 'Bolt Runner', description: 'Play 1 Infinity Bolt match', kind: 'play_infinity', target: 1, reward: 25 },
  { id: 'dm-puz-2', title: 'Brain Teaser', description: 'Solve 2 Brain Master puzzles', kind: 'solve_puzzle', target: 2, reward: 30 },
  { id: 'dm-onl-1', title: 'Online Contender', description: 'Play 1 Online match', kind: 'play_online', target: 1, reward: 35 },
];

const buildDailyMissions = (dateKey: string): DailyMission[] => {
  // Deterministic daily rotation of 3 missions (always includes a match & variety)
  const hash = dateKey.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const picked: DailyMission[] = [];
  for (let i = 0; i < 3; i++) {
    const template = DAILY_MISSION_POOL[(hash + i * 2) % DAILY_MISSION_POOL.length];
    if (!picked.some((m) => m.id === template.id)) {
      picked.push({ ...template, current: 0, claimed: false });
    }
  }
  while (picked.length < 3) {
    const fallback = DAILY_MISSION_POOL.find((t) => !picked.some((m) => m.id === t.id));
    if (!fallback) break;
    picked.push({ ...fallback, current: 0, claimed: false });
  }
  return picked;
};

const HEX_COLOR_REGEX = /^#[0-9a-fA-F]{6}$/;
const VALID_THEMES = new Set(DEFAULT_STORE_ITEMS.filter((i) => i.type === 'board-theme' && i.theme).map((i) => i.theme as string));
const VALID_SOUND_PACKS = new Set(DEFAULT_STORE_ITEMS.filter((i) => i.type === 'sound-pack' && i.soundPack).map((i) => i.soundPack as string));
const VALID_AVATARS = new Set(DEFAULT_STORE_ITEMS.filter((i) => i.type === 'avatar' && i.avatar).map((i) => i.avatar as string));
const MAX_LOCAL_COINS = 1_000_000;
const MAX_LOCAL_STAT = 1_000_000;

const clampNonNegativeInt = (val: unknown, fallback: number, max: number = MAX_LOCAL_STAT): number => {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  return Math.min(max, Math.max(0, Math.trunc(val)));
};

const generateReferralCode = (): string => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = 'TTT-';
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const bytes = new Uint8Array(6);
    crypto.getRandomValues(bytes);
    for (let i = 0; i < 6; i++) {
      code += chars.charAt(bytes[i] % chars.length);
    }
    return code;
  }
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
};

const STORAGE_KEY = 'tic-tac-toe-premium';
let memoryFallbackState: GameState | null = null;

function readStorageRaw(): string | null {
  try {
    return typeof localStorage !== 'undefined' ? localStorage.getItem(STORAGE_KEY) : null;
  } catch {
    return null;
  }
}

export const getGameState = (): GameState => {
  const todayKey = getTodayKey();
  const season = getCurrentSeasonInfo();
  const stored = readStorageRaw();
  if (stored) {
    try {
      const state = JSON.parse(stored);
      if (!state || typeof state !== 'object') {
        throw new Error('Invalid state');
      }

      const rawStoreItems: StoreItem[] = Array.isArray(state.storeItems) ? state.storeItems : [];
      const existingItemIds = rawStoreItems.map((item: StoreItem) => item.id);
      const newItems = DEFAULT_STORE_ITEMS.filter(item => !existingItemIds.includes(item.id));
      const mergedStoreItems = [...rawStoreItems, ...newItems];

      const storedSeasonId: string = typeof state.seasonId === 'string' ? state.seasonId : season.seasonId;
      const seasonRolledOver = storedSeasonId !== season.seasonId;
      const baseRp: number = typeof state.rankPoints === 'number' && Number.isFinite(state.rankPoints) ? state.rankPoints : 900;
      const nextRp = seasonRolledOver ? Math.max(900, Math.round((baseRp + 1000) / 2)) : baseRp;

      const missionsFresh = state.dailyMissionsDate === todayKey && Array.isArray(state.dailyMissions) && state.dailyMissions.length > 0;
      const dailyMissions: DailyMission[] = missionsFresh ? state.dailyMissions : buildDailyMissions(todayKey);

      const safeSession =
        state.sessionWins &&
        typeof state.sessionWins.player === 'number' &&
        typeof state.sessionWins.opponent === 'number'
          ? {
              player: clampNonNegativeInt(state.sessionWins.player, 0, 10_000),
              opponent: clampNonNegativeInt(state.sessionWins.opponent, 0, 10_000),
            }
          : { player: 0, opponent: 0 };

      const normalized: GameState = {
        coins: clampNonNegativeInt(state.coins, 100, MAX_LOCAL_COINS),
        userName: typeof state.userName === 'string' && sanitizeTextInput(state.userName, 32)
          ? sanitizeTextInput(state.userName, 32)
          : 'Player',
        totalGames: clampNonNegativeInt(state.totalGames, 0),
        totalWins: clampNonNegativeInt(state.totalWins, 0),
        currentWinStreak: clampNonNegativeInt(state.currentWinStreak, 0, 10_000),
        bestWinStreak: clampNonNegativeInt(state.bestWinStreak, 0, 10_000),
        gameHistory: Array.isArray(state.gameHistory) ? state.gameHistory.slice(0, 15) : [],
        storeItems: mergedStoreItems,
        selectedXColor: typeof state.selectedXColor === 'string' && HEX_COLOR_REGEX.test(state.selectedXColor)
          ? state.selectedXColor
          : '#00FFFF',
        selectedOColor: typeof state.selectedOColor === 'string' && HEX_COLOR_REGEX.test(state.selectedOColor)
          ? state.selectedOColor
          : '#FF1493',
        selectedTheme: typeof state.selectedTheme === 'string' && VALID_THEMES.has(state.selectedTheme)
          ? state.selectedTheme
          : 'default',
        selectedSoundPack: typeof state.selectedSoundPack === 'string' && VALID_SOUND_PACKS.has(state.selectedSoundPack)
          ? state.selectedSoundPack
          : 'default',
        selectedAvatar: typeof state.selectedAvatar === 'string' && VALID_AVATARS.has(state.selectedAvatar)
          ? state.selectedAvatar
          : '👤',
        tasks: Array.isArray(state.tasks) && state.tasks.length > 0 ? state.tasks : DEFAULT_TASKS.map(t => ({ ...t })),
        lastDailyBonus: typeof state.lastDailyBonus === 'string' ? state.lastDailyBonus.slice(0, 40) : null,
        loginStreak: clampNonNegativeInt(state.loginStreak, 0, 7),
        lastStreakDate: typeof state.lastStreakDate === 'string' ? state.lastStreakDate.slice(0, 20) : null,
        dailyMissionsDate: todayKey,
        dailyMissions,
        rankPoints: clampNonNegativeInt(nextRp, 900, 100_000),
        seasonId: season.seasonId,
        seasonWins: seasonRolledOver ? 0 : clampNonNegativeInt(state.seasonWins, 0),
        seasonGames: seasonRolledOver ? 0 : clampNonNegativeInt(state.seasonGames, 0),
        referralCode: typeof state.referralCode === 'string' && /^TTT-[A-Z0-9]{6}$/.test(state.referralCode)
          ? state.referralCode
          : generateReferralCode(),
        referralCount: clampNonNegativeInt(state.referralCount, 0, 10_000),
        redeemedReferralCode: typeof state.redeemedReferralCode === 'string' && /^TTT-[A-Z0-9]{6}$/.test(state.redeemedReferralCode)
          ? state.redeemedReferralCode
          : null,
        sessionWins: safeSession,
      };

      memoryFallbackState = normalized;
      if (!missionsFresh || seasonRolledOver || typeof state.rankPoints !== 'number') {
        saveGameState(normalized);
      }
      return normalized;
    } catch {
      // Fall through to clean default state if storage is corrupted
    }
  }
  
  if (memoryFallbackState) {
    return memoryFallbackState;
  }

  const fresh: GameState = {
    coins: 100,
    userName: 'Player',
    totalGames: 0,
    totalWins: 0,
    currentWinStreak: 0,
    bestWinStreak: 0,
    gameHistory: [],
    storeItems: DEFAULT_STORE_ITEMS.map(item => ({ ...item })),
    selectedXColor: '#00FFFF',
    selectedOColor: '#FF1493',
    selectedTheme: 'default',
    selectedSoundPack: 'default',
    selectedAvatar: '👤',
    tasks: DEFAULT_TASKS.map(t => ({ ...t })),
    lastDailyBonus: null,
    loginStreak: 0,
    lastStreakDate: null,
    dailyMissionsDate: todayKey,
    dailyMissions: buildDailyMissions(todayKey),
    rankPoints: 900,
    seasonId: season.seasonId,
    seasonWins: 0,
    seasonGames: 0,
    referralCode: generateReferralCode(),
    referralCount: 0,
    redeemedReferralCode: null,
    sessionWins: { player: 0, opponent: 0 },
  };
  memoryFallbackState = fresh;
  saveGameState(fresh);
  return fresh;
};

export const updateSessionWins = (result: 'win' | 'loss' | 'draw'): GameState => {
  const state = getGameState();
  if (result === 'win') {
    state.sessionWins.player++;
  } else if (result === 'loss') {
    state.sessionWins.opponent++;
  }
  saveGameState(state);
  return state;
};

export const resetSessionWins = (): GameState => {
  const state = getGameState();
  state.sessionWins = { player: 0, opponent: 0 };
  saveGameState(state);
  return state;
};

export const saveGameState = (state: GameState): void => {
  memoryFallbackState = state;
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    }
  } catch {
    // Keep playing seamlessly using in-memory fallback when storage is full or restricted
  }
};

export const addCoins = (amount: number): GameState => {
  const state = getGameState();
  if (!Number.isFinite(amount) || amount <= 0) return state;
  state.coins = Math.min(MAX_LOCAL_COINS, state.coins + Math.trunc(amount));
  saveGameState(state);
  return state;
};

export const spendCoins = (amount: number): GameState | null => {
  const state = getGameState();
  if (!Number.isFinite(amount) || amount <= 0) return null;
  const cost = Math.trunc(amount);
  if (state.coins < cost) return null;
  state.coins -= cost;
  saveGameState(state);
  return state;
};

export const syncCoinsFromCloud = (cloudCoins: number): GameState => {
  const state = getGameState();
  if (!Number.isFinite(cloudCoins)) return state;
  state.coins = Math.min(MAX_LOCAL_COINS, Math.max(0, Math.trunc(cloudCoins)));
  saveGameState(state);
  return state;
};

export const addGameResult = (
  result: 'win' | 'loss' | 'draw',
  opponent: 'computer' | 'friend' | 'online' | 'infinity',
  difficulty?: 'easy' | 'medium' | 'hard'
): GameState => {
  const state = getGameState();
  
  const historyEntry: GameHistory = {
    id: Date.now().toString(),
    result,
    opponent,
    difficulty,
    date: new Date().toISOString(),
  };
  
  state.gameHistory.unshift(historyEntry);
  if (state.gameHistory.length > 15) {
    state.gameHistory = state.gameHistory.slice(0, 15);
  }
  
  state.totalGames++;
  state.seasonGames++;
  if (result === 'win') {
    state.totalWins++;
    state.seasonWins++;
    state.coins += 5; // Win bonus
    state.currentWinStreak++;
    if (state.currentWinStreak > state.bestWinStreak) {
      state.bestWinStreak = state.currentWinStreak;
    }
  } else {
    state.currentWinStreak = 0; // Reset streak on loss or draw
  }
  state.coins += 2; // Play bonus

  // Update competitive Rank Points (RP)
  const rpDelta = calculateRankDelta(result, opponent, difficulty);
  state.rankPoints = Math.max(0, state.rankPoints + rpDelta);
  
  // Update milestone tasks
  state.tasks = state.tasks.map(task => {
    if (task.completed) return task;
    
    if (task.type === 'plays') {
      const newCurrent = task.current + 1;
      if (newCurrent >= task.target) {
        state.coins += task.reward;
        return { ...task, current: newCurrent, completed: true };
      }
      return { ...task, current: newCurrent };
    }
    
    if (task.type === 'wins' && result === 'win') {
      const newCurrent = task.current + 1;
      if (newCurrent >= task.target) {
        state.coins += task.reward;
        return { ...task, current: newCurrent, completed: true };
      }
      return { ...task, current: newCurrent };
    }
    
    return task;
  });

  // Advance matching Daily Missions
  state.dailyMissions = state.dailyMissions.map((mission) => {
    if (mission.claimed || mission.current >= mission.target) return mission;
    let inc = 0;
    if (mission.kind === 'win_any' && result === 'win') inc = 1;
    if (mission.kind === 'play_ai' && opponent === 'computer') inc = 1;
    if (mission.kind === 'play_infinity' && opponent === 'infinity') inc = 1;
    if (mission.kind === 'play_online' && opponent === 'online') inc = 1;
    if (inc === 0) return mission;
    return { ...mission, current: Math.min(mission.target, mission.current + inc) };
  });
  
  saveGameState(state);
  return state;
};

export const recordPuzzleSolveForMissions = (): GameState => {
  const state = getGameState();
  state.dailyMissions = state.dailyMissions.map((mission) => {
    if (mission.kind !== 'solve_puzzle' || mission.claimed || mission.current >= mission.target) {
      return mission;
    }
    return { ...mission, current: Math.min(mission.target, mission.current + 1) };
  });
  saveGameState(state);
  return state;
};

export const claimDailyMission = (missionId: string): { state: GameState; reward: number } | null => {
  const state = getGameState();
  const mission = state.dailyMissions.find((m) => m.id === missionId);
  if (!mission || mission.claimed || mission.current < mission.target) return null;

  mission.claimed = true;
  state.coins += mission.reward;
  saveGameState(state);
  return { state, reward: mission.reward };
};

export const canClaimStreakToday = (state: GameState): boolean => {
  return state.lastStreakDate !== getTodayKey();
};

export const getEffectiveLoginStreak = (state: GameState): number => {
  const today = getTodayKey();
  const yesterday = getYesterdayKey();
  if (state.lastStreakDate === today || state.lastStreakDate === yesterday) {
    return state.loginStreak;
  }
  return 0;
};

export const claimStreakReward = (): {
  state: GameState;
  day: number;
  coinsEarned: number;
  bonusUnlocked: string | null;
} | null => {
  const state = getGameState();
  const today = getTodayKey();
  if (state.lastStreakDate === today) return null;

  const yesterday = getYesterdayKey();
  const continued = state.lastStreakDate === yesterday;
  const nextDay = continued ? (state.loginStreak >= 7 ? 1 : state.loginStreak + 1) : 1;
  const coinsEarned = STREAK_REWARDS[nextDay - 1] ?? 10;

  state.loginStreak = nextDay;
  state.lastStreakDate = today;
  state.lastDailyBonus = new Date().toDateString();
  state.coins += coinsEarned;

  let bonusUnlocked: string | null = null;
  if (nextDay === 7) {
    const lockedSpecial = state.storeItems.find((item) => !item.owned && item.type === 'avatar');
    if (lockedSpecial) {
      lockedSpecial.owned = true;
      bonusUnlocked = `${lockedSpecial.avatar || '🎁'} ${lockedSpecial.name}`;
    }
  }

  saveGameState(state);
  return { state, day: nextDay, coinsEarned, bonusUnlocked };
};

export const redeemReferralCode = (rawCode: string): { ok: boolean; message: string; state?: GameState } => {
  const state = getGameState();
  const normalized = rawCode.trim().toUpperCase();

  if (state.redeemedReferralCode) {
    return { ok: false, message: 'You have already redeemed a referral code.' };
  }
  if (!/^TTT-[A-Z0-9]{6}$/.test(normalized)) {
    return { ok: false, message: 'Enter a valid code like TTT-AB12CD.' };
  }
  if (normalized === state.referralCode.toUpperCase()) {
    return { ok: false, message: 'You cannot redeem your own referral code.' };
  }

  state.redeemedReferralCode = normalized;
  state.coins += 20;
  saveGameState(state);
  return { ok: true, message: '+20 bonus coins added!', state };
};

// Fallback leaderboard entry for current user when offline
export const getLeaderboard = (): LeaderboardEntry[] => {
  const state = getGameState();
  if (state.totalGames === 0 && state.totalWins === 0) {
    return [];
  }

  return [
    {
      id: 'current',
      name: state.userName,
      winStreak: state.bestWinStreak,
      totalWins: state.totalWins,
      rankPoints: state.rankPoints,
      isCurrentUser: true,
    },
  ];
};

export const purchaseItem = (itemId: string): GameState | null => {
  const state = getGameState();
  const item = state.storeItems.find(i => i.id === itemId);
  
  if (!item || item.owned || state.coins < item.price) return null;
  
  state.coins -= item.price;
  state.storeItems = state.storeItems.map(i => 
    i.id === itemId ? { ...i, owned: true } : i
  );
  
  saveGameState(state);
  return state;
};

export const selectItem = (itemId: string): GameState | null => {
  const state = getGameState();
  const item = state.storeItems.find(i => i.id === itemId);
  
  if (!item || !item.owned) return null;
  
  if (item.type === 'x-color' && item.color) {
    state.selectedXColor = item.color;
  } else if (item.type === 'o-color' && item.color) {
    state.selectedOColor = item.color;
  } else if (item.type === 'board-theme' && item.theme) {
    state.selectedTheme = item.theme;
  } else if (item.type === 'sound-pack' && item.soundPack) {
    state.selectedSoundPack = item.soundPack;
  } else if (item.type === 'avatar' && item.avatar) {
    state.selectedAvatar = item.avatar;
  }
  
  saveGameState(state);
  return state;
};

export const updateUserName = (name: string): GameState => {
  const state = getGameState();
  const cleanName = sanitizeTextInput(name, 32);
  if (!cleanName) return state;
  state.userName = cleanName;
  saveGameState(state);
  return state;
};

export const claimDailyBonus = (): GameState | null => {
  const claimed = claimStreakReward();
  return claimed ? claimed.state : null;
};
