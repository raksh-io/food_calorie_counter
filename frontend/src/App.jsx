import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import Features from './components/Features';
import Testimonials from './components/Testimonials';
import Footer from './components/Footer';
import CalorieAnalyzer from './components/CalorieAnalyzer';
import SplashScreen from './components/SplashScreen';

function App() {
  const [view, setView] = useState('landing'); // 'landing' | 'app'
  const [showSplash, setShowSplash] = useState(true);

  return (
    <div className="min-h-screen flex flex-col font-sans text-gray-900 bg-[#FAFAFA]">
      <AnimatePresence mode="wait">
        {showSplash ? (
          <SplashScreen key="splash" onComplete={() => setShowSplash(false)} />
        ) : (
          <motion.div 
            key="main-content"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            className="flex-grow flex flex-col relative z-0"
          >
            <Navbar setView={setView} view={view} />
            
            {/* Spacer for fixed navbar */}
            <div className="h-[70px]"></div>

            <AnimatePresence mode="wait">
              {view === 'landing' ? (
                <motion.main 
                  key="landing"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.4, ease: "easeOut" }}
                  className="flex-grow"
                >
                  <Hero setView={setView} />
                  <Features />
                  <Testimonials />
                  <Footer />
                </motion.main>
              ) : (
                <motion.main 
                  key="app"
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  transition={{ duration: 0.4, ease: "easeOut" }}
                  className="flex-grow flex items-center justify-center p-4 sm:p-8 min-h-[calc(100vh-70px)]"
                >
                  <CalorieAnalyzer />
                </motion.main>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default App;
