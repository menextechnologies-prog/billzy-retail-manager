import fs from 'fs';

let content = fs.readFileSync('server.ts', 'utf-8');

content = content.replace("import { users, products, inventory, shops, invoices, invoiceItems, customers } from './src/db/schema.ts';", "import { users, products, inventory, shops, invoices, invoiceItems, customers, expenses } from './src/db/schema.ts';");
content = content.replace("import { users, products, inventory, shops, invoices, invoiceItems, expenses } from './src/db/schema.ts';", "import { users, products, inventory, shops, invoices, invoiceItems, expenses, customers } from './src/db/schema.ts';");

const apiString = `
  // Expenses API
  app.get('/api/expenses', requireAuth, async (req: AuthRequest, res) => {
    try {
      let conditions = undefined;
      
      if (req.dbUser.role !== 'SUPER_ADMIN') {
        conditions = eq(expenses.shopId, req.dbUser.shopId || 0);
      }
      
      const allExpenses = await db.select({
        id: expenses.id,
        category: expenses.category,
        amount: expenses.amount,
        description: expenses.description,
        expenseDate: expenses.expenseDate,
        shopName: shops.name,
        userName: users.email
      })
      .from(expenses)
      .leftJoin(shops, eq(expenses.shopId, shops.id))
      .leftJoin(users, eq(expenses.userId, users.id))
      .where(conditions)
      .orderBy(desc(expenses.expenseDate))
      .limit(100);
      
      res.json(allExpenses);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post('/api/expenses', requireAuth, async (req: AuthRequest, res) => {
    try {
      const { shopId, category, amount, description, expenseDate } = req.body;
      
      const newExpense = await db.insert(expenses).values({
        shopId: Number(shopId || req.dbUser.shopId),
        userId: req.dbUser.id,
        category,
        amount: String(amount),
        description: description || null,
        expenseDate: expenseDate ? new Date(expenseDate) : new Date(),
      }).returning();
      
      res.json(newExpense[0]);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });
`;

content = content.replace("  // Vite middleware for development", apiString + "\n  // Vite middleware for development");
fs.writeFileSync('server.ts', content);
