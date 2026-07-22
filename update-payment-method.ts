import fs from 'fs';

let content = fs.readFileSync('server.ts', 'utf-8');

content = content.replace("const { shopId, items, customerId } = req.body;", "const { shopId, items, customerId, paymentMethod } = req.body;");

const invoiceInsert = `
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
`;

content = content.replace(/const newInvoice = await tx.insert\(invoices\).values\(\{\s*invoiceNumber,\s*shopId: Number\(shopId\),\s*customerId: customerId \? Number\(customerId\) : null,\s*cashierId: req.dbUser.id,\s*subtotal: String\(subtotal\),\s*taxTotal: String\(taxTotal\),\s*totalAmount: String\(totalAmount\),\s*\}\).returning\(\);/m, invoiceInsert.trim());

fs.writeFileSync('server.ts', content);
