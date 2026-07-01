import React from "react";

export default function Footer() {
  return (
    <footer className="bg-[#07090e] border-t border-[#161c28] py-8 mt-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center sm:text-left">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 bg-gradient-to-tr from-[#3b82f6] to-[#00f2fe] rounded flex items-center justify-center font-black text-sm text-white">
              C
            </div>
            <span className="font-sans font-black text-lg tracking-widest text-white">
              CYPHER<span className="text-[#00f2fe] text-xs align-super font-bold">ARENA</span>
            </span>
          </div>
          <p className="text-xs font-mono text-slate-500">
            © {new Date().getFullYear()} CYPHER Arena Marketplace. All rights reserved.
          </p>
          <div className="flex gap-4 text-xs font-mono text-slate-400">
            <a href="#" className="hover:text-white transition-colors">Privacy Policy</a>
            <a href="#" className="hover:text-white transition-colors">Terms of Service</a>
            <a href="#" className="hover:text-white transition-colors">Support</a>
          </div>
        </div>
        <p className="text-[10px] font-sans text-slate-600 mt-4 leading-relaxed text-center sm:text-left">
          All trademarks, game covers, trailers, and digital content are properties of their respective publishers. Fast digital delivery is fully authorized by original license key templates.
        </p>
      </div>
    </footer>
  );
}
