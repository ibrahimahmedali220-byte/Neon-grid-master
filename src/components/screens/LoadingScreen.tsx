import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';

interface LoadingScreenProps {
  onComplete: () => void;
}

const tips = [
  "💡 Unlock new sound packs and avatars in the store!",
  "🎮 Play online matches to earn more coins!",
  "🏆 Complete achievements to unlock rewards!",
  "🔥 Build win streaks for bonus coins!",
  "👀 Watch live matches in Spectator Mode!",
  "🎯 Beat hard AI for bigger rewards!",
];

const LoadingScreen: React.FC<LoadingScreenProps> = ({ onComplete }) => {
  const [progress, setProgress] = useState(0);
  const [tip] = useState(() => tips[Math.floor(Math.random() * tips.length)]);
  
  useEffect(() => {
    // Snappy splash duration for fast mobile LCP while preserving intro animation
    const duration = 850;
    const startTime = Date.now();
    let completeTimeout: ReturnType<typeof setTimeout> | null = null;
    
    const timer = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const newProgress = Math.min((elapsed / duration) * 100, 100);
      
      setProgress(newProgress);
      
      if (elapsed >= duration) {
        clearInterval(timer);
        completeTimeout = setTimeout(onComplete, 100);
      }
    }, 30);
    
    return () => {
      clearInterval(timer);
      if (completeTimeout) clearTimeout(completeTimeout);
    };
  }, [onComplete]);
  
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background relative overflow-hidden">
      {/* Animated Background Grid */}
      <div className="absolute inset-0 grid-lines opacity-50" />
      
      {/* Floating Particles */}
      {[...Array(20)].map((_, i) => (
        <motion.div
          key={i}
          className="absolute w-2 h-2 rounded-full bg-primary/30"
          initial={{ 
            x: Math.random() * (typeof window !== 'undefined' ? window.innerWidth : 400), 
            y: Math.random() * (typeof window !== 'undefined' ? window.innerHeight : 800),
            opacity: 0 
          }}
          animate={{ 
            y: [null, -100],
            opacity: [0, 1, 0]
          }}
          transition={{ 
            duration: 3,
            repeat: Infinity,
            delay: i * 0.2,
            ease: "easeInOut"
          }}
        />
      ))}
      
      {/* Main Content */}
      <motion.div 
        className="z-10 flex flex-col items-center"
        initial={{ opacity: 1, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.25 }}
      >
        {/* Logo Animation */}
        <div className="relative mb-8">
          <motion.div
            className="text-7xl sm:text-8xl font-orbitron font-black"
            initial={{ opacity: 1, y: 0 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <motion.span 
              className="inline-block neon-text-cyan"
              animate={{ 
                textShadow: [
                  '0 0 20px #00FFFF, 0 0 40px #00FFFF',
                  '0 0 40px #00FFFF, 0 0 80px #00FFFF',
                  '0 0 20px #00FFFF, 0 0 40px #00FFFF'
                ]
              }}
              transition={{ duration: 2, repeat: Infinity }}
            >
              X
            </motion.span>
            <motion.span 
              className="inline-block mx-4 text-muted-foreground"
              animate={{ opacity: [0.5, 1, 0.5] }}
              transition={{ duration: 1.5, repeat: Infinity }}
            >
              vs
            </motion.span>
            <motion.span 
              className="inline-block neon-text-pink"
              animate={{ 
                textShadow: [
                  '0 0 20px #FF1493, 0 0 40px #FF1493',
                  '0 0 40px #FF1493, 0 0 80px #FF1493',
                  '0 0 20px #FF1493, 0 0 40px #FF1493'
                ]
              }}
              transition={{ duration: 2, repeat: Infinity, delay: 0.5 }}
            >
              O
            </motion.span>
          </motion.div>
          
          {/* Rotating Ring */}
          <motion.div
            className="absolute -inset-8 border-2 border-primary/20 rounded-full"
            animate={{ rotate: 360 }}
            transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
          />
          <motion.div
            className="absolute -inset-12 border border-secondary/10 rounded-full"
            animate={{ rotate: -360 }}
            transition={{ duration: 12, repeat: Infinity, ease: "linear" }}
          />
        </div>
        
        {/* Game Title */}
        <motion.div
          className="text-center mb-12"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
        >
          <h1 className="font-orbitron text-3xl sm:text-4xl font-black mb-2">
            <span className="neon-text-cyan">TIC</span>
            <span className="text-foreground"> TAC </span>
            <span className="neon-text-pink">TOE</span>
          </h1>
          <p className="text-muted-foreground font-rajdhani text-lg tracking-[0.3em] uppercase">
            Premium Edition
          </p>
        </motion.div>
        
        {/* Loading Bar */}
        <motion.div 
          className="w-64 sm:w-80"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
        >
          <div className="h-2 bg-muted rounded-full overflow-hidden mb-3">
            <motion.div
              className="h-full rounded-full"
              style={{
                background: 'linear-gradient(90deg, #00FFFF, #FF1493)',
                boxShadow: '0 0 20px #00FFFF, 0 0 40px #FF1493',
                width: `${progress}%`
              }}
              transition={{ duration: 0.1 }}
            />
          </div>
          
          <div className="flex justify-between text-sm">
            <motion.span 
              className="text-primary font-orbitron"
              animate={{ opacity: [1, 0.5, 1] }}
              transition={{ duration: 0.5, repeat: Infinity }}
            >
              Loading...
            </motion.span>
            <span className="text-muted-foreground font-orbitron">
              {Math.round(progress)}%
            </span>
          </div>
        </motion.div>
        
        {/* Loading Tips */}
        <motion.p
          className="mt-8 text-muted-foreground text-center text-sm max-w-xs"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1 }}
        >
          {tip}
        </motion.p>
      </motion.div>
      
      {/* Bottom Branding */}
      <motion.div 
        className="absolute bottom-8 text-center"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.2 }}
      >
        <p className="text-muted-foreground text-sm">
          made by ╰‿╯ ϟ 𝙽𝚞𝚛 𝚂𝚘𝚕𝚎𝚖𝚊𝚗 ✯꧂
        </p>
      </motion.div>
    </div>
  );
};

export default LoadingScreen;
