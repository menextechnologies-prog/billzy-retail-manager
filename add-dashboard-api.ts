import fs from 'fs';

let content = fs.readFileSync('server.ts', 'utf-8');

const apiString = `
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
        date: sql<string>\`date(\${invoices.createdAt})\`,
        sales: sql<number>\`sum(\${invoices.totalAmount})\`
      })
      .from(invoices)
      .where(
        and(
          invoiceConditions,
          gte(invoices.createdAt, sevenDaysAgo)
        )
      )
      .groupBy(sql\`date(\${invoices.createdAt})\`)
      .orderBy(sql\`date(\${invoices.createdAt})\`);

      const salesTrendData = await trendQuery;
      
      // 5. Top Selling Products (Top 5)
      let topProductsQuery = db.select({
        name: products.name,
        quantity: sql<number>\`sum(\${invoiceItems.quantity})\`,
        revenue: sql<number>\`sum(\${invoiceItems.totalPrice})\`
      })
      .from(invoiceItems)
      .leftJoin(invoices, eq(invoiceItems.invoiceId, invoices.id))
      .leftJoin(products, eq(invoiceItems.productId, products.id))
      .where(invoiceConditions)
      .groupBy(products.id, products.name)
      .orderBy(desc(sql\`sum(\${invoiceItems.quantity})\`))
      .limit(5);

      const topProducts = await topProductsQuery;

      res.json({
        todaySales,
        todayCount,
        allTimeSales,
        lowStockCount,
        salesTrend: salesTrendData.map(t => ({ date: t.date, sales: Number(t.sales) })),
        topProducts: topProducts.map(p => ({ name: p.name, quantity: Number(p.quantity), revenue: Number(p.revenue) }))
      });
      
    } catch (error: any) {
      console.error("Dashboard stats error", error);
      res.status(500).json({ error: error.message });
    }
  });
`;

content = content.replace("  // Vite middleware for development", apiString + "\n  // Vite middleware for development");
fs.writeFileSync('server.ts', content);
