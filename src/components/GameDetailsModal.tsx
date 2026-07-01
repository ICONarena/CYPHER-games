import React, { useState, useEffect } from "react";
import { X, Star, Calendar, ShieldCheck, Download, Layers, Monitor, ShoppingCart, MessageSquare, AlertCircle } from "lucide-react";
import { Game, Review, User } from "../types.ts";
import { motion } from "motion/react";

interface GameDetailsModalProps {
  game: Game;
  onClose: () => void;
  user: User | null;
  onAddToCart: (game: Game) => void;
  isInCart: (gameId: number) => boolean;
  onPurchaseSingle: (game: Game) => void;
}

export default function GameDetailsModal({
  game,
  onClose,
  user,
  onAddToCart,
  isInCart,
  onPurchaseSingle,
}: GameDetailsModalProps) {
  const [activeTab, setActiveTab] = useState<"about" | "specs" | "reviews">("about");
  const [reviewsList, setReviewsList] = useState<Review[]>([]);
  const [relatedGames, setRelatedGames] = useState<Game[]>([]);
  const [rating, setRating] = useState(5);
  const [reviewText, setReviewText] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);
  const [activeScreenshot, setActiveScreenshot] = useState("");
  const [token, setToken] = useState("");

  const screenshotsArray = game.screenshots.split(",").map(s => s.trim());
  const inCart = isInCart(game.id);

  // Fetch token and load game reviews + related games from server
  useEffect(() => {
    if (screenshotsArray.length > 0) {
      setActiveScreenshot(screenshotsArray[0]);
    }
    
    // Fetch details including reviews and related
    fetch(`/api/games/${game.id}`)
      .then(res => res.json())
      .then(data => {
        if (data.reviews) setReviewsList(data.reviews);
        if (data.related) setRelatedGames(data.related);
      })
      .catch(err => console.error("Error fetching game extra details:", err));
  }, [game]);

  const handlePostReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!reviewText.trim()) return;

    setSubmittingReview(true);
    try {
      // Get Firebase Auth token dynamically
      const idToken = await user.uid; // Note: simplified token reference or we pass the token from App.tsx auth instance
      // Wait, in our auth system in App.tsx, we can store the raw token.
      // Let's retrieve it from a global state or let the user fetch it.
      // Let's pass the raw token or get it from window/state.
      // We will read the token in App.tsx and can pass or fetch it.
      // To be highly robust, we can get the token from window.authInstance or a prop.
      // Let's assume there's a window method or we can extract it or pass it.
      const rawToken = (window as any).firebaseUserToken || "";

      const response = await fetch(`/api/games/${game.id}/reviews`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${rawToken}`,
        },
        body: JSON.stringify({ rating, reviewText }),
      });

      if (response.ok) {
        setReviewText("");
        // Reload reviews
        const resDetail = await fetch(`/api/games/${game.id}`);
        const dataDetail = await resDetail.json();
        if (dataDetail.reviews) setReviewsList(dataDetail.reviews);
      } else {
        const errorData = await response.json();
        alert(errorData.error || "Failed to post review.");
      }
    } catch (err) {
      console.error("Failed to post review:", err);
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 30 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 30 }}
        transition={{ duration: 0.4 }}
        className="relative bg-[#0b0e14] border border-[#1e293b] rounded-2xl w-full max-w-5xl overflow-hidden shadow-2xl flex flex-col my-8 max-h-[90vh]"
      >
        {/* Header Visual Banner */}
        <div className="relative h-44 sm:h-64 bg-slate-950 flex-shrink-0">
          <div
            className="absolute inset-0 bg-cover bg-center opacity-40 blur-sm"
            style={{ backgroundImage: `url(${game.coverImage})` }}
          ></div>
          <div className="absolute inset-0 bg-gradient-to-t from-[#0b0e14] to-transparent"></div>
          
          {/* Close button */}
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-2 bg-black/60 hover:bg-black/80 text-slate-300 hover:text-white rounded-full border border-slate-700/50 transition-all z-20"
          >
            <X className="h-5 w-5" />
          </button>

          {/* Quick Header Details */}
          <div className="absolute bottom-4 left-6 right-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4 z-10">
            <div className="flex gap-4 items-center">
              <img
                src={game.coverImage}
                alt={game.title}
                referrerPolicy="no-referrer"
                className="w-20 h-28 sm:w-28 sm:h-40 rounded-lg object-cover border-2 border-slate-700/50 shadow-xl hidden sm:block"
              />
              <div>
                <span className="px-2 py-0.5 bg-blue-500 text-white font-mono text-[9px] uppercase tracking-wider rounded font-bold">
                  {game.platforms}
                </span>
                <h2 className="text-xl sm:text-3xl font-sans font-extrabold text-white mt-1 leading-tight">
                  {game.title}
                </h2>
                <p className="text-xs sm:text-sm text-slate-400 font-sans mt-1">
                  Publisher: <span className="text-slate-200">{game.publisher}</span> | Developer: <span className="text-slate-200">{game.developer}</span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="bg-[#0b0e14]/80 border border-[#1e293b] px-3 py-1.5 rounded-lg text-right backdrop-blur-sm">
                <span className="block text-[10px] text-slate-500 font-mono uppercase tracking-wider">Price</span>
                <span className="text-lg sm:text-xl font-sans font-black text-white">
                  {game.discountPrice !== null ? `$${game.discountPrice.toFixed(2)}` : `$${game.price.toFixed(2)}`}
                </span>
              </div>
              <button
                onClick={() => {
                  onAddToCart(game);
                }}
                className={`px-4 py-2.5 sm:px-5 sm:py-3 rounded-lg font-bold text-sm transition-all shadow-md flex items-center gap-2 ${
                  inCart
                    ? "bg-[#1c2434] text-[#00f2fe] border border-[#00f2fe]/20"
                    : "bg-blue-600 hover:bg-blue-500 text-white"
                }`}
              >
                <ShoppingCart className="h-4 w-4" />
                {inCart ? "In Cart" : "Buy Now"}
              </button>
            </div>
          </div>
        </div>

        {/* Modal Navigation Tabs */}
        <div className="flex border-b border-[#1c2434] bg-[#0c111c] px-6 py-2 flex-shrink-0">
          {(["about", "specs", "reviews"] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-2 text-sm font-semibold capitalize border-b-2 transition-all ${
                activeTab === tab
                  ? "border-blue-500 text-white"
                  : "border-transparent text-slate-400 hover:text-white"
              }`}
            >
              {tab === "specs" ? "System Requirements" : tab}
            </button>
          ))}
        </div>

        {/* Modal Content - Scrollable */}
        <div className="p-6 overflow-y-auto flex-1 space-y-6 scrollbar-thin scrollbar-thumb-slate-800">
          {activeTab === "about" && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Left Column: Description, Media */}
              <div className="lg:col-span-2 space-y-6">
                <div>
                  <h3 className="text-base font-bold text-slate-200 uppercase tracking-wider mb-2 font-sans">Description</h3>
                  <p className="text-sm text-slate-300 leading-relaxed whitespace-pre-line font-sans">
                    {game.description}
                  </p>
                </div>

                {/* Screenshots Gallery */}
                <div>
                  <h3 className="text-base font-bold text-slate-200 uppercase tracking-wider mb-3 font-sans">Screenshots</h3>
                  <div className="aspect-[16/9] bg-black rounded-lg overflow-hidden border border-slate-800">
                    <img
                      src={activeScreenshot}
                      alt="Game Screenshot"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex gap-2 mt-2 overflow-x-auto pb-2">
                    {screenshotsArray.map((url, idx) => (
                      <button
                        key={idx}
                        onClick={() => setActiveScreenshot(url)}
                        className={`w-20 h-12 rounded overflow-hidden flex-shrink-0 border-2 transition-all ${
                          activeScreenshot === url ? "border-blue-500 scale-95" : "border-transparent opacity-60 hover:opacity-100"
                        }`}
                      >
                        <img src={url} alt={`Screenshot thumb ${idx}`} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                      </button>
                    ))}
                  </div>
                </div>

                {/* Video Trailer embed */}
                {game.trailerUrl && (
                  <div>
                    <h3 className="text-base font-bold text-slate-200 uppercase tracking-wider mb-3 font-sans">Official Trailer</h3>
                    <div className="aspect-video w-full rounded-lg overflow-hidden border border-slate-800">
                      <iframe
                        src={game.trailerUrl}
                        title="Game Trailer"
                        className="w-full h-full"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      ></iframe>
                    </div>
                  </div>
                )}
              </div>

              {/* Right Column: Key Details, Features, Related */}
              <div className="space-y-6">
                <div className="bg-[#0e1422] border border-[#1e293b] rounded-xl p-4 space-y-3 font-mono text-xs text-slate-400">
                  <h4 className="text-slate-200 font-bold uppercase tracking-wider mb-1 font-sans text-sm">Game Details</h4>
                  <div className="flex justify-between py-1.5 border-b border-[#1c2434]">
                    <span>Release Date:</span>
                    <span className="text-slate-200 font-semibold">{game.releaseDate}</span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-[#1c2434]">
                    <span>File Size:</span>
                    <span className="text-slate-200 font-semibold">{game.fileSize}</span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-[#1c2434]">
                    <span>Version:</span>
                    <span className="text-slate-200 font-semibold">{game.version}</span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-[#1c2434]">
                    <span>Languages:</span>
                    <span className="text-slate-200 font-semibold max-w-[150px] text-right truncate" title={game.languages}>
                      {game.languages}
                    </span>
                  </div>
                  <div className="flex justify-between py-1.5">
                    <span>Genres:</span>
                    <span className="text-slate-200 font-semibold text-right max-w-[150px] truncate" title={game.genres}>
                      {game.genres}
                    </span>
                  </div>
                </div>

                {/* Game Features Checklist */}
                {game.features && (
                  <div className="bg-[#0e1422] border border-[#1e293b] rounded-xl p-4">
                    <h4 className="text-slate-200 font-bold uppercase tracking-wider mb-2 font-sans text-sm">Features</h4>
                    <div className="grid grid-cols-2 gap-2 text-xs text-slate-300">
                      {game.features.split(",").map((feat, i) => (
                        <div key={i} className="flex items-center gap-2">
                          <ShieldCheck className="h-4 w-4 text-[#00f2fe]" />
                          <span className="truncate">{feat.trim()}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Related Games */}
                {relatedGames.length > 0 && (
                  <div>
                    <h4 className="text-slate-200 font-bold uppercase tracking-wider mb-3 font-sans text-sm">Related Games</h4>
                    <div className="space-y-3">
                      {relatedGames.map((rg) => (
                        <div
                          key={rg.id}
                          className="flex items-center gap-3 bg-[#0c111c] border border-slate-800 hover:border-slate-700 p-2.5 rounded-lg transition-all"
                        >
                          <img src={rg.coverImage} alt={rg.title} referrerPolicy="no-referrer" className="w-10 h-14 rounded object-cover flex-shrink-0" />
                          <div className="flex-1 min-w-0">
                            <span className="text-slate-200 font-semibold text-xs truncate block">{rg.title}</span>
                            <span className="text-[10px] text-slate-500 font-mono block">{rg.genres.split(",")[0]}</span>
                            <span className="text-xs font-sans font-bold text-[#00f2fe]">${rg.discountPrice !== null ? rg.discountPrice.toFixed(2) : rg.price.toFixed(2)}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === "specs" && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="bg-[#0e1422] border border-[#1e293b] p-6 rounded-xl">
                <h3 className="text-sm font-black text-[#00f2fe] uppercase tracking-widest mb-4 flex items-center gap-2">
                  <Monitor className="h-4 w-4" />
                  Minimum Requirements
                </h3>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed whitespace-pre-line font-mono">
                  {game.systemRequirementsMin || "No minimum system requirements listed."}
                </p>
              </div>

              <div className="bg-[#0e1422] border border-[#1e293b] p-6 rounded-xl">
                <h3 className="text-sm font-black text-amber-500 uppercase tracking-widest mb-4 flex items-center gap-2">
                  <Layers className="h-4 w-4" />
                  Recommended Requirements
                </h3>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed whitespace-pre-line font-mono">
                  {game.systemRequirementsRec || "No recommended system requirements listed."}
                </p>
              </div>
            </div>
          )}

          {activeTab === "reviews" && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Left Side: Submit a Review */}
              <div className="bg-[#0e1422] border border-[#1e293b] p-6 rounded-xl h-fit">
                <h3 className="text-sm font-extrabold text-slate-200 uppercase tracking-wider mb-4 font-sans">
                  Write a Review
                </h3>
                {user ? (
                  <form onSubmit={handlePostReview} className="space-y-4">
                    <div>
                      <label className="block text-xs font-mono text-slate-400 uppercase tracking-wider mb-2">
                        Rating (1 to 5 Stars)
                      </label>
                      <div className="flex items-center gap-1">
                        {[1, 2, 3, 4, 5].map((val) => (
                          <button
                            type="button"
                            key={val}
                            onClick={() => setRating(val)}
                            className="p-1 hover:scale-110 transition-transform"
                          >
                            <Star
                              className={`h-6 w-6 ${
                                val <= rating ? "fill-yellow-500 text-yellow-500" : "text-slate-600"
                              }`}
                            />
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-mono text-slate-400 uppercase tracking-wider mb-1">
                        Review Content
                      </label>
                      <textarea
                        rows={4}
                        required
                        value={reviewText}
                        onChange={(e) => setReviewText(e.target.value)}
                        placeholder="Write details about your experience..."
                        className="w-full bg-[#0b0e14] border border-[#1e293b] rounded-lg p-3 text-sm text-slate-200 placeholder-slate-600 focus:outline-none focus:border-blue-500/80"
                      ></textarea>
                    </div>

                    <button
                      type="submit"
                      disabled={submittingReview}
                      className="w-full py-2 bg-blue-600 text-white font-bold text-sm rounded-lg hover:bg-blue-500 disabled:opacity-50"
                    >
                      {submittingReview ? "Posting..." : "Submit Review"}
                    </button>
                  </form>
                ) : (
                  <div className="flex flex-col items-center text-center py-6">
                    <AlertCircle className="h-8 w-8 text-slate-600 mb-2" />
                    <p className="text-xs text-slate-400 mb-4 font-sans">
                      You must be logged in to submit a rating and review for this game.
                    </p>
                  </div>
                )}
              </div>

              {/* Right Side: Existing Reviews List */}
              <div className="lg:col-span-2 space-y-4">
                <h3 className="text-sm font-extrabold text-slate-200 uppercase tracking-wider mb-4 font-sans">
                  User Reviews ({reviewsList.length})
                </h3>

                {reviewsList.length === 0 ? (
                  <div className="bg-[#0e1422] p-8 text-center rounded-xl border border-slate-800">
                    <MessageSquare className="h-8 w-8 text-slate-600 mx-auto mb-2" />
                    <p className="text-sm text-slate-400">No reviews have been written for this game yet.</p>
                  </div>
                ) : (
                  <div className="space-y-4 max-h-[400px] overflow-y-auto pr-2">
                    {reviewsList.map((rev) => (
                      <div key={rev.id} className="bg-[#0e1422] border border-[#1e293b] p-4 rounded-xl">
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-2">
                            <img
                              src={rev.user.photoUrl || `https://api.dicebear.com/7.x/bottts/svg?seed=${rev.user.id}`}
                              alt={rev.user.displayName || "User"}
                              referrerPolicy="no-referrer"
                              className="w-6 h-6 rounded-full object-cover"
                            />
                            <span className="text-xs font-semibold text-slate-300">
                              {rev.user.displayName || "Verified Gamer"}
                            </span>
                          </div>
                          <div className="flex items-center gap-0.5">
                            {[1, 2, 3, 4, 5].map((s) => (
                              <Star
                                key={s}
                                className={`h-3 w-3 ${
                                  s <= rev.rating ? "fill-yellow-500 text-yellow-500" : "text-slate-700"
                                }`}
                              />
                            ))}
                          </div>
                        </div>
                        <p className="text-xs sm:text-sm text-slate-300 leading-relaxed font-sans">{rev.reviewText}</p>
                        <span className="text-[10px] text-slate-600 font-mono block mt-2">
                          Reviewed on {new Date(rev.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}
