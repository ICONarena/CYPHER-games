export interface User {
  id: number;
  uid: string;
  email: string;
  displayName: string | null;
  photoUrl: string | null;
  role: "user" | "admin";
  createdAt: string;
}

export interface Game {
  id: number;
  title: string;
  description: string;
  shortDescription: string;
  coverImage: string;
  screenshots: string; // Comma-separated
  trailerUrl: string | null;
  price: number;
  discountPrice: number | null;
  platforms: string; // Comma-separated: PC, Android, PlayStation, Xbox, Nintendo
  genres: string; // Comma-separated
  publisher: string;
  developer: string;
  releaseDate: string;
  languages: string;
  rating: number;
  fileSize: string;
  version: string;
  systemRequirementsMin: string | null;
  systemRequirementsRec: string | null;
  features: string | null;
  fileUrl: string | null;
  createdAt: string;
}

export interface Review {
  id: number;
  rating: number;
  reviewText: string;
  createdAt: string;
  user: {
    id: number;
    displayName: string | null;
    photoUrl: string | null;
  };
}

export interface Purchase {
  purchaseId: number;
  purchasedAt: string;
  pricePaid: number;
  licenseKey: string;
  status: "completed" | "refunded";
  game: Game;
}

export interface BlogPost {
  id: number;
  title: string;
  content: string;
  coverImage: string;
  category: string;
  author: string;
  createdAt: string;
}

export interface ChatMessage {
  id: number;
  userId: string;
  recipientId: string;
  message: string;
  createdAt: string;
}

export interface Notification {
  id: number;
  userId: number | null;
  title: string;
  content: string;
  isRead: boolean;
  createdAt: string;
}

export interface CartItem {
  id: number;
  title: string;
  coverImage: string;
  price: number;
  discountPrice: number | null;
  platforms: string;
}
