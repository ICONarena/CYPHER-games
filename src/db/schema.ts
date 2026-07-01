import { pgTable, serial, text, timestamp, doublePrecision, integer, boolean } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

// 1. Users Table
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  uid: text("uid").notNull().unique(), // Firebase Auth UID
  email: text("email").notNull(),
  displayName: text("display_name"),
  photoUrl: text("photo_url"),
  role: text("role").notNull().default("user"), // "user" or "admin"
  createdAt: timestamp("created_at").defaultNow(),
});

// 2. Games Table
export const games = pgTable("games", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  shortDescription: text("short_description").notNull(),
  coverImage: text("cover_image").notNull(),
  screenshots: text("screenshots").notNull(), // Comma-separated image URLs
  trailerUrl: text("trailer_url"), // YouTube embed or video URL
  price: doublePrecision("price").notNull(),
  discountPrice: doublePrecision("discount_price"), // Nullable if no discount
  platforms: text("platforms").notNull(), // Comma-separated: "PC, Android, PlayStation, Xbox, Nintendo"
  genres: text("genres").notNull(), // Comma-separated: "Action, RPG, Indie, Adventure"
  publisher: text("publisher").notNull(),
  developer: text("developer").notNull(),
  releaseDate: text("release_date").notNull(), // Format: "YYYY-MM-DD"
  languages: text("languages").notNull(), // Comma-separated: "English, French, German"
  rating: doublePrecision("rating").default(0.0),
  fileSize: text("file_size").notNull(), // e.g. "45 GB"
  version: text("version").notNull(), // e.g. "1.0.4"
  systemRequirementsMin: text("system_requirements_min"), // Text description
  systemRequirementsRec: text("system_requirements_rec"), // Text description
  features: text("features"), // Comma-separated: "Single-player, Multi-player, Cloud Saves"
  licenseKeyTemplate: text("license_key_template"), // Pre-created or prefix key
  fileUrl: text("file_url"), // Game file download URL
  createdAt: timestamp("created_at").defaultNow(),
});

// 3. Purchases / Game Library Table
export const purchases = pgTable("purchases", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .references(() => users.id, { onDelete: "cascade" })
    .notNull(),
  gameId: integer("game_id")
    .references(() => games.id, { onDelete: "cascade" })
    .notNull(),
  purchasedAt: timestamp("purchased_at").defaultNow(),
  pricePaid: doublePrecision("price_paid").notNull(),
  licenseKey: text("license_key").notNull(),
  status: text("status").notNull().default("completed"), // "completed", "refunded"
});

// 4. Wishlist Table
export const wishlist = pgTable("wishlist", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .references(() => users.id, { onDelete: "cascade" })
    .notNull(),
  gameId: integer("game_id")
    .references(() => games.id, { onDelete: "cascade" })
    .notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

// 5. Reviews Table
export const reviews = pgTable("reviews", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .references(() => users.id, { onDelete: "cascade" })
    .notNull(),
  gameId: integer("game_id")
    .references(() => games.id, { onDelete: "cascade" })
    .notNull(),
  rating: integer("rating").notNull(), // 1 to 5
  reviewText: text("review_text").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

// 6. Blog / News Table
export const blog = pgTable("blog", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  content: text("content").notNull(),
  coverImage: text("cover_image").notNull(),
  category: text("category").notNull(), // e.g., "Updates", "Launches", "Events"
  author: text("author").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

// 7. Chat / Live Support Messages Table
export const chatMessages = pgTable("chat_messages", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull(), // Firebase UID or "support"
  recipientId: text("recipient_id").notNull(), // Firebase UID or "support"
  message: text("message").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

// 8. Notifications Table
export const notifications = pgTable("notifications", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .references(() => users.id, { onDelete: "cascade" }), // Nullable for global promos
  title: text("title").notNull(),
  content: text("content").notNull(),
  isRead: boolean("is_read").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

// --- Relations Setup ---

export const usersRelations = relations(users, ({ many }) => ({
  purchases: many(purchases),
  wishlist: many(wishlist),
  reviews: many(reviews),
  notifications: many(notifications),
}));

export const gamesRelations = relations(games, ({ many }) => ({
  purchases: many(purchases),
  wishlist: many(wishlist),
  reviews: many(reviews),
}));

export const purchasesRelations = relations(purchases, ({ one }) => ({
  user: one(users, {
    fields: [purchases.userId],
    references: [users.id],
  }),
  game: one(games, {
    fields: [purchases.gameId],
    references: [games.id],
  }),
}));

export const wishlistRelations = relations(wishlist, ({ one }) => ({
  user: one(users, {
    fields: [wishlist.userId],
    references: [users.id],
  }),
  game: one(games, {
    fields: [wishlist.gameId],
    references: [games.id],
  }),
}));

export const reviewsRelations = relations(reviews, ({ one }) => ({
  user: one(users, {
    fields: [reviews.userId],
    references: [users.id],
  }),
  game: one(games, {
    fields: [reviews.gameId],
    references: [games.id],
  }),
}));

export const notificationsRelations = relations(notifications, ({ one }) => ({
  user: one(users, {
    fields: [notifications.userId],
    references: [users.id],
  }),
}));
