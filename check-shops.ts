import { db } from './src/db/index.ts';
import { shops } from './src/db/schema.ts';

async function main() {
   const res = await db.select().from(shops);
   console.log("SHOPS:", res);
   process.exit(0);
}
main();
