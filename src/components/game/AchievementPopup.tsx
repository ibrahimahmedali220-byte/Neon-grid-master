import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Achievement, getRarityColor, getRarityBg } from '@/lib/achievements';

interface AchievementPopupProps {
  achievement: Achievement | null;
  onClose: () => void;
}

const AchievementPopup: React.FC<AchievementPopupProps> = ({ achievement, onClose }) => {
  if (!achievement) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0, rotate: -10 }}
          animate={{ scale: 1, rotate: 0 }}
          exit={{ scale: 0, rotate: 10 }}
          transition={{ type: 'spring', damping: 15 }}
          className={`relative p-8 rounded-3xl border-2 ${getRarityBg(achievement.rarity)} backdrop-blur-xl max-w-sm mx-4`}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Sparkles Animation */}
          <div className="absolute inset-0 overflow-hidden rounded-3xl">
            {[...Array(20)].map((_, i) => (
              <motion.div
                key={i}
                className="absolute w-1 h-1 bg-yellow-400 rounded-full"
                initial={{
                  x: '50%',
                  y: '50%',
                  opacity: 0
                }}
                animate={{
                  x: `${Math.random() * 100}%`,
                  y: `${Math.random() * 100}%`,
                  opacity: [0, 1, 0]
                }}
                transition={{
                  duration: 2,
                  repeat: Infinity,
                  delay: i * 0.1
                }}
              />
            ))}
          </div>

          {/* Content */}
          <div className="relative z-10 text-center">
            <motion.p
              className="text-sm font-bold uppercase tracking-widest text-primary mb-2"
              initial={{ y: -20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.2 }}
            >
              Achievement Unlocked!
            </motion.p>

            <motion.div
              className="text-7xl mb-4"
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.3, type: 'spring' }}
            >
              {achievement.icon}
            </motion.div>

            <motion.h2
              className={`text-2xl font-bold font-orbitron mb-2 ${getRarityColor(achievement.rarity)}`}
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.4 }}
            >
              {achievement.name}
            </motion.h2>

            <motion.p
              className="text-muted-foreground mb-4"
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.5 }}
            >
              {achievement.description}
            </motion.p>

            <motion.div
              className="flex items-center justify-center gap-2 mb-6"
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.6 }}
            >
              <span className="text-accent font-orbitron font-bold text-xl">
                +{achievement.reward}
              </span>
              <span className="text-2xl">🪙</span>
            </motion.div>

            <motion.div
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.7 }}
            >
              <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${getRarityBg(achievement.rarity)} ${getRarityColor(achievement.rarity)}`}>
                {achievement.rarity}
              </span>
            </motion.div>

            <motion.button
              onClick={onClose}
              className="mt-6 px-8 py-3 bg-primary/20 hover:bg-primary/30 rounded-xl font-bold text-primary transition-colors"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.8 }}
            >
              Awesome!
            </motion.button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default AchievementPopup;
