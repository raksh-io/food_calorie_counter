import React from 'react';
import { Utensils } from 'lucide-react';
import { motion } from 'framer-motion';

export default function Navbar({ setView, view }) {
  return (
    <nav className="fixed top-0 left-0 right-0 h-[70px] z-50 bg-white/70 backdrop-blur-lg border-b border-gray-200/50 flex items-center px-6 md:px-12">
      <div className="w-full max-w-7xl mx-auto flex items-center justify-between">
        <motion.div 
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5 }}
          className="flex items-center gap-3 cursor-pointer group"
          onClick={() => setView('landing')}
        >
          <div className="bg-emerald-500 text-white p-2.5 rounded-xl group-hover:bg-emerald-600 transition-colors shadow-sm">
            <Utensils size={20} />
          </div>
          <span className="font-bold text-xl text-gray-900 tracking-tight">NutriSnap</span>
        </motion.div>
        
        <motion.div 
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5 }}
          className="hidden md:flex items-center gap-8"
        >
          {view === 'landing' && (
            <div className="flex gap-8 text-sm font-semibold text-gray-500">
              <a href="#features" className="hover:text-emerald-500 transition-colors">Features</a>
              <a href="#testimonials" className="hover:text-emerald-500 transition-colors">Testimonials</a>
            </div>
          )}
          <button 
            onClick={() => setView('app')}
            className="px-6 py-2.5 text-sm font-semibold rounded-full bg-gray-900 text-white hover:bg-emerald-500 transition-all duration-300 shadow-md hover:shadow-lg hover:-translate-y-0.5"
          >
            {view === 'landing' ? 'Get Started' : 'Dashboard'}
          </button>
        </motion.div>
      </div>
    </nav>
  );
}
