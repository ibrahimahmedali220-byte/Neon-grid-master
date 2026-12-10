import React from 'react';
import { cn } from '@/lib/utils';

interface NeonButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'accent' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  glow?: boolean;
  children: React.ReactNode;
}

const NeonButton: React.FC<NeonButtonProps> = ({
  variant = 'primary',
  size = 'md',
  glow = true,
  className,
  children,
  ...props
}) => {
  const baseStyles = "relative font-orbitron font-semibold uppercase tracking-wider rounded-xl transition-all duration-300 overflow-hidden btn-neon";
  
  const variants = {
    primary: "bg-gradient-to-r from-primary/20 to-primary/10 text-primary border-2 border-primary hover:bg-primary/30 hover:shadow-neon",
    secondary: "bg-gradient-to-r from-secondary/20 to-secondary/10 text-secondary border-2 border-secondary hover:bg-secondary/30 hover:shadow-neon-pink",
    accent: "bg-gradient-to-r from-accent/20 to-accent/10 text-accent border-2 border-accent hover:bg-accent/30",
    ghost: "bg-transparent text-foreground border border-border hover:border-primary hover:text-primary",
  };
  
  const sizes = {
    sm: "px-4 py-2 text-sm",
    md: "px-6 py-3 text-base",
    lg: "px-8 py-4 text-lg",
  };
  
  const glowStyles = glow ? "glow-animation" : "";
  
  return (
    <button
      className={cn(
        baseStyles,
        variants[variant],
        sizes[size],
        glowStyles,
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
};

export default NeonButton;
