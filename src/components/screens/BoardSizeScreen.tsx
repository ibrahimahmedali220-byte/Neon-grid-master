import React from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';

export type BoardSize = 3 | 4 | 5;

interface BoardSizeScreenProps {
  onSelectSize: (size: BoardSize) => void;
  onBack: () => void;
}

const BoardSizeScreen: React.FC<BoardSizeScreenProps> = ({ onSelectSize, onBack }) => {
  const sizes = [
    { id: 3 as BoardSize, icon: '⬛', title: '3 × 3', desc: 'Classic Tic Tac Toe', grid: 3 },
    { id: 4 as BoardSize, icon: '🟧', title: '4 × 4', desc: 'Extended challenge (4 in a row)', grid: 4 },
    { id: 5 as BoardSize, icon: '🟥', title: '5 × 5', desc: 'Ultimate board (4 in a row)', grid: 5 },
  ];

  const renderMiniGrid = (size: number) => (
    <div
      className="grid gap-0.5"
      style={{ gridTemplateColumns: `repeat(${size}, 1fr)`, width: size * 10 + (size - 1) * 2 }}
    >
      {Array.from({ length: size * size }).map((_, i) => (
        <motion.div
          key={i}
          className="w-2.5 h-2.5 rounded-sm bg-primary/40 border border-primary/30"
          animate={{ opacity: [0.3, 0.8, 0.3] }}
          transition={{ duration: 1.5, delay: i * 0.05, repeat: Infinity }}
        />
      ))}
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col grid-lines">
      {/* Header */}
      <div className="p-4">
        <button
          onClick={onBack}
          className="glass-card p-3 rounded-xl hover:scale-110 transition-transform duration-200 neon-border-cyan"
        >
          <ArrowLeft className="w-6 h-6 text-primary" />
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 flex flex-col items-center justify-center px-4 py-8">
        <h2 className="font-orbitron text-3xl sm:text-4xl font-bold mb-2 neon-text-cyan slide-up">
          Board Size
        </h2>
        <p className="text-muted-foreground mb-12 slide-up">Choose your battlefield</p>

        <div className="flex flex-col gap-6 w-full max-w-md">
          {sizes.map((size, index) => (
            <motion.button
              key={size.id}
              onClick={() => onSelectSize(size.id)}
              className="glass-card p-6 rounded-2xl flex items-center gap-6 hover:scale-105 transition-all duration-300 neon-border-cyan hover:shadow-neon"
              initial={{ x: -50, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ delay: index * 0.1 }}
              whileHover={{ scale: 1.02 }}
            >
              <div className="flex items-center justify-center w-14 h-14">
                {renderMiniGrid(size.grid)}
              </div>
              <div className="text-left flex-1">
                <h3 className="font-orbitron text-xl font-bold text-foreground">{size.title}</h3>
                <p className="text-muted-foreground text-sm">{size.desc}</p>
              </div>
            </motion.button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default BoardSizeScreen;
