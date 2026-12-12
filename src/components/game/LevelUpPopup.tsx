import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Star, Coins, Sparkles } from 'lucide-react';
import { soundSystem } from '@/lib/soundSystem';
import confetti from 'canvas-confetti';

interface LevelUpPopupProps {
  level: number;
  coinsEarned: number;
  xpGained: number;
  isOpen: boolean;
  onClose: () => void;
}

const LevelUpPopup: React.FC<LevelUpPopupProps> = ({ 
  level, 
  coinsEarned, 
  xpGained,
  isOpen, 
  onClose 
}) => {
  useEffect(() => {
    if (isOpen) {
      // Play level up sound
      soundSystem.playAchievement();
      
      // Two crisp bursts instead of a 3s rAF loop (eliminates mobile frame drops)
      const fireBurst = () => {
        try {
          confetti({
            particleCount: 28,
            angle: 60,
            spread: 55,
            origin: { x: 0, y: 0.65 },
            colors: ['#00FFFF', '#FF1493', '#FFD700'],
            disableForReducedMotion: true,
          });
          confetti({
            particleCount: 28,
            angle: 120,
            spread: 55,
            origin: { x: 1, y: 0.65 },
            colors: ['#00FFFF', '#FF1493', '#FFD700'],
            disableForReducedMotion: true,
          });
        } catch {
          // Ignore canvas errors on constrained devices
        }
      };

      fireBurst();
      const burstTimer = setTimeout(fireBurst, 320);

      // Auto close after 4 seconds
      const timer = setTimeout(onClose, 4000);
      return () => {
        clearTimeout(burstTimer);
        clearTimeout(timer);
      };
    }
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 sm:bg-black/80 sm:backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.88 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.92 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="relative will-change-transform"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Glow Effect */}
            <div className="absolute inset-0 rounded-full bg-gradient-to-r from-primary via-secondary to-primary blur-2xl opacity-50 pointer-events-none" />

            {/* Main Content */}
            <div className="relative glass-card !backdrop-blur-none sm:!backdrop-blur-[20px] !bg-[#0d0d1a]/95 sm:!bg-[var(--glass-bg)] p-8 sm:p-10 rounded-3xl text-center border-2 border-primary overflow-hidden">
              {/* Level Badge */}
              <div
                className="w-28 h-28 sm:w-32 sm:h-32 mx-auto mb-6 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center relative"
                style={{ boxShadow: '0 0 40px hsl(var(--primary) / 0.65)' }}
              >
                <motion.div
                  animate={{ scale: [1, 1.08, 1] }}
                  transition={{ duration: 1.2, repeat: Infinity, ease: 'easeInOut' }}
                  className="will-change-transform"
                >
                  <Star className="w-14 h-14 sm:w-16 sm:h-16 text-yellow-400 fill-yellow-400" />
                </motion.div>
                
                {/* Rotating Stars */}
                <motion.div
                  className="absolute inset-0 will-change-transform"
                  animate={{ rotate: 360 }}
                  transition={{ duration: 10, repeat: Infinity, ease: 'linear' }}
                >
                  {[0, 120, 240].map((deg) => (
                    <Star
                      key={deg}
                      className="absolute w-6 h-6 text-yellow-300 fill-yellow-300"
                      style={{
                        top: '50%',
                        left: '50%',
                        transform: `rotate(${deg}deg) translateY(-72px) rotate(-${deg}deg)`,
                        marginTop: '-12px',
                        marginLeft: '-12px',
                      }}
                    />
                  ))}
                </motion.div>
              </div>

              {/* Title */}
              <h2
                className="font-orbitron text-4xl font-black mb-2 neon-pulse"
                style={{ color: '#00FFFF', textShadow: '0 0 24px #00FFFF' }}
              >
                LEVEL UP!
              </h2>

              {/* Level Number */}
              <motion.p
                className="font-orbitron text-7xl font-black text-primary mb-6"
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.3, type: 'spring' }}
              >
                {level}
              </motion.p>

              {/* Rewards */}
              <motion.div
                className="flex justify-center gap-6"
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.5 }}
              >
                <div className="flex items-center gap-2 glass-card px-4 py-2 rounded-full">
                  <Coins className="w-5 h-5 text-yellow-400" />
                  <span className="font-orbitron font-bold text-yellow-400">
                    +{coinsEarned}
                  </span>
                </div>
                <div className="flex items-center gap-2 glass-card px-4 py-2 rounded-full">
                  <Sparkles className="w-5 h-5 text-primary" />
                  <span className="font-orbitron font-bold text-primary">
                    +{xpGained} XP
                  </span>
                </div>
              </motion.div>

              {/* Tap to continue */}
              <motion.p
                className="mt-6 text-muted-foreground text-sm"
                animate={{ opacity: [0.5, 1, 0.5] }}
                transition={{ duration: 1.5, repeat: Infinity }}
              >
                Tap anywhere to continue
              </motion.p>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default LevelUpPopup;
