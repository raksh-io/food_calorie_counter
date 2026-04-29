import React from 'react';
import { Star } from 'lucide-react';
import { motion } from 'framer-motion';

export default function Testimonials() {
  const testimonials = [
    {
      name: 'Rakshat J.',
      role: 'Fitness Enthusiast',
      text: "NutriSnap completely changed how I track my macros. It's incredibly accurate and saves me at least 15 minutes every day.",
    },
    {
      name: 'Khaleel S.',
      role: 'Personal Trainer',
      text: 'I recommend this to all my clients. The visual analysis makes people much more aware of their portion sizes without the tedious barcode scanning.',
    },
    {
      name: 'Karthik N.',
      role: 'Nutritionist',
      text: 'The accuracy of the AI model is impressive. While no tool is perfect, this provides excellent estimates that help build healthy habits.',
    }
  ];

  return (
    <section id="testimonials" className="py-24 bg-[#FAFAFA]">
      <div className="max-w-7xl mx-auto px-6 lg:px-8">
        <div className="text-center mb-16">
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-3xl md:text-4xl font-bold tracking-tight text-gray-900"
          >
            Trusted by health professionals
          </motion.h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {testimonials.map((t, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: i * 0.1 }}
              className="bg-white p-8 rounded-3xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow"
            >
              <div className="flex gap-1 mb-6">
                {[...Array(5)].map((_, j) => (
                  <Star key={j} size={18} className="fill-amber-400 text-amber-400" />
                ))}
              </div>
              <p className="text-gray-700 mb-8 italic leading-relaxed">
                "{t.text}"
              </p>
              <div>
                <div className="font-bold text-gray-900">{t.name}</div>
                <div className="text-sm text-gray-500">{t.role}</div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
