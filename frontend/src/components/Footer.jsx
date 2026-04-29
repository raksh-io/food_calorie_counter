import React from 'react';
import { Utensils, Globe, Mail } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-white border-t border-gray-100 pt-20 pb-10">
      <div className="max-w-7xl mx-auto px-6 lg:px-8">
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-12 mb-16">
          <div className="col-span-2 lg:col-span-2">
            <div className="flex items-center gap-3 mb-6">
              <div className="bg-emerald-500 text-white p-2.5 rounded-xl shadow-sm">
                <Utensils size={18} />
              </div>
              <span className="font-bold text-xl text-gray-900 tracking-tight">NutriSnap</span>
            </div>
            <p className="text-gray-500 leading-relaxed max-w-sm">
              AI-powered nutrition tracking for the modern era. Snap a photo, know your macros instantly without the guesswork.
            </p>
          </div>
          
          <div>
            <h4 className="font-semibold text-gray-900 mb-6 tracking-tight">Product</h4>
            <ul className="flex flex-col gap-4 text-sm text-gray-500 font-medium">
              <li><a href="#" className="hover:text-emerald-500 transition-colors">Features</a></li>
              <li><a href="#" className="hover:text-emerald-500 transition-colors">Pricing</a></li>
              <li><a href="#" className="hover:text-emerald-500 transition-colors">API Documentation</a></li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold text-gray-900 mb-6 tracking-tight">Company</h4>
            <ul className="flex flex-col gap-4 text-sm text-gray-500 font-medium">
              <li><a href="#" className="hover:text-emerald-500 transition-colors">About Us</a></li>
              <li><a href="#" className="hover:text-emerald-500 transition-colors">Blog</a></li>
              <li><a href="#" className="hover:text-emerald-500 transition-colors">Careers</a></li>
            </ul>
          </div>
          
          <div>
            <h4 className="font-semibold text-gray-900 mb-6 tracking-tight">Legal</h4>
            <ul className="flex flex-col gap-4 text-sm text-gray-500 font-medium">
              <li><a href="#" className="hover:text-emerald-500 transition-colors">Privacy Policy</a></li>
              <li><a href="#" className="hover:text-emerald-500 transition-colors">Terms of Service</a></li>
            </ul>
          </div>
        </div>

        <div className="flex flex-col md:flex-row justify-between items-center gap-6 pt-8 border-t border-gray-100 text-sm text-gray-500 font-medium">
          <p>© {new Date().getFullYear()} NutriSnap. All rights reserved.</p>
          <div className="flex gap-6">
            <a href="#" className="hover:text-emerald-500 transition-colors"><Globe size={20} /></a>
            <a href="#" className="hover:text-emerald-500 transition-colors"><Mail size={20} /></a>
          </div>
        </div>
      </div>
    </footer>
  );
}
