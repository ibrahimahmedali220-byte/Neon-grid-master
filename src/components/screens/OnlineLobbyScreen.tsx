import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Users, Plus, LogIn, Copy, Check, Loader2, Shuffle, Coins, User, Grid3X3 } from 'lucide-react';
import NeonButton from '../game/NeonButton';
import { 
  createRoom, joinRoomWithResult, getRoom, GameMatch, 
  joinMatchmaking, subscribeToMatchmaking, leaveMatchmaking, unsubscribeFromMatchmaking
} from '@/lib/multiplayerStore';
import { getGameState } from '@/lib/gameStore';
import { getOrCreateProfile, type Profile } from '@/lib/socialStore';
import { toast } from 'sonner';
import { RealtimeChannel } from '@supabase/supabase-js';
import { isSupabaseConfigured } from '@/integrations/supabase/client';
import { cn } from '@/lib/utils';

interface OnlineLobbyScreenProps {
  onBack: () => void;
  onRoomCreated: (match: GameMatch, isHost: boolean, coinBet?: number) => void;
  onChallengeBoard: () => void;
}

type BoardSizeOption = 3 | 4 | 5;

const OnlineLobbyScreen: React.FC<OnlineLobbyScreenProps> = ({ onBack, onRoomCreated, onChallengeBoard }) => {
  const [mode, setMode] = useState<'select' | 'create-options' | 'create' | 'join' | 'matchmaking'>('select');
  const [roomCode, setRoomCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [createdRoom, setCreatedRoom] = useState<GameMatch | null>(null);
  const [copied, setCopied] = useState(false);
  const [matchmakingChannel, setMatchmakingChannel] = useState<RealtimeChannel | null>(null);
  const [selectedBoardSize, setSelectedBoardSize] = useState<BoardSizeOption>(3);
  const [coinBet, setCoinBet] = useState<number>(0);

  const [myProfile, setMyProfile] = useState<Profile | null>(null);

  const gameState = getGameState();
  const playerName = gameState.userName;

  useEffect(() => {
    getOrCreateProfile(playerName).then(p => setMyProfile(p));
  }, [playerName]);

  useEffect(() => {
    return () => {
      if (matchmakingChannel) {
        unsubscribeFromMatchmaking(matchmakingChannel);
        leaveMatchmaking();
      }
    };
  }, [matchmakingChannel]);

  const handleCreateRoom = async () => {
    if (!isSupabaseConfigured) {
      toast.error('Online play requires Supabase environment variables.');
      return;
    }
    setLoading(true);
    const room = await createRoom(playerName, selectedBoardSize);
    setLoading(false);

    if (room) {
      setCreatedRoom(room);
      setMode('create');
    } else {
      toast.error('Failed to create room. Make sure you are signed in.');
    }
  };

  const handleJoinRoom = async () => {
    if (!isSupabaseConfigured) {
      toast.error('Online play requires Supabase environment variables.');
      return;
    }
    if (roomCode.length !== 6) {
      toast.error('Please enter a valid 6-character room code');
      return;
    }
    setLoading(true);
    const result = await joinRoomWithResult(roomCode, playerName);
    setLoading(false);

    if (result.isOwnRoom && result.match) {
      setCreatedRoom(result.match);
      setMode('create');
      toast.info(result.error || 'You created this room — share the code with a friend to join!');
      return;
    }

    if (result.match) {
      onRoomCreated(result.match, false);
    } else {
      toast.error(result.error || 'Room not found or already full. Make sure you are signed in.');
    }
  };

  const handleCopyCode = () => {
    if (createdRoom) {
      navigator.clipboard.writeText(createdRoom.room_code);
      setCopied(true);
      toast.success('Room code copied!');
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleStartWaiting = () => {
    if (createdRoom) onRoomCreated(createdRoom, true, coinBet);
  };

  const handleStartMatchmaking = async () => {
    if (!isSupabaseConfigured) {
      toast.error('Online play requires Supabase environment variables.');
      return;
    }
    setLoading(true);
    setMode('matchmaking');

    const entry = await joinMatchmaking(playerName, selectedBoardSize);
    
    if (!entry) {
      setLoading(false);
      setMode('select');
      toast.error('Failed to join matchmaking. Make sure you are signed in.');
      return;
    }

    if (entry.status === 'matched' && entry.matched_room_code) {
      const room = await getRoom(entry.matched_room_code);
      if (room) {
        setLoading(false);
        toast.success('Match found!');
        onRoomCreated(room, false);
        return;
      }
    }

    const channel = await subscribeToMatchmaking(async (matchedRoomCode) => {
      if (channel) unsubscribeFromMatchmaking(channel);
      const room = await getRoom(matchedRoomCode);
      if (room) {
        setLoading(false);
        toast.success('Match found!');
        onRoomCreated(room, true);
      }
    });

    if (channel) setMatchmakingChannel(channel);
  };

  const handleCancelMatchmaking = async () => {
    if (matchmakingChannel) {
      unsubscribeFromMatchmaking(matchmakingChannel);
      setMatchmakingChannel(null);
    }
    await leaveMatchmaking();
    setLoading(false);
    setMode('select');
  };

  const boardSizes: { size: BoardSizeOption; label: string; winInfo: string }[] = [
    { size: 3, label: '3×3', winInfo: '3 in a row' },
    { size: 4, label: '4×4', winInfo: '4 in a row' },
    { size: 5, label: '5×5', winInfo: '5 in a row' },
  ];

  const betOptions = [0, 10, 25, 50, 100];

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="min-h-screen flex flex-col items-center justify-center p-6">
      
      <motion.button onClick={onBack}
        className="absolute top-6 left-6 p-3 rounded-xl bg-card/50 border border-border hover:bg-card/80 transition-colors"
        whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
        <ArrowLeft className="w-6 h-6 text-foreground" />
      </motion.button>

      {/* ===== SELECT MODE ===== */}
      {mode === 'select' && (
        <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="flex flex-col items-center gap-8">
          <div className="text-center">
            <Users className="w-16 h-16 text-primary mx-auto mb-4" style={{ filter: 'drop-shadow(0 0 20px hsl(var(--primary)))' }} />
            <h1 className="text-3xl font-bold text-foreground mb-2">Online Play</h1>
            <p className="text-muted-foreground">Play with friends online</p>
          </div>

          <div className="flex flex-col gap-4 w-full max-w-xs">
            {/* Quick Match Board Size Selector */}
            <div className="grid grid-cols-3 gap-2">
              {boardSizes.map((bs) => (
                <button
                  key={bs.size}
                  type="button"
                  onClick={() => setSelectedBoardSize(bs.size)}
                  className={cn(
                    "py-2 rounded-xl border text-xs font-orbitron font-bold transition-all",
                    selectedBoardSize === bs.size
                      ? "border-primary bg-primary/20 text-primary shadow-[0_0_12px_hsl(var(--primary)/0.3)]"
                      : "border-border bg-card/50 text-muted-foreground hover:border-primary/40"
                  )}
                >
                  {bs.label}
                </button>
              ))}
            </div>

            <NeonButton onClick={handleStartMatchmaking} disabled={loading} className="flex items-center justify-center gap-3">
              {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Shuffle className="w-5 h-5" />}
              Quick Match ({selectedBoardSize}×{selectedBoardSize})
            </NeonButton>

            <div className="flex items-center gap-4 my-2">
              <div className="flex-1 h-px bg-border" />
              <span className="text-muted-foreground text-sm">or</span>
              <div className="flex-1 h-px bg-border" />
            </div>

            <NeonButton onClick={() => setMode('create-options')} disabled={loading} variant="secondary"
              className="flex items-center justify-center gap-3">
              <Plus className="w-5 h-5" />
              Create Room
            </NeonButton>

            <NeonButton onClick={() => setMode('join')} variant="secondary" className="flex items-center justify-center gap-3">
              <LogIn className="w-5 h-5" />
              Join Room
            </NeonButton>

            <div className="flex items-center gap-4 my-2">
              <div className="flex-1 h-px bg-border" />
              <span className="text-muted-foreground text-sm">coin battles</span>
              <div className="flex-1 h-px bg-border" />
            </div>

            <NeonButton onClick={onChallengeBoard} variant="primary"
              className="flex items-center justify-center gap-3 bg-gradient-to-r from-accent/20 to-accent/10 border-accent text-accent hover:bg-accent/30">
              <Coins className="w-5 h-5" />
              Challenge Board 🏆
            </NeonButton>

          </div>
        </motion.div>
      )}

      {/* ===== CREATE ROOM OPTIONS (Board Size + Coin Bet) ===== */}
      {mode === 'create-options' && (
        <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="flex flex-col items-center gap-6 w-full max-w-sm">
          <div className="text-center">
            <Grid3X3 className="w-12 h-12 text-primary mx-auto mb-3" style={{ filter: 'drop-shadow(0 0 15px hsl(var(--primary)))' }} />
            <h1 className="text-2xl font-bold text-foreground mb-1">Create Room</h1>
            <p className="text-muted-foreground text-sm">Choose board size & bet</p>
          </div>

          {/* Board Size Selection */}
          <div className="w-full">
            <p className="text-sm font-orbitron text-muted-foreground mb-3 text-center">Select Board Size</p>
            <div className="grid grid-cols-3 gap-3">
              {boardSizes.map((bs) => (
                <motion.button
                  key={bs.size}
                  onClick={() => setSelectedBoardSize(bs.size)}
                  className={cn(
                    "p-4 rounded-xl border-2 transition-all flex flex-col items-center gap-2",
                    selectedBoardSize === bs.size
                      ? "border-primary bg-primary/20 shadow-[0_0_20px_hsl(var(--primary)/0.3)]"
                      : "border-border bg-card/50 hover:border-primary/40"
                  )}
                  whileTap={{ scale: 0.95 }}
                >
                  {/* Mini grid preview */}
                  <div className="grid gap-0.5" style={{ gridTemplateColumns: `repeat(${bs.size}, 1fr)` }}>
                    {Array(bs.size * bs.size).fill(null).map((_, i) => (
                      <div key={i} className={cn(
                        "rounded-sm",
                        selectedBoardSize === bs.size ? "bg-primary/40" : "bg-muted-foreground/20",
                        bs.size === 3 ? "w-2.5 h-2.5" : bs.size === 4 ? "w-2 h-2" : "w-1.5 h-1.5"
                      )} />
                    ))}
                  </div>
                  <span className="font-orbitron text-sm font-bold">{bs.label}</span>
                  <span className="text-[10px] text-muted-foreground">{bs.winInfo}</span>
                </motion.button>
              ))}
            </div>
          </div>

          {/* Coin Bet Selection */}
          <div className="w-full">
            <p className="text-sm font-orbitron text-muted-foreground mb-3 text-center">Coin Bet (Optional)</p>
            <div className="flex flex-wrap justify-center gap-2">
              {betOptions.map((bet) => (
                <motion.button
                  key={bet}
                  onClick={() => setCoinBet(bet)}
                  className={cn(
                    "px-4 py-2 rounded-xl border-2 font-orbitron text-sm transition-all",
                    coinBet === bet
                      ? "border-accent bg-accent/20 text-accent shadow-[0_0_15px_hsl(var(--accent)/0.3)]"
                      : "border-border bg-card/50 text-muted-foreground hover:border-accent/40"
                  )}
                  whileTap={{ scale: 0.95 }}
                >
                  {bet === 0 ? 'Free' : `🪙 ${bet}`}
                </motion.button>
              ))}
            </div>
            {coinBet > 0 && coinBet > gameState.coins && (
              <p className="text-xs text-destructive text-center mt-2">Not enough coins! You have 🪙 {gameState.coins}</p>
            )}
          </div>

          {/* Summary & Create */}
          <div className="w-full glass-card p-4 rounded-xl text-center space-y-1">
            <p className="text-sm text-muted-foreground">
              Board: <span className="text-foreground font-bold">{selectedBoardSize}×{selectedBoardSize}</span> • 
              Bet: <span className="text-accent font-bold">{coinBet === 0 ? 'Free' : `🪙 ${coinBet}`}</span>
            </p>
            {coinBet > 0 && (
              <p className="text-xs text-muted-foreground">Winner gets 🪙 {coinBet * 2}</p>
            )}
          </div>

          <div className="flex gap-4">
            <NeonButton onClick={() => setMode('select')} variant="secondary">Back</NeonButton>
            <NeonButton onClick={handleCreateRoom} disabled={loading || (coinBet > 0 && coinBet > gameState.coins)}>
              {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Create Room'}
            </NeonButton>
          </div>
        </motion.div>
      )}

      {/* ===== MATCHMAKING ===== */}
      {mode === 'matchmaking' && (
        <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="flex flex-col items-center gap-8 w-full max-w-sm">
          <h1 className="text-2xl font-orbitron font-bold text-foreground">Quick Match</h1>

          <div className="flex items-center justify-between w-full px-4">
            <div className="flex flex-col items-center gap-2">
              <motion.div className="w-20 h-20 rounded-full overflow-hidden border-2"
                style={{ borderColor: 'hsl(var(--primary))', boxShadow: '0 0 20px hsl(var(--primary) / 0.5)' }}
                animate={{ scale: [1, 1.05, 1] }} transition={{ duration: 1.5, repeat: Infinity }}>
                {myProfile?.avatar_url ? (
                  <img src={myProfile.avatar_url} alt={playerName} loading="lazy" decoding="async" className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-2xl font-black font-orbitron"
                    style={{ background: 'linear-gradient(135deg, hsl(var(--primary) / 0.3), hsl(var(--primary) / 0.1))', color: 'hsl(var(--primary))' }}>
                    {playerName.charAt(0).toUpperCase()}
                  </div>
                )}
              </motion.div>
              <p className="font-orbitron text-sm font-bold text-foreground truncate max-w-20">{playerName}</p>
            </div>

            <motion.div animate={{ rotate: 360 }} transition={{ duration: 3, repeat: Infinity, ease: 'linear' }}>
              <Shuffle className="w-10 h-10 text-primary" style={{ filter: 'drop-shadow(0 0 15px hsl(var(--primary)))' }} />
            </motion.div>

            <div className="flex flex-col items-center gap-2">
              <motion.div className="w-20 h-20 rounded-full overflow-hidden border-2 border-border"
                animate={{ opacity: [0.3, 0.6, 0.3] }} transition={{ duration: 1.5, repeat: Infinity }}>
                <div className="w-full h-full flex items-center justify-center bg-card/50">
                  <User className="w-8 h-8 text-muted-foreground/50" />
                </div>
              </motion.div>
              <p className="font-orbitron text-sm text-muted-foreground">Finding...</p>
            </div>
          </div>

          <motion.div className="flex gap-2" animate={{ opacity: [0.5, 1, 0.5] }} transition={{ duration: 1.5, repeat: Infinity }}>
            {[0, 1, 2].map((i) => (
              <motion.div key={i} className="w-3 h-3 rounded-full bg-primary"
                animate={{ y: [-5, 5, -5] }} transition={{ duration: 0.6, repeat: Infinity, delay: i * 0.2 }} />
            ))}
          </motion.div>

          <p className="text-muted-foreground text-sm">Looking for an opponent...</p>

          <NeonButton onClick={handleCancelMatchmaking} variant="secondary" className="mt-2">Cancel</NeonButton>
        </motion.div>
      )}

      {/* ===== ROOM CREATED ===== */}
      {mode === 'create' && createdRoom && (
        <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="flex flex-col items-center gap-8">
          <div className="text-center">
            <h1 className="text-3xl font-bold text-foreground mb-2">Room Created!</h1>
            <p className="text-muted-foreground">Share this code with your friend</p>
            <p className="text-sm text-primary font-orbitron mt-2">
              Board: {Math.round(Math.sqrt(createdRoom.board.length))}×{Math.round(Math.sqrt(createdRoom.board.length))}
              {coinBet > 0 && <span className="text-accent ml-2">• Bet: 🪙 {coinBet}</span>}
            </p>
          </div>

          <motion.div className="bg-card/80 backdrop-blur-xl border-2 border-primary rounded-2xl p-8"
            style={{ boxShadow: '0 0 40px hsl(var(--primary) / 0.3)' }}>
            <div className="flex items-center gap-4">
              <span className="text-4xl font-mono font-bold tracking-[0.3em] text-primary">{createdRoom.room_code}</span>
              <motion.button onClick={handleCopyCode}
                className="p-3 rounded-xl bg-primary/20 hover:bg-primary/30 transition-colors"
                whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                {copied ? <Check className="w-6 h-6 text-primary" /> : <Copy className="w-6 h-6 text-primary" />}
              </motion.button>
            </div>
          </motion.div>

          <NeonButton onClick={handleStartWaiting} className="flex items-center justify-center gap-3">
            <Loader2 className="w-5 h-5 animate-spin" />
            Wait for Player
          </NeonButton>
        </motion.div>
      )}

      {/* ===== JOIN ROOM ===== */}
      {mode === 'join' && (
        <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="flex flex-col items-center gap-8">
          <div className="text-center">
            <h1 className="text-3xl font-bold text-foreground mb-2">Join Room</h1>
            <p className="text-muted-foreground">Enter the 6-character room code</p>
          </div>

          <input type="text" value={roomCode}
            onChange={(e) => setRoomCode(e.target.value.toUpperCase().slice(0, 6))}
            placeholder="XXXXXX"
            className="bg-card/80 backdrop-blur-xl border-2 border-primary rounded-2xl p-6 text-4xl font-mono font-bold tracking-[0.3em] text-primary text-center w-full max-w-xs uppercase focus:outline-none focus:ring-2 focus:ring-primary"
            style={{ boxShadow: '0 0 40px hsl(var(--primary) / 0.3)' }}
          />

          <div className="flex gap-4">
            <NeonButton onClick={() => setMode('select')} variant="secondary">Back</NeonButton>
            <NeonButton onClick={handleJoinRoom} disabled={loading || roomCode.length !== 6}>
              {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Join Game'}
            </NeonButton>
          </div>
        </motion.div>
      )}
    </motion.div>
  );
};

export default OnlineLobbyScreen;
