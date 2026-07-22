import fs from 'fs';

let content = fs.readFileSync('server.ts', 'utf-8');

const replaceExpensesStats = `
      // 3. Low stock items
`;

const newExpensesStats = `
      // Calculate Total Expenses (All time)
      const expenseConditions = isSuperAdmin ? undefined : eq(expenses.shopId, shopId);
      const allExpensesList = await db.select({
        amount: expenses.amount
      }).from(expenses).where(expenseConditions);
      const totalExpenses = allExpensesList.reduce((sum, exp) => sum + Number(exp.amount), 0);

      // 3. Low stock items
`;

content = content.replace("      // 3. Low stock items", newExpensesStats.trim());

const replaceResJson = `
      res.json({
        todaySales,
        todayCount,
        allTimeSales,
        totalExpenses,
        lowStockCount: lowStockItems.length,
        dailySales: salesByDate
      });
`;

content = content.replace(/res\.json\(\{\s*todaySales,\s*todayCount,\s*allTimeSales,\s*lowStockCount: lowStockItems\.length,\s*dailySales: salesByDate\s*\}\);/m, replaceResJson.trim());

fs.writeFileSync('server.ts', content);
