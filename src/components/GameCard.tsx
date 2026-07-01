import React from "react";
import { Star, Monitor, Smartphone, Gamepad2, Heart, ShoppingBag } from "lucide-react";
import { Game } from "../types.ts";
import { motion } from "motion/react";

interface GameCardProps {
  key?: any;
  game: Game;
  onViewDetails: (game: Game) => void;
  onAddToCart: (game: Game) => void;
  isInCart: (gameId: number) => boolean;
  onToggleWishlist: (gameId: number) => void;
  isWishlisted: boolean;
}

export default function GameCard({
  game,
  onViewDetails,
  onAddToCart,
  isInCart,
  onToggleWishlist,
  isWishlisted,
}: GameCardProps) {
  const isDiscounted = game.discountPrice !== null;
  const inCart = isInCart(game.id);

  // Parse platforms to show small icon chips
  const renderPlatformIcons = (platformsStr: string) => {
    const plats = platformsStr.split(",").map(p => p.trim());
    return (
      <div className="flex items-center gap-1.5 text-slate-500">
        {plats.includes("PC") && <Monitor className="h-3.5 w-3.5" title="PC" />}
        {plats.includes("Android") && <Smartphone className="h-3.5 w-3.5" title="Android" />}
        {(plats.includes("PlayStation") || plats.includes("Xbox") || plats.includes("Nintendo")) && (
          <Gamepad2 className="h-3.5 w-3.5" title="Console" />
        )}
      </div>
    );
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.98 }}
      whileInView={{ opacity: 1, scale: 1 }}
      viewport={{ once: true }}
      transition={{ duration: 0.3 }}
      className="bg-[#0f1420] border border-[#1e293b]/70 hover:border-slate-700/80 rounded-xl overflow-hidden shadow-lg transition-all flex flex-col h-full group"
    >
      {/* Cover Image & Hover Actions */}
      <div className="relative aspect-[16/10] overflow-hidden bg-slate-950 cursor-pointer" onClick={() => onViewDetails(game)}>
        <img
          src={game.coverImage}
          alt={game.title}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          loading="lazy"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-3">
          <p className="text-xs text-slate-300 font-sans line-clamp-2">{game.shortDescription}</p>
        </div>

        {/* Wishlist Heart Button */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            onToggleWishlist(game.id);
          }}
          className={`absolute top-2.5 right-2.5 p-2 rounded-lg backdrop-blur-md transition-all ${
            isWishlisted
              ? "bg-[#ef4444]/20 text-[#ef4444]"
              : "bg-black/40 text-slate-300 hover:text-white hover:bg-black/60"
          }`}
        >
          <Heart className={`h-4 w-4 ${isWishlisted ? "fill-current" : ""}`} />
        </button>
      </div>

      {/* Game Metadata and Pricing */}
      <div className="p-4 flex flex-col flex-1 justify-between">
        <div>
          <div className="flex items-center justify-between gap-2 mb-1">
            <span className="text-[10px] font-mono uppercase text-blue-400 font-bold bg-blue-900/10 px-2 py-0.5 rounded border border-blue-900/20">
              {game.genres.split(",")[0].trim()}
            </span>
            <div className="flex items-center gap-1">
              <Star className="h-3 w-3 fill-yellow-500 text-yellow-500" />
              <span className="text-xs font-mono font-semibold text-slate-300">
                {game.rating > 0 ? game.rating.toFixed(1) : "N/A"}
              </span>
            </div>
          </div>

          <h3
            onClick={() => onViewDetails(game)}
            className="font-sans font-bold text-base text-white hover:text-blue-400 cursor-pointer transition-colors line-clamp-1 mb-2"
          >
            {game.title}
          </h3>

          <div className="flex items-center gap-2 mb-4">
            {renderPlatformIcons(game.platforms)}
            <span className="text-[10px] text-slate-500 font-mono font-semibold max-w-[150px] truncate">
              {game.platforms}
            </span>
          </div>
        </div>

        {/* Pricing Rows and Purchase Trigger */}
        <div className="flex items-center justify-between border-t border-[#1e293b]/60 pt-3 mt-auto">
          <div className="flex items-center gap-2">
            {isDiscounted ? (
              <>
                <span className="px-1.5 py-0.5 bg-green-500/10 text-green-400 font-mono text-[10px] font-bold rounded">
                  -{Math.round(((game.price - (game.discountPrice || 0)) / game.price) * 100)}%
                </span>
                <div>
                  <span className="block text-[10px] font-mono line-through text-slate-500">${game.price.toFixed(2)}</span>
                  <span className="text-sm font-sans font-extrabold text-white">${(game.discountPrice || 0).toFixed(2)}</span>
                </div>
              </>
            ) : (
              <span className="text-sm font-sans font-extrabold text-white">${game.price.toFixed(2)}</span>
            )}
          </div>

          <button
            onClick={() => onAddToCart(game)}
            className={`px-3 py-1.5 rounded-lg font-bold text-xs transition-all flex items-center gap-1 ${
              inCart
                ? "bg-[#1c2434] text-[#00f2fe] border border-[#00f2fe]/20"
                : "bg-blue-600 hover:bg-blue-500 text-white shadow-md hover:shadow-blue-600/10"
            }`}
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            {inCart ? "In Cart" : "Buy"}
          </button>
        </div>
      </div>
    </motion.div>
  );
}
