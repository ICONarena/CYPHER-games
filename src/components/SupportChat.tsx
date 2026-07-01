import React, { useState, useEffect, useRef } from "react";
import { MessageSquare, X, Send, Bot, Headset } from "lucide-react";
import { ChatMessage, User } from "../types.ts";
import { motion, AnimatePresence } from "motion/react";

interface SupportChatProps {
  user: User | null;
}

export default function SupportChat({ user }: SupportChatProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState("");
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Scroll to bottom helper
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [messages, isOpen]);

  // Fetch or load initial messages from backend
  useEffect(() => {
    if (!user || !isOpen) return;

    fetch("/api/chat", {
      headers: {
        "Authorization": `Bearer ${(window as any).firebaseUserToken || ""}`,
      }
    })
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) {
          setMessages(data);
        }
      })
      .catch(err => console.error("Error loading chat messages:", err));
  }, [user, isOpen]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || !user) return;

    const userMessage = inputText.trim();
    setInputText("");
    setSending(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${(window as any).firebaseUserToken || ""}`,
        },
        body: JSON.stringify({
          recipientId: "support",
          message: userMessage,
        }),
      });

      if (response.ok) {
        const newMsg = await response.json();
        setMessages(prev => [...prev, newMsg]);

        // Poll or set a small delay to fetch the AI Auto-Reply from database
        setTimeout(async () => {
          try {
            const resPoll = await fetch("/api/chat", {
              headers: {
                "Authorization": `Bearer ${(window as any).firebaseUserToken || ""}`,
              }
            });
            const dataPoll = await resPoll.json();
            if (Array.isArray(dataPoll)) {
              setMessages(dataPoll);
            }
          } catch (err) {
            console.error("Failed to poll live reply:", err);
          }
        }, 1600);
      }
    } catch (err) {
      console.error("Failed to send support chat:", err);
    } finally {
      setSending(false);
    }
  };

  if (!user) return null; // Only logged in users can chat

  return (
    <div className="fixed bottom-6 right-6 z-40 font-sans">
      <AnimatePresence>
        {isOpen ? (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 50, scale: 0.9 }}
            className="w-80 sm:w-96 h-[480px] bg-[#0c111c] border border-[#1e293b] rounded-2xl shadow-2xl overflow-hidden flex flex-col"
          >
            {/* Header */}
            <div className="bg-gradient-to-r from-blue-600 to-[#00f2fe] p-4 flex items-center justify-between text-white shadow-md">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 bg-white/20 rounded-full flex items-center justify-center backdrop-blur-md">
                  <Headset className="h-5 w-5" />
                </div>
                <div>
                  <h4 className="font-bold text-sm leading-tight">CYPHER Live Support</h4>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span className="w-1.5 h-1.5 bg-green-400 rounded-full animate-pulse"></span>
                    <span className="text-[10px] text-slate-200 font-semibold uppercase tracking-wider">AI Support Bot</span>
                  </div>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1 hover:bg-white/10 rounded transition-all"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>

            {/* Messages Body */}
            <div className="flex-1 p-4 overflow-y-auto space-y-4 bg-[#080b13] scrollbar-thin">
              {messages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-2">
                  <Bot className="h-8 w-8 text-blue-400/80" />
                  <p className="text-xs text-slate-400 max-w-[200px] leading-relaxed">
                    Hello! Ask us any questions about licenses, installation, game compatibility, or purchase issues.
                  </p>
                </div>
              ) : (
                messages.map((msg) => {
                  const isSupport = msg.userId === "support";
                  return (
                    <div
                      key={msg.id}
                      className={`flex ${isSupport ? "justify-start" : "justify-end"}`}
                    >
                      <div className={`max-w-[75%] rounded-xl px-3.5 py-2 text-xs sm:text-sm leading-relaxed shadow-sm ${
                        isSupport
                          ? "bg-[#1e293b] text-slate-100 rounded-tl-none border border-slate-800"
                          : "bg-blue-600 text-white rounded-tr-none"
                      }`}>
                        <p>{msg.message}</p>
                        <span className="text-[9px] text-slate-500 font-mono block text-right mt-1">
                          {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Form Input */}
            <form onSubmit={handleSendMessage} className="p-3 bg-[#0c111c] border-t border-[#1c2434] flex gap-2">
              <input
                type="text"
                required
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder="Type your message..."
                className="flex-1 bg-[#121824] border border-[#1e293b] rounded-xl px-4 py-2 text-xs sm:text-sm text-slate-200 placeholder-slate-600 focus:outline-none focus:border-blue-500/80"
              />
              <button
                type="submit"
                disabled={sending}
                className="p-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl transition-all shadow-md hover:shadow-blue-600/20 active:scale-95 disabled:opacity-50"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </motion.div>
        ) : (
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setIsOpen(true)}
            className="flex items-center gap-2.5 px-4.5 py-3.5 bg-gradient-to-r from-blue-600 to-[#00f2fe] text-white font-bold text-sm rounded-full shadow-lg shadow-blue-500/20 transition-all border border-blue-400/20"
          >
            <MessageSquare className="h-5 w-5" />
            Chat Support
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}
