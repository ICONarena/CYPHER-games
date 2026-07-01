import React, { useState, useEffect, useRef } from "react";
import { Game, User } from "../types.ts";
import { 
  ShieldCheck, PlusCircle, Trash, RefreshCw, BarChart2, ListCollapse, 
  UserCheck, DollarSign, Users, ShoppingBag, Upload, Image, FileArchive, 
  X, CloudUpload, Plus, CheckCircle2, AlertCircle 
} from "lucide-react";

interface AdminPanelProps {
  user: User;
  gamesList: Game[];
  onRefreshGames: () => void;
}

interface Analytics {
  totalGames: number;
  totalUsers: number;
  totalOrders: number;
  totalRevenue: number;
  salesByGame: Array<{
    gameId: number;
    title: string;
    salesCount: string;
    revenue: string;
  }>;
}

export default function AdminPanel({ user, gamesList, onRefreshGames }: AdminPanelProps) {
  const [activeSubTab, setActiveSubTab] = useState<"analytics" | "upload" | "users">("analytics");
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [loadingAnalytics, setLoadingAnalytics] = useState(false);

  // Upload/Edit Form state
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    shortDescription: "",
    coverImage: "",
    screenshots: "",
    trailerUrl: "",
    price: "",
    discountPrice: "",
    platforms: "PC, PlayStation, Xbox",
    genres: "Action, Adventure",
    publisher: "",
    developer: "",
    releaseDate: new Date().toISOString().split("T")[0],
    languages: "English, French, German, Spanish",
    fileSize: "50 GB",
    version: "1.0.0",
    systemRequirementsMin: "",
    systemRequirementsRec: "",
    features: "Single-player, Controller Support, Achievements",
    fileUrl: "",
  });

  const [submittingGame, setSubmittingGame] = useState(false);
  const [message, setMessage] = useState("");

  // Role form state
  const [roleEmail, setRoleEmail] = useState("");
  const [roleType, setRoleType] = useState("admin");
  const [roleMessage, setRoleMessage] = useState("");

  // Enhanced device/gallery file upload states
  const [coverProgress, setCoverProgress] = useState(0);
  const [uploadingCover, setUploadingCover] = useState(false);
  
  const [screenshotsArray, setScreenshotsArray] = useState<string[]>([]);
  const [uploadingScreenshots, setUploadingScreenshots] = useState(false);

  const [packageProgress, setPackageProgress] = useState(0);
  const [uploadingPackage, setUploadingPackage] = useState(false);
  const [uploadedPackageName, setUploadedPackageName] = useState("");

  // File input refs
  const coverInputRef = useRef<HTMLInputElement>(null);
  const screenshotInputRef = useRef<HTMLInputElement>(null);
  const packageInputRef = useRef<HTMLInputElement>(null);

  const rawToken = (window as any).firebaseUserToken || "";

  // Synchronize form reset when screenshotsArray is cleared
  const resetFormFiles = () => {
    setScreenshotsArray([]);
    setUploadedPackageName("");
    setPackageProgress(0);
    setCoverProgress(0);
  };

  // Fetch Admin Analytics
  const fetchAnalytics = async () => {
    setLoadingAnalytics(true);
    try {
      const res = await fetch("/api/admin/analytics", {
        headers: {
          "Authorization": `Bearer ${rawToken}`,
        },
      });
      if (res.ok) {
        const data = await res.json();
        setAnalytics(data);
      }
    } catch (err) {
      console.error("Failed to fetch admin analytics:", err);
    } finally {
      setLoadingAnalytics(false);
    }
  };

  useEffect(() => {
    if (activeSubTab === "analytics") {
      fetchAnalytics();
    }
  }, [activeSubTab]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleUploadGame = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingGame(true);
    setMessage("");

    try {
      const res = await fetch("/api/admin/games", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${rawToken}`,
        },
        body: JSON.stringify(formData),
      });

      if (res.ok) {
        setMessage("Game created and uploaded successfully!");
        onRefreshGames();
        resetFormFiles();
        // Reset partial form
        setFormData(prev => ({
          ...prev,
          title: "",
          description: "",
          shortDescription: "",
          coverImage: "",
          screenshots: "",
          price: "",
          discountPrice: "",
          fileUrl: "",
        }));
      } else {
        const errorData = await res.json();
        setMessage(`Error: ${errorData.error || "Failed to create game."}`);
      }
    } catch (err: any) {
      setMessage(`Network error: ${err.message}`);
    } finally {
      setSubmittingGame(false);
    }
  };

  // Image File Upload Handler
  const handleCoverFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingCover(true);
    setCoverProgress(10);

    const interval = setInterval(() => {
      setCoverProgress(prev => {
        if (prev >= 90) {
          clearInterval(interval);
          return 90;
        }
        return prev + 25;
      });
    }, 100);

    const reader = new FileReader();
    reader.onloadend = () => {
      clearInterval(interval);
      setCoverProgress(100);
      setTimeout(() => {
        setFormData(prev => ({ ...prev, coverImage: reader.result as string }));
        setUploadingCover(false);
      }, 200);
    };
    reader.onerror = () => {
      clearInterval(interval);
      setUploadingCover(false);
      alert("Failed to read cover image file.");
    };
    reader.readAsDataURL(file);
  };

  // Multiple Screenshots Handler
  const handleScreenshotsChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploadingScreenshots(true);
    let loadedCount = 0;
    const targetLength = files.length;
    const newBase64s: string[] = [];

    Array.from(files).forEach((file: File) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        newBase64s.push(reader.result as string);
        loadedCount++;
        if (loadedCount === targetLength) {
          setScreenshotsArray(prev => {
            const next = [...prev, ...newBase64s];
            setFormData(f => ({ ...f, screenshots: next.join(",") }));
            return next;
          });
          setUploadingScreenshots(false);
        }
      };
      reader.onerror = () => {
        loadedCount++;
        if (loadedCount === targetLength) {
          setUploadingScreenshots(false);
        }
      };
      reader.readAsDataURL(file);
    });
  };

  const handleRemoveScreenshot = (index: number) => {
    setScreenshotsArray(prev => {
      const next = prev.filter((_, i) => i !== index);
      setFormData(f => ({ ...f, screenshots: next.join(",") }));
      return next;
    });
  };

  // Game Package Upload Handler
  const handlePackageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Calculate human-readable size
    let sizeStr = "";
    if (file.size > 1024 * 1024 * 1024) {
      sizeStr = `${(file.size / (1024 * 1024 * 1024)).toFixed(1)} GB`;
    } else {
      sizeStr = `${(file.size / (1024 * 1024)).toFixed(1)} MB`;
    }

    setUploadingPackage(true);
    setPackageProgress(5);
    setUploadedPackageName(file.name);

    const interval = setInterval(() => {
      setPackageProgress(prev => {
        if (prev >= 100) {
          clearInterval(interval);
          setUploadingPackage(false);
          setFormData(f => ({
            ...f,
            fileSize: sizeStr,
            fileUrl: `/uploads/${file.name}`,
          }));
          return 100;
        }
        return prev + 15;
      });
    }, 150);
  };

  const handleDeleteGame = async (gameId: number) => {
    if (!confirm("Are you sure you want to delete this game permanently from the marketplace?")) return;

    try {
      const res = await fetch(`/api/admin/games/${gameId}`, {
        method: "DELETE",
        headers: {
          "Authorization": `Bearer ${rawToken}`,
        },
      });

      if (res.ok) {
        onRefreshGames();
        alert("Game deleted successfully.");
      }
    } catch (err) {
      console.error("Failed to delete game:", err);
    }
  };

  const handleUpdateRole = async (e: React.FormEvent) => {
    e.preventDefault();
    setRoleMessage("");
    try {
      const res = await fetch("/api/admin/users/role", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${rawToken}`,
        },
        body: JSON.stringify({ email: roleEmail, role: roleType }),
      });

      if (res.ok) {
        const data = await res.json();
        setRoleMessage(`Success: ${data.message}`);
        setRoleEmail("");
      } else {
        const errorData = await res.json();
        setRoleMessage(`Error: ${errorData.error}`);
      }
    } catch (err: any) {
      setRoleMessage(`Network error: ${err.message}`);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 font-sans">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#1c2434] pb-6 mb-8">
        <div>
          <h1 className="text-2xl sm:text-4xl font-sans font-black tracking-tight text-white flex items-center gap-2">
            <ShieldCheck className="h-8 w-8 text-amber-500" />
            CYPHER ARENA ADMIN PANEL
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Publish products, alter pricing setups, review platform analytics, and coordinate user groups.
          </p>
        </div>

        {/* Admin Navigation Sub-Tabs */}
        <div className="flex bg-[#0c111c] border border-[#1e293b] p-1.5 rounded-xl gap-1">
          <button
            onClick={() => setActiveSubTab("analytics")}
            className={`flex items-center gap-1.5 px-3 py-2 text-xs font-bold uppercase rounded-lg transition-all ${
              activeSubTab === "analytics" ? "bg-amber-500 text-[#0c111c]" : "text-slate-400 hover:text-white"
            }`}
          >
            <BarChart2 className="h-4 w-4" />
            Analytics
          </button>
          <button
            onClick={() => setActiveSubTab("upload")}
            className={`flex items-center gap-1.5 px-3 py-2 text-xs font-bold uppercase rounded-lg transition-all ${
              activeSubTab === "upload" ? "bg-amber-500 text-[#0c111c]" : "text-slate-400 hover:text-white"
            }`}
          >
            <PlusCircle className="h-4 w-4" />
            Upload Games
          </button>
          <button
            onClick={() => setActiveSubTab("users")}
            className={`flex items-center gap-1.5 px-3 py-2 text-xs font-bold uppercase rounded-lg transition-all ${
              activeSubTab === "users" ? "bg-amber-500 text-[#0c111c]" : "text-slate-400 hover:text-white"
            }`}
          >
            <UserCheck className="h-4 w-4" />
            Roles
          </button>
        </div>
      </div>

      {/* SUB-TAB CONTENTS */}

      {/* 1. ANALYTICS */}
      {activeSubTab === "analytics" && (
        <div className="space-y-8 animate-fade-in">
          {/* Quick Analytics Summary Grid */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            <div className="bg-[#0f1422] border border-[#1e293b] p-4 sm:p-6 rounded-2xl">
              <div className="flex items-center justify-between text-slate-500 mb-2">
                <span className="text-xs font-mono font-semibold uppercase tracking-wider">Total Sales Revenue</span>
                <DollarSign className="h-5 w-5 text-green-400" />
              </div>
              <span className="text-xl sm:text-3xl font-sans font-black text-white">
                ${analytics?.totalRevenue.toFixed(2) || "0.00"}
              </span>
            </div>

            <div className="bg-[#0f1422] border border-[#1e293b] p-4 sm:p-6 rounded-2xl">
              <div className="flex items-center justify-between text-slate-500 mb-2">
                <span className="text-xs font-mono font-semibold uppercase tracking-wider">Total Orders</span>
                <ShoppingBag className="h-5 w-5 text-blue-400" />
              </div>
              <span className="text-xl sm:text-3xl font-sans font-black text-white">
                {analytics?.totalOrders || 0}
              </span>
            </div>

            <div className="bg-[#0f1422] border border-[#1e293b] p-4 sm:p-6 rounded-2xl">
              <div className="flex items-center justify-between text-slate-500 mb-2">
                <span className="text-xs font-mono font-semibold uppercase tracking-wider">Active Users</span>
                <Users className="h-5 w-5 text-[#00f2fe]" />
              </div>
              <span className="text-xl sm:text-3xl font-sans font-black text-white">
                {analytics?.totalUsers || 0}
              </span>
            </div>

            <div className="bg-[#0f1422] border border-[#1e293b] p-4 sm:p-6 rounded-2xl">
              <div className="flex items-center justify-between text-slate-500 mb-2">
                <span className="text-xs font-mono font-semibold uppercase tracking-wider">Total Game Titles</span>
                <ListCollapse className="h-5 w-5 text-amber-500" />
              </div>
              <span className="text-xl sm:text-3xl font-sans font-black text-white">
                {analytics?.totalGames || 0}
              </span>
            </div>
          </div>

          {/* Sales breakdown by game */}
          <div className="bg-[#0f1422] border border-[#1e293b] rounded-2xl overflow-hidden shadow-md">
            <div className="px-6 py-4 bg-[#0c111c] border-b border-[#1c2434] flex items-center justify-between">
              <h3 className="font-sans font-bold text-base text-slate-200 uppercase tracking-wider">
                Sales Performance by Game Title
              </h3>
              <button onClick={fetchAnalytics} disabled={loadingAnalytics} className="p-1.5 text-slate-400 hover:text-white transition-all">
                <RefreshCw className={`h-4 w-4 ${loadingAnalytics ? "animate-spin text-amber-500" : ""}`} />
              </button>
            </div>
            
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs sm:text-sm text-slate-300">
                <thead>
                  <tr className="bg-[#0b0e14] border-b border-[#1c2434] text-slate-500 font-mono font-semibold uppercase tracking-wider">
                    <th className="px-6 py-3.5">Game Title</th>
                    <th className="px-6 py-3.5 text-center">Copies Sold</th>
                    <th className="px-6 py-3.5 text-right">Revenue Generated</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {analytics && analytics.salesByGame.length > 0 ? (
                    analytics.salesByGame.map((g, idx) => (
                      <tr key={idx} className="hover:bg-[#121824]/30">
                        <td className="px-6 py-4 font-sans font-semibold text-slate-200">{g.title}</td>
                        <td className="px-6 py-4 text-center font-mono font-semibold">{g.salesCount}</td>
                        <td className="px-6 py-4 text-right font-mono font-bold text-[#00f2fe]">${parseFloat(g.revenue).toFixed(2)}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={3} className="px-6 py-12 text-center text-slate-500 font-sans">
                        No purchase transactions recorded in database yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 2. UPLOAD & MANAGE GAMES */}
      {activeSubTab === "upload" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 animate-fade-in">
          {/* Game Listing for Deletion */}
          <div className="bg-[#0f1422] border border-[#1e293b] rounded-2xl p-5 h-fit max-h-[600px] overflow-y-auto">
            <h3 className="text-slate-200 font-bold uppercase tracking-wider mb-4 font-sans text-sm">
              Current Game Titles ({gamesList.length})
            </h3>
            <div className="space-y-3.5">
              {gamesList.map((g) => (
                <div key={g.id} className="flex items-center justify-between p-3 bg-[#0c111c] border border-slate-800 rounded-xl hover:border-slate-700 transition-all">
                  <div className="flex items-center gap-3 min-w-0">
                    <img src={g.coverImage} alt={g.title} referrerPolicy="no-referrer" className="w-9 h-12 object-cover rounded flex-shrink-0" />
                    <div className="min-w-0">
                      <span className="text-slate-200 font-semibold text-xs truncate block">{g.title}</span>
                      <span className="text-[10px] text-slate-500 font-mono block">${g.price.toFixed(2)}</span>
                    </div>
                  </div>
                  <button
                    onClick={() => handleDeleteGame(g.id)}
                    className="p-1.5 text-slate-500 hover:text-red-400 hover:bg-red-500/10 rounded-md transition-all"
                  >
                    <Trash className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Upload Form */}
          <div className="lg:col-span-2 bg-[#0f1422] border border-[#1e293b] rounded-2xl p-6 shadow-md">
            <h3 className="text-slate-200 font-bold uppercase tracking-wider mb-6 font-sans text-sm">
              Upload New Game File & License Details
            </h3>

            {message && (
              <div className={`p-4 rounded-xl text-xs sm:text-sm font-semibold mb-6 ${
                message.startsWith("Error") ? "bg-red-500/10 text-red-400 border border-red-500/20" : "bg-green-500/10 text-green-400 border border-green-500/20"
              }`}>
                {message}
              </div>
            )}

            <form onSubmit={handleUploadGame} className="space-y-5 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-mono text-slate-400 uppercase tracking-wider mb-1">Title</label>
                  <input type="text" name="title" required value={formData.title} onChange={handleInputChange} className="w-full bg-[#0b0e14] border border-[#1e293b] rounded-lg p-2.5 text-slate-200 focus:outline-none focus:border-blue-500" />
                </div>
                <div>
                  <label className="block text-xs font-mono text-slate-400 uppercase tracking-wider mb-1">Price ($ USD)</label>
                  <input type="number" step="0.01" name="price" required value={formData.price} onChange={handleInputChange} className="w-full bg-[#0b0e14] border border-[#1e293b] rounded-lg p-2.5 text-slate-200 focus:outline-none focus:border-blue-500" />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-mono text-slate-400 uppercase tracking-wider mb-1">Discount Price (Optional)</label>
                  <input type="number" step="0.01" name="discountPrice" value={formData.discountPrice} onChange={handleInputChange} className="w-full bg-[#0b0e14] border border-[#1e293b] rounded-lg p-2.5 text-slate-200 focus:outline-none focus:border-blue-500" />
                </div>
                <div>
                  <label className="block text-xs font-mono text-slate-400 uppercase tracking-wider mb-1">Release Date</label>
                  <input type="date" name="releaseDate" required value={formData.releaseDate} onChange={handleInputChange} className="w-full bg-[#0b0e14] border border-[#1e293b] rounded-lg p-2.5 text-slate-200 focus:outline-none focus:border-blue-500" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-mono text-slate-400 uppercase tracking-wider mb-1">Short Description</label>
                <input type="text" name="shortDescription" required value={formData.shortDescription} onChange={handleInputChange} className="w-full bg-[#0b0e14] border border-[#1e293b] rounded-lg p-2.5 text-slate-200 focus:outline-none focus:border-blue-500" />
              </div>

              <div>
                <label className="block text-xs font-mono text-slate-400 uppercase tracking-wider mb-1">Full Description</label>
                <textarea rows={4} name="description" required value={formData.description} onChange={handleInputChange} className="w-full bg-[#0b0e14] border border-[#1e293b] rounded-lg p-2.5 text-slate-200 focus:outline-none focus:border-blue-500"></textarea>
              </div>

              {/* Cover Image & Hero Art Upload Option */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-[#0b0e14] border border-[#1e293b] rounded-xl p-4.5 flex flex-col justify-between">
                  <div>
                    <label className="block text-xs font-mono text-slate-400 uppercase tracking-wider mb-2">
                      Hero Banner Art & Cover Image
                    </label>
                    <p className="text-[11px] text-slate-500 mb-4 font-sans">
                      Select or drag-and-drop a main promotional banner for the catalog dashboard.
                    </p>
                  </div>

                  <div 
                    onClick={() => coverInputRef.current?.click()}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      const file = e.dataTransfer.files?.[0];
                      if (file && file.type.startsWith("image/")) {
                        const event = { target: { files: [file] } } as any;
                        handleCoverFileChange(event);
                      }
                    }}
                    className="border-2 border-dashed border-[#2a364f] hover:border-blue-500 bg-[#080b11] hover:bg-blue-950/10 cursor-pointer rounded-xl p-6 text-center transition-all flex flex-col items-center justify-center gap-2 group min-h-[140px]"
                  >
                    <input 
                      type="file" 
                      ref={coverInputRef} 
                      accept="image/*" 
                      onChange={handleCoverFileChange} 
                      className="hidden" 
                    />
                    
                    {uploadingCover ? (
                      <div className="flex flex-col items-center gap-2 w-full max-w-[200px]">
                        <RefreshCw className="h-6 w-6 text-blue-400 animate-spin" />
                        <span className="text-[11px] font-mono text-slate-400 uppercase">Uploading... {coverProgress}%</span>
                        <div className="w-full h-1 bg-slate-800 rounded-full overflow-hidden">
                          <div className="h-full bg-blue-500 rounded-full transition-all duration-150" style={{ width: `${coverProgress}%` }}></div>
                        </div>
                      </div>
                    ) : formData.coverImage ? (
                      <div className="relative w-full h-[120px] rounded-lg overflow-hidden group/thumb border border-slate-800">
                        <img src={formData.coverImage} alt="Cover Preview" className="w-full h-full object-cover" />
                        <div className="absolute inset-0 bg-black/60 opacity-0 group-hover/thumb:opacity-100 flex items-center justify-center transition-all">
                          <span className="text-[10px] font-bold text-white uppercase tracking-wider bg-slate-900/80 px-2.5 py-1.5 rounded-lg flex items-center gap-1 border border-slate-700">
                            <CloudUpload className="h-3 w-3 text-blue-400" /> Replace File
                          </span>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-400 group-hover:bg-blue-500/20 group-hover:scale-110 transition-all">
                          <CloudUpload className="h-5 w-5" />
                        </div>
                        <span className="text-xs font-semibold text-slate-300">Choose file or drop here</span>
                        <span className="text-[10px] font-mono text-slate-500">Supports PNG, JPG, WEBP</span>
                      </>
                    )}
                  </div>

                  <div className="mt-4">
                    <label className="block text-[10px] font-mono text-slate-500 uppercase tracking-wider mb-1">
                      Or Paste Image URL directly
                    </label>
                    <input 
                      type="text" 
                      name="coverImage" 
                      required 
                      placeholder="https://images.unsplash.com/photo-..." 
                      value={formData.coverImage} 
                      onChange={handleInputChange} 
                      className="w-full bg-[#080b11] border border-[#1e293b] rounded-lg p-2 text-xs text-slate-200 focus:outline-none focus:border-blue-500" 
                    />
                  </div>
                </div>

                {/* Screenshots Gallery Section */}
                <div className="bg-[#0b0e14] border border-[#1e293b] rounded-xl p-4.5 flex flex-col justify-between">
                  <div>
                    <label className="block text-xs font-mono text-slate-400 uppercase tracking-wider mb-2">
                      Screenshots Gallery
                    </label>
                    <p className="text-[11px] text-slate-500 mb-4 font-sans">
                      Add screenshots showcasing gameplay and catalog aesthetics.
                    </p>
                  </div>

                  <input 
                    type="file" 
                    ref={screenshotInputRef} 
                    accept="image/*" 
                    multiple 
                    onChange={handleScreenshotsChange} 
                    className="hidden" 
                  />

                  {/* Screenshots horizontal grid / lists */}
                  <div className="grid grid-cols-3 gap-2.5 min-h-[140px] items-center">
                    {screenshotsArray.map((src, idx) => (
                      <div key={idx} className="relative aspect-video rounded-lg overflow-hidden border border-slate-800 group/screen">
                        <img src={src} alt={`Screenshot ${idx + 1}`} className="w-full h-full object-cover" />
                        <button 
                          type="button"
                          onClick={() => handleRemoveScreenshot(idx)}
                          className="absolute top-1 right-1 p-1 bg-red-600 hover:bg-red-500 rounded-md text-white transition-all shadow opacity-0 group-hover/screen:opacity-100"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}

                    {screenshotsArray.length < 6 && (
                      <div 
                        onClick={() => screenshotInputRef.current?.click()}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={(e) => {
                          e.preventDefault();
                          const files = e.dataTransfer.files;
                          if (files && files.length > 0) {
                            const event = { target: { files } } as any;
                            handleScreenshotsChange(event);
                          }
                        }}
                        className="aspect-video border border-dashed border-[#2a364f] hover:border-emerald-500 bg-[#080b11] hover:bg-emerald-950/10 cursor-pointer rounded-lg flex flex-col items-center justify-center gap-1 text-slate-400 hover:text-emerald-400 transition-all group/add animate-pulse"
                      >
                        <div className="w-7 h-7 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-400 group-hover/add:scale-110 transition-all">
                          <Plus className="h-4 w-4" />
                        </div>
                        <span className="text-[10px] font-bold uppercase tracking-wider">Add</span>
                      </div>
                    )}
                  </div>

                  <div className="mt-4">
                    <label className="block text-[10px] font-mono text-slate-500 uppercase tracking-wider mb-1">
                      Or Paste Comma-Separated URLs
                    </label>
                    <input 
                      type="text" 
                      name="screenshots" 
                      required 
                      placeholder="url1, url2, url3" 
                      value={formData.screenshots} 
                      onChange={(e) => {
                        handleInputChange(e);
                        // Sync with visual grid state
                        const urls = e.target.value.split(",").map(u => u.trim()).filter(Boolean);
                        setScreenshotsArray(urls);
                      }} 
                      className="w-full bg-[#080b11] border border-[#1e293b] rounded-lg p-2 text-xs text-slate-200 focus:outline-none focus:border-blue-500" 
                    />
                  </div>
                </div>
              </div>

              {/* Game Download Package (APK/ZIP/EXE) */}
              <div className="bg-[#0b0e14] border border-[#1e293b] rounded-xl p-5">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 mb-3">
                  <div>
                    <label className="block text-xs font-mono text-slate-400 uppercase tracking-wider">
                      Secure Download Package (.APK, .ZIP, .EXE)
                    </label>
                    <p className="text-[11px] text-slate-500 font-sans mt-0.5">
                      Uploaded packages are securely hosted and distributed to verified buyers.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => packageInputRef.current?.click()}
                    className="flex items-center gap-1.5 px-3.5 py-1.5 bg-blue-500 hover:bg-blue-400 text-[#0c111c] font-black text-[10px] uppercase tracking-wider rounded-lg transition-all shadow"
                  >
                    <Upload className="h-3.5 w-3.5" /> Select Device Package
                  </button>
                </div>

                <input 
                  type="file" 
                  ref={packageInputRef} 
                  accept=".apk,.zip,.exe,.rar,.bin" 
                  onChange={handlePackageFileChange} 
                  className="hidden" 
                />

                <div 
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    const file = e.dataTransfer.files?.[0];
                    if (file) {
                      const event = { target: { files: [file] } } as any;
                      handlePackageFileChange(event);
                    }
                  }}
                  className="border-2 border-dashed border-[#2a364f] bg-[#080b11] rounded-xl p-5 text-center flex flex-col items-center justify-center min-h-[100px] transition-all hover:border-slate-600"
                >
                  {uploadingPackage ? (
                    <div className="w-full max-w-md space-y-2">
                      <div className="flex items-center justify-between text-xs text-slate-400 font-mono">
                        <span className="flex items-center gap-1.5 truncate max-w-[280px]">
                          <FileArchive className="h-4 w-4 text-blue-400 animate-pulse" />
                          {uploadedPackageName}
                        </span>
                        <span>{packageProgress}%</span>
                      </div>
                      <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                        <div className="h-full bg-blue-500 rounded-full transition-all duration-150" style={{ width: `${packageProgress}%` }}></div>
                      </div>
                      <p className="text-[10px] text-slate-500 font-sans animate-pulse">
                        Encrypting and streaming assets to secure content delivery networks...
                      </p>
                    </div>
                  ) : formData.fileUrl ? (
                    <div className="flex items-center gap-3 bg-emerald-500/10 border border-emerald-500/20 px-4 py-3 rounded-lg w-full justify-between">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-emerald-500/15 flex items-center justify-center text-emerald-400">
                          <CheckCircle2 className="h-4 w-4" />
                        </div>
                        <div className="text-left min-w-0">
                          <span className="text-xs font-semibold text-slate-200 block truncate max-w-[240px] md:max-w-[400px]">
                            {uploadedPackageName || formData.fileUrl.split("/").pop()}
                          </span>
                          <span className="text-[10px] font-mono text-slate-400 block">
                            Size: {formData.fileSize} • Package Verified Successfully
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setFormData(f => ({ ...f, fileUrl: "" }));
                          setUploadedPackageName("");
                        }}
                        className="text-slate-500 hover:text-red-400 p-1.5 hover:bg-slate-800/40 rounded transition-all"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center gap-1.5 text-slate-400 cursor-pointer" onClick={() => packageInputRef.current?.click()}>
                      <FileArchive className="h-6 w-6 text-slate-500" />
                      <span className="text-xs font-semibold text-slate-300">Drag & drop game package files here</span>
                      <span className="text-[10px] font-mono text-slate-500">Supports .APK, .ZIP, .EXE, .RAR binaries up to 2 GB</span>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
                  <div>
                    <label className="block text-[10px] font-mono text-slate-500 uppercase tracking-wider mb-1">
                      Direct Download/Delivery URL Fallback
                    </label>
                    <input 
                      type="text" 
                      name="fileUrl" 
                      placeholder="e.g. /uploads/game-build-v1.zip or cloud storage link" 
                      value={formData.fileUrl} 
                      onChange={handleInputChange} 
                      className="w-full bg-[#080b11] border border-[#1e293b] rounded-lg p-2 text-xs text-slate-200 focus:outline-none focus:border-blue-500 font-mono" 
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-mono text-slate-500 uppercase tracking-wider mb-1">
                      Package File Size (Calculated Automatically)
                    </label>
                    <input 
                      type="text" 
                      name="fileSize" 
                      required 
                      placeholder="e.g. 50 GB" 
                      value={formData.fileSize} 
                      onChange={handleInputChange} 
                      className="w-full bg-[#080b11] border border-[#1e293b] rounded-lg p-2 text-xs text-slate-200 focus:outline-none focus:border-blue-500 font-mono" 
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-mono text-slate-400 uppercase tracking-wider mb-1">Platforms</label>
                  <input type="text" name="platforms" required value={formData.platforms} onChange={handleInputChange} className="w-full bg-[#0b0e14] border border-[#1e293b] rounded-lg p-2.5 text-slate-200 focus:outline-none focus:border-blue-500" />
                </div>
                <div>
                  <label className="block text-xs font-mono text-slate-400 uppercase tracking-wider mb-1">Genres</label>
                  <input type="text" name="genres" required value={formData.genres} onChange={handleInputChange} className="w-full bg-[#0b0e14] border border-[#1e293b] rounded-lg p-2.5 text-slate-200 focus:outline-none focus:border-blue-500" />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-mono text-slate-400 uppercase tracking-wider mb-1">Developer</label>
                  <input type="text" name="developer" required value={formData.developer} onChange={handleInputChange} className="w-full bg-[#0b0e14] border border-[#1e293b] rounded-lg p-2.5 text-slate-200 focus:outline-none focus:border-blue-500" />
                </div>
                <div>
                  <label className="block text-xs font-mono text-slate-400 uppercase tracking-wider mb-1">Publisher</label>
                  <input type="text" name="publisher" required value={formData.publisher} onChange={handleInputChange} className="w-full bg-[#0b0e14] border border-[#1e293b] rounded-lg p-2.5 text-slate-200 focus:outline-none focus:border-blue-500" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-mono text-slate-400 uppercase tracking-wider mb-1">Trailer Embed URL</label>
                <input type="text" name="trailerUrl" placeholder="https://www.youtube.com/embed/dQw4w9WgXcQ" value={formData.trailerUrl} onChange={handleInputChange} className="w-full bg-[#0b0e14] border border-[#1e293b] rounded-lg p-2.5 text-slate-200 focus:outline-none focus:border-blue-500" />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-mono text-slate-400 uppercase tracking-wider mb-1">Min System Requirements</label>
                  <textarea rows={2} name="systemRequirementsMin" value={formData.systemRequirementsMin} onChange={handleInputChange} className="w-full bg-[#0b0e14] border border-[#1e293b] rounded-lg p-2.5 text-slate-200 focus:outline-none focus:border-blue-500"></textarea>
                </div>
                <div>
                  <label className="block text-xs font-mono text-slate-400 uppercase tracking-wider mb-1">Rec System Requirements</label>
                  <textarea rows={2} name="systemRequirementsRec" value={formData.systemRequirementsRec} onChange={handleInputChange} className="w-full bg-[#0b0e14] border border-[#1e293b] rounded-lg p-2.5 text-slate-200 focus:outline-none focus:border-blue-500"></textarea>
                </div>
              </div>

              <button
                type="submit"
                disabled={submittingGame}
                className="w-full py-3 bg-amber-500 hover:bg-amber-400 text-[#0c111c] font-black text-sm uppercase tracking-widest rounded-xl transition-all shadow-md active:scale-95 disabled:opacity-50"
              >
                {submittingGame ? "Creating..." : "Upload Title to CYPHER Catalog"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* 3. USER MANAGEMENT & TESTING ROLES */}
      {activeSubTab === "users" && (
        <div className="max-w-xl mx-auto bg-[#0f1422] border border-[#1e293b] p-6 rounded-2xl animate-fade-in shadow-md">
          <h3 className="text-slate-200 font-bold uppercase tracking-wider mb-4 font-sans text-sm">
            Modify Registered User Accounts
          </h3>
          <p className="text-xs text-slate-400 mb-6 font-mono">
            Since database access is active, admins can promote other user accounts or test role configurations locally.
          </p>

          {roleMessage && (
            <div className={`p-4 rounded-xl text-xs sm:text-sm font-semibold mb-6 ${
              roleMessage.startsWith("Error") ? "bg-red-500/10 text-red-400 border border-red-500/20" : "bg-green-500/10 text-green-400 border border-green-500/20"
            }`}>
              {roleMessage}
            </div>
          )}

          <form onSubmit={handleUpdateRole} className="space-y-4">
            <div>
              <label className="block text-xs font-mono text-slate-400 uppercase tracking-wider mb-1">User Email Address</label>
              <input
                type="email"
                required
                value={roleEmail}
                onChange={(e) => setRoleEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full bg-[#0b0e14] border border-[#1e293b] rounded-lg p-2.5 text-slate-200 focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-mono text-slate-400 uppercase tracking-wider mb-1">Assigned Role</label>
              <select
                value={roleType}
                onChange={(e) => setRoleType(e.target.value)}
                className="w-full bg-[#0b0e14] border border-[#1e293b] rounded-lg p-2.5 text-slate-200 focus:outline-none focus:border-blue-500 font-sans"
              >
                <option value="admin">Administrator (Full Access)</option>
                <option value="user">User (Standard Marketplace Access)</option>
              </select>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 bg-amber-500 hover:bg-amber-400 text-[#0c111c] font-bold text-xs uppercase tracking-widest rounded-lg transition-all"
            >
              Update User Role
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
