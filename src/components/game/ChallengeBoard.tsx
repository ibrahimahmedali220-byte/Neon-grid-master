import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Trophy, 
  Coins, 
  ArrowLeft, 
  Users, 
  Copy, 
  Check, 
  Loader2,
  Shield,
  Zap,
  Crown
} from 'lucide-react';
import NeonButton from './NeonButton';
import { 
  CHALLENGE_TIERS, 
  getUserProgress, 
  createChallengeMatch, 
  joinChallengeMatch,
  payEntryFee,
  getAvailableChallenges,
  getChallengeMatchById,
  type ChallengeMatch,
  type ChallengeTier,
  type UserProgress
} from '@/lib/progressStore';
import { getGameState } from '@/lib/gameStore';
import { toast } from 'sonner';
import { soundSystem } from '@/lib/soundSystem';

interface ChallengeBoardProps {
  onBack: () => void;
  onMatchReady: (match: ChallengeMatch, isHost: boolean) => void;
}

const ChallengeBoard: React.FC<ChallengeBoardProps> = ({ onBack, onMatchReady }) => {
  const [mode, setMode] = useState<'select' | 'create' | 'join' | 'waiting'>('select');
  const [selectedTier, setSelectedTier] = useState<ChallengeTier | null>(null);
  const [progress, setProgress] = useState<UserProgress | null>(null);
  const [loading, setLoading] = useState(false);
  const [createdMatch, setCreatedMatch] = useState<ChallengeMatch | null>(null);
  const [availableMatches, setAvailableMatches] = useState<ChallengeMatch[]>([]);
  const [copied, setCopied] = useState(false);
  const [roomCode, setRoomCode] = useState('');

  const playerName = getGameState().userName;

  useEffect(() => {
    const loadData = async () => {
      const userProgress = await getUserProgress();
      setProgress(userProgress);
      
      const matches = await getAvailableChallenges();
      setAvailableMatches(matches);
    };
    loadData();
  }, []);

  const handleSelectTier = (tier: ChallengeTier) => {
    if (!progress || progress.coins < tier.entryFee) {
      toast.error(`Need ${tier.entryFee} coins to enter ${tier.name}`);
      soundSystem.playError();
      return;
    }
    soundSystem.playClick();
    setSelectedTier(tier);
    setMode('create');
  };

  const handleCreateChallenge = async () => {
    if (!selectedTier) return;
    
    setLoading(true);
    const match = await createChallengeMatch(selectedTier.id, playerName);
    setLoading(false);

    if (match) {
      setCreatedMatch(match);
      setMode('waiting');
      soundSystem.playClick();
      toast.success('Challenge room created!');
    } else {
      toast.error('Failed to create challenge. Check your coins.');
      soundSystem.playError();
    }
  };

  const handleJoinChallenge = async (codeOverride?: string) => {
    const targetCode = (codeOverride ?? roomCode).trim().toUpperCase();
    if (targetCode.length !== 6) {
      toast.error('Enter a valid 6-character room code');
      return;
    }

    setLoading(true);
    const match = await joinChallengeMatch(targetCode, playerName);

    if (match) {
      soundSystem.playClick();
      // Pay entry fee
      const paid = await payEntryFee(match.id, false);
      const latestMatch = (await getChallengeMatchById(match.id)) || match;
      setLoading(false);
      if (paid) {
        toast.success('Joined challenge! Entry fee paid.');
        onMatchReady(latestMatch, false);
      } else {
        toast.error('Failed to pay entry fee');
      }
    } else {
      setLoading(false);
      toast.error('Room not found or insufficient coins');
      soundSystem.playError();
    }
  };

  const handleCopyCode = () => {
    if (createdMatch) {
      navigator.clipboard.writeText(createdMatch.room_code);
      setCopied(true);
      toast.success('Room code copied!');
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handlePayAndStart = async () => {
    if (!createdMatch) return;
    
    setLoading(true);
    const paid = await payEntryFee(createdMatch.id, true);
    const latestMatch = (await getChallengeMatchById(createdMatch.id)) || createdMatch;
    setLoading(false);

    if (paid) {
      toast.success('Entry fee paid! Waiting for opponent...');
      onMatchReady(latestMatch, true);
    } else {
      toast.error('Failed to pay entry fee');
    }
  };

  const getTierIcon = (tierId: string) => {
    switch (tierId) {
      case 'bronze': return <Trophy className="w-8 h-8" />;
      case 'silver': return <Shield className="w-8 h-8" />;
      case 'gold': return <Crown className="w-8 h-8" />;
      default: return <Trophy className="w-8 h-8" />;
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="min-h-screen flex flex-col items-center justify-center p-6"
    >
      <motion.button
        onClick={mode === 'select' ? onBack : () => setMode('select')}
        className="absolute top-6 left-6 p-3 rounded-xl bg-card/50 border border-border hover:bg-card/80 transition-colors"
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
      >
        <ArrowLeft className="w-6 h-6 text-foreground" />
      </motion.button>

      {/* Coin Balance */}
      {progress && (
        <motion.div
          className="absolute top-6 right-6 glass-card px-4 py-2 rounded-full flex items-center gap-2 neon-border-cyan"
          initial={{ x: 50, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
        >
          <span className="text-2xl">🪙</span>
          <span className="font-orbitron font-bold neon-text-yellow">
            {progress.coins.toLocaleString()}
          </span>
        </motion.div>
      )}

      <AnimatePresence mode="wait">
        {mode === 'select' && (
          <motion.div
            key="select"
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -20, opacity: 0 }}
            className="flex flex-col items-center gap-8 w-full max-w-lg"
          >
            <div className="text-center">
              <motion.div
                animate={{ 
                  rotate: [0, 10, -10, 0],
                  scale: [1, 1.1, 1]
                }}
                transition={{ duration: 2, repeat: Infinity }}
              >
                <Zap className="w-16 h-16 text-yellow-400 mx-auto mb-4" style={{ filter: 'drop-shadow(0 0 20px rgba(255, 215, 0, 0.5))' }} />
              </motion.div>
              <h1 className="font-orbitron text-3xl font-bold neon-text-cyan mb-2">
                Coin Battles
              </h1>
              <p className="text-muted-foreground">
                Bet coins and win double!
              </p>
            </div>

            {/* Challenge Tiers */}
            <div className="flex flex-col gap-4 w-full">
              {CHALLENGE_TIERS.map((tier, index) => {
                const canAfford = progress && progress.coins >= tier.entryFee;
                
                return (
                  <motion.button
                    key={tier.id}
                    onClick={() => handleSelectTier(tier)}
                    disabled={!canAfford}
                    className={`glass-card p-6 rounded-2xl flex items-center gap-4 transition-all duration-300 ${
                      canAfford 
                        ? 'hover:scale-105 cursor-pointer' 
                        : 'opacity-50 cursor-not-allowed'
                    }`}
                    style={{ 
                      borderColor: tier.color,
                      borderWidth: 2,
                      boxShadow: canAfford ? `0 0 30px ${tier.glowColor}` : 'none'
                    }}
                    initial={{ x: -50, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    transition={{ delay: index * 0.1 }}
                    whileHover={canAfford ? { scale: 1.02 } : {}}
                  >
                    <div 
                      className="w-14 h-14 rounded-xl flex items-center justify-center"
                      style={{ 
                        background: `linear-gradient(135deg, ${tier.color}40, ${tier.color}20)`,
                        color: tier.color
                      }}
                    >
                      {getTierIcon(tier.id)}
                    </div>
                    <div className="flex-1 text-left">
                      <h3 className="font-orbitron text-lg font-bold" style={{ color: tier.color }}>
                        {tier.name}
                      </h3>
                      <div className="flex items-center gap-4 text-sm text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Coins className="w-4 h-4" />
                          Entry: {tier.entryFee}
                        </span>
                        <span className="flex items-center gap-1 text-green-400">
                          <Trophy className="w-4 h-4" />
                          Win: {tier.prize}
                        </span>
                      </div>
                    </div>
                    <span className="text-3xl">{tier.icon}</span>
                  </motion.button>
                );
              })}
            </div>

            <div className="flex items-center gap-4 my-2 w-full">
              <div className="flex-1 h-px bg-border" />
              <span className="text-muted-foreground text-sm">or join existing</span>
              <div className="flex-1 h-px bg-border" />
            </div>

            <NeonButton
              onClick={() => setMode('join')}
              variant="secondary"
              className="w-full flex items-center justify-center gap-2"
            >
              <Users className="w-5 h-5" />
              Join Challenge Room
            </NeonButton>
          </motion.div>
        )}

        {mode === 'create' && selectedTier && (
          <motion.div
            key="create"
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -20, opacity: 0 }}
            className="flex flex-col items-center gap-8"
          >
            <div className="text-center">
              <span className="text-6xl mb-4 block">{selectedTier.icon}</span>
              <h2 className="font-orbitron text-2xl font-bold" style={{ color: selectedTier.color }}>
                {selectedTier.name}
              </h2>
            </div>

            <div 
              className="glass-card p-6 rounded-2xl text-center"
              style={{ borderColor: selectedTier.color, borderWidth: 2 }}
            >
              <div className="flex justify-around gap-8">
                <div>
                  <p className="text-muted-foreground text-sm">Entry Fee</p>
                  <p className="font-orbitron text-2xl font-bold text-red-400">
                    -{selectedTier.entryFee} 🪙
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground text-sm">Prize</p>
                  <p className="font-orbitron text-2xl font-bold text-green-400">
                    +{selectedTier.prize} 🪙
                  </p>
                </div>
              </div>
            </div>

            <NeonButton
              onClick={handleCreateChallenge}
              disabled={loading}
              className="w-full"
            >
              {loading ? (
                <Loader2 className="w-5 h-5 animate-spin mx-auto" />
              ) : (
                'Create Challenge Room'
              )}
            </NeonButton>
          </motion.div>
        )}

        {mode === 'waiting' && createdMatch && (
          <motion.div
            key="waiting"
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -20, opacity: 0 }}
            className="flex flex-col items-center gap-8"
          >
            <div className="text-center">
              <h2 className="font-orbitron text-2xl font-bold neon-text-cyan mb-2">
                Room Created!
              </h2>
              <p className="text-muted-foreground">Share this code with your opponent</p>
            </div>

            <motion.div
              className="bg-card/80 backdrop-blur-xl border-2 border-primary rounded-2xl p-8"
              style={{ boxShadow: '0 0 40px hsl(var(--primary) / 0.3)' }}
            >
              <div className="flex items-center gap-4">
                <span className="text-4xl font-mono font-bold tracking-[0.3em] text-primary">
                  {createdMatch.room_code}
                </span>
                <motion.button
                  onClick={handleCopyCode}
                  className="p-3 rounded-xl bg-primary/20 hover:bg-primary/30 transition-colors"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  {copied ? (
                    <Check className="w-6 h-6 text-green-400" />
                  ) : (
                    <Copy className="w-6 h-6 text-primary" />
                  )}
                </motion.button>
              </div>
            </motion.div>

            <div className="glass-card p-4 rounded-xl text-center">
              <p className="text-sm text-muted-foreground mb-2">Entry Fee:</p>
              <p className="font-orbitron text-xl font-bold text-yellow-400">
                {createdMatch.entry_fee} 🪙
              </p>
            </div>

            <NeonButton
              onClick={handlePayAndStart}
              disabled={loading}
              className="w-full"
            >
              {loading ? (
                <Loader2 className="w-5 h-5 animate-spin mx-auto" />
              ) : (
                'Pay Entry & Wait for Opponent'
              )}
            </NeonButton>
          </motion.div>
        )}

        {mode === 'join' && (
          <motion.div
            key="join"
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -20, opacity: 0 }}
            className="flex flex-col items-center gap-8"
          >
            <div className="text-center">
              <h2 className="font-orbitron text-2xl font-bold neon-text-cyan mb-2">
                Join Challenge
              </h2>
              <p className="text-muted-foreground">Enter the 6-character room code</p>
            </div>

            <input
              type="text"
              value={roomCode}
              onChange={(e) => setRoomCode(e.target.value.toUpperCase().slice(0, 6))}
              placeholder="XXXXXX"
              className="bg-card/80 backdrop-blur-xl border-2 border-primary rounded-2xl p-6 text-4xl font-mono font-bold tracking-[0.3em] text-primary text-center w-full max-w-xs uppercase focus:outline-none focus:ring-2 focus:ring-primary"
              style={{ boxShadow: '0 0 40px hsl(var(--primary) / 0.3)' }}
            />

            <NeonButton
              onClick={() => handleJoinChallenge()}
              disabled={loading || roomCode.length !== 6}
              className="w-full max-w-xs"
            >
              {loading ? (
                <Loader2 className="w-5 h-5 animate-spin mx-auto" />
              ) : (
                'Join & Pay Entry Fee'
              )}
            </NeonButton>

            {availableMatches.length > 0 && (
              <div className="w-full max-w-xs space-y-2">
                <p className="text-xs font-orbitron text-muted-foreground text-center uppercase">
                  Open Challenges
                </p>
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {availableMatches.map((openMatch) => (
                    <button
                      key={openMatch.id}
                      onClick={() => handleJoinChallenge(openMatch.room_code)}
                      disabled={loading || !progress || progress.coins < openMatch.entry_fee}
                      className="w-full glass-card p-3 rounded-xl flex items-center justify-between hover:border-primary/60 transition-colors disabled:opacity-50"
                    >
                      <div className="text-left">
                        <p className="font-orbitron text-sm font-bold text-foreground">
                          {openMatch.player_x_name}
                        </p>
                        <p className="text-xs text-muted-foreground uppercase">
                          {openMatch.tier} • {openMatch.room_code}
                        </p>
                      </div>
                      <span className="font-orbitron text-xs font-bold text-yellow-400">
                        🪙 {openMatch.entry_fee}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

export default ChallengeBoard;
