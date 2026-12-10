import React, { useState, useEffect, useRef, lazy, Suspense } from 'react';
import { ArrowLeft, Edit2, Check, Gift, Copy, CheckCheck, Flame, Trophy, User, Camera, Settings, Bot, MessageCircle } from 'lucide-react';
import { motion } from 'framer-motion';
import CoinDisplay from '../game/CoinDisplay';
import NeonButton from '../game/NeonButton';
import GameAssistant from '../game/GameAssistant';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import type { GameState, GameHistory } from '@/lib/gameStore';
import { ACHIEVEMENTS, getUserAchievements, getRarityColor, getRarityBg, type Achievement } from '@/lib/achievements';
import { getOrCreateProfile, updateProfile, type Profile } from '@/lib/socialStore';
import { supabase } from '@/integrations/supabase/client';
import { sanitizeSafeUrl, sanitizeTextInput } from '@/lib/resilience';
import { toast } from 'sonner';

const SocialMessagingHub = lazy(() => import('../social/SocialMessagingHub'));

interface ProfileScreenProps {
  gameState: GameState;
  onBack: () => void;
  onUpdateName: (name: string) => void;
  onClaimDaily: () => boolean;
  onSettings?: () => void;
}

const ProfileScreen: React.FC<ProfileScreenProps> = ({
  gameState,
  onBack,
  onUpdateName,
  onClaimDaily,
  onSettings,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState(gameState.userName);
  const [copied, setCopied] = useState(false);
  const [copiedPlayerId, setCopiedPlayerId] = useState(false);
  const [unlockedAchievements, setUnlockedAchievements] = useState<string[]>([]);
  const [selectedTab, setSelectedTab] = useState<'stats' | 'achievements'>('stats');
  const [userProfile, setUserProfile] = useState<Profile | null>(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [showAssistant, setShowAssistant] = useState(false);
  const [showMessages, setShowMessages] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const loadData = async () => {
      const [achievements, profile] = await Promise.all([
        getUserAchievements(),
        getOrCreateProfile()
      ]);
      setUnlockedAchievements(achievements);
      setUserProfile(profile);
    };
    loadData();
  }, []);

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !userProfile) return;

    const ALLOWED_MIME_TO_EXT: Record<string, string> = {
      'image/jpeg': 'jpg',
      'image/png': 'png',
      'image/webp': 'webp',
      'image/gif': 'gif',
    };

    const fileExt = ALLOWED_MIME_TO_EXT[file.type];
    if (!fileExt) {
      toast.error('Please upload a JPG, PNG, WebP, or GIF image.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error('Image must be 2MB or smaller.');
      return;
    }

    setUploadingAvatar(true);
    try {
      const filePath = `${userProfile.user_id}/avatar.${fileExt}`;

      // Upload to storage with explicit contentType
      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, file, { upsert: true, contentType: file.type });

      if (uploadError) {
        console.error('Upload error:', uploadError);
        toast.error('Could not upload avatar.');
        return;
      }

      // Get public URL and validate scheme
      const { data: { publicUrl } } = supabase.storage
        .from('avatars')
        .getPublicUrl(filePath);

      const safeUrl = sanitizeSafeUrl(`${publicUrl}?t=${Date.now()}`);
      if (!safeUrl) return;

      // Update profile
      await updateProfile({ avatar_url: safeUrl });
      setUserProfile(prev => prev ? { ...prev, avatar_url: safeUrl } : null);
    } catch (err) {
      console.error('Avatar upload failed:', err);
    } finally {
      setUploadingAvatar(false);
    }
  };
  
  const handleSaveName = () => {
    const cleanName = sanitizeTextInput(name, 32);
    if (cleanName) {
      onUpdateName(cleanName);
      setName(cleanName);
    }
    setIsEditing(false);
  };
  
  const handleCopyCode = () => {
    navigator.clipboard.writeText(gameState.referralCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCopyPlayerId = () => {
    if (userProfile?.player_id) {
      navigator.clipboard.writeText(userProfile.player_id);
      setCopiedPlayerId(true);
      setTimeout(() => setCopiedPlayerId(false), 2000);
    }
  };
  
  const getResultDisplay = (history: GameHistory) => {
    if (history.result === 'draw') {
      return { text: 'Draw', emoji: '🤝', color: 'text-accent' };
    }
    if (history.result === 'win') {
      return { text: 'You Win', emoji: '🎉🏆', color: 'text-neon-cyan' };
    }
    const opponentEmoji = history.opponent === 'computer' ? '🤖' : '🧑';
    const opponentName = history.opponent === 'computer' ? 'Computer' : 'Friend';
    return { text: `${opponentName} Wins`, emoji: `${opponentEmoji}🏆`, color: 'text-neon-pink' };
  };
  
  const canClaimDaily = gameState.lastDailyBonus !== new Date().toDateString();

  const achievementsByRarity = {
    legendary: ACHIEVEMENTS.filter(a => a.rarity === 'legendary'),
    epic: ACHIEVEMENTS.filter(a => a.rarity === 'epic'),
    rare: ACHIEVEMENTS.filter(a => a.rarity === 'rare'),
    common: ACHIEVEMENTS.filter(a => a.rarity === 'common'),
  };

  const totalAchievements = ACHIEVEMENTS.length;
  const unlockedCount = unlockedAchievements.length;
  const achievementProgress = Math.round((unlockedCount / totalAchievements) * 100);
  
  return (
    <div className="min-h-screen flex flex-col grid-lines">
      {/* Header */}
      <div className="flex items-center justify-between p-4">
        <button
          onClick={onBack}
          className="glass-card p-3 rounded-xl hover:scale-110 transition-transform duration-200 neon-border-cyan"
        >
          <ArrowLeft className="w-6 h-6 text-primary" />
        </button>
        
        <h1 className="font-orbitron text-xl font-bold neon-text-cyan">Profile</h1>
        
        <CoinDisplay coins={gameState.coins} size="sm" />
      </div>
      
      {/* Content */}
      <div className="flex-1 overflow-auto px-4 py-6 space-y-6">
        {/* User Info Card */}
        <div className="glass-card p-6 rounded-2xl neon-border-cyan scale-in">
          <div className="flex items-center gap-4 mb-6">
            {/* Profile Image with Upload */}
            <div className="relative">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={handleAvatarUpload}
                className="hidden"
              />
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={uploadingAvatar}
                className="relative group"
              >
                <Avatar className="w-16 h-16 border-2 border-primary/50">
                  {userProfile?.avatar_url ? (
                    <AvatarImage src={userProfile.avatar_url} />
                  ) : null}
                  <AvatarFallback className="bg-gradient-to-br from-primary to-secondary text-3xl">
                    {gameState.selectedAvatar || '👤'}
                  </AvatarFallback>
                </Avatar>
                <div className="absolute inset-0 rounded-full bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                  {uploadingAvatar ? (
                    <div className="w-5 h-5 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <Camera className="w-5 h-5 text-primary-foreground" />
                  )}
                </div>
                {/* Camera badge */}
                <div className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-primary flex items-center justify-center border-2 border-background">
                  <Camera className="w-3 h-3 text-primary-foreground" />
                </div>
              </button>
            </div>
            <div className="flex-1">
              {isEditing ? (
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="bg-muted rounded-lg px-3 py-2 font-orbitron text-lg focus:outline-none focus:ring-2 focus:ring-primary"
                    autoFocus
                  />
                  <button onClick={handleSaveName} className="text-primary">
                    <Check className="w-6 h-6" />
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <h2 className="font-orbitron text-2xl font-bold text-foreground">{gameState.userName}</h2>
                  <button onClick={() => setIsEditing(true)} className="text-muted-foreground hover:text-primary">
                    <Edit2 className="w-5 h-5" />
                  </button>
                </div>
              )}
              {/* Player ID */}
              {userProfile?.player_id && (
                <button
                  onClick={handleCopyPlayerId}
                  className="flex items-center gap-2 mt-1 px-2 py-1 rounded-lg bg-primary/10 hover:bg-primary/20 transition-colors"
                >
                  <User className="w-3 h-3 text-primary" />
                  <span className="font-mono text-sm font-bold neon-text-cyan">
                    ID: {userProfile.player_id}
                  </span>
                  {copiedPlayerId ? (
                    <CheckCheck className="w-3 h-3 text-green-400" />
                  ) : (
                    <Copy className="w-3 h-3 text-muted-foreground" />
                  )}
                </button>
              )}
              <p className="text-muted-foreground text-sm mt-1">Premium Player</p>
            </div>
          </div>

          {/* Tab Switcher */}
          <div className="flex gap-2 mb-4">
            <button
              onClick={() => setSelectedTab('stats')}
              className={`flex-1 py-2 px-4 rounded-xl font-medium transition-all flex items-center justify-center gap-2 ${
                selectedTab === 'stats'
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted/50 text-muted-foreground hover:bg-muted'
              }`}
            >
              <Flame className="w-4 h-4" />
              Stats
            </button>
            <button
              onClick={() => setSelectedTab('achievements')}
              className={`flex-1 py-2 px-4 rounded-xl font-medium transition-all flex items-center justify-center gap-2 ${
                selectedTab === 'achievements'
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted/50 text-muted-foreground hover:bg-muted'
              }`}
            >
              <Trophy className="w-4 h-4" />
              Achievements
            </button>
          </div>
          
          {selectedTab === 'stats' ? (
            <>
              {/* Stats */}
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div className="bg-muted/50 rounded-xl p-4 text-center">
                  <p className="text-3xl font-orbitron font-bold neon-text-cyan">{gameState.totalGames}</p>
                  <p className="text-sm text-muted-foreground">Games Played</p>
                </div>
                <div className="bg-muted/50 rounded-xl p-4 text-center">
                  <p className="text-3xl font-orbitron font-bold neon-text-pink">{gameState.totalWins}</p>
                  <p className="text-sm text-muted-foreground">Wins</p>
                </div>
              </div>
              
              {/* Win Streak Stats */}
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-muted/50 rounded-xl p-4 text-center">
                  <div className="flex items-center justify-center gap-1">
                    <Flame className="w-5 h-5 text-orange-400" />
                    <p className="text-2xl font-orbitron font-bold text-orange-400">{gameState.currentWinStreak}</p>
                  </div>
                  <p className="text-sm text-muted-foreground">Current Streak</p>
                </div>
                <div className="bg-muted/50 rounded-xl p-4 text-center">
                  <div className="flex items-center justify-center gap-1">
                    <Flame className="w-5 h-5 text-yellow-400" />
                    <p className="text-2xl font-orbitron font-bold text-yellow-400">{gameState.bestWinStreak}</p>
                  </div>
                  <p className="text-sm text-muted-foreground">Best Streak</p>
                </div>
              </div>
            </>
          ) : (
            <>
              {/* Achievement Progress */}
              <div className="mb-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-muted-foreground">Progress</span>
                  <span className="text-sm font-orbitron text-primary">{unlockedCount}/{totalAchievements}</span>
                </div>
                <div className="h-3 bg-muted rounded-full overflow-hidden">
                  <motion.div
                    className="h-full bg-gradient-to-r from-primary to-secondary"
                    initial={{ width: 0 }}
                    animate={{ width: `${achievementProgress}%` }}
                    transition={{ duration: 1 }}
                  />
                </div>
              </div>

              {/* Achievement Grid */}
              <div className="space-y-4 max-h-[300px] overflow-auto">
                {Object.entries(achievementsByRarity).map(([rarity, achievements]) => (
                  <div key={rarity}>
                    <h4 className={`text-sm font-semibold mb-2 capitalize ${getRarityColor(rarity as Achievement['rarity'])}`}>
                      {rarity} ({achievements.filter(a => unlockedAchievements.includes(a.id)).length}/{achievements.length})
                    </h4>
                    <div className="grid grid-cols-4 gap-2">
                      {achievements.map((achievement) => {
                        const isUnlocked = unlockedAchievements.includes(achievement.id);
                        return (
                          <motion.div
                            key={achievement.id}
                            className={`relative p-3 rounded-xl border text-center ${
                              isUnlocked
                                ? getRarityBg(achievement.rarity)
                                : 'bg-muted/30 border-muted opacity-50'
                            }`}
                            whileHover={{ scale: 1.05 }}
                            title={`${achievement.name}: ${achievement.description}`}
                          >
                            <span className="text-2xl">{achievement.icon}</span>
                            {isUnlocked && (
                              <motion.div
                                className="absolute -top-1 -right-1 w-4 h-4 bg-green-500 rounded-full flex items-center justify-center"
                                initial={{ scale: 0 }}
                                animate={{ scale: 1 }}
                              >
                                <Check className="w-3 h-3 text-white" />
                              </motion.div>
                            )}
                          </motion.div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
        
        {/* Settings Button */}
        {onSettings && (
          <motion.button
            onClick={onSettings}
            className="w-full glass-card p-4 rounded-2xl flex items-center gap-3 hover:scale-[1.02] transition-transform neon-border-cyan scale-in"
            whileTap={{ scale: 0.98 }}
          >
            <Settings className="w-6 h-6 text-primary" />
            <div>
              <h3 className="font-orbitron font-bold text-foreground">Settings</h3>
              <p className="text-sm text-muted-foreground">Account & preferences</p>
            </div>
          </motion.button>
        )}

        {/* AI Agent and Messages */}
        <div className="flex flex-col gap-3">
          <motion.button
            onClick={() => setShowAssistant(true)}
            className="w-full glass-card p-4 rounded-2xl flex items-center gap-3 hover:scale-[1.02] transition-transform neon-border-cyan scale-in"
            whileTap={{ scale: 0.98 }}
          >
            <Bot className="w-6 h-6 text-primary" />
            <span className="font-orbitron font-bold text-foreground">AI Agent</span>
          </motion.button>
          <motion.button
            onClick={() => setShowMessages(true)}
            className="w-full glass-card p-4 rounded-2xl flex items-center gap-3 hover:scale-[1.02] transition-transform neon-border-pink scale-in"
            whileTap={{ scale: 0.98 }}
          >
            <MessageCircle className="w-6 h-6 text-secondary" />
            <span className="font-orbitron font-bold text-foreground">Messages</span>
          </motion.button>
        </div>

        {/* Daily Bonus */}
        <div className="glass-card p-6 rounded-2xl neon-border-pink scale-in">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Gift className="w-8 h-8 text-secondary" />
              <div>
                <h3 className="font-orbitron font-bold">Daily Bonus</h3>
                <p className="text-sm text-muted-foreground">Claim +5 coins daily!</p>
              </div>
            </div>
            <NeonButton
              onClick={() => onClaimDaily()}
              disabled={!canClaimDaily}
              variant={canClaimDaily ? "secondary" : "ghost"}
              size="sm"
            >
              {canClaimDaily ? 'Claim' : 'Claimed'}
            </NeonButton>
          </div>
        </div>
        
        {/* Tasks */}
        <div className="glass-card p-6 rounded-2xl scale-in">
          <h3 className="font-orbitron text-lg font-bold mb-4 neon-text-cyan">Tasks</h3>
          <div className="space-y-3">
            {gameState.tasks.map((task) => (
              <div 
                key={task.id}
                className={`bg-muted/30 rounded-xl p-4 flex items-center justify-between ${task.completed ? 'opacity-60' : ''}`}
              >
                <div>
                  <p className="font-semibold">{task.name}</p>
                  <p className="text-sm text-muted-foreground">{task.description}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <div className="h-2 flex-1 max-w-[100px] bg-muted rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-primary transition-all duration-300"
                        style={{ width: `${Math.min((task.current / task.target) * 100, 100)}%` }}
                      />
                    </div>
                    <span className="text-xs text-muted-foreground">{task.current}/{task.target}</span>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-accent font-orbitron font-bold">+{task.reward} 🪙</span>
                  {task.completed && <p className="text-xs text-green-400">✓ Done</p>}
                </div>
              </div>
            ))}
          </div>
        </div>
        
        {/* Refer & Earn */}
        <div className="glass-card p-6 rounded-2xl neon-border-cyan scale-in">
          <h3 className="font-orbitron text-lg font-bold mb-4 neon-text-pink">Refer & Earn</h3>
          <p className="text-muted-foreground mb-4">Share your code and earn 20 coins per referral!</p>
          
          <div className="flex items-center gap-3 mb-4">
            <div className="flex-1 bg-muted rounded-xl p-3 font-orbitron text-center text-lg tracking-widest">
              {gameState.referralCode}
            </div>
            <button
              onClick={handleCopyCode}
              className="glass-card p-3 rounded-xl hover:scale-110 transition-transform duration-200"
            >
              {copied ? <CheckCheck className="w-6 h-6 text-green-400" /> : <Copy className="w-6 h-6 text-primary" />}
            </button>
          </div>
          
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">Referrals: {gameState.referralCount}</p>
            <span className="text-xs text-primary font-orbitron">Copy &amp; Share</span>
          </div>
        </div>
        
        {/* Game History */}
        <div className="glass-card p-6 rounded-2xl scale-in">
          <h3 className="font-orbitron text-lg font-bold mb-4 neon-text-cyan">Game History</h3>
          {gameState.gameHistory.length === 0 ? (
            <p className="text-muted-foreground text-center py-4">No games played yet</p>
          ) : (
            <div className="space-y-2 max-h-[300px] overflow-auto">
              {gameState.gameHistory.map((history) => {
                const display = getResultDisplay(history);
                return (
                  <div 
                    key={history.id}
                    className="bg-muted/30 rounded-xl p-3 flex items-center justify-between"
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-2xl">{display.emoji}</span>
                      <div>
                        <p className={`font-semibold ${display.color}`}>{display.text}</p>
                        <p className="text-xs text-muted-foreground">
                          vs {history.opponent} {history.difficulty && `(${history.difficulty})`}
                        </p>
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {new Date(history.date).toLocaleDateString()}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <GameAssistant open={showAssistant} onClose={() => setShowAssistant(false)} />
      <Suspense fallback={null}>
        <SocialMessagingHub open={showMessages} onClose={() => setShowMessages(false)} />
      </Suspense>
    </div>
  );
};

export default ProfileScreen;
