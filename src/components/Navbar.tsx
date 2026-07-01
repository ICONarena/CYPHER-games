import React, { useState } from "react";
import { Search, ShoppingCart, Bell, User as UserIcon, LogOut, ShieldAlert, BookOpen, MessageSquare, Menu, X } from "lucide-react";
import { User, CartItem } from "../types.ts";

interface NavbarProps {
  user: User | null;
  onLogin: () => void;
  onLogout: () => void;
  cart: CartItem[];
  activeTab: string;
  setActiveTab: (tab: string) => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  unreadNotifications: number;
  onOpenNotifications: () => void;
}

export default function Navbar({
  user,
  onLogin,
  onLogout,
  cart,
  activeTab,
  setActiveTab,
  searchQuery,
  setSearchQuery,
  unreadNotifications,
  onOpenNotifications,
}: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = [
    { id: "store", label: "Store" },
    { id: "news", label: "News" },
    ...(user ? [{ id: "library", label: "My Library" }, { id: "wishlist", label: "Wishlist" }] : []),
  ];

  return (
    <nav className="sticky top-0 z-50 bg-[#0b0e14]/95 border-b border-[#1c2434] backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <div className="flex items-center gap-8">
            <div 
              className="flex items-center gap-2 cursor-pointer"
              onClick={() => { setActiveTab("store"); setSearchQuery(""); }}
            >
              <div className="w-9 h-9 bg-gradient-to-tr from-[#3b82f6] to-[#00f2fe] rounded-lg flex items-center justify-center font-black text-xl tracking-tighter text-white shadow-lg shadow-blue-500/20">
                C
              </div>
              <span className="font-sans font-black text-2xl tracking-widest text-white bg-clip-text">
                CYPHER<span className="text-[#00f2fe] text-xs align-super font-bold">ARENA</span>
              </span>
            </div>

            {/* Desktop Navigation */}
            <div className="hidden md:flex items-center space-x-1">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveTab(item.id);
                    setSearchQuery("");
                  }}
                  className={`px-4 py-2 rounded-md text-sm font-medium transition-all duration-200 ${
                    activeTab === item.id
                      ? "bg-[#1e293b] text-white shadow-inner border border-[#334155]/50"
                      : "text-slate-400 hover:text-white hover:bg-[#0f172a]/50"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {/* Search Bar - Desktop */}
          <div className="hidden lg:block flex-1 max-w-md mx-8">
            <div className="relative">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
              <input
                type="text"
                placeholder="Search games by title, genre, publisher..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  if (activeTab !== "store") setActiveTab("store");
                }}
                className="w-full pl-10 pr-4 py-2 bg-[#121824] border border-[#1e293b] rounded-lg text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-blue-500/80 focus:ring-1 focus:ring-blue-500/80 transition-all"
              />
            </div>
          </div>

          {/* User Controls */}
          <div className="hidden md:flex items-center space-x-4">
            {/* Search Toggle for Medium Screens */}
            <div className="lg:hidden relative max-w-xs">
              <input
                type="text"
                placeholder="Search..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  if (activeTab !== "store") setActiveTab("store");
                }}
                className="w-40 pl-8 pr-3 py-1.5 bg-[#121824] border border-[#1e293b] rounded-md text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:w-56 transition-all"
              />
              <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-500" />
            </div>

            {/* Cart Button */}
            <button
              onClick={() => setActiveTab("cart")}
              className={`relative p-2 rounded-full transition-all duration-200 ${
                activeTab === "cart"
                  ? "bg-blue-600/20 text-blue-400"
                  : "text-slate-400 hover:text-white hover:bg-[#121824]"
              }`}
            >
              <ShoppingCart className="h-5 w-5" />
              {cart.length > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-blue-500 text-[10px] font-bold text-white ring-2 ring-[#0b0e14]">
                  {cart.length}
                </span>
              )}
            </button>

            {/* Notifications */}
            {user && (
              <button
                onClick={onOpenNotifications}
                className="relative p-2 text-slate-400 hover:text-white hover:bg-[#121824] rounded-full transition-all"
              >
                <Bell className="h-5 w-5" />
                {unreadNotifications > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#ef4444] text-[10px] font-bold text-white ring-2 ring-[#0b0e14] animate-pulse">
                    {unreadNotifications}
                  </span>
                )}
              </button>
            )}

            {/* Admin Dashboard Entry */}
            {user?.role === "admin" && (
              <button
                onClick={() => setActiveTab("admin")}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold uppercase tracking-wider border border-amber-500/30 transition-all ${
                  activeTab === "admin"
                    ? "bg-amber-500/20 text-amber-400 border-amber-500/50"
                    : "bg-[#181105]/60 text-amber-500 hover:bg-amber-500/10"
                }`}
              >
                <ShieldAlert className="h-3.5 w-3.5" />
                Admin Panel
              </button>
            )}

            {/* Auth Button */}
            {user ? (
              <div className="flex items-center gap-3 pl-2 border-l border-[#1c2434]">
                <div className="flex items-center gap-2 cursor-pointer" onClick={() => setActiveTab("profile")}>
                  <img
                    src={user.photoUrl || `https://api.dicebear.com/7.x/bottts/svg?seed=${user.uid}`}
                    alt={user.displayName || "User"}
                    referrerPolicy="no-referrer"
                    className="w-8 h-8 rounded-full border border-blue-500/30 object-cover"
                  />
                  <div className="hidden lg:block text-left">
                    <div className="text-xs font-semibold text-slate-200 line-clamp-1 max-w-[100px]">
                      {user.displayName || user.email.split("@")[0]}
                    </div>
                    <div className="text-[10px] text-slate-500 font-mono capitalize">{user.role}</div>
                  </div>
                </div>
                <button
                  onClick={onLogout}
                  title="Logout"
                  className="p-1.5 text-slate-500 hover:text-red-400 hover:bg-red-500/10 rounded-md transition-all"
                >
                  <LogOut className="h-4.5 w-4.5" />
                </button>
              </div>
            ) : (
              <button
                onClick={onLogin}
                className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-blue-600 to-[#00f2fe] text-white text-sm font-semibold rounded-lg hover:shadow-lg hover:shadow-blue-500/20 active:scale-95 transition-all"
              >
                <UserIcon className="h-4 w-4" />
                Log In
              </button>
            )}
          </div>

          {/* Mobile hamburger menu */}
          <div className="flex items-center space-x-2 md:hidden">
            <button
              onClick={() => setActiveTab("cart")}
              className="relative p-2 text-slate-400 hover:text-white"
            >
              <ShoppingCart className="h-5 w-5" />
              {cart.length > 0 && (
                <span className="absolute top-0 right-0 h-4 w-4 bg-blue-500 rounded-full flex items-center justify-center text-[9px] text-white font-bold">
                  {cart.length}
                </span>
              )}
            </button>
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 text-slate-400 hover:text-white focus:outline-none"
            >
              {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-[#0c111d] border-b border-[#1c2434] px-4 pt-2 pb-4 space-y-2">
          {/* Mobile Search */}
          <div className="relative my-3">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
            <input
              type="text"
              placeholder="Search games..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (activeTab !== "store") setActiveTab("store");
              }}
              className="w-full pl-10 pr-4 py-2 bg-[#121824] border border-[#1e293b] rounded-md text-sm text-slate-200 placeholder-slate-500"
            />
          </div>

          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => {
                setActiveTab(item.id);
                setMobileMenuOpen(false);
                setSearchQuery("");
              }}
              className={`block w-full text-left px-3 py-2 rounded-md text-base font-medium ${
                activeTab === item.id
                  ? "bg-blue-600/20 text-blue-400"
                  : "text-slate-400 hover:text-white hover:bg-[#121824]"
              }`}
            >
              {item.label}
            </button>
          ))}

          {user && (
            <>
              <button
                onClick={() => {
                  setActiveTab("profile");
                  setMobileMenuOpen(false);
                }}
                className={`block w-full text-left px-3 py-2 rounded-md text-base font-medium ${
                  activeTab === "profile" ? "bg-blue-600/20 text-blue-400" : "text-slate-400 hover:text-white"
                }`}
              >
                Account Settings
              </button>
              {user.role === "admin" && (
                <button
                  onClick={() => {
                    setActiveTab("admin");
                    setMobileMenuOpen(false);
                  }}
                  className="block w-full text-left px-3 py-2 text-amber-500 font-bold hover:bg-amber-500/10"
                >
                  Admin Panel
                </button>
              )}
              <button
                onClick={() => {
                  onLogout();
                  setMobileMenuOpen(false);
                }}
                className="block w-full text-left px-3 py-2 text-red-400 font-medium hover:bg-red-500/10"
              >
                Log Out
              </button>
            </>
          )}

          {!user && (
            <button
              onClick={() => {
                onLogin();
                setMobileMenuOpen(false);
              }}
              className="w-full mt-2 flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 text-white font-semibold rounded-md"
            >
              <UserIcon className="h-4 w-4" />
              Log In
            </button>
          )}
        </div>
      )}
    </nav>
  );
}
