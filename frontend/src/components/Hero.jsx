import React from 'react';
import { ArrowRight } from 'lucide-react';
import { motion } from 'framer-motion';

export default function Hero({ setView }) {
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.15,
        delayChildren: 0.2
      }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: "easeOut" } }
  };

  return (
    <section className="relative pt-32 pb-24 md:pt-48 md:pb-32 overflow-hidden px-6">
      {/* Background decoration */}
      <div className="absolute top-[-20%] left-1/2 -translate-x-1/2 w-[600px] h-[600px] md:w-[800px] md:h-[800px] bg-emerald-400/20 rounded-full blur-3xl -z-10 pointer-events-none"></div>

      <motion.div 
        className="max-w-4xl mx-auto text-center"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >

        <motion.h1 variants={itemVariants} className="text-5xl md:text-7xl font-extrabold tracking-tight mb-6 leading-[1.1]">
          Know what you eat in <br className="hidden md:block" />
          <span className="bg-clip-text text-transparent bg-gradient-to-r from-emerald-500 to-teal-400">seconds, not minutes.</span>
        </motion.h1>
        
        <motion.p variants={itemVariants} className="text-lg md:text-xl text-gray-500 max-w-2xl mx-auto mb-10 leading-relaxed">
          Simply snap a photo of your meal. Our advanced AI instantly estimates calories, protein, carbs, and fat with remarkable accuracy.
        </motion.p>

        <motion.div variants={itemVariants} className="flex flex-col sm:flex-row gap-4 justify-center items-center">
          <button 
            className="flex items-center justify-center gap-2 px-8 py-4 w-full sm:w-auto bg-emerald-500 hover:bg-emerald-600 text-white rounded-full font-semibold text-lg transition-all duration-300 shadow-[0_4px_14px_0_rgba(16,185,129,0.39)] hover:shadow-[0_6px_20px_rgba(16,185,129,0.4)] hover:-translate-y-0.5" 
            onClick={() => setView('app')}
          >
            Start Analyzing <ArrowRight size={20} />
          </button>
        </motion.div>
      </motion.div>
    </section>
  );
}
