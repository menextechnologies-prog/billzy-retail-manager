import fs from 'fs';

let content = fs.readFileSync('server.ts', 'utf-8');

const apiString = `
  // Customers API
  app.get('/api/customers', requireAuth, async (req: AuthRequest, res) => {
    try {
      const allCustomers = await db.select().from(customers).orderBy(desc(customers.createdAt));
      res.json(allCustomers);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post('/api/customers', requireAuth, async (req: AuthRequest, res) => {
    try {
      const { name, phone, email } = req.body;
      const newCustomer = await db.insert(customers).values({
        name,
        phone: phone || null,
        email: email || null,
        loyaltyPoints: 0,
        ledgerBalance: '0.00'
      }).returning();
      res.json(newCustomer[0]);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get('/api/customers/:id/history', requireAuth, async (req: AuthRequest, res) => {
    try {
      const customerId = Number(req.params.id);
      
      const history = await db.select({
        id: invoices.id,
        invoiceNumber: invoices.invoiceNumber,
        totalAmount: invoices.totalAmount,
        status: invoices.status,
        createdAt: invoices.createdAt,
        shopName: shops.name
      })
      .from(invoices)
      .leftJoin(shops, eq(invoices.shopId, shops.id))
      .where(eq(invoices.customerId, customerId))
      .orderBy(desc(invoices.createdAt));

      res.json(history);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });
`;

content = content.replace("import { users, products, inventory, shops, invoices, invoiceItems } from './src/db/schema.ts';", "import { users, products, inventory, shops, invoices, invoiceItems, customers } from './src/db/schema.ts';");
content = content.replace("  // Vite middleware for development", apiString + "\n  // Vite middleware for development");
fs.writeFileSync('server.ts', content);
