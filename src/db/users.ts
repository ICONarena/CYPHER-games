import { db } from "./index.ts";
import { users } from "./schema.ts";
import { eq } from "drizzle-orm";

export async function getOrCreateUser(uid: string, email: string, displayName?: string, photoUrl?: string) {
  try {
    const result = await db.insert(users)
      .values({
        uid,
        email,
        displayName: displayName || email.split("@")[0],
        photoUrl: photoUrl || `https://api.dicebear.com/7.x/bottts/svg?seed=${uid}`,
        role: "user" // Default role
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email,
          displayName: displayName || email.split("@")[0],
          photoUrl: photoUrl || `https://api.dicebear.com/7.x/bottts/svg?seed=${uid}`,
        },
      })
      .returning();

    return result[0];
  } catch (error) {
    console.error("Failed to get or create user in DB:", error);
    throw new Error("Database sync failed.", { cause: error });
  }
}

export async function getUserByUid(uid: string) {
  try {
    const result = await db.select().from(users).where(eq(users.uid, uid));
    return result[0] || null;
  } catch (error) {
    console.error("Failed to fetch user by UID:", error);
    throw new Error("Database query failed.", { cause: error });
  }
}
