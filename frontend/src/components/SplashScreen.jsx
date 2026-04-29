import React, { useEffect } from 'react';
import { motion } from 'framer-motion';
import { Utensils } from 'lucide-react';

export default function SplashScreen({ onComplete }) {
  useEffect(() => {
    const timer = setTimeout(() => {
      onComplete();
    }, 2200); // 2.2 seconds splash duration
    return () => clearTimeout(timer);
  }, [onComplete]);

  return (
    <motion.div 
      className="fixed inset-0 z-[9999] bg-[#FAFAFA] flex flex-col items-center justify-center"
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.05 }}
      transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.8, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
        className="flex flex-col items-center gap-6"
      >
        <motion.div 
          className="bg-emerald-500 text-white p-5 rounded-3xl shadow-xl shadow-emerald-500/20 relative overflow-hidden"
          animate={{ y: [0, -10, 0] }}
          transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
        >
          {/* Shimmer effect */}
          <motion.div 
            className="absolute inset-0 w-full h-full bg-gradient-to-r from-transparent via-white/40 to-transparent -skew-x-12"
            initial={{ x: "-150%" }}
            animate={{ x: "150%" }}
            transition={{ duration: 1.5, delay: 0.4, ease: "easeInOut" }}
          />
          <Utensils size={48} strokeWidth={1.5} />
        </motion.div>
        
        <div className="overflow-hidden">
          <motion.h1 
            className="text-4xl font-extrabold text-gray-900 tracking-tight"
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            transition={{ duration: 0.6, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
          >
            NutriSnap
          </motion.h1>
        </div>
        
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.8 }}
          className="flex gap-2 items-center mt-4"
        >
          <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></div>
          <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse delay-75"></div>
          <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse delay-150"></div>
        </motion.div>
      </motion.div>
    </motion.div>
  );
}
