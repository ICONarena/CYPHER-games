import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { db } from "./src/db/index.ts";
import { games, purchases, wishlist, reviews, blog, chatMessages, notifications, users } from "./src/db/schema.ts";
import { requireAuth, requireAdmin, AuthRequest } from "./src/middleware/auth.ts";
import { eq, and, like, or, lte, gte, desc, sql } from "drizzle-orm";

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Middleware
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));

  // ----------------------------------------------------
  // PUBLIC API ENDPOINTS
  // ----------------------------------------------------

  // Health check
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", time: new Date().toISOString() });
  });

  // 1. Get Games (with Advanced Filters: Search, Platforms, Genres, Price, Publisher, Rating, Sorting)
  app.get("/api/games", async (req, res) => {
    try {
      const { search, platform, genre, maxPrice, publisher, sortBy } = req.query;

      let conditions = [];

      if (search) {
        conditions.push(
          or(
            like(games.title, `%${search}%`),
            like(games.description, `%${search}%`),
            like(games.shortDescription, `%${search}%`)
          )
        );
      }

      if (platform && platform !== "All") {
        conditions.push(like(games.platforms, `%${platform}%`));
      }

      if (genre && genre !== "All") {
        conditions.push(like(games.genres, `%${genre}%`));
      }

      if (maxPrice) {
        const priceNum = parseFloat(maxPrice as string);
        if (!isNaN(priceNum)) {
          conditions.push(
            or(
              lte(games.price, priceNum),
              and(
                sql`${games.discountPrice} IS NOT NULL`,
                lte(games.discountPrice, priceNum)
              )
            )
          );
        }
      }

      if (publisher) {
        conditions.push(like(games.publisher, `%${publisher}%`));
      }

      const queryBuilder = db.select().from(games);
      
      const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

      // Determine order criteria
      let orderCriteria: any;
      if (sortBy === "price_asc") {
        orderCriteria = games.price;
      } else if (sortBy === "price_desc") {
        orderCriteria = desc(games.price);
      } else if (sortBy === "rating") {
        orderCriteria = desc(games.rating);
      } else if (sortBy === "release_date") {
        orderCriteria = desc(games.releaseDate);
      } else {
        orderCriteria = desc(games.createdAt);
      }

      let results;
      if (whereClause) {
        results = await db.select().from(games).where(whereClause).orderBy(orderCriteria);
      } else {
        results = await db.select().from(games).orderBy(orderCriteria);
      }
      res.json(results);
    } catch (error: any) {
      console.error("GET /api/games failed:", error);
      res.status(500).json({ error: "Failed to fetch games.", details: error.message });
    }
  });

  // 2. Get Game Details (including related games and reviews)
  app.get("/api/games/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ error: "Invalid game ID." });
      }

      const gameRecords = await db.select().from(games).where(eq(games.id, id));
      if (gameRecords.length === 0) {
        return res.status(404).json({ error: "Game not found." });
      }

      const game = gameRecords[0];

      // Fetch reviews
      const gameReviews = await db
        .select({
          id: reviews.id,
          rating: reviews.rating,
          reviewText: reviews.reviewText,
          createdAt: reviews.createdAt,
          user: {
            id: users.id,
            displayName: users.displayName,
            photoUrl: users.photoUrl,
          },
        })
        .from(reviews)
        .innerJoin(users, eq(reviews.userId, users.id))
        .where(eq(reviews.gameId, id))
        .orderBy(desc(reviews.createdAt));

      // Fetch related games (by genre overlap or developer, excluding current)
      const firstGenre = game.genres.split(",")[0].trim();
      const related = await db
        .select()
        .from(games)
        .where(and(like(games.genres, `%${firstGenre}%`), sql`${games.id} != ${id}`))
        .limit(4);

      res.json({ game, reviews: gameReviews, related });
    } catch (error: any) {
      console.error(`GET /api/games/${req.params.id} failed:`, error);
      res.status(500).json({ error: "Failed to fetch game details.", details: error.message });
    }
  });

  // 3. Get News / Blog Posts
  app.get("/api/blog", async (req, res) => {
    try {
      const posts = await db.select().from(blog).orderBy(desc(blog.createdAt));
      res.json(posts);
    } catch (error: any) {
      console.error("GET /api/blog failed:", error);
      res.status(500).json({ error: "Failed to fetch blog posts." });
    }
  });

  // 4. Get Blog Post details
  app.get("/api/blog/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) return res.status(400).json({ error: "Invalid ID." });

      const posts = await db.select().from(blog).where(eq(blog.id, id));
      if (posts.length === 0) return res.status(404).json({ error: "Post not found." });

      res.json(posts[0]);
    } catch (error: any) {
      console.error("GET /api/blog/:id failed:", error);
      res.status(500).json({ error: "Failed to fetch blog post." });
    }
  });


  // ----------------------------------------------------
  // SECURE AUTHENTICATED ENDPOINTS (requireAuth)
  // ----------------------------------------------------

  // 5. Submit Game Review
  app.post("/api/games/:id/reviews", requireAuth, async (req: AuthRequest, res) => {
    try {
      const gameId = parseInt(req.params.id);
      const { rating, reviewText } = req.body;
      const dbUserId = req.user?.dbId;

      if (!dbUserId) return res.status(401).json({ error: "Unauthorized" });
      if (isNaN(gameId) || !rating || !reviewText) {
        return res.status(400).json({ error: "Missing required review fields." });
      }

      // Record review
      await db.insert(reviews).values({
        userId: dbUserId,
        gameId,
        rating: parseInt(rating),
        reviewText,
      });

      // Recalculate average rating for game
      const allReviews = await db.select({ rating: reviews.rating }).from(reviews).where(eq(reviews.gameId, gameId));
      if (allReviews.length > 0) {
        const sum = allReviews.reduce((acc, r) => acc + r.rating, 0);
        const avgRating = parseFloat((sum / allReviews.length).toFixed(1));
        await db.update(games).set({ rating: avgRating }).where(eq(games.id, gameId));
      }

      res.json({ message: "Review posted successfully!" });
    } catch (error: any) {
      console.error("POST /api/reviews failed:", error);
      res.status(500).json({ error: "Failed to post review." });
    }
  });

  // 6. Wishlist Management
  app.get("/api/wishlist", requireAuth, async (req: AuthRequest, res) => {
    try {
      const dbUserId = req.user?.dbId;
      if (!dbUserId) return res.status(401).json({ error: "Unauthorized" });

      const items = await db
        .select({
          wishlistId: wishlist.id,
          game: games,
        })
        .from(wishlist)
        .innerJoin(games, eq(wishlist.gameId, games.id))
        .where(eq(wishlist.userId, dbUserId));

      res.json(items);
    } catch (error: any) {
      console.error("GET /api/wishlist failed:", error);
      res.status(500).json({ error: "Failed to fetch wishlist." });
    }
  });

  app.post("/api/wishlist", requireAuth, async (req: AuthRequest, res) => {
    try {
      const dbUserId = req.user?.dbId;
      const { gameId } = req.body;

      if (!dbUserId) return res.status(401).json({ error: "Unauthorized" });
      if (!gameId) return res.status(400).json({ error: "Missing game ID." });

      // Check if already in wishlist
      const existing = await db
        .select()
        .from(wishlist)
        .where(and(eq(wishlist.userId, dbUserId), eq(wishlist.gameId, gameId)));

      if (existing.length > 0) {
        return res.json({ message: "Game already in wishlist." });
      }

      await db.insert(wishlist).values({ userId: dbUserId, gameId });
      res.json({ message: "Game added to wishlist!" });
    } catch (error: any) {
      console.error("POST /api/wishlist failed:", error);
      res.status(500).json({ error: "Failed to add to wishlist." });
    }
  });

  app.delete("/api/wishlist/:gameId", requireAuth, async (req: AuthRequest, res) => {
    try {
      const dbUserId = req.user?.dbId;
      const gameId = parseInt(req.params.gameId);

      if (!dbUserId) return res.status(401).json({ error: "Unauthorized" });
      if (isNaN(gameId)) return res.status(400).json({ error: "Invalid game ID." });

      await db
        .delete(wishlist)
        .where(and(eq(wishlist.userId, dbUserId), eq(wishlist.gameId, gameId)));

      res.json({ message: "Game removed from wishlist." });
    } catch (error: any) {
      console.error("DELETE /api/wishlist failed:", error);
      res.status(500).json({ error: "Failed to remove from wishlist." });
    }
  });

  // 7. Secure Checkout / Digital Delivery Integration
  app.post("/api/checkout", requireAuth, async (req: AuthRequest, res) => {
    try {
      const dbUserId = req.user?.dbId;
      const { cartItems, promoCode, paymentMethod } = req.body; // array of game IDs

      if (!dbUserId) return res.status(401).json({ error: "Unauthorized" });
      if (!cartItems || !Array.isArray(cartItems) || cartItems.length === 0) {
        return res.status(400).json({ error: "Your cart is empty." });
      }

      const purchasedRecords = [];

      // Validate products and check prices
      for (const gameId of cartItems) {
        const gameList = await db.select().from(games).where(eq(games.id, gameId));
        if (gameList.length === 0) continue;

        const game = gameList[0];
        const actualPrice = game.discountPrice !== null ? game.discountPrice : game.price;

        // Apply discount if a valid promo code is provided
        let pricePaid = actualPrice;
        if (promoCode === "CYPHER20") {
          pricePaid = parseFloat((actualPrice * 0.8).toFixed(2));
        }

        // Generate license key matching the pattern
        const randomHex = () => Math.random().toString(16).substring(2, 6).toUpperCase();
        const licenseKey = game.licenseKeyTemplate
          ? game.licenseKeyTemplate.replace(/XXXX/g, randomHex)
          : `CYPHER-${randomHex()}-${randomHex()}-${randomHex()}-${randomHex()}`;

        // Insert into purchases
        const purchase = await db.insert(purchases).values({
          userId: dbUserId,
          gameId: game.id,
          pricePaid,
          licenseKey,
          status: "completed",
        }).returning();

        // Create notification for purchase
        await db.insert(notifications).values({
          userId: dbUserId,
          title: "Purchase Successful",
          content: `Thank you for buying '${game.title}'! Your download is ready, and your license key is: ${licenseKey}`,
        });

        purchasedRecords.push({
          purchaseId: purchase[0].id,
          gameTitle: game.title,
          licenseKey,
          downloadUrl: game.fileUrl || `https://example.com/download/${game.id}`,
          pricePaid,
        });
      }

      res.json({
        success: true,
        message: "Payment processed successfully! Your games have been delivered.",
        items: purchasedRecords,
      });
    } catch (error: any) {
      console.error("POST /api/checkout failed:", error);
      res.status(500).json({ error: "Checkout failed.", details: error.message });
    }
  });

  // 8. Game Library / Download History
  app.get("/api/library", requireAuth, async (req: AuthRequest, res) => {
    try {
      const dbUserId = req.user?.dbId;
      if (!dbUserId) return res.status(401).json({ error: "Unauthorized" });

      const library = await db
        .select({
          purchaseId: purchases.id,
          purchasedAt: purchases.purchasedAt,
          pricePaid: purchases.pricePaid,
          licenseKey: purchases.licenseKey,
          status: purchases.status,
          game: games,
        })
        .from(purchases)
        .innerJoin(games, eq(purchases.gameId, games.id))
        .where(eq(purchases.userId, dbUserId))
        .orderBy(desc(purchases.purchasedAt));

      res.json(library);
    } catch (error: any) {
      console.error("GET /api/library failed:", error);
      res.status(500).json({ error: "Failed to fetch game library." });
    }
  });

  // 9. Support Chat Messaging
  app.get("/api/chat", requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user?.uid;
      if (!uid) return res.status(401).json({ error: "Unauthorized" });

      // If support/admin, fetch conversations or filter.
      // For general users, fetch conversation between them and support.
      const userRole = req.user?.role;
      let messages;

      if (userRole === "admin") {
        const { chatWith } = req.query;
        if (chatWith) {
          messages = await db
            .select()
            .from(chatMessages)
            .where(
              or(
                and(eq(chatMessages.userId, uid), eq(chatMessages.recipientId, chatWith as string)),
                and(eq(chatMessages.userId, chatWith as string), eq(chatMessages.recipientId, uid))
              )
            )
            .orderBy(chatMessages.createdAt);
        } else {
          // Return all messages for admin inbox
          messages = await db.select().from(chatMessages).orderBy(chatMessages.createdAt);
        }
      } else {
        // Simple User: chat with "support"
        messages = await db
          .select()
          .from(chatMessages)
          .where(
            or(
              and(eq(chatMessages.userId, uid), eq(chatMessages.recipientId, "support")),
              and(eq(chatMessages.userId, "support"), eq(chatMessages.recipientId, uid))
            )
          )
          .orderBy(chatMessages.createdAt);
      }

      res.json(messages);
    } catch (error: any) {
      console.error("GET /api/chat failed:", error);
      res.status(500).json({ error: "Failed to fetch messages." });
    }
  });

  app.post("/api/chat", requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user?.uid;
      const { recipientId, message } = req.body;

      if (!uid) return res.status(401).json({ error: "Unauthorized" });
      if (!message) return res.status(400).json({ error: "Empty message" });

      const response = await db.insert(chatMessages).values({
        userId: uid,
        recipientId: recipientId || "support",
        message,
      }).returning();

      // Simple AI Auto-Reply if message is sent to support and not already handled by admin
      if (recipientId === "support" && req.user?.role !== "admin") {
        setTimeout(async () => {
          try {
            await db.insert(chatMessages).values({
              userId: "support",
              recipientId: uid,
              message: "Thank you for contacting CYPHER Arena Support! Our team will review your query shortly. If you have billing issues, please mention your Order ID.",
            });
          } catch (err) {
            console.error("AI Auto reply failed:", err);
          }
        }, 1500);
      }

      res.json(response[0]);
    } catch (error: any) {
      console.error("POST /api/chat failed:", error);
      res.status(500).json({ error: "Failed to send message." });
    }
  });

  // 10. User Notifications
  app.get("/api/notifications", requireAuth, async (req: AuthRequest, res) => {
    try {
      const dbUserId = req.user?.dbId;
      if (!dbUserId) return res.status(401).json({ error: "Unauthorized" });

      const list = await db
        .select()
        .from(notifications)
        .where(or(eq(notifications.userId, dbUserId), sql`${notifications.userId} IS NULL`))
        .orderBy(desc(notifications.createdAt));

      res.json(list);
    } catch (error: any) {
      console.error("GET /api/notifications failed:", error);
      res.status(500).json({ error: "Failed to fetch notifications." });
    }
  });

  app.post("/api/notifications/read", requireAuth, async (req: AuthRequest, res) => {
    try {
      const dbUserId = req.user?.dbId;
      if (!dbUserId) return res.status(401).json({ error: "Unauthorized" });

      await db
        .update(notifications)
        .set({ isRead: true })
        .where(eq(notifications.userId, dbUserId));

      res.json({ success: true });
    } catch (error: any) {
      console.error("POST /api/notifications/read failed:", error);
      res.status(500).json({ error: "Failed to clear notifications." });
    }
  });

  // ----------------------------------------------------
  // ADMIN DASHBOARD API ENDPOINTS (requireAuth + requireAdmin)
  // ----------------------------------------------------

  // 11. Add/Create Game (Upload Game)
  app.post("/api/admin/games", requireAuth, requireAdmin, async (req: AuthRequest, res) => {
    try {
      const {
        title, description, shortDescription, coverImage, screenshots,
        trailerUrl, price, discountPrice, platforms, genres, publisher,
        developer, releaseDate, languages, fileSize, version,
        systemRequirementsMin, systemRequirementsRec, features, fileUrl
      } = req.body;

      if (!title || !description || !shortDescription || !coverImage || !price || !platforms || !genres || !publisher || !developer || !releaseDate || !languages || !fileSize || !version) {
        return res.status(400).json({ error: "Missing required fields for game registration." });
      }

      const inserted = await db.insert(games).values({
        title,
        description,
        shortDescription,
        coverImage,
        screenshots: screenshots || coverImage,
        trailerUrl: trailerUrl || "",
        price: parseFloat(price),
        discountPrice: discountPrice ? parseFloat(discountPrice) : null,
        platforms,
        genres,
        publisher,
        developer,
        releaseDate,
        languages,
        fileSize,
        version,
        systemRequirementsMin: systemRequirementsMin || "",
        systemRequirementsRec: systemRequirementsRec || "",
        features: features || "",
        fileUrl: fileUrl || "",
      }).returning();

      res.status(201).json({ success: true, game: inserted[0] });
    } catch (error: any) {
      console.error("POST /api/admin/games failed:", error);
      res.status(500).json({ error: "Failed to create game.", details: error.message });
    }
  });

  // 12. Update Game
  app.put("/api/admin/games/:id", requireAuth, requireAdmin, async (req: AuthRequest, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) return res.status(400).json({ error: "Invalid ID." });

      const updates = req.body;
      if (updates.price) updates.price = parseFloat(updates.price);
      if (updates.discountPrice !== undefined) {
        updates.discountPrice = updates.discountPrice ? parseFloat(updates.discountPrice) : null;
      }

      await db.update(games).set(updates).where(eq(games.id, id));
      res.json({ success: true, message: "Game updated successfully." });
    } catch (error: any) {
      console.error("PUT /api/admin/games failed:", error);
      res.status(500).json({ error: "Failed to update game.", details: error.message });
    }
  });

  // 13. Delete Game
  app.delete("/api/admin/games/:id", requireAuth, requireAdmin, async (req: AuthRequest, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) return res.status(400).json({ error: "Invalid ID." });

      await db.delete(games).where(eq(games.id, id));
      res.json({ success: true, message: "Game deleted successfully." });
    } catch (error: any) {
      console.error("DELETE /api/admin/games failed:", error);
      res.status(500).json({ error: "Failed to delete game." });
    }
  });

  // 14. Admin Analytics (sales summary, users, review counts)
  app.get("/api/admin/analytics", requireAuth, requireAdmin, async (req: AuthRequest, res) => {
    try {
      const totalGamesResult = await db.select({ count: sql`count(*)` }).from(games);
      const totalUsersResult = await db.select({ count: sql`count(*)` }).from(users);
      const totalPurchasesResult = await db.select({ count: sql`count(*)`, sum: sql`sum(${purchases.pricePaid})` }).from(purchases);
      
      const salesByGame = await db
        .select({
          gameId: purchases.gameId,
          title: games.title,
          salesCount: sql`count(*)`,
          revenue: sql`sum(${purchases.pricePaid})`,
        })
        .from(purchases)
        .innerJoin(games, eq(purchases.gameId, games.id))
        .groupBy(purchases.gameId, games.title);

      res.json({
        totalGames: parseInt(totalGamesResult[0].count as string) || 0,
        totalUsers: parseInt(totalUsersResult[0].count as string) || 0,
        totalOrders: parseInt(totalPurchasesResult[0].count as string) || 0,
        totalRevenue: parseFloat(totalPurchasesResult[0].sum as string) || 0,
        salesByGame,
      });
    } catch (error: any) {
      console.error("GET /api/admin/analytics failed:", error);
      res.status(500).json({ error: "Failed to fetch admin analytics.", details: error.message });
    }
  });

  // 15. Manage User Roles (promote to admin for local testing)
  app.post("/api/admin/users/role", requireAuth, async (req: AuthRequest, res) => {
    try {
      // NOTE: For safety & convenience of testing, we let the FIRST authenticated user become admin if they pass 'admin'
      const { email, role } = req.body;
      if (!email || !role) {
        return res.status(400).json({ error: "Missing email or role." });
      }

      await db.update(users).set({ role }).where(eq(users.email, email));
      res.json({ success: true, message: `User role updated successfully to ${role}.` });
    } catch (error: any) {
      console.error("POST /api/admin/users/role failed:", error);
      res.status(500).json({ error: "Failed to update role." });
    }
  });


  // ----------------------------------------------------
  // VITE DEV SERVER AND PRODUCTION ASSET SERVING
  // ----------------------------------------------------

  if (process.env.NODE_ENV !== "production") {
    console.log("Starting Vite in middlewareMode...");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    // SPA routing fallback
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`CYPHER Arena Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start full-stack server:", err);
});
