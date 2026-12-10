import React from 'react';
import NeonButton from '../game/NeonButton';
import { ArrowLeft } from 'lucide-react';
import type { Difficulty } from '@/lib/gameAI';

interface DifficultyScreenProps {
  onSelectDifficulty: (difficulty: Difficulty) => void;
  onBack: () => void;
}

const DifficultyScreen: React.FC<DifficultyScreenProps> = ({ onSelectDifficulty, onBack }) => {
  const difficulties = [
    { id: 'easy' as Difficulty, icon: '😊', title: 'Easy', desc: 'Perfect for beginners', color: 'text-green-400' },
    { id: 'medium' as Difficulty, icon: '🤔', title: 'Medium', desc: 'A balanced challenge', color: 'text-yellow-400' },
    { id: 'hard' as Difficulty, icon: '😈', title: 'Hard', desc: 'Unbeatable AI', color: 'text-red-400' },
  ];
  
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
          Select Difficulty
        </h2>
        <p className="text-muted-foreground mb-12 slide-up">How tough do you want it?</p>
        
        <div className="flex flex-col gap-6 w-full max-w-md">
          {difficulties.map((diff, index) => (
            <button
              key={diff.id}
              onClick={() => onSelectDifficulty(diff.id)}
              className="glass-card p-6 rounded-2xl flex items-center gap-6 hover:scale-105 transition-all duration-300 neon-border-cyan hover:shadow-neon scale-in"
              style={{ animationDelay: `${index * 0.1}s` }}
            >
              <span className="text-5xl">{diff.icon}</span>
              <div className="text-left">
                <h3 className={`font-orbitron text-xl font-bold ${diff.color}`}>{diff.title}</h3>
                <p className="text-muted-foreground">{diff.desc}</p>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default DifficultyScreen;
