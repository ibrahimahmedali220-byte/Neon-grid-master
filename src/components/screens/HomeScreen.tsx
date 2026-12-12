import React, { useEffect, useMemo, useState } from 'react';
import { Trophy, Brain, Play, Star, ChevronRight } from 'lucide-react';
import { motion } from 'framer-motion';
import TopBar from '../game/TopBar';
import { soundSystem } from '@/lib/soundSystem';
import { getUserProgress, getXpForLevel, type UserProgress } from '@/lib/progressStore';
import { getGameState } from '@/lib/gameStore';

interface HomeScreenProps {
  coins: number;
  onPlay: () => void;
  onStore: () => void;
  onProfile: () => void;
  onLeaderboard: () => void;
  onBrainMaster: () => void;
  isMuted: boolean;
  onMuteToggle: () => void;
}

const getTodayKey = () => new Date().toISOString().split('T')[0];

const computeFallbackProgress = (totalWins: number, totalGames: number) => {
  let remainingXp = Math.max(0, totalWins * 40 + Math.max(0, totalGames - totalWins) * 15);
  let level = 1;
  let required = getXpForLevel(level);
  while (remainingXp >= required && level < 100) {
    remainingXp -= required;
    level += 1;
    required = getXpForLevel(level);
  }
  return {
    level,
    currentXp: remainingXp,
    nextLevelXp: required,
  };
};

const HomeScreen: React.FC<HomeScreenProps> = ({
  coins,
  onPlay,
  onStore,
  onProfile,
  onLeaderboard,
  onBrainMaster,
  isMuted,
  onMuteToggle,
}) => {
  const [userProgress, setUserProgress] = useState<UserProgress | null>(null);
  const localGameState = getGameState();

  useEffect(() => {
    let mounted = true;
    const loadProgress = async () => {
      const progress = await getUserProgress();
      if (mounted) {
        setUserProgress(progress);
      }
    };
    loadProgress();
    return () => {
      mounted = false;
    };
  }, []);

  const levelInfo = useMemo(() => {
    if (userProgress) {
      const nextLevelXp = getXpForLevel(userProgress.current_level);
      return {
        level: userProgress.current_level,
        currentXp: userProgress.level_progress,
        nextLevelXp,
      };
    }
    return computeFallbackProgress(localGameState.totalWins, localGameState.totalGames);
  }, [userProgress, localGameState.totalWins, localGameState.totalGames]);

  const progressPercent = Math.min(
    100,
    Math.max(4, Math.round((levelInfo.currentXp / Math.max(1, levelInfo.nextLevelXp)) * 100))
  );

  const isDailyClaimable = localGameState.lastStreakDate !== getTodayKey();

  const handlePlay = () => {
    soundSystem.playClick();
    onPlay();
  };

  const handleLeaderboard = () => {
    soundSystem.playClick();
    onLeaderboard();
  };

  const handleBrainMaster = () => {
    soundSystem.playClick();
    onBrainMaster();
  };

  const handleDailyRewardClick = () => {
    soundSystem.playClick();
    onProfile();
  };

  return (
    <div className="min-h-[100dvh] sm:min-h-screen flex flex-col justify-between home-vexlyra-bg overflow-x-hidden select-none">
      {/* Top Bar */}
      <TopBar
        coins={coins}
        score={localGameState.rankPoints}
        onStoreClick={onStore}
        onProfileClick={onProfile}
        onLeaderboardClick={onLeaderboard}
        isMuted={isMuted}
        onMuteToggle={onMuteToggle}
      />

      {/* Main Centered Mobile Portrait Stack */}
      <main className="flex-1 flex flex-col items-center justify-between px-3 sm:px-5 pt-1 pb-1.5 max-w-[440px] w-full mx-auto">
        {/* 1. 3D Glowing Neon Title + VEXLYRA */}
        <section className="relative text-center mt-0.5 sm:mt-1 w-full">
          {/* Subtle Electric Spark SVG Accents */}
          <svg
            aria-hidden="true"
            viewBox="0 0 360 90"
            className="pointer-events-none absolute -inset-x-2 -top-2 w-[calc(100%+16px)] h-[calc(100%+10px)] opacity-85"
            fill="none"
          >
            {/* Left Cyan Electric Bolt */}
            <path
              d="M20 26 L34 14 L29 24 L42 18"
              stroke="#67e8f9"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.85"
            />
            <path
              d="M120 42 L132 36 L128 45 L140 39"
              stroke="#38bdf8"
              strokeWidth="1.3"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.7"
            />
            {/* Right Pink Electric Bolt */}
            <path
              d="M340 20 L325 11 L332 24 L318 30"
              stroke="#f472b6"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.9"
            />
            <path
              d="M335 49 L322 57 L330 62 L316 68"
              stroke="#ec4899"
              strokeWidth="1.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.8"
            />
            {/* 4-point Sparkles flanking VEXLYRA */}
            <path
              d="M66 66 L68.5 72 L74.5 74.5 L68.5 77 L66 83 L63.5 77 L57.5 74.5 L63.5 72 Z"
              fill="#f472b6"
              opacity="0.9"
            />
            <path
              d="M294 69 L296 74 L301 76 L296 78 L294 83 L292 78 L287 76 L292 74 Z"
              fill="#67e8f9"
              opacity="0.95"
            />
            <circle cx="80" cy="82" r="1.6" fill="#a5f3fc" opacity="0.8" />
            <circle cx="308" cy="70" r="1.5" fill="#fbcfe8" opacity="0.8" />
          </svg>

          <h1 className="relative z-10 font-orbitron font-black tracking-tight leading-none text-[36px] min-[390px]:text-[40px] sm:text-[46px]">
            <span className="home-title-cyan">TIC</span>
            <span className="home-title-silver mx-1.5 sm:mx-2">TAC</span>
            <span className="home-title-pink">TOE</span>
          </h1>
          <p className="relative z-10 font-orbitron font-extrabold uppercase tracking-[0.24em] text-[19px] sm:text-[24px] leading-tight mt-0.5 home-title-vexlyra">
            VEXLYRA
          </p>
        </section>

        {/* 2. Sleek Compact Level Progress Pill */}
        <section
          aria-label={`Level ${levelInfo.level}, ${levelInfo.currentXp} of ${levelInfo.nextLevelXp} XP`}
          className="w-full max-w-[258px] sm:max-w-[290px] mt-1 sm:mt-2"
        >
          <div className="relative rounded-full px-2.5 py-1 sm:px-3 sm:py-1.5 bg-[#091224]/90 border border-cyan-400/80 shadow-[0_0_12px_rgba(34,211,238,0.32),inset_0_0_8px_rgba(34,211,238,0.14)] flex items-center gap-2">
            {/* Left Golden Star */}
            <Star className="w-4 h-4 fill-amber-400 text-amber-300 drop-shadow-[0_0_6px_rgba(251,191,36,0.85)] flex-shrink-0" />

            {/* Center Level + XP + Ultra-Slim Sleek Gradient Bar */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2 mb-0.5">
                <span className="font-orbitron font-bold text-[10px] sm:text-[11px] tracking-wider text-white leading-none">
                  LEVEL {levelInfo.level}
                </span>
                <span className="font-rajdhani font-semibold text-[10px] sm:text-[11px] text-cyan-100/80 tabular-nums leading-none">
                  {levelInfo.currentXp} / {levelInfo.nextLevelXp} XP
                </span>
              </div>
              <div className="h-[5px] sm:h-[6px] w-full rounded-full bg-[#050914] border border-cyan-400/20 overflow-hidden">
                <div
                  className="relative h-full rounded-full bg-gradient-to-r from-cyan-400 via-sky-300 to-pink-500 shadow-[0_0_8px_rgba(236,72,153,0.7)] transition-all duration-500"
                  style={{ width: `${progressPercent}%` }}
                >
                  <span
                    aria-hidden="true"
                    className="absolute right-0 top-0 bottom-0 w-1.5 rounded-full bg-white/85 blur-[0.5px]"
                  />
                </div>
              </div>
            </div>

            {/* Right Ice-Cyan Star */}
            <Star className="w-4 h-4 fill-cyan-300 text-sky-200 drop-shadow-[0_0_6px_rgba(56,189,248,0.85)] flex-shrink-0" />
          </div>
        </section>

        {/* 3. Center Hero Illustration (Robot + Tilted 3D Holographic Board + Gamer Boy) */}
        <section className="relative w-full flex-1 min-h-[168px] max-h-[270px] sm:max-h-[305px] flex items-center justify-center my-0.5 sm:my-1">
          {/* Ambient Holographic Back Glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-4 rounded-full opacity-55"
            style={{
              background:
                'radial-gradient(circle at 32% 52%, rgba(34,211,238,0.24) 0%, transparent 55%), radial-gradient(circle at 68% 52%, rgba(236,72,153,0.24) 0%, transparent 55%)',
            }}
          />
          <div className="relative w-full max-w-[395px] sm:max-w-[430px] flex items-center justify-center home-hero-float">
            <img
              src="/home-hero-artwork.webp"
              alt="Tic Tac Toe Vexlyra 3D holographic neon game board with flying robot mascot placing cyan X and anime gamer placing pink O"
              width={920}
              height={553}
              loading="eager"
              decoding="async"
              className="w-full h-auto max-h-[255px] sm:max-h-[295px] object-contain home-hero-mask pointer-events-none"
            />
          </div>
        </section>

        {/* 4. Action Buttons Stack */}
        <section className="w-full max-w-[310px] sm:max-w-[345px] flex flex-col items-center gap-2 sm:gap-2.5">
          {/* Primary CTA: Animated Dual-Neon Energy PLAY NOW */}
          <div className="relative w-full home-play-breathe">
            {/* Ambient Breathing Cyan-to-Pink Neon Under-Glow */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -inset-1 rounded-full blur-md home-play-aura"
            />
            {/* Expanding Shockwave Pulse Ring 1 (Electric Cyan) */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-full border-2 border-cyan-300/90 shadow-[0_0_20px_rgba(34,211,238,0.7)] home-play-ring"
            />
            {/* Expanding Shockwave Pulse Ring 2 (Neon Pink, Staggered) */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-full border-2 border-pink-400/80 shadow-[0_0_20px_rgba(236,72,153,0.65)] home-play-ring-delay"
            />

            <motion.button
              onClick={handlePlay}
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.94 }}
              transition={{ type: 'spring', stiffness: 460, damping: 24 }}
              className="group relative w-full rounded-full p-[2.5px] overflow-hidden shadow-[0_0_28px_rgba(34,211,238,0.65),0_0_46px_rgba(236,72,153,0.32),0_6px_20px_rgba(6,182,212,0.4)]"
            >
              {/* Spinning Dual-Neon Conic Energy Beam Border */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 flex items-center justify-center"
              >
                <span className="w-[150%] aspect-square shrink-0 home-play-orbit" />
              </span>

              {/* Glossy 3D Cyber-Neon Inner Capsule */}
              <span className="relative flex w-full min-h-[46px] sm:min-h-[52px] items-center justify-center gap-2.5 rounded-full px-6 overflow-hidden home-play-surface shadow-[inset_0_1.5px_2px_rgba(255,255,255,0.8),inset_0_-8px_18px_rgba(8,28,72,0.82)]">
                {/* Top Specular Gloss Strip */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-[2px] left-5 right-5 h-[42%] rounded-full bg-gradient-to-b from-white/50 via-cyan-100/20 to-transparent"
                />
                {/* Bottom Magenta-Cyan Neon Bounce Rim */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-[2px] left-8 right-8 h-[3px] rounded-full bg-gradient-to-r from-transparent via-pink-300/70 to-transparent blur-[1px]"
                />
                {/* Animated Diagonal Plasma Light Sweep */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/60 to-transparent home-play-sheen"
                />

                {/* Left Twinkling 4-Point Neon Sparkle */}
                <svg
                  aria-hidden="true"
                  viewBox="0 0 16 16"
                  className="pointer-events-none absolute left-5 top-2.5 w-3 h-3 text-cyan-100 drop-shadow-[0_0_6px_rgba(34,211,238,1)] home-play-sparkle"
                  fill="currentColor"
                >
                  <path d="M8 0L9.8 6.2L16 8L9.8 9.8L8 16L6.2 9.8L0 8L6.2 6.2L8 0Z" />
                </svg>

                {/* Right Twinkling 4-Point Neon Sparkle */}
                <svg
                  aria-hidden="true"
                  viewBox="0 0 16 16"
                  className="pointer-events-none absolute right-5 bottom-2 w-2.5 h-2.5 text-pink-200 drop-shadow-[0_0_6px_rgba(244,114,182,1)] home-play-sparkle-delay"
                  fill="currentColor"
                >
                  <path d="M8 0L9.8 6.2L16 8L9.8 9.8L8 16L6.2 9.8L0 8L6.2 6.2L8 0Z" />
                </svg>

                <Play className="relative z-10 w-5 h-5 sm:w-6 sm:h-6 fill-white text-white drop-shadow-[0_0_12px_rgba(255,255,255,1)] home-play-icon" />
                <span className="relative z-10 font-orbitron font-black text-base sm:text-lg tracking-[0.16em] text-white [text-shadow:0_0_12px_rgba(165,243,252,0.95),0_2px_6px_rgba(0,0,0,0.65)]">
                  PLAY NOW
                </span>
              </span>
            </motion.button>
          </div>

          {/* Compact & Sleek Secondary Pills Container */}
          <div className="w-full max-w-[264px] sm:max-w-[292px] flex flex-col gap-1.5 sm:gap-2">
            {/* Secondary CTA 1: Compact Glossy Brain Master Challenge */}
            <motion.button
              onClick={handleBrainMaster}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              className="group relative w-full h-[38px] sm:h-[42px] rounded-full px-3 flex items-center justify-between gap-2 overflow-hidden border border-purple-400/90 shadow-[0_0_14px_rgba(168,85,247,0.42),inset_0_1px_0_rgba(233,213,255,0.35),inset_0_0_12px_rgba(168,85,247,0.22)]"
              style={{
                background:
                  'linear-gradient(135deg, rgba(107, 33, 168, 0.72) 0%, rgba(59, 17, 114, 0.84) 55%, rgba(39, 14, 88, 0.9) 100%)',
              }}
            >
              {/* Subtle Glass Highlight */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-[2px] left-4 right-4 h-[42%] rounded-full bg-gradient-to-b from-purple-200/20 to-transparent"
              />
              <span className="relative z-10 w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-purple-500/25 border border-purple-300/60 flex items-center justify-center shadow-[0_0_8px_rgba(192,132,252,0.55)] flex-shrink-0">
                <Brain className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-purple-200 drop-shadow-[0_0_6px_rgba(216,180,254,0.9)]" />
              </span>
              <span className="relative z-10 font-orbitron font-bold text-[11px] sm:text-xs tracking-wide text-purple-50 drop-shadow-[0_1px_3px_rgba(0,0,0,0.55)] truncate">
                Brain Master Challenge
              </span>
              <ChevronRight className="relative z-10 w-3.5 h-3.5 sm:w-4 sm:h-4 text-purple-300/85 group-hover:translate-x-0.5 transition-transform flex-shrink-0" />
            </motion.button>

            {/* Secondary CTA 2: Compact Glossy Leaderboard */}
            <motion.button
              onClick={handleLeaderboard}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              className="group relative w-full h-[38px] sm:h-[42px] rounded-full px-3 flex items-center justify-between gap-2 overflow-hidden border border-pink-400/90 shadow-[0_0_14px_rgba(236,72,153,0.42),inset_0_1px_0_rgba(251,207,232,0.35),inset_0_0_12px_rgba(236,72,153,0.22)]"
              style={{
                background:
                  'linear-gradient(135deg, rgba(173, 24, 92, 0.68) 0%, rgba(105, 16, 62, 0.84) 55%, rgba(68, 12, 46, 0.9) 100%)',
              }}
            >
              {/* Subtle Glass Highlight */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-[2px] left-4 right-4 h-[42%] rounded-full bg-gradient-to-b from-pink-200/20 to-transparent"
              />
              <span className="relative z-10 w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-pink-500/25 border border-pink-300/60 flex items-center justify-center shadow-[0_0_8px_rgba(244,114,182,0.55)] flex-shrink-0">
                <Trophy className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-300 drop-shadow-[0_0_6px_rgba(251,191,36,0.9)]" />
              </span>
              <span className="relative z-10 font-orbitron font-bold text-[11px] sm:text-xs tracking-wide text-pink-50 drop-shadow-[0_1px_3px_rgba(0,0,0,0.55)] truncate">
                Leaderboard
              </span>
              <ChevronRight className="relative z-10 w-3.5 h-3.5 sm:w-4 sm:h-4 text-pink-300/85 group-hover:translate-x-0.5 transition-transform flex-shrink-0" />
            </motion.button>
          </div>
        </section>

        {/* 5. Compact Horizontal Mode Strip */}
        <section
          aria-label="Game Modes"
          className="w-full mt-2.5 sm:mt-3 flex flex-wrap items-center justify-center gap-1.5"
        >
          <button
            type="button"
            onClick={handlePlay}
            className="px-2 py-1 rounded-lg bg-[#0c162c]/85 border border-cyan-400/30 text-[10px] sm:text-[11px] font-rajdhani font-semibold text-slate-200 flex items-center gap-1 hover:border-cyan-400/70 transition-colors"
          >
            <span aria-hidden="true">🤖</span>
            <span>VS Computer</span>
          </button>
          <button
            type="button"
            onClick={handlePlay}
            className="px-2 py-1 rounded-lg bg-[#0c162c]/85 border border-amber-400/30 text-[10px] sm:text-[11px] font-rajdhani font-semibold text-slate-200 flex items-center gap-1 hover:border-amber-400/70 transition-colors"
          >
            <span aria-hidden="true">⚡</span>
            <span>Infinity</span>
          </button>
          <button
            type="button"
            onClick={handlePlay}
            className="px-2 py-1 rounded-lg bg-[#0c162c]/85 border border-sky-400/30 text-[10px] sm:text-[11px] font-rajdhani font-semibold text-slate-200 flex items-center gap-1 hover:border-sky-400/70 transition-colors"
          >
            <span aria-hidden="true">👥</span>
            <span>VS Friend</span>
          </button>
          <button
            type="button"
            onClick={handlePlay}
            className="px-2 py-1 rounded-lg bg-[#0c162c]/85 border border-cyan-400/30 text-[10px] sm:text-[11px] font-rajdhani font-semibold text-slate-200 flex items-center gap-1 hover:border-cyan-400/70 transition-colors"
          >
            <span aria-hidden="true">🌐</span>
            <span>Online</span>
          </button>
          <button
            type="button"
            onClick={handleBrainMaster}
            className="px-2 py-1 rounded-lg bg-[#0c162c]/85 border border-emerald-400/30 text-[10px] sm:text-[11px] font-rajdhani font-semibold text-slate-200 flex items-center gap-1 hover:border-emerald-400/70 transition-colors"
          >
            <span aria-hidden="true">🧩</span>
            <span>500+ Puzzles</span>
          </button>
        </section>
      </main>

      {/* 6. Bottom Daily Reward & Version Glassmorphic Bar */}
      <footer className="px-4 pt-1 pb-2 sm:pb-3 w-full flex justify-center">
        <button
          type="button"
          onClick={handleDailyRewardClick}
          className="w-full max-w-[300px] sm:max-w-[330px] rounded-2xl px-4 py-1.5 sm:py-2 bg-[#0b1326]/88 border border-cyan-400/25 shadow-[0_0_16px_rgba(6,182,212,0.14)] hover:border-cyan-400/55 transition-colors text-center"
        >
          <div className="flex items-center justify-center gap-1.5 text-xs sm:text-[13px] font-rajdhani font-bold text-white leading-tight">
            {isDailyClaimable && (
              <span
                aria-hidden="true"
                className="w-1.5 h-1.5 rounded-full bg-amber-400 shadow-[0_0_6px_#fbbf24]"
              />
            )}
            <span>
              {isDailyClaimable
                ? 'Daily Reward • Claim Free Coins 🎁'
                : 'Daily Reward • View Streak & Tasks 🎁'}
            </span>
          </div>
          <p className="text-[10px] sm:text-[11px] font-rajdhani font-medium text-slate-400 mt-0.5 leading-tight">
            Tic Tac Toe Vexlyra • v1.4.0
          </p>
        </button>
      </footer>
    </div>
  );
};

export default HomeScreen;
