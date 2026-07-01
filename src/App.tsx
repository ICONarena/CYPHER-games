import React, { useState, useEffect } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { auth, loginWithGoogle, logoutUser } from "./lib/firebase.ts";
import { User, Game, BlogPost, CartItem, Notification, Purchase } from "./types.ts";
import { motion, AnimatePresence } from "motion/react";
import { Play, ShoppingBag, Eye, Calendar, Sparkles, Filter, SlidersHorizontal, BookOpen, Key, Trash, Check, Gift, Heart, User as UserIcon, ShieldCheck, Mail, Lock, CheckCircle2, BadgeAlert, X, Download } from "lucide-react";
import Navbar from "./components/Navbar.tsx";
import HeroBanner from "./components/HeroBanner.tsx";
import GameCard from "./components/GameCard.tsx";
import GameDetailsModal from "./components/GameDetailsModal.tsx";
import SupportChat from "./components/SupportChat.tsx";
import AdminPanel from "./components/AdminPanel.tsx";
import Footer from "./components/Footer.tsx";

export default function App() {
  // Global App States
  const [user, setUser] = useState<User | null>(null);
  const [loadingUser, setLoadingUser] = useState(true);
  const [activeTab, setActiveTab] = useState<string>("store");

  // Core Storefront States
  const [games, setGames] = useState<Game[]>([]);
  const [featuredGame, setFeaturedGame] = useState<Game | null>(null);
  const [selectedGame, setSelectedGame] = useState<Game | null>(null);
  const [loadingGames, setLoadingGames] = useState(true);

  // Filters State
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedPlatform, setSelectedPlatform] = useState("All");
  const [selectedGenre, setSelectedGenre] = useState("All");
  const [maxPriceFilter, setMaxPriceFilter] = useState("100");
  const [sortBy, setSortBy] = useState("latest");

  // User Interactive States
  const [cart, setCart] = useState<CartItem[]>([]);
  const [wishlistIds, setWishlistIds] = useState<number[]>([]);
  const [notificationsList, setNotificationsList] = useState<Notification[]>([]);
  const [purchasedLibrary, setPurchasedLibrary] = useState<Purchase[]>([]);
  
  // News/Blog States
  const [blogPosts, setBlogPosts] = useState<BlogPost[]>([]);
  const [selectedBlogPost, setSelectedBlogPost] = useState<BlogPost | null>(null);

  // Notifications display state
  const [showNotificationsModal, setShowNotificationsModal] = useState(false);

  // Checkout Sim State
  const [checkoutPromo, setCheckoutPromo] = useState("");
  const [promoApplied, setPromoApplied] = useState(false);
  const [checkoutStep, setCheckoutStep] = useState<"cart" | "payment" | "success">("cart");
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState("Stripe");
  const [checkoutResults, setCheckoutResults] = useState<any[]>([]);

  // Promo discount rate
  const discountRate = promoApplied ? 0.2 : 0.0; // 20% off for CYPHER20

  // Standard constants
  const platformsList = ["All", "PC", "Android", "PlayStation", "Xbox", "Nintendo", "DLC", "Indie Games", "Game Keys"];
  const genresList = ["All", "Action", "RPG", "Sci-Fi", "Souls-like", "Fantasy", "Platformer", "Retro", "Racing", "Sports", "Stealth", "Space"];

  // 1. Firebase Auth Listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setLoadingUser(true);
      if (firebaseUser) {
        try {
          // Force Token refresh and expose it globally for static API headers
          const token = await firebaseUser.getIdToken(true);
          (window as any).firebaseUserToken = token;

          // Call a route to register / sync user on backend
          const res = await fetch("/api/health", {
            headers: { Authorization: `Bearer ${token}` }
          });

          // Fetch user profile from Cloud SQL users table
          const profRes = await fetch("/api/library", { // library is secure, forces getOrCreateUser
            headers: { Authorization: `Bearer ${token}` }
          });
          
          if (profRes.ok) {
            // Fetch notifications
            fetchNotifications(token);
            // Fetch purchased library
            fetchUserLibrary(token);
            // Fetch wishlist
            fetchUserWishlist(token);
          }

          // Set user object locally
          setUser({
            id: 0, // Filled securely by backend ID linking
            uid: firebaseUser.uid,
            email: firebaseUser.email || "",
            displayName: firebaseUser.displayName,
            photoUrl: firebaseUser.photoURL,
            role: firebaseUser.email === "nasriramadhan001@gmail.com" ? "admin" : "user", // Let original request owner be Admin
            createdAt: new Date().toISOString()
          });
        } catch (err) {
          console.error("Auth sync failed:", err);
        }
      } else {
        setUser(null);
        (window as any).firebaseUserToken = "";
        setPurchasedLibrary([]);
        setWishlistIds([]);
        setNotificationsList([]);
      }
      setLoadingUser(false);
    });

    return () => unsubscribe();
  }, []);

  // 2. Load Games & Blog posts from DB
  const loadStoreContent = () => {
    setLoadingGames(true);
    // Build query params
    const params = new URLSearchParams();
    if (searchQuery) params.append("search", searchQuery);
    if (selectedPlatform && selectedPlatform !== "All") params.append("platform", selectedPlatform);
    if (selectedGenre && selectedGenre !== "All") params.append("genre", selectedGenre);
    if (maxPriceFilter) params.append("maxPrice", maxPriceFilter);
    if (sortBy) params.append("sortBy", sortBy);

    fetch(`/api/games?${params.toString()}`)
      .then(res => res.json())
      .then((data: Game[]) => {
        if (Array.isArray(data)) {
          setGames(data);
          // Auto set first game with discount as featured game if available
          const featured = data.find(g => g.discountPrice !== null) || data[0];
          setFeaturedGame(featured || null);
        }
      })
      .catch(err => console.error("Error loading games list:", err))
      .finally(() => setLoadingGames(false));
  };

  useEffect(() => {
    loadStoreContent();
  }, [searchQuery, selectedPlatform, selectedGenre, maxPriceFilter, sortBy]);

  useEffect(() => {
    // Load Blog Articles
    fetch("/api/blog")
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) setBlogPosts(data);
      })
      .catch(err => console.error("Error loading blog posts:", err));
  }, []);

  // Secure Loaders for Auth
  const fetchNotifications = (authToken: string) => {
    fetch("/api/notifications", {
      headers: { Authorization: `Bearer ${authToken}` }
    })
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) setNotificationsList(data);
      })
      .catch(err => console.error("Error fetching notifications:", err));
  };

  const fetchUserLibrary = (authToken: string) => {
    fetch("/api/library", {
      headers: { Authorization: `Bearer ${authToken}` }
    })
      .then(res => res.json())
      .then((data: Purchase[]) => {
        if (Array.isArray(data)) setPurchasedLibrary(data);
      })
      .catch(err => console.error("Error fetching library:", err));
  };

  const fetchUserWishlist = (authToken: string) => {
    fetch("/api/wishlist", {
      headers: { Authorization: `Bearer ${authToken}` }
    })
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) {
          setWishlistIds(data.map((item: any) => item.game.id));
        }
      })
      .catch(err => console.error("Error fetching wishlist:", err));
  };

  // 3. Auth Actions
  const handleLogin = async () => {
    try {
      await loginWithGoogle();
    } catch (err) {
      alert("Sign-in failed. Please try again.");
    }
  };

  const handleLogout = async () => {
    try {
      await logoutUser();
      setActiveTab("store");
    } catch (err) {
      console.error("Logout failed:", err);
    }
  };

  // 4. Cart Logic
  const handleAddToCart = (game: Game) => {
    if (cart.some(item => item.id === game.id)) {
      setActiveTab("cart");
      return;
    }
    const item: CartItem = {
      id: game.id,
      title: game.title,
      coverImage: game.coverImage,
      price: game.price,
      discountPrice: game.discountPrice,
      platforms: game.platforms,
    };
    setCart(prev => [...prev, item]);
    setActiveTab("cart");
  };

  const handleRemoveFromCart = (gameId: number) => {
    setCart(prev => prev.filter(item => item.id !== gameId));
  };

  const isInCart = (gameId: number) => cart.some(item => item.id === gameId);

  // 5. Wishlist Actions
  const handleToggleWishlist = async (gameId: number) => {
    if (!user) {
      alert("Please log in to add games to your wishlist!");
      return;
    }

    const token = (window as any).firebaseUserToken || "";
    const isCurrentlyWishlisted = wishlistIds.includes(gameId);

    if (isCurrentlyWishlisted) {
      // Delete from DB
      try {
        const res = await fetch(`/api/wishlist/${gameId}`, {
          method: "DELETE",
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.ok) {
          setWishlistIds(prev => prev.filter(id => id !== gameId));
        }
      } catch (err) {
        console.error("Failed to remove from wishlist:", err);
      }
    } else {
      // Add to DB
      try {
        const res = await fetch("/api/wishlist", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`
          },
          body: JSON.stringify({ gameId })
        });
        if (res.ok) {
          setWishlistIds(prev => [...prev, gameId]);
        }
      } catch (err) {
        console.error("Failed to add to wishlist:", err);
      }
    }
  };

  // 6. Checkout Flow
  const handleApplyPromo = () => {
    if (checkoutPromo.trim().toUpperCase() === "CYPHER20") {
      setPromoApplied(true);
    } else {
      alert("Invalid promo code! Try 'CYPHER20' for 20% off.");
    }
  };

  const handleCheckoutProcess = async () => {
    if (!user) {
      alert("You must log in to checkout!");
      return;
    }

    const token = (window as any).firebaseUserToken || "";
    const cartItems = cart.map(item => item.id);

    try {
      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
        },
        body: JSON.stringify({
          cartItems,
          promoCode: promoApplied ? "CYPHER20" : "",
          paymentMethod: selectedPaymentMethod,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        setCheckoutResults(data.items);
        setCheckoutStep("success");
        setCart([]); // Clear cart
        setPromoApplied(false);
        setCheckoutPromo("");
        
        // Refresh library & notifications
        fetchUserLibrary(token);
        fetchNotifications(token);
      } else {
        alert("Payment processing failed.");
      }
    } catch (err) {
      console.error("Checkout failed:", err);
    }
  };

  // Cart Calculations
  const cartSubtotal = cart.reduce((acc, item) => {
    const actualPrice = item.discountPrice !== null ? item.discountPrice : item.price;
    return acc + actualPrice;
  }, 0);

  const promoDiscount = cartSubtotal * discountRate;
  const estimatedTax = (cartSubtotal - promoDiscount) * 0.05; // 5% tax
  const cartTotal = cartSubtotal - promoDiscount + estimatedTax;

  // Unread Notifications Count
  const unreadNotifications = notificationsList.filter(n => !n.isRead).length;

  const handleMarkNotificationsRead = async () => {
    const token = (window as any).firebaseUserToken || "";
    if (!token) return;
    try {
      await fetch("/api/notifications/read", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchNotifications(token);
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="min-h-screen bg-[#0b0e14] text-slate-100 flex flex-col font-sans selection:bg-blue-600/50 selection:text-white">
      {/* Navbar component */}
      <Navbar
        user={user}
        onLogin={handleLogin}
        onLogout={handleLogout}
        cart={cart}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        unreadNotifications={unreadNotifications}
        onOpenNotifications={() => {
          setShowNotificationsModal(true);
          handleMarkNotificationsRead();
        }}
      />

      {/* Main Container */}
      <main className="flex-grow max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
        <AnimatePresence mode="wait">
          
          {/* TAB 1: STORE FRONT */}
          {activeTab === "store" && (
            <motion.div
              key="store-tab"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.3 }}
              className="space-y-10"
            >
              {/* Hero Showcase slide */}
              {!searchQuery && selectedPlatform === "All" && selectedGenre === "All" && (
                <HeroBanner
                  featuredGame={featuredGame}
                  onViewDetails={setSelectedGame}
                  onAddToCart={handleAddToCart}
                  isInCart={isInCart}
                />
              )}

              {/* Store Catalog with sidebar filter and grid */}
              <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
                {/* Left Sidebar Filter Column */}
                <div className="lg:col-span-1 space-y-6 bg-[#0c111c]/60 border border-[#1e293b]/70 p-5 rounded-2xl h-fit">
                  <div className="flex items-center justify-between border-b border-[#1c2434] pb-4">
                    <h3 className="text-sm font-black uppercase tracking-widest text-slate-200 flex items-center gap-2">
                      <Filter className="h-4 w-4 text-[#00f2fe]" />
                      Store Filters
                    </h3>
                    <SlidersHorizontal className="h-4 w-4 text-slate-500" />
                  </div>

                  {/* Platform selection */}
                  <div>
                    <label className="block text-xs font-mono font-bold uppercase tracking-wider text-slate-400 mb-2.5">
                      Platform
                    </label>
                    <div className="space-y-1">
                      {platformsList.map((plat) => (
                        <button
                          key={plat}
                          onClick={() => setSelectedPlatform(plat)}
                          className={`w-full text-left px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                            selectedPlatform === plat
                              ? "bg-blue-600/20 text-blue-400 font-bold border border-blue-500/30"
                              : "text-slate-400 hover:text-white hover:bg-[#121824]/50"
                          }`}
                        >
                          {plat}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Genre selection */}
                  <div>
                    <label className="block text-xs font-mono font-bold uppercase tracking-wider text-slate-400 mb-2.5">
                      Genre
                    </label>
                    <div className="space-y-1 max-h-[160px] overflow-y-auto pr-1 scrollbar-thin">
                      {genresList.map((g) => (
                        <button
                          key={g}
                          onClick={() => setSelectedGenre(g)}
                          className={`w-full text-left px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                            selectedGenre === g
                              ? "bg-blue-600/20 text-blue-400 font-bold border border-blue-500/30"
                              : "text-slate-400 hover:text-white hover:bg-[#121824]/50"
                          }`}
                        >
                          {g}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Price range filter */}
                  <div>
                    <div className="flex justify-between items-center mb-2">
                      <label className="block text-xs font-mono font-bold uppercase tracking-wider text-slate-400">
                        Max Price
                      </label>
                      <span className="text-xs font-mono text-slate-200 font-semibold">${maxPriceFilter}</span>
                    </div>
                    <input
                      type="range"
                      min="5"
                      max="100"
                      step="5"
                      value={maxPriceFilter}
                      onChange={(e) => setMaxPriceFilter(e.target.value)}
                      className="w-full h-1 bg-[#121824] rounded-lg appearance-none cursor-pointer accent-blue-500"
                    />
                  </div>

                  {/* Sorting dropdown */}
                  <div>
                    <label className="block text-xs font-mono font-bold uppercase tracking-wider text-slate-400 mb-2">
                      Sort By
                    </label>
                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value)}
                      className="w-full bg-[#121824] border border-[#1e293b] rounded-lg p-2 text-xs font-sans text-slate-200 focus:outline-none"
                    >
                      <option value="latest">New Releases</option>
                      <option value="price_asc">Price: Low to High</option>
                      <option value="price_desc">Price: High to Low</option>
                      <option value="rating">Top Rated</option>
                    </select>
                  </div>
                </div>

                {/* Right Grid Column */}
                <div className="lg:col-span-3 space-y-6">
                  <div className="flex justify-between items-center border-b border-[#1c2434] pb-4">
                    <h2 className="text-lg sm:text-2xl font-sans font-black uppercase tracking-tight text-white flex items-center gap-2">
                      <Sparkles className="h-5 w-5 text-amber-500" />
                      CYPHER Arena Games
                    </h2>
                    <span className="text-xs text-slate-500 font-mono">
                      Showing {games.length} products
                    </span>
                  </div>

                  {loadingGames ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                      {[1, 2, 3].map((n) => (
                        <div key={n} className="h-72 bg-[#0f1420] rounded-xl animate-pulse border border-[#1e293b]"></div>
                      ))}
                    </div>
                  ) : games.length === 0 ? (
                    <div className="bg-[#0f1422] p-12 text-center rounded-2xl border border-slate-800">
                      <BadgeAlert className="h-12 w-12 text-slate-600 mx-auto mb-3" />
                      <p className="text-base text-slate-400 font-sans">No games found matching your filters.</p>
                      <button
                        onClick={() => {
                          setSearchQuery("");
                          setSelectedPlatform("All");
                          setSelectedGenre("All");
                          setMaxPriceFilter("100");
                        }}
                        className="mt-4 px-4 py-2 bg-blue-600 text-white font-bold text-xs rounded-lg hover:bg-blue-500"
                      >
                        Reset All Filters
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                      {games.map((game) => (
                        <GameCard
                          key={game.id}
                          game={game}
                          onViewDetails={setSelectedGame}
                          onAddToCart={handleAddToCart}
                          isInCart={isInCart}
                          onToggleWishlist={handleToggleWishlist}
                          isWishlisted={wishlistIds.includes(game.id)}
                        />
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          )}

          {/* TAB 2: NEWS / BLOG */}
          {activeTab === "news" && (
            <motion.div
              key="news-tab"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-8 max-w-4xl mx-auto"
            >
              <div className="border-b border-[#1c2434] pb-4">
                <h1 className="text-3xl sm:text-4xl font-sans font-black tracking-tight text-white flex items-center gap-2">
                  <BookOpen className="h-8 w-8 text-[#00f2fe]" />
                  GAMING NEWS & BLOG
                </h1>
                <p className="text-xs sm:text-sm text-slate-400 mt-1">
                  Keep up-to-date with summer events, title rollouts, special showcase demos, and editor opinions.
                </p>
              </div>

              {selectedBlogPost ? (
                // Single Blog Post View
                <article className="bg-[#0f1422] border border-[#1e293b] rounded-2xl p-6 sm:p-8 space-y-6">
                  <button
                    onClick={() => setSelectedBlogPost(null)}
                    className="text-xs font-mono font-bold text-blue-400 hover:text-white uppercase tracking-wider"
                  >
                    ← Back to News Feed
                  </button>
                  <img
                    src={selectedBlogPost.coverImage}
                    alt={selectedBlogPost.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-64 sm:h-96 object-cover rounded-xl border border-slate-800"
                  />
                  <div className="flex items-center gap-3 font-mono text-xs text-slate-500">
                    <span className="px-2.5 py-0.5 bg-blue-900/10 border border-blue-900/20 text-blue-400 rounded">
                      {selectedBlogPost.category}
                    </span>
                    <span>By {selectedBlogPost.author}</span>
                    <span>•</span>
                    <span>{new Date(selectedBlogPost.createdAt).toLocaleDateString()}</span>
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-sans font-extrabold text-white leading-tight">
                    {selectedBlogPost.title}
                  </h2>
                  <p className="text-slate-300 leading-relaxed font-sans text-sm sm:text-base whitespace-pre-line">
                    {selectedBlogPost.content}
                  </p>
                </article>
              ) : (
                // Blog list
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {blogPosts.map((post) => (
                    <div
                      key={post.id}
                      onClick={() => setSelectedBlogPost(post)}
                      className="bg-[#0f1422] border border-[#1e293b]/80 hover:border-slate-700/80 rounded-2xl overflow-hidden cursor-pointer shadow-lg group transition-all flex flex-col h-full"
                    >
                      <div className="h-44 overflow-hidden relative">
                        <img
                          src={post.coverImage}
                          alt={post.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      </div>
                      <div className="p-5 flex flex-col flex-1 justify-between">
                        <div>
                          <span className="text-[10px] font-mono font-bold text-[#00f2fe] uppercase tracking-widest bg-blue-900/15 px-2.5 py-1 rounded">
                            {post.category}
                          </span>
                          <h3 className="font-sans font-extrabold text-base sm:text-lg text-white group-hover:text-[#00f2fe] transition-colors mt-3 mb-2 line-clamp-2">
                            {post.title}
                          </h3>
                        </div>
                        <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 mt-4 border-t border-slate-800/50 pt-3">
                          <span>By {post.author}</span>
                          <span>{new Date(post.createdAt).toLocaleDateString()}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          )}

          {/* TAB 3: CART & CHECKOUT */}
          {activeTab === "cart" && (
            <motion.div
              key="cart-tab"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-8 max-w-4xl mx-auto"
            >
              <div className="border-b border-[#1c2434] pb-4">
                <h1 className="text-3xl sm:text-4xl font-sans font-black tracking-tight text-white">
                  YOUR SHOPPING CART
                </h1>
                <p className="text-xs sm:text-sm text-slate-400 mt-1">
                  Securely purchase your games. Use code <span className="text-emerald-400 font-mono font-bold">CYPHER20</span> for 20% discount.
                </p>
              </div>

              {checkoutStep === "success" ? (
                // Checkout Success Screen
                <div className="bg-[#0f1422] border border-emerald-500/20 rounded-2xl p-6 sm:p-10 text-center space-y-6 shadow-2xl">
                  <div className="w-16 h-16 bg-emerald-500/10 text-emerald-400 rounded-full flex items-center justify-center mx-auto border border-emerald-500/30">
                    <Check className="h-8 w-8" />
                  </div>
                  <div>
                    <h2 className="text-2xl sm:text-3xl font-sans font-black text-white">Purchase Successful!</h2>
                    <p className="text-sm text-slate-400 mt-2">
                      Your keys have been authorized, and games are registered in your personal library.
                    </p>
                  </div>

                  {/* Purchased games keys & links */}
                  <div className="bg-[#0b0e14] border border-slate-800 rounded-xl p-4 divide-y divide-slate-800 max-w-xl mx-auto text-left space-y-4">
                    {checkoutResults.map((item, i) => (
                      <div key={i} className="pt-3 first:pt-0 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-bold text-slate-200">{item.gameTitle}</span>
                          <span className="text-xs font-bold text-green-400">${item.pricePaid.toFixed(2)}</span>
                        </div>
                        <div className="flex flex-col sm:flex-row gap-2 justify-between">
                          <div className="flex items-center gap-1.5 bg-[#121824] px-2.5 py-1 rounded border border-slate-800">
                            <Key className="h-3.5 w-3.5 text-amber-500" />
                            <span className="font-mono text-xs font-semibold text-slate-300">{item.licenseKey}</span>
                          </div>
                          <a
                            href={item.downloadUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-1 text-xs font-mono font-bold text-blue-400 hover:text-white"
                          >
                            <Download className="h-3.5 w-3.5" /> Download Installer (.zip)
                          </a>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="flex justify-center gap-4">
                    <button
                      onClick={() => {
                        setActiveTab("library");
                        setCheckoutStep("cart");
                      }}
                      className="px-6 py-3 bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm rounded-xl transition-all shadow-md active:scale-95"
                    >
                      Go to My Library
                    </button>
                    <button
                      onClick={() => {
                        setActiveTab("store");
                        setCheckoutStep("cart");
                      }}
                      className="px-6 py-3 bg-[#1c2434] text-slate-300 hover:text-white font-bold text-sm rounded-xl transition-all border border-slate-700/50"
                    >
                      Continue Shopping
                    </button>
                  </div>
                </div>
              ) : (
                // Cart contents & checkout drawer
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                  {/* Left Column: Cart items list */}
                  <div className="lg:col-span-2 space-y-4">
                    {cart.length === 0 ? (
                      <div className="bg-[#0f1422] p-12 text-center rounded-2xl border border-slate-800">
                        <ShoppingBag className="h-12 w-12 text-slate-600 mx-auto mb-3" />
                        <p className="text-sm text-slate-400">Your shopping cart is currently empty.</p>
                        <button
                          onClick={() => setActiveTab("store")}
                          className="mt-4 px-4 py-2 bg-blue-600 text-white font-bold text-xs rounded-lg hover:bg-blue-500"
                        >
                          Discover Games
                        </button>
                      </div>
                    ) : (
                      cart.map((item) => {
                        const hasDisc = item.discountPrice !== null;
                        return (
                          <div
                            key={item.id}
                            className="bg-[#0f1422] border border-[#1e293b]/70 p-4 rounded-xl flex items-center gap-4"
                          >
                            <img src={item.coverImage} alt={item.title} referrerPolicy="no-referrer" className="w-12 h-16 object-cover rounded" />
                            <div className="flex-1 min-w-0">
                              <h4 className="font-bold text-sm sm:text-base text-white truncate">{item.title}</h4>
                              <p className="text-xs text-slate-500 font-mono truncate">{item.platforms}</p>
                            </div>
                            <div className="text-right">
                              {hasDisc ? (
                                <>
                                  <span className="block text-[10px] line-through text-slate-500 font-mono">${item.price.toFixed(2)}</span>
                                  <span className="text-sm font-sans font-extrabold text-white">${(item.discountPrice || 0).toFixed(2)}</span>
                                </>
                              ) : (
                                <span className="text-sm font-sans font-extrabold text-white">${item.price.toFixed(2)}</span>
                              )}
                            </div>
                            <button
                              onClick={() => handleRemoveFromCart(item.id)}
                              className="p-1.5 text-slate-500 hover:text-red-400 rounded transition-all"
                            >
                              <Trash className="h-4 w-4" />
                            </button>
                          </div>
                        );
                      })
                    )}
                  </div>

                  {/* Right Column: Order summary and Payment Sim */}
                  {cart.length > 0 && (
                    <div className="space-y-6">
                      <div className="bg-[#0f1422] border border-[#1e293b] rounded-2xl p-5 space-y-4">
                        <h3 className="font-sans font-bold text-sm text-slate-200 uppercase tracking-wider border-b border-[#1c2434] pb-2">
                          Order Summary
                        </h3>

                        {/* Promo Code input */}
                        <div className="space-y-2">
                          <div className="flex gap-2">
                            <input
                              type="text"
                              placeholder="Promo Code"
                              value={checkoutPromo}
                              onChange={(e) => setCheckoutPromo(e.target.value)}
                              className="flex-1 bg-[#121824] border border-[#1e293b] rounded-lg px-3 py-1.5 text-xs text-slate-200 uppercase focus:outline-none"
                            />
                            <button
                              onClick={handleApplyPromo}
                              className="px-3 py-1.5 bg-slate-800 text-white font-bold text-xs rounded-lg hover:bg-slate-700"
                            >
                              Apply
                            </button>
                          </div>
                          {promoApplied && (
                            <span className="text-[10px] text-green-400 font-mono font-semibold block">
                              ✓ Code CYPHER20 (20% off) applied!
                            </span>
                          )}
                        </div>

                        {/* Calculations */}
                        <div className="font-mono text-xs text-slate-400 space-y-2 pt-2 border-t border-slate-800/50">
                          <div className="flex justify-between">
                            <span>Subtotal:</span>
                            <span className="text-slate-200">${cartSubtotal.toFixed(2)}</span>
                          </div>
                          {promoApplied && (
                            <div className="flex justify-between text-green-400">
                              <span>Promo Discount:</span>
                              <span>-${promoDiscount.toFixed(2)}</span>
                            </div>
                          )}
                          <div className="flex justify-between">
                            <span>Estimated Tax (5%):</span>
                            <span className="text-slate-200">${estimatedTax.toFixed(2)}</span>
                          </div>
                          <div className="flex justify-between text-sm text-white font-sans font-black border-t border-slate-800/80 pt-3">
                            <span>Total Due:</span>
                            <span className="text-blue-400">${cartTotal.toFixed(2)}</span>
                          </div>
                        </div>

                        {checkoutStep === "cart" ? (
                          <button
                            onClick={() => {
                              if (!user) {
                                alert("Please log in to complete checkout!");
                              } else {
                                setCheckoutStep("payment");
                              }
                            }}
                            className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm rounded-xl transition-all shadow-md active:scale-95"
                          >
                            Proceed to Payment
                          </button>
                        ) : (
                          // Payment Method Selector
                          <div className="space-y-4 pt-3 border-t border-slate-800">
                            <h4 className="text-xs font-mono font-bold text-slate-400 uppercase tracking-wider mb-2">
                              Choose Payment Method
                            </h4>
                            <div className="grid grid-cols-2 gap-2 text-xs font-semibold">
                              {["Stripe", "PayPal", "Mastercard", "Visa", "Google Pay", "Apple Pay"].map((method) => (
                                <button
                                  key={method}
                                  type="button"
                                  onClick={() => setSelectedPaymentMethod(method)}
                                  className={`p-2.5 rounded-lg border text-center transition-all ${
                                    selectedPaymentMethod === method
                                      ? "bg-blue-600/10 text-blue-400 border-blue-500/50"
                                      : "bg-[#121824] text-slate-400 border-slate-800 hover:text-white"
                                  }`}
                                >
                                  {method}
                                </button>
                              ))}
                            </div>

                            <button
                              onClick={handleCheckoutProcess}
                              className="w-full py-3 bg-green-600 hover:bg-green-500 text-white font-bold text-sm rounded-xl transition-all shadow-md active:scale-95 flex items-center justify-center gap-1.5"
                            >
                              Authorize & Complete ${cartTotal.toFixed(2)}
                            </button>

                            <button
                              onClick={() => setCheckoutStep("cart")}
                              className="w-full py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs rounded-lg"
                            >
                              ← Back to Cart Items
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </motion.div>
          )}

          {/* TAB 4: MY LIBRARY */}
          {activeTab === "library" && (
            <motion.div
              key="library-tab"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-8"
            >
              <div className="border-b border-[#1c2434] pb-4">
                <h1 className="text-3xl sm:text-4xl font-sans font-black tracking-tight text-white">
                  YOUR GAME LIBRARY
                </h1>
                <p className="text-xs sm:text-sm text-slate-400 mt-1">
                  Access purchased licenses, copy product keys, and pull down download links for your active gaming systems.
                </p>
              </div>

              {purchasedLibrary.length === 0 ? (
                <div className="bg-[#0f1422] p-12 text-center rounded-2xl border border-slate-800">
                  <Key className="h-12 w-12 text-slate-600 mx-auto mb-3" />
                  <p className="text-sm text-slate-400 font-sans">You don't own any digital licenses yet.</p>
                  <button
                    onClick={() => setActiveTab("store")}
                    className="mt-4 px-4 py-2 bg-blue-600 text-white font-bold text-xs rounded-lg hover:bg-blue-500"
                  >
                    Go to Store
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {purchasedLibrary.map((item) => (
                    <div
                      key={item.purchaseId}
                      className="bg-[#0f1422] border border-[#1e293b] rounded-2xl p-5 flex gap-4"
                    >
                      <img src={item.game.coverImage} alt={item.game.title} referrerPolicy="no-referrer" className="w-16 h-24 object-cover rounded-lg flex-shrink-0 border border-slate-800" />
                      
                      <div className="flex-grow min-w-0 flex flex-col justify-between">
                        <div>
                          <div className="flex justify-between items-center mb-1">
                            <span className="text-[9px] font-mono uppercase bg-blue-900/10 text-blue-400 px-2 py-0.5 rounded font-bold">
                              {item.game.platforms}
                            </span>
                            <span className="text-[10px] text-slate-500 font-mono">
                              {new Date(item.purchasedAt).toLocaleDateString()}
                            </span>
                          </div>
                          <h4 className="text-base font-bold text-white truncate mb-2">{item.game.title}</h4>
                          
                          {/* License key display */}
                          <div className="flex items-center gap-1.5 bg-[#0b0e14] px-2.5 py-1.5 rounded border border-slate-800 w-fit">
                            <Key className="h-3 w-3 text-amber-500" />
                            <span className="font-mono text-[10px] font-semibold text-slate-300 select-all" title="Click to copy license key">
                              {item.licenseKey}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center justify-between border-t border-slate-800/80 pt-3 mt-4 text-xs font-mono">
                          <span className="text-slate-500 font-semibold uppercase">Status: {item.status}</span>
                          <a
                            href={item.game.fileUrl || `https://example.com/download/${item.game.id}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-1 font-bold text-blue-400 hover:text-white"
                          >
                            <Download className="h-4 w-4" /> Download
                          </a>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          )}

          {/* TAB 5: WISHLIST */}
          {activeTab === "wishlist" && (
            <motion.div
              key="wishlist-tab"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-8"
            >
              <div className="border-b border-[#1c2434] pb-4">
                <h1 className="text-3xl sm:text-4xl font-sans font-black tracking-tight text-white">
                  YOUR WISHLIST
                </h1>
                <p className="text-xs sm:text-sm text-slate-400 mt-1">
                  Bookmarks and planned purchases. Quick action to add to your active cart.
                </p>
              </div>

              {wishlistIds.length === 0 ? (
                <div className="bg-[#0f1422] p-12 text-center rounded-2xl border border-slate-800">
                  <Heart className="h-12 w-12 text-slate-600 mx-auto mb-3" />
                  <p className="text-sm text-slate-400 font-sans">Your wishlist is currently empty.</p>
                  <button
                    onClick={() => setActiveTab("store")}
                    className="mt-4 px-4 py-2 bg-blue-600 text-white font-bold text-xs rounded-lg hover:bg-blue-500"
                  >
                    Browse Catalog
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {games
                    .filter((g) => wishlistIds.includes(g.id))
                    .map((game) => (
                      <GameCard
                        key={game.id}
                        game={game}
                        onViewDetails={setSelectedGame}
                        onAddToCart={handleAddToCart}
                        isInCart={isInCart}
                        onToggleWishlist={handleToggleWishlist}
                        isWishlisted={true}
                      />
                    ))}
                </div>
              )}
            </motion.div>
          )}

          {/* TAB 6: ACCOUNT PROFILE & SETTINGS */}
          {activeTab === "profile" && user && (
            <motion.div
              key="profile-tab"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="max-w-2xl mx-auto bg-[#0f1422] border border-[#1e293b] rounded-2xl p-6 sm:p-8 space-y-6"
            >
              <div className="flex flex-col sm:flex-row items-center gap-6 border-b border-[#1c2434] pb-6">
                <img
                  src={user.photoUrl || `https://api.dicebear.com/7.x/bottts/svg?seed=${user.uid}`}
                  alt={user.displayName || "User"}
                  referrerPolicy="no-referrer"
                  className="w-20 h-20 rounded-full border-2 border-blue-500 object-cover"
                />
                <div className="text-center sm:text-left">
                  <h2 className="text-2xl font-sans font-black text-white">
                    {user.displayName || user.email.split("@")[0]}
                  </h2>
                  <p className="text-xs font-mono text-slate-400 mt-1 flex items-center justify-center sm:justify-start gap-1.5">
                    <Mail className="h-3.5 w-3.5" /> {user.email}
                  </p>
                  <div className="flex gap-2.5 mt-2.5 justify-center sm:justify-start">
                    <span className="px-2.5 py-0.5 bg-[#0b0e14] border border-[#1c2434] text-xs font-mono uppercase text-slate-500 rounded">
                      ID Linked: {user.uid.substring(0, 8)}...
                    </span>
                    <span className="px-2.5 py-0.5 bg-blue-900/10 border border-blue-900/20 text-xs font-mono font-bold uppercase text-blue-400 rounded">
                      Role: {user.role}
                    </span>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="text-sm font-black text-slate-200 uppercase tracking-wider mb-4 font-mono">
                  Marketplace Accounts Information
                </h3>
                <div className="space-y-3 text-xs sm:text-sm font-mono text-slate-400">
                  <div className="flex justify-between py-2 border-b border-slate-800">
                    <span>Registered Status:</span>
                    <span className="text-slate-200">Active</span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-slate-800">
                    <span>Purchased Licenses:</span>
                    <span className="text-slate-200">{purchasedLibrary.length} Games</span>
                  </div>
                  <div className="flex justify-between py-2">
                    <span>Wishlisted Items:</span>
                    <span className="text-slate-200">{wishlistIds.length} Games</span>
                  </div>
                </div>
              </div>

              <div className="flex justify-center pt-4">
                <button
                  onClick={handleLogout}
                  className="px-6 py-2.5 bg-red-600/10 border border-red-500/20 hover:bg-red-500/15 text-red-400 font-bold text-xs uppercase tracking-wider rounded-xl transition-all"
                >
                  Log Out of CYPHER Account
                </button>
              </div>
            </motion.div>
          )}

          {/* TAB 7: ADMIN DASHBOARD */}
          {activeTab === "admin" && user?.role === "admin" && (
            <motion.div
              key="admin-tab"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
            >
              <AdminPanel
                user={user}
                gamesList={games}
                onRefreshGames={loadStoreContent}
              />
            </motion.div>
          )}

        </AnimatePresence>
      </main>

      {/* Footer component */}
      <Footer />

      {/* Game Detail View Modal */}
      {selectedGame && (
        <GameDetailsModal
          game={selectedGame}
          user={user}
          onClose={() => setSelectedGame(null)}
          onAddToCart={handleAddToCart}
          isInCart={isInCart}
          onPurchaseSingle={(g) => {
            setSelectedGame(null);
            handleAddToCart(g);
          }}
        />
      )}

      {/* Live Support Floating Chat */}
      <SupportChat user={user} />

      {/* Universal Notifications Modal Overlay */}
      {showNotificationsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="bg-[#0f1422] border border-[#1e293b] rounded-2xl max-w-lg w-full p-6 shadow-2xl relative font-sans">
            <button
              onClick={() => setShowNotificationsModal(false)}
              className="absolute top-4 right-4 text-slate-500 hover:text-white transition-all"
            >
              <X className="h-5 w-5" />
            </button>
            
            <h3 className="text-slate-200 font-extrabold uppercase tracking-wider mb-4 font-sans text-sm flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-[#00f2fe]" />
              Account Alerts & Updates
            </h3>

            <div className="space-y-3 max-h-[320px] overflow-y-auto pr-1">
              {notificationsList.length === 0 ? (
                <p className="text-xs text-slate-500 font-mono py-8 text-center">No alerts in your inbox yet.</p>
              ) : (
                notificationsList.map((notif) => (
                  <div key={notif.id} className="bg-[#0c111c] border border-slate-800 p-3.5 rounded-xl">
                    <span className="text-[9px] font-mono text-slate-500 block mb-1">
                      {new Date(notif.createdAt).toLocaleDateString()}
                    </span>
                    <h4 className="text-xs font-extrabold text-slate-200">{notif.title}</h4>
                    <p className="text-xs text-slate-400 mt-1 leading-relaxed">{notif.content}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
