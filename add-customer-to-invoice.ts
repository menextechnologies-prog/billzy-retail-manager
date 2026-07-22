import fs from 'fs';

let content = fs.readFileSync('server.ts', 'utf-8');

const invoiceSelect = `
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
`;
content = content.replace(/const invoiceData = await db.select\(\{[\s\S]*?\.leftJoin\(users, eq\(invoices.cashierId, users.id\)\)/, invoiceSelect.trim());

const allInvoicesSelect = `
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
`;

content = content.replace(/const allInvoices = await db.select\(\{[\s\S]*?\.leftJoin\(users, eq\(invoices.cashierId, users.id\)\)/, allInvoicesSelect.trim());

fs.writeFileSync('server.ts', content);
