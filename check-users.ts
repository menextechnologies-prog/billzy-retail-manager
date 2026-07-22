import { db } from './src/db/index.ts';
import { users } from './src/db/schema.ts';
async function main() {
   const res = await db.select().from(users);
   console.log("USERS:", res);
   process.exit(0);
}
main();
