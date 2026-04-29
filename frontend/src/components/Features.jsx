import React from 'react';
import { Zap, Camera, ShieldCheck, Target } from 'lucide-react';
import { motion } from 'framer-motion';

export default function Features() {
  const features = [
    {
      icon: <Camera size={24} className="text-emerald-500" />,
      title: 'Snap & Analyze',
      desc: 'Just take a photo of your meal. No more searching through databases or weighing food manually.',
      bgColor: 'bg-emerald-50'
    },
    {
      icon: <Zap size={24} className="text-amber-500" />,
      title: 'Instant Results',
      desc: 'Powered by a fine-tuned ResNet18 neural network that delivers predictions in under 500 milliseconds.',
      bgColor: 'bg-amber-50'
    },
    {
      icon: <Target size={24} className="text-blue-500" />,
      title: 'Macro Breakdown',
      desc: 'Get precise estimates for calories, protein, carbohydrates, and fat based on customizable sizes.',
      bgColor: 'bg-blue-50'
    },
    {
      icon: <ShieldCheck size={24} className="text-indigo-500" />,
      title: 'Privacy First',
      desc: "Your photos are processed securely. We don't store personal images without explicit consent.",
      bgColor: 'bg-indigo-50'
    }
  ];

  return (
    <section id="features" className="py-24 bg-white">
      <div className="max-w-7xl mx-auto px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-16">
          <motion.h2 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 0.5 }}
            className="text-3xl md:text-4xl font-bold tracking-tight mb-4 text-gray-900"
          >
            Everything you need to track
          </motion.h2>
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="text-lg text-gray-500"
          >
            Built for speed and accuracy. NutriSnap removes the friction from calorie counting.
          </motion.p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {features.map((f, i) => (
            <motion.div 
              key={i}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-50px" }}
              transition={{ duration: 0.5, delay: i * 0.1 }}
              className="p-8 rounded-3xl bg-gray-50 border border-gray-100 hover:border-emerald-200 hover:shadow-xl hover:shadow-emerald-900/5 transition-all duration-300 group"
            >
              <div className={`w-14 h-14 rounded-2xl ${f.bgColor} flex items-center justify-center mb-6 shadow-sm group-hover:scale-110 transition-transform duration-300`}>
                {f.icon}
              </div>
              <h3 className="text-xl font-bold mb-3 text-gray-900">{f.title}</h3>
              <p className="text-gray-500 leading-relaxed">{f.desc}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
