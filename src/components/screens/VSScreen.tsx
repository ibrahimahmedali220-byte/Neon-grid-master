import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Zap } from 'lucide-react';
import { sanitizeSafeUrl } from '@/lib/resilience';

interface PlayerInfo {
  name: string;
  avatarUrl?: string | null;
}

interface VSScreenProps {
  playerX: PlayerInfo;
  playerO: PlayerInfo;
  onComplete: () => void;
}

const VSScreen: React.FC<VSScreenProps> = ({ playerX, playerO, onComplete }) => {
  const [phase, setPhase] = useState<'enter' | 'vs' | 'exit'>('enter');

  useEffect(() => {
    const t1 = setTimeout(() => setPhase('vs'), 400);
    const t2 = setTimeout(() => setPhase('exit'), 2600);
    const t3 = setTimeout(onComplete, 3000);
    return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); };
  }, [onComplete]);

  const PlayerCard = ({ player, side }: { player: PlayerInfo; side: 'left' | 'right' }) => (
    <motion.div
      initial={{ x: side === 'left' ? -300 : 300, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      transition={{ duration: 0.5, type: 'spring', stiffness: 100 }}
      className="flex flex-col items-center gap-3"
    >
      <motion.div
        className="w-24 h-24 rounded-full overflow-hidden border-3 relative"
        style={{
          borderColor: side === 'left' ? 'hsl(var(--primary))' : 'hsl(var(--secondary))',
          boxShadow: side === 'left'
            ? '0 0 30px hsl(var(--primary) / 0.6), 0 0 60px hsl(var(--primary) / 0.3)'
            : '0 0 30px hsl(var(--secondary) / 0.6), 0 0 60px hsl(var(--secondary) / 0.3)',
          borderWidth: '3px',
        }}
        animate={{ 
          scale: [1, 1.08, 1],
          rotate: side === 'left' ? [0, -3, 3, 0] : [0, 3, -3, 0]
        }}
        transition={{ duration: 0.8, repeat: Infinity, ease: 'easeInOut' }}
      >
        {(() => {
          const safeAvatarUrl = sanitizeSafeUrl(player.avatarUrl);
          return safeAvatarUrl ? (
            <img src={safeAvatarUrl} alt={player.name} loading="lazy" decoding="async" className="w-full h-full object-cover" />
          ) : (
          <div 
            className="w-full h-full flex items-center justify-center text-3xl font-black font-orbitron"
            style={{
              background: side === 'left'
                ? 'linear-gradient(135deg, hsl(var(--primary) / 0.4), hsl(var(--primary) / 0.1))'
                : 'linear-gradient(135deg, hsl(var(--secondary) / 0.4), hsl(var(--secondary) / 0.1))',
              color: side === 'left' ? 'hsl(var(--primary))' : 'hsl(var(--secondary))',
            }}
          >
            {player.name.charAt(0).toUpperCase()}
          </div>
          );
        })()}
      </motion.div>
      <motion.p
        className="font-orbitron font-bold text-lg text-foreground text-center max-w-28 truncate"
        animate={{ opacity: [0.7, 1, 0.7] }}
        transition={{ duration: 1.5, repeat: Infinity }}
      >
        {player.name}
      </motion.p>
      <span 
        className="text-xs font-orbitron font-bold px-3 py-1 rounded-full"
        style={{
          background: side === 'left' ? 'hsl(var(--primary) / 0.2)' : 'hsl(var(--secondary) / 0.2)',
          color: side === 'left' ? 'hsl(var(--primary))' : 'hsl(var(--secondary))',
        }}
      >
        {side === 'left' ? 'X' : 'O'}
      </span>
    </motion.div>
  );

  return (
    <AnimatePresence>
      {phase !== 'exit' && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] flex items-center justify-center"
          style={{
            background: 'radial-gradient(ellipse at center, hsl(var(--background) / 0.98), hsl(var(--background)))',
          }}
        >
          {/* Animated background particles */}
          <div className="absolute inset-0 overflow-hidden">
            {Array.from({ length: 20 }).map((_, i) => (
              <motion.div
                key={i}
                className="absolute w-1 h-1 rounded-full bg-primary/30"
                style={{
                  left: `${Math.random() * 100}%`,
                  top: `${Math.random() * 100}%`,
                }}
                animate={{
                  y: [0, -100, 0],
                  opacity: [0, 1, 0],
                  scale: [0, 1.5, 0],
                }}
                transition={{
                  duration: 2 + Math.random() * 2,
                  repeat: Infinity,
                  delay: Math.random() * 2,
                }}
              />
            ))}
          </div>

          {/* Grid lines background */}
          <div className="absolute inset-0 grid-lines opacity-10" />

          {/* Main content */}
          <motion.div
            className="flex items-center gap-6 sm:gap-10 relative z-10"
            animate={{ 
              y: [0, -5, 5, -3, 3, 0],
            }}
            transition={{ duration: 0.6, repeat: Infinity, ease: 'easeInOut' }}
          >
            <PlayerCard player={playerX} side="left" />

            {/* VS Badge */}
            <motion.div
              initial={{ scale: 0, rotate: -180 }}
              animate={{ 
                scale: phase === 'vs' ? [1, 1.3, 1] : 1, 
                rotate: 0,
              }}
              transition={{ 
                scale: { duration: 0.6, repeat: Infinity, ease: 'easeInOut' },
                rotate: { duration: 0.5, type: 'spring' },
              }}
              className="relative"
            >
              <div 
                className="w-20 h-20 rounded-full flex items-center justify-center relative"
                style={{
                  background: 'linear-gradient(135deg, hsl(var(--primary) / 0.3), hsl(var(--accent) / 0.3), hsl(var(--secondary) / 0.3))',
                  boxShadow: '0 0 40px hsl(var(--primary) / 0.4), 0 0 80px hsl(var(--secondary) / 0.2)',
                }}
              >
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 3, repeat: Infinity, ease: 'linear' }}
                  className="absolute inset-0 rounded-full"
                  style={{
                    border: '2px solid transparent',
                    borderTopColor: 'hsl(var(--primary))',
                    borderBottomColor: 'hsl(var(--secondary))',
                  }}
                />
                <span className="font-orbitron font-black text-2xl text-foreground" style={{
                  textShadow: '0 0 20px hsl(var(--primary)), 0 0 40px hsl(var(--secondary))',
                }}>
                  VS
                </span>
              </div>
              
              {/* Lightning bolts */}
              <motion.div
                className="absolute -top-4 -left-4"
                animate={{ opacity: [0, 1, 0], scale: [0.5, 1.2, 0.5] }}
                transition={{ duration: 0.4, repeat: Infinity, delay: 0.2 }}
              >
                <Zap className="w-6 h-6 text-yellow-400" fill="currentColor" />
              </motion.div>
              <motion.div
                className="absolute -bottom-4 -right-4"
                animate={{ opacity: [0, 1, 0], scale: [0.5, 1.2, 0.5] }}
                transition={{ duration: 0.4, repeat: Infinity, delay: 0.4 }}
              >
                <Zap className="w-6 h-6 text-yellow-400" fill="currentColor" />
              </motion.div>
            </motion.div>

            <PlayerCard player={playerO} side="right" />
          </motion.div>

          {/* Bottom text */}
          <motion.p
            className="absolute bottom-20 font-orbitron text-sm text-muted-foreground"
            animate={{ opacity: [0.3, 1, 0.3] }}
            transition={{ duration: 1, repeat: Infinity }}
          >
            Get Ready to Battle!
          </motion.p>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default VSScreen;
