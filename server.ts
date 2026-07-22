import express, { Request, Response, NextFunction } from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { adminAuth } from './src/lib/firebase-admin.ts';
import { DecodedIdToken } from 'firebase-admin/auth';
import { db } from './src/db/index.ts';
import { users, products, inventory, shops, invoices, invoiceItems, customers, expenses } from './src/db/schema.ts';
import { eq, and, sql, inArray, or, gte, lte, desc, sum, count } from 'drizzle-orm';
import { getOrCreateUser } from './src/db/users.ts';

export interface AuthRequest extends Request {
  user?: DecodedIdToken;
  dbUser?: any;
}

export const requireAuth = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Unauthorized: Missing token' });
    return;
  }

  const token = authHeader.split('Bearer ')[1];
  try {
    const decodedToken = await adminAuth.verifyIdToken(token);
    req.user = decodedToken;
    const dbUsers = await db.select().from(users).where(eq(users.uid, decodedToken.uid));
    if (dbUsers.length > 0) {
      req.dbUser = dbUsers[0];
    }
    next();
  } catch (error) {
    console.error('Error verifying Firebase ID token:', error);
    res.status(401).json({ error: 'Unauthorized: Invalid token' });
    return;
  }
};

export const requireRole = (roles: string[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.dbUser) {
      res.status(401).json({ error: 'User not found in DB' });
      return;
    }
    if (!roles.includes(req.dbUser.role)) {
      res.status(403).json({ error: 'Forbidden: Insufficient role' });
      return;
    }
    next();
  };
};

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Health check
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok' });
  });

  // User synchronization route
  app.post('/api/auth/sync', requireAuth, async (req: AuthRequest, res) => {
    try {
      if (!req.user || !req.user.email) {
        res.status(400).json({ error: 'Invalid user data' });
        return;
      }
      const user = await getOrCreateUser(req.user.uid, req.user.email);
      res.json(user);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Basic API routes for products
  app.get('/api/products', requireAuth, async (req: AuthRequest, res) => {
    try {
      const allProducts = await db.select().from(products);
      res.json(allProducts);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post('/api/products', requireAuth, async (req: AuthRequest, res) => {
    try {
      const { name, sku, category, basePrice, taxRate, reorderPoint } = req.body;
      const newProduct = await db.insert(products).values({
        name,
        sku,
        category,
        basePrice: String(basePrice),
        taxRate: String(taxRate),
        reorderPoint,
      }).returning();
      res.json(newProduct[0]);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Inventory
  app.get('/api/inventory', requireAuth, async (req: AuthRequest, res) => {
    try {
      const { shop_id } = req.query;
      let query = db.select().from(inventory);
      if (shop_id) {
        query = query.where(eq(inventory.shopId, Number(shop_id))) as any;
      }
      const inv = await query;
      res.json(inv);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post('/api/inventory', requireAuth, async (req: AuthRequest, res) => {
    try {
      const { productId, shopId, quantity, batchNumber, expiryDate } = req.body;
      
      if (!productId || !shopId) {
        return res.status(400).json({ error: 'Product and Shop are required' });
      }

      const safeBatchNumber = batchNumber || '';

      const newInventory = await db.insert(inventory).values({
        productId: Number(productId),
        shopId: Number(shopId),
        quantity: Number(quantity),
        batchNumber: safeBatchNumber,
        expiryDate: expiryDate || null,
      }).onConflictDoUpdate({
        target: [inventory.productId, inventory.shopId, inventory.batchNumber],
        set: {
          quantity: sql`inventory.quantity + ${Number(quantity)}`,
          expiryDate: expiryDate || null,
        }
      }).returning();
      res.json(newInventory[0]);
    } catch (error: any) {
      console.error(error);
      res.status(500).json({ error: error.message });
    }
  });

  app.post('/api/invoices', requireAuth, async (req: AuthRequest, res) => {
    try {
      const { shopId, items, customerId, paymentMethod } = req.body;
      
      if (!shopId || !items || !items.length) {
        res.status(400).json({ error: 'Shop ID and items are required' });
        return;
      }

      // Fetch product details to calculate totals safely on backend
      const productIds = items.map((i: any) => Number(i.productId));
      const dbProducts = await db.select().from(products).where(inArray(products.id, productIds));
      
      let subtotal = 0;
      let taxTotal = 0;

      const invoiceItemsData = items.map((item: any) => {
        const prod = dbProducts.find((p: any) => p.id === item.productId);
        if (!prod) throw new Error(`Product ${item.productId} not found`);
        
        const lineItemSubtotal = Number(prod.basePrice) * item.quantity;
        const lineItemTax = lineItemSubtotal * (Number(prod.taxRate) / 100);
        
        subtotal += lineItemSubtotal;
        taxTotal += lineItemTax;

        return {
          productId: prod.id,
          quantity: item.quantity,
          unitPrice: String(prod.basePrice),
          taxAmount: String(lineItemTax),
          totalPrice: String(lineItemSubtotal + lineItemTax),
        };
      });

      const totalAmount = subtotal + taxTotal;
      const invoiceNumber = `INV-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

      // Use a transaction
      await db.transaction(async (tx) => {
        const newInvoice = await tx.insert(invoices).values({
          invoiceNumber,
          shopId: Number(shopId),
          customerId: customerId ? Number(customerId) : null,
          cashierId: req.dbUser.id,
          subtotal: String(subtotal),
          taxTotal: String(taxTotal),
          totalAmount: String(totalAmount),
          paymentMethod: paymentMethod || 'CASH',
        }).returning();

        const insertedInvoice = newInvoice[0];

        const mappedInvoiceItemsData = invoiceItemsData.map((item: any) => ({
          ...item,
          invoiceId: insertedInvoice.id,
        }));

        await tx.insert(invoiceItems).values(mappedInvoiceItemsData);

// Deduct inventory
        for (const item of items) {
          await tx.update(inventory)
            .set({ quantity: sql`quantity - ${item.quantity}` })
            .where(and(eq(inventory.shopId, Number(shopId)), eq(inventory.productId, item.productId)));
        }

        // Update customer loyalty points (e.g. 1 point per $10 spent)
        if (customerId) {
          const pointsEarned = Math.floor(totalAmount / 10);
          if (pointsEarned > 0) {
            await tx.update(customers)
              .set({ loyaltyPoints: sql`loyalty_points + ${pointsEarned}` })
              .where(eq(customers.id, Number(customerId)));
          }
        }
      });

      res.json({ success: true, invoiceNumber });
    } catch (error: any) {
      console.error(error);
      res.status(500).json({ error: error.message });
    }
  });

  app.get('/api/invoices', requireAuth, async (req: AuthRequest, res) => {
    try {
      let conditions = undefined;
      
      if (req.dbUser.role !== 'SUPER_ADMIN') {
        conditions = or(
          eq(invoices.shopId, req.dbUser.shopId || 0),
          eq(invoices.cashierId, req.dbUser.id)
        );
      }
      
      const allInvoices = await db.select({
        id: invoices.id,
        invoiceNumber: invoices.invoiceNumber,
        totalAmount: invoices.totalAmount,
        status: invoices.status,
        createdAt: invoices.createdAt,
        shopName: shops.name,
        cashierEmail: users.email,
        customerName: customers.name
      })
      .from(invoices)
      .leftJoin(shops, eq(invoices.shopId, shops.id))
      .leftJoin(users, eq(invoices.cashierId, users.id))
      .leftJoin(customers, eq(invoices.customerId, customers.id))
      .where(conditions)
      .orderBy(sql`${invoices.createdAt} DESC`)
      .limit(50);
      
      res.json(allInvoices);
    } catch (error: any) {
      console.error(error);
      res.status(500).json({ error: error.message });
    }
  });

  app.get('/api/invoices/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const invoiceId = Number(req.params.id);
      
      let conditions = eq(invoices.id, invoiceId);
      if (req.dbUser.role !== 'SUPER_ADMIN') {
        conditions = and(
          conditions,
          or(
            eq(invoices.shopId, req.dbUser.shopId || 0),
            eq(invoices.cashierId, req.dbUser.id)
          )
        ) as any;
      }

      const invoiceData = await db.select({
        id: invoices.id,
        invoiceNumber: invoices.invoiceNumber,
        subtotal: invoices.subtotal,
        taxTotal: invoices.taxTotal,
        totalAmount: invoices.totalAmount,
        createdAt: invoices.createdAt,
        shopName: shops.name,
        cashierEmail: users.email,
        customerName: customers.name
      })
      .from(invoices)
      .leftJoin(shops, eq(invoices.shopId, shops.id))
      .leftJoin(users, eq(invoices.cashierId, users.id))
      .leftJoin(customers, eq(invoices.customerId, customers.id))
      .where(conditions)
      .limit(1);

      if (!invoiceData.length) {
        return res.status(404).json({ error: 'Invoice not found' });
      }

      const items = await db.select({
        quantity: invoiceItems.quantity,
        unitPrice: invoiceItems.unitPrice,
        taxAmount: invoiceItems.taxAmount,
        totalPrice: invoiceItems.totalPrice,
        productName: products.name,
        sku: products.sku,
      })
      .from(invoiceItems)
      .innerJoin(products, eq(invoiceItems.productId, products.id))
      .where(eq(invoiceItems.invoiceId, invoiceId));

      res.json({
        ...invoiceData[0],
        items
      });
    } catch (error: any) {
      console.error(error);
      res.status(500).json({ error: error.message });
    }
  });

  // Shops
  app.get('/api/shops', requireAuth, async (req: AuthRequest, res) => {
    try {
      let allShops = await db.select().from(shops);
      if (allShops.length === 0) {
        const newShop = await db.insert(shops).values({
          name: 'Main Store',
          address: '',
        }).returning();
        allShops = newShop;
      }
      res.json(allShops);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post('/api/shops', requireAuth, requireRole(['SUPER_ADMIN']), async (req: AuthRequest, res) => {
    try {
      const { name, address, gstNumber } = req.body;
      const newShop = await db.insert(shops).values({
        name,
        address,
        gstNumber,
      }).returning();
      res.json(newShop[0]);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });


  app.get('/api/dashboard/stats', requireAuth, async (req: AuthRequest, res) => {
    try {
      const isSuperAdmin = req.dbUser.role === 'SUPER_ADMIN';
      const shopId = req.dbUser.shopId || 0;
      
      const invoiceConditions = isSuperAdmin ? undefined : or(eq(invoices.shopId, shopId), eq(invoices.cashierId, req.dbUser.id));
      const inventoryConditions = isSuperAdmin ? undefined : eq(inventory.shopId, shopId);
      
      // Calculate today's start and end
      const startOfDay = new Date();
      startOfDay.setHours(0, 0, 0, 0);
      const endOfDay = new Date();
      endOfDay.setHours(23, 59, 59, 999);

      // 1. Total Sales & Total Invoices (All time or today? Let's do today)
      let todaysInvoicesQuery = db.select({
        totalAmount: invoices.totalAmount
      }).from(invoices).where(
        and(
          invoiceConditions,
          gte(invoices.createdAt, startOfDay),
          lte(invoices.createdAt, endOfDay)
        )
      );

      const todaysInvoices = await todaysInvoicesQuery;
      
      const todaySales = todaysInvoices.reduce((sum, inv) => sum + Number(inv.totalAmount), 0);
      const todayCount = todaysInvoices.length;

      // 2. Total Invoices (All time)
      let allInvoicesQuery = db.select({
        totalAmount: invoices.totalAmount
      }).from(invoices).where(invoiceConditions);

      const allInvoices = await allInvoicesQuery;
      const allTimeSales = allInvoices.reduce((sum, inv) => sum + Number(inv.totalAmount), 0);

// Calculate Total Expenses (All time)
      const expenseConditions = isSuperAdmin ? undefined : eq(expenses.shopId, shopId);
      const allExpensesList = await db.select({
        amount: expenses.amount
      }).from(expenses).where(expenseConditions);
      const totalExpenses = allExpensesList.reduce((sum, exp) => sum + Number(exp.amount), 0);

      // 3. Low stock items
      const lowStockQuery = db.select({
        id: inventory.id
      })
      .from(inventory)
      .leftJoin(products, eq(inventory.productId, products.id))
      .where(
        and(
          inventoryConditions,
          lte(inventory.quantity, products.reorderPoint)
        )
      );
      
      const lowStockItems = await lowStockQuery;
      const lowStockCount = lowStockItems.length;

      // 4. Sales Trend (Last 7 days)
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
      sevenDaysAgo.setHours(0,0,0,0);
      
      let trendQuery = db.select({
        date: sql<string>`date(${invoices.createdAt})`,
        sales: sql<number>`sum(${invoices.totalAmount})`
      })
      .from(invoices)
      .where(
        and(
          invoiceConditions,
          gte(invoices.createdAt, sevenDaysAgo)
        )
      )
      .groupBy(sql`date(${invoices.createdAt})`)
      .orderBy(sql`date(${invoices.createdAt})`);

      const salesTrendData = await trendQuery;
      
      // 5. Top Selling Products (Top 5)
      let topProductsQuery = db.select({
        name: products.name,
        quantity: sql<number>`sum(${invoiceItems.quantity})`,
        revenue: sql<number>`sum(${invoiceItems.totalPrice})`
      })
      .from(invoiceItems)
      .leftJoin(invoices, eq(invoiceItems.invoiceId, invoices.id))
      .leftJoin(products, eq(invoiceItems.productId, products.id))
      .where(invoiceConditions)
      .groupBy(products.id, products.name)
      .orderBy(desc(sql`sum(${invoiceItems.quantity})`))
      .limit(5);

      const topProducts = await topProductsQuery;

      res.json({
        todaySales,
        todayCount,
        allTimeSales,
        totalExpenses,
        lowStockCount,
        salesTrend: salesTrendData.map(t => ({ date: t.date, sales: Number(t.sales) })),
        topProducts: topProducts.map(p => ({ name: p.name, quantity: Number(p.quantity), revenue: Number(p.revenue) }))
      });
      
    } catch (error: any) {
      console.error("Dashboard stats error", error);
      res.status(500).json({ error: error.message });
    }
  });


  // Reports API
  app.get('/api/reports', requireAuth, async (req: AuthRequest, res) => {
    try {
      const isSuperAdmin = req.dbUser.role === 'SUPER_ADMIN';
      const shopId = req.dbUser.shopId || 0;
      
      const invoiceConditions = isSuperAdmin ? undefined : or(eq(invoices.shopId, shopId), eq(invoices.cashierId, req.dbUser.id));
      const expenseConditions = isSuperAdmin ? undefined : eq(expenses.shopId, shopId);
      
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 29);
      thirtyDaysAgo.setHours(0,0,0,0);
      
      // Sales over last 30 days
      const salesTrendQuery = db.select({
        date: sql<string>`date(${invoices.createdAt})`,
        sales: sql<number>`sum(${invoices.totalAmount})`
      })
      .from(invoices)
      .where(
        and(
          invoiceConditions,
          gte(invoices.createdAt, thirtyDaysAgo)
        )
      )
      .groupBy(sql`date(${invoices.createdAt})`)
      .orderBy(sql`date(${invoices.createdAt})`);
      
      // Sales by category (all time)
      const salesByCategoryQuery = db.select({
        category: products.category,
        sales: sql<number>`sum(${invoiceItems.totalPrice})`
      })
      .from(invoiceItems)
      .innerJoin(products, eq(invoiceItems.productId, products.id))
      .innerJoin(invoices, eq(invoiceItems.invoiceId, invoices.id))
      .where(invoiceConditions)
      .groupBy(products.category)
      .orderBy(desc(sql`sum(${invoiceItems.totalPrice})`));

      // Expenses by category
      const expensesByCategoryQuery = db.select({
        category: expenses.category,
        amount: sql<number>`sum(${expenses.amount})`
      })
      .from(expenses)
      .where(expenseConditions)
      .groupBy(expenses.category)
      .orderBy(desc(sql`sum(${expenses.amount})`));

      const [salesTrend, salesByCategory, expensesByCategory] = await Promise.all([
        salesTrendQuery,
        salesByCategoryQuery,
        expensesByCategoryQuery
      ]);

      res.json({
        salesTrend: salesTrend.map(t => ({ date: t.date, sales: Number(t.sales) })),
        salesByCategory: salesByCategory.map(c => ({ name: c.category || 'Uncategorized', value: Number(c.sales) })),
        expensesByCategory: expensesByCategory.map(e => ({ name: e.category, value: Number(e.amount) }))
      });

    } catch (error: any) {
      console.error("Reports API error", error);
      res.status(500).json({ error: error.message });
    }
  });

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
      
      const finalShopId = shopId || req.dbUser.shopId;
      if (!finalShopId) {
        return res.status(400).json({ error: 'Shop ID is required' });
      }

      const newExpense = await db.insert(expenses).values({
        shopId: Number(finalShopId),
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

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
