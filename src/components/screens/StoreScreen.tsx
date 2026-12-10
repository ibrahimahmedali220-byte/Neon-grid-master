import React from 'react';
import { ArrowLeft, Check, Lock, Volume2, Smile, ChevronRight } from 'lucide-react';
import { motion } from 'framer-motion';
import CoinDisplay from '../game/CoinDisplay';
import type { GameState, StoreItem } from '@/lib/gameStore';
import { cn } from '@/lib/utils';

interface StoreScreenProps {
  gameState: GameState;
  onBack: () => void;
  onPurchase: (itemId: string) => boolean;
  onSelect: (itemId: string) => void;
}

const VISIBLE_COUNT = 4; // Show this many items inline, rest behind "More"

const StoreScreen: React.FC<StoreScreenProps> = ({
  gameState,
  onBack,
  onPurchase,
  onSelect,
}) => {
  const [expandedSection, setExpandedSection] = React.useState<string | null>(null);

  const xColors = gameState.storeItems.filter(item => item.type === 'x-color');
  const oColors = gameState.storeItems.filter(item => item.type === 'o-color');
  const themes = gameState.storeItems.filter(item => item.type === 'board-theme');
  const soundPacks = gameState.storeItems.filter(item => item.type === 'sound-pack');
  const avatars = gameState.storeItems.filter(item => item.type === 'avatar');

  const isSelected = (item: StoreItem) => {
    if (item.type === 'x-color') return item.color === gameState.selectedXColor;
    if (item.type === 'o-color') return item.color === gameState.selectedOColor;
    if (item.type === 'board-theme') return item.theme === gameState.selectedTheme;
    if (item.type === 'sound-pack') return item.soundPack === gameState.selectedSoundPack;
    if (item.type === 'avatar') return item.avatar === gameState.selectedAvatar;
    return false;
  };

  const toggleSection = (section: string) => {
    setExpandedSection(prev => prev === section ? null : section);
  };

  // Compact inline item renderer
  const renderCompactItem = (item: StoreItem, type: 'color' | 'sound' | 'avatar' | 'theme') => {
    const selected = isSelected(item);
    const canAfford = gameState.coins >= item.price;

    const getIcon = () => {
      if (type === 'avatar') return item.avatar;
      if (type === 'sound') {
        const soundIcons: Record<string, string> = {
          retro: '🕹️', scifi: '🚀', nature: '🌿', electronic: '⚡',
          '8bit': '👾', dubstep: '🎧', orchestral: '🎻', glitch: '💥',
          laser: '🔫', cyberpunk: '🌃', lofi: '☕', horror: '🎃',
          japanese: '🎎', space: '🛸', metal: '🤘', pop: '🎤',
          tribal: '🥁', jazz: '🎷', hiphop: '🎹',
        };
        return soundIcons[item.soundPack || ''] || '🔊';
      }
      if (type === 'theme') return '🎨';
      return item.type === 'x-color' ? 'X' : 'O';
    };

    return (
      <motion.div
        key={item.id}
        className={cn(
          "flex-shrink-0 w-16 h-20 glass-card rounded-xl flex flex-col items-center justify-center gap-1 cursor-pointer transition-all",
          selected && "neon-border-cyan",
          !item.owned && !canAfford && "opacity-50"
        )}
        whileTap={{ scale: 0.95 }}
        onClick={() => {
          if (item.owned) onSelect(item.id);
          else if (canAfford) onPurchase(item.id);
        }}
      >
        <div
          className="text-2xl font-orbitron font-black"
          style={{
            color: (type === 'color') ? item.color : undefined,
            textShadow: (type === 'color' && item.color) ? `0 0 12px ${item.color}` : undefined,
          }}
        >
          {getIcon()}
        </div>
        <div className="text-[9px] text-muted-foreground font-semibold truncate max-w-14 text-center">
          {item.name.split(' ')[0]}
        </div>
        {selected && (
          <div className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-primary flex items-center justify-center">
            <Check className="w-2.5 h-2.5 text-primary-foreground" />
          </div>
        )}
        {!item.owned && (
          <div className="text-[8px] text-accent font-bold">🪙{item.price}</div>
        )}
      </motion.div>
    );
  };

  // Full grid item for expanded view
  const renderFullItem = (item: StoreItem, type: 'color' | 'sound' | 'avatar' | 'theme') => {
    const selected = isSelected(item);
    const canAfford = gameState.coins >= item.price;

    const getIcon = () => {
      if (type === 'avatar') return item.avatar;
      if (type === 'sound') {
        const soundIcons: Record<string, string> = {
          retro: '🕹️', scifi: '🚀', nature: '🌿', electronic: '⚡',
          '8bit': '👾', dubstep: '🎧', orchestral: '🎻', glitch: '💥',
          laser: '🔫', cyberpunk: '🌃', lofi: '☕', horror: '🎃',
          japanese: '🎎', space: '🛸', metal: '🤘', pop: '🎤',
          tribal: '🥁', jazz: '🎷', hiphop: '🎹',
        };
        return soundIcons[item.soundPack || ''] || '🔊';
      }
      if (type === 'theme') return '⬡';
      return item.type === 'x-color' ? 'X' : 'O';
    };

    return (
      <div
        key={item.id}
        className={cn(
          "glass-card p-3 rounded-xl transition-all duration-300 relative",
          selected && (type === 'sound' ? "neon-border-pink" : "neon-border-cyan"),
          !item.owned && !canAfford && "opacity-60"
        )}
      >
        <div
          className="w-full aspect-square rounded-lg mb-2 flex items-center justify-center text-3xl font-orbitron font-black"
          style={{
            backgroundColor: type === 'theme' ? 'hsl(240 20% 8%)' : 'transparent',
            color: (type === 'color' || type === 'theme') ? item.color : undefined,
            textShadow: (type === 'color' && item.color) ? `0 0 20px ${item.color}, 0 0 40px ${item.color}` : undefined,
            border: type === 'theme'
              ? `2px solid ${item.theme === 'purple' ? '#9933FF' : item.theme === 'green' ? '#00FF88' : item.theme === 'fire' ? '#FF6600' : '#00FFFF'}`
              : undefined,
          }}
        >
          {type === 'avatar' ? (
            <span className="text-4xl">{item.avatar}</span>
          ) : (
            getIcon()
          )}
        </div>

        <p className="font-semibold text-xs text-center mb-2 truncate">{item.name}</p>

        {item.owned ? (
          selected ? (
            <div className="flex items-center justify-center gap-1 text-primary text-xs">
              {type === 'sound' ? <Volume2 className="w-3 h-3" /> : type === 'avatar' ? <Smile className="w-3 h-3" /> : <Check className="w-3 h-3" />}
              {type === 'sound' ? 'Active' : type === 'avatar' ? 'Equipped' : 'Selected'}
            </div>
          ) : (
            <button onClick={() => onSelect(item.id)}
              className="w-full py-1.5 rounded-lg bg-primary/20 text-primary text-xs font-semibold hover:bg-primary/30 transition-colors">
              {type === 'sound' ? 'Activate' : type === 'avatar' ? 'Equip' : 'Select'}
            </button>
          )
        ) : (
          <button onClick={() => onPurchase(item.id)} disabled={!canAfford}
            className={cn(
              "w-full py-1.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1 transition-colors",
              canAfford ? "bg-accent/20 text-accent hover:bg-accent/30" : "bg-muted text-muted-foreground cursor-not-allowed"
            )}>
            {canAfford ? <>🪙 {item.price}</> : <><Lock className="w-3 h-3" /> {item.price}</>}
          </button>
        )}
      </div>
    );
  };

  const sections = [
    { key: 'avatars', label: 'Avatars', icon: '😎', items: avatars, type: 'avatar' as const },
    { key: 'sounds', label: 'Sound Packs', icon: '🔊', items: soundPacks, type: 'sound' as const },
    { key: 'xcolors', label: 'X Colors', icon: '❌', items: xColors, type: 'color' as const },
    { key: 'ocolors', label: 'O Colors', icon: '⭕', items: oColors, type: 'color' as const },
    { key: 'themes', label: 'Board Themes', icon: '🎨', items: themes, type: 'theme' as const },
  ];

  return (
    <div className="min-h-screen flex flex-col grid-lines">
      {/* Header */}
      <div className="flex items-center justify-between p-4">
        <button onClick={onBack} className="glass-card p-3 rounded-xl hover:scale-110 transition-transform duration-200 neon-border-cyan">
          <ArrowLeft className="w-6 h-6 text-primary" />
        </button>
        <h1 className="font-orbitron text-xl font-bold neon-text-cyan">Store</h1>
        <CoinDisplay coins={gameState.coins} size="sm" />
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto px-4 py-4 space-y-5">
        {sections.map((section, sIdx) => {
          const isExpanded = expandedSection === section.key;
          const visibleItems = isExpanded ? section.items : section.items.slice(0, VISIBLE_COUNT);
          const hasMore = section.items.length > VISIBLE_COUNT;

          return (
            <motion.div
              key={section.key}
              className="scale-in"
              style={{ animationDelay: `${sIdx * 0.05}s` }}
            >
              {/* Section Header */}
              <div className="flex items-center justify-between mb-3">
                <h2 className="font-orbitron text-sm font-bold flex items-center gap-2">
                  <span className="text-xl">{section.icon}</span> {section.label}
                </h2>
                {hasMore && (
                  <button
                    onClick={() => toggleSection(section.key)}
                    className="flex items-center gap-1 text-xs font-orbitron text-primary hover:text-primary/80 transition-colors"
                  >
                    {isExpanded ? 'Less' : `More ${section.label}`}
                    <ChevronRight className={cn("w-3.5 h-3.5 transition-transform", isExpanded && "rotate-90")} />
                  </button>
                )}
              </div>

              {/* Inline horizontal scroll (collapsed) */}
              {!isExpanded && (
                <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide">
                  {visibleItems.map(item => renderCompactItem(item, section.type))}
                  {hasMore && (
                    <motion.button
                      onClick={() => toggleSection(section.key)}
                      className="flex-shrink-0 w-16 h-20 glass-card rounded-xl flex flex-col items-center justify-center gap-1 hover:bg-primary/10 transition-colors"
                      whileTap={{ scale: 0.95 }}
                    >
                      <ChevronRight className="w-5 h-5 text-primary" />
                      <span className="text-[9px] text-primary font-orbitron">More</span>
                    </motion.button>
                  )}
                </div>
              )}

              {/* Expanded grid */}
              {isExpanded && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className={cn(
                    "grid gap-3",
                    section.type === 'avatar' ? "grid-cols-4 sm:grid-cols-6" :
                    section.type === 'theme' ? "grid-cols-2 sm:grid-cols-4" :
                    "grid-cols-3 sm:grid-cols-5"
                  )}
                >
                  {section.items.map(item => renderFullItem(item, section.type))}
                </motion.div>
              )}
            </motion.div>
          );
        })}
      </div>
    </div>
  );
};

export default StoreScreen;
