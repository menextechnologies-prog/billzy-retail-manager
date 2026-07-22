import { db } from './src/db/index.ts';
import { invoices } from './src/db/schema.ts';
async function main() {
   const res = await db.select().from(invoices);
   console.log("INVOICES:", res);
   process.exit(0);
}
main();
