import { db } from './src/db/index.ts';
import { users } from './src/db/schema.ts';
import { eq } from 'drizzle-orm';

async function main() {
   await db.update(users).set({ role: 'SUPER_ADMIN' }).where(eq(users.id, 1));
   console.log("Updated user to SUPER_ADMIN");
   process.exit(0);
}
main();
