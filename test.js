import pg from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import * as schema from './src/db/schema.ts';

const pool = new pg.Pool({
  host: process.env.SQL_HOST,
  user: process.env.SQL_USER,
  password: process.env.SQL_PASSWORD,
  database: process.env.SQL_DB_NAME,
});
const db = drizzle(pool, { schema });
const invoicesList = await db.select().from(schema.invoices);
console.log(invoicesList);
process.exit(0);
