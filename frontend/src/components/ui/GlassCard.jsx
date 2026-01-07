import React from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

export default function GlassCard({ 
  children, 
  className, 
  hover = true,
  glow = false,
  ...props 
}) {
  return (
    <motion.div
      className={cn(
        'relative rounded-2xl bg-white/5 backdrop-blur-xl border border-white/10 overflow-hidden',
        hover && 'transition-all duration-300 hover:bg-white/8 hover:border-white/20',
        glow && 'shadow-lg shadow-violet-500/10',
        className
      )}
      whileHover={hover ? { y: -2 } : undefined}
      {...props}
    >
      {/* Gradient overlay */}
      <div className="absolute inset-0 bg-gradient-to-br from-white/5 via-transparent to-transparent pointer-events-none" />
      
      {/* Glow effect */}
      {glow && (
        <motion.div
          className="absolute -inset-px rounded-2xl bg-gradient-to-r from-violet-500/20 via-indigo-500/20 to-violet-500/20 opacity-0 group-hover:opacity-100 transition-opacity"
          style={{ filter: 'blur(20px)', zIndex: -1 }}
        />
      )}
      
      <div className="relative z-10">
        {children}
      </div>
    </motion.div>
  );
}