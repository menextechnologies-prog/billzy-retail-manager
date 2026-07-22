import { db } from './index.ts';
import { users } from './schema.ts';
import { eq } from 'drizzle-orm';

export async function getOrCreateUser(uid: string, email: string) {
  const existing = await db.select().from(users).where(eq(users.uid, uid));
  if (existing.length > 0) {
    if (existing[0].email !== email) {
      const updated = await db.update(users).set({ email }).where(eq(users.uid, uid)).returning();
      return updated[0];
    }
    return existing[0];
  }

  const allUsers = await db.select().from(users);
  const isFirst = allUsers.length === 0;

  const result = await db.insert(users).values({
    uid,
    email,
    role: isFirst ? 'SUPER_ADMIN' : 'CASHIER',
  }).returning();

  return result[0];
}
