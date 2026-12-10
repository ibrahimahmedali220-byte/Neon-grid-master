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
      
      // Trigger confetti
      const duration = 3000;
      const end = Date.now() + duration;

      const frame = () => {
        confetti({
          particleCount: 3,
          angle: 60,
          spread: 55,
          origin: { x: 0 },
          colors: ['#00FFFF', '#FF1493', '#FFD700'],
        });
        confetti({
          particleCount: 3,
          angle: 120,
          spread: 55,
          origin: { x: 1 },
          colors: ['#00FFFF', '#FF1493', '#FFD700'],
        });

        if (Date.now() < end) {
          requestAnimationFrame(frame);
        }
      };
      frame();

      // Auto close after 4 seconds
      const timer = setTimeout(onClose, 4000);
      return () => clearTimeout(timer);
    }
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0, rotate: -180 }}
            animate={{ scale: 1, rotate: 0 }}
            exit={{ scale: 0, rotate: 180 }}
            transition={{ type: 'spring', damping: 15 }}
            className="relative"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Glow Effect */}
            <motion.div
              className="absolute inset-0 rounded-full bg-gradient-to-r from-primary via-secondary to-primary blur-3xl"
              animate={{ 
                scale: [1, 1.2, 1],
                opacity: [0.5, 0.8, 0.5]
              }}
              transition={{ duration: 2, repeat: Infinity }}
            />

            {/* Main Content */}
            <div className="relative glass-card p-10 rounded-3xl text-center border-2 border-primary overflow-hidden">
              {/* Sparkle Effects */}
              {[...Array(8)].map((_, i) => (
                <motion.div
                  key={i}
                  className="absolute text-2xl"
                  initial={{ 
                    x: 0, 
                    y: 0, 
                    opacity: 0,
                    scale: 0
                  }}
                  animate={{ 
                    x: Math.cos(i * 45 * Math.PI / 180) * 150,
                    y: Math.sin(i * 45 * Math.PI / 180) * 150,
                    opacity: [0, 1, 0],
                    scale: [0, 1, 0]
                  }}
                  transition={{ 
                    duration: 1.5,
                    repeat: Infinity,
                    delay: i * 0.1
                  }}
                  style={{ 
                    left: '50%', 
                    top: '50%',
                    marginLeft: '-12px',
                    marginTop: '-12px'
                  }}
                >
                  ✨
                </motion.div>
              ))}

              {/* Level Badge */}
              <motion.div
                className="w-32 h-32 mx-auto mb-6 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center relative"
                animate={{ 
                  boxShadow: [
                    '0 0 50px hsl(var(--primary))',
                    '0 0 100px hsl(var(--primary))',
                    '0 0 50px hsl(var(--primary))',
                  ]
                }}
                transition={{ duration: 1.5, repeat: Infinity }}
              >
                <motion.div
                  animate={{ 
                    scale: [1, 1.1, 1],
                    rotate: [0, 5, -5, 0]
                  }}
                  transition={{ duration: 0.5, repeat: Infinity }}
                >
                  <Star className="w-16 h-16 text-yellow-400 fill-yellow-400" />
                </motion.div>
                
                {/* Rotating Stars */}
                <motion.div
                  className="absolute inset-0"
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
                        transform: `rotate(${deg}deg) translateY(-80px) rotate(-${deg}deg)`,
                        marginTop: '-12px',
                        marginLeft: '-12px',
                      }}
                    />
                  ))}
                </motion.div>
              </motion.div>

              {/* Title */}
              <motion.h2
                className="font-orbitron text-4xl font-black mb-2"
                animate={{ 
                  textShadow: [
                    '0 0 20px #00FFFF',
                    '0 0 40px #00FFFF',
                    '0 0 20px #00FFFF',
                  ]
                }}
                transition={{ duration: 1, repeat: Infinity }}
                style={{ color: '#00FFFF' }}
              >
                LEVEL UP!
              </motion.h2>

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
