import React from "react";
import { Play, ShoppingBag, Eye, Calendar } from "lucide-react";
import { Game } from "../types.ts";
import { motion } from "motion/react";

interface HeroBannerProps {
  featuredGame: Game | null;
  onViewDetails: (game: Game) => void;
  onAddToCart: (game: Game) => void;
  isInCart: (gameId: number) => boolean;
}

export default function HeroBanner({
  featuredGame,
  onViewDetails,
  onAddToCart,
  isInCart,
}: HeroBannerProps) {
  if (!featuredGame) {
    return (
      <div className="h-[450px] bg-slate-900 rounded-2xl animate-pulse flex items-center justify-center border border-slate-800">
        <span className="text-slate-500 font-mono text-sm">LOADING FEATURED FOCUS...</span>
      </div>
    );
  }

  const isDiscounted = featuredGame.discountPrice !== null;
  const inCart = isInCart(featuredGame.id);

  return (
    <motion.div 
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6 }}
      className="relative rounded-2xl overflow-hidden border border-[#1e293b] shadow-2xl group"
    >
      {/* Background Graphic */}
      <div className="absolute inset-0 bg-cover bg-center transition-transform duration-1000 group-hover:scale-105" style={{ backgroundImage: `url(${featuredGame.coverImage})` }}>
        <div className="absolute inset-0 bg-gradient-to-t from-[#0b0e14] via-[#0b0e14]/60 to-transparent"></div>
        <div className="absolute inset-0 bg-gradient-to-r from-[#0b0e14] via-[#0b0e14]/30 to-transparent"></div>
      </div>

      {/* Content Container */}
      <div className="relative z-10 p-6 sm:p-12 lg:p-16 flex flex-col justify-end h-[420px] sm:h-[480px] lg:h-[520px] max-w-3xl">
        <div className="flex flex-wrap items-center gap-2 mb-3">
          <span className="px-3 py-1 bg-blue-500 text-white font-bold text-[10px] uppercase tracking-wider rounded-full shadow-lg shadow-blue-500/20">
            Featured Deal
          </span>
          <span className="px-3 py-1 bg-[#121824]/80 border border-slate-700/50 backdrop-blur-sm text-slate-300 font-mono text-[10px] uppercase tracking-wider rounded-full">
            {featuredGame.platforms}
          </span>
        </div>

        <h1 className="text-3xl sm:text-5xl font-sans font-extrabold tracking-tight text-white mb-4 line-clamp-2 leading-tight">
          {featuredGame.title}
        </h1>

        <p className="text-sm sm:text-base text-slate-300 mb-6 line-clamp-3 leading-relaxed font-sans max-w-xl">
          {featuredGame.shortDescription}
        </p>

        {/* Pricing & CTA Buttons */}
        <div className="flex flex-wrap items-center gap-6">
          <div className="flex items-center gap-3 bg-[#0d121f]/90 border border-[#1e293b] px-4 py-2.5 rounded-xl backdrop-blur-md">
            {isDiscounted ? (
              <>
                <span className="px-2 py-0.5 bg-green-500/20 text-green-400 font-bold text-xs rounded">
                  -{Math.round(((featuredGame.price - (featuredGame.discountPrice || 0)) / featuredGame.price) * 100)}%
                </span>
                <div className="text-left">
                  <span className="block text-xs line-through text-slate-500 font-mono">${featuredGame.price.toFixed(2)}</span>
                  <span className="text-xl font-sans font-black text-white">${(featuredGame.discountPrice || 0).toFixed(2)}</span>
                </div>
              </>
            ) : (
              <span className="text-2xl font-sans font-black text-white">${featuredGame.price.toFixed(2)}</span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => onViewDetails(featuredGame)}
              className="flex items-center gap-2 px-5 py-3.5 bg-white hover:bg-slate-200 text-slate-900 font-bold text-sm rounded-xl transition-all shadow-lg active:scale-95"
            >
              <Eye className="h-4 w-4" />
              View Details
            </button>

            <button
              onClick={() => onAddToCart(featuredGame)}
              className={`flex items-center gap-2 px-5 py-3.5 font-bold text-sm rounded-xl transition-all shadow-lg active:scale-95 ${
                inCart
                  ? "bg-[#1c2434] text-[#00f2fe] border border-[#00f2fe]/30 cursor-default"
                  : "bg-blue-600 hover:bg-blue-500 text-white shadow-blue-600/20"
              }`}
            >
              <ShoppingBag className="h-4 w-4" />
              {inCart ? "In Cart" : "Buy Now"}
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
