// Game Store - LocalStorage based persistence

export interface GameHistory {
  id: string;
  result: 'win' | 'loss' | 'draw';
  opponent: 'computer' | 'friend' | 'online';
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

export interface SessionWins {
  player: number;
  opponent: number;
}

export interface LeaderboardEntry {
  id: string;
  name: string;
  winStreak: number;
  totalWins: number;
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
  referralCode: string;
  referralCount: number;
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

const generateReferralCode = (): string => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = 'TTT-';
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
};

const STORAGE_KEY = 'tic-tac-toe-premium';

export const getGameState = (): GameState => {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored) {
    const state = JSON.parse(stored);
    // Merge stored items with new default items (to add new store items)
    const existingItemIds = (state.storeItems || []).map((item: StoreItem) => item.id);
    const newItems = DEFAULT_STORE_ITEMS.filter(item => !existingItemIds.includes(item.id));
    const mergedStoreItems = [...(state.storeItems || []), ...newItems];
    
    // Ensure all fields exist
    return {
      coins: state.coins ?? 100,
      userName: state.userName ?? 'Player',
      totalGames: state.totalGames ?? 0,
      totalWins: state.totalWins ?? 0,
      currentWinStreak: state.currentWinStreak ?? 0,
      bestWinStreak: state.bestWinStreak ?? 0,
      gameHistory: state.gameHistory ?? [],
      storeItems: mergedStoreItems,
      selectedXColor: state.selectedXColor ?? '#00FFFF',
      selectedOColor: state.selectedOColor ?? '#FF1493',
      selectedTheme: state.selectedTheme ?? 'default',
      selectedSoundPack: state.selectedSoundPack ?? 'default',
      selectedAvatar: state.selectedAvatar ?? '👤',
      tasks: state.tasks ?? DEFAULT_TASKS,
      lastDailyBonus: state.lastDailyBonus ?? null,
      referralCode: state.referralCode ?? generateReferralCode(),
      referralCount: state.referralCount ?? 0,
      sessionWins: state.sessionWins ?? { player: 0, opponent: 0 },
    };
  }
  
  return {
    coins: 100,
    userName: 'Player',
    totalGames: 0,
    totalWins: 0,
    currentWinStreak: 0,
    bestWinStreak: 0,
    gameHistory: [],
    storeItems: DEFAULT_STORE_ITEMS,
    selectedXColor: '#00FFFF',
    selectedOColor: '#FF1493',
    selectedTheme: 'default',
    selectedSoundPack: 'default',
    selectedAvatar: '👤',
    tasks: DEFAULT_TASKS,
    lastDailyBonus: null,
    referralCode: generateReferralCode(),
    referralCount: 0,
    sessionWins: { player: 0, opponent: 0 },
  };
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
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
};

export const addCoins = (amount: number): GameState => {
  const state = getGameState();
  state.coins += amount;
  saveGameState(state);
  return state;
};

export const spendCoins = (amount: number): GameState | null => {
  const state = getGameState();
  if (state.coins < amount) return null;
  state.coins -= amount;
  saveGameState(state);
  return state;
};

export const addGameResult = (result: 'win' | 'loss' | 'draw', opponent: 'computer' | 'friend' | 'online', difficulty?: 'easy' | 'medium' | 'hard'): GameState => {
  const state = getGameState();
  
  const historyEntry: GameHistory = {
    id: Date.now().toString(),
    result,
    opponent,
    difficulty,
    date: new Date().toISOString(),
  };
  
  state.gameHistory.unshift(historyEntry);
  // Keep only last 15 games
  if (state.gameHistory.length > 15) {
    state.gameHistory = state.gameHistory.slice(0, 15);
  }
  
  state.totalGames++;
  if (result === 'win') {
    state.totalWins++;
    state.coins += 5; // Win bonus
    state.currentWinStreak++;
    if (state.currentWinStreak > state.bestWinStreak) {
      state.bestWinStreak = state.currentWinStreak;
    }
  } else {
    state.currentWinStreak = 0; // Reset streak on loss or draw
  }
  state.coins += 2; // Play bonus
  
  // Update tasks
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
  
  saveGameState(state);
  return state;
};

// Generate mock leaderboard with current user
export const getLeaderboard = (): LeaderboardEntry[] => {
  const state = getGameState();
  
  // Mock players for the leaderboard
  const mockPlayers: LeaderboardEntry[] = [
    { id: '1', name: 'ProGamer99', winStreak: 15, totalWins: 87 },
    { id: '2', name: 'XMaster', winStreak: 12, totalWins: 64 },
    { id: '3', name: 'TicTacChamp', winStreak: 10, totalWins: 52 },
    { id: '4', name: 'NeonQueen', winStreak: 8, totalWins: 45 },
    { id: '5', name: 'GridLord', winStreak: 7, totalWins: 38 },
    { id: '6', name: 'CyberKnight', winStreak: 6, totalWins: 31 },
    { id: '7', name: 'PixelWar', winStreak: 5, totalWins: 28 },
    { id: '8', name: 'NightHawk', winStreak: 4, totalWins: 22 },
    { id: '9', name: 'StarPlayer', winStreak: 3, totalWins: 18 },
    { id: '10', name: 'RetroGamer', winStreak: 2, totalWins: 12 },
  ];
  
  // Add current user to the leaderboard
  const currentUser: LeaderboardEntry = {
    id: 'current',
    name: state.userName,
    winStreak: state.bestWinStreak,
    totalWins: state.totalWins,
    isCurrentUser: true,
  };
  
  // Combine and sort by best win streak
  const allPlayers = [...mockPlayers, currentUser];
  allPlayers.sort((a, b) => b.winStreak - a.winStreak || b.totalWins - a.totalWins);
  
  // Return top 10
  return allPlayers.slice(0, 10);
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
  state.userName = name;
  saveGameState(state);
  return state;
};

export const claimDailyBonus = (): GameState | null => {
  const state = getGameState();
  const today = new Date().toDateString();
  
  if (state.lastDailyBonus === today) return null;
  
  state.lastDailyBonus = today;
  state.coins += 5;
  saveGameState(state);
  return state;
};

export const simulateReferral = (): GameState => {
  const state = getGameState();
  state.referralCount++;
  state.coins += 20;
  saveGameState(state);
  return state;
};
