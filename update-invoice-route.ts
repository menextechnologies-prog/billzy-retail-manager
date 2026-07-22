import fs from 'fs';

let content = fs.readFileSync('server.ts', 'utf-8');

const invoiceBody = `const { shopId, items, customerId } = req.body;`;
content = content.replace("const { shopId, items } = req.body;", invoiceBody);

const invoiceInsert = `
        const newInvoice = await tx.insert(invoices).values({
          invoiceNumber,
          shopId: Number(shopId),
          customerId: customerId ? Number(customerId) : null,
          cashierId: req.dbUser.id,
          subtotal: String(subtotal),
          taxTotal: String(taxTotal),
          totalAmount: String(totalAmount),
        }).returning();
`;
content = content.replace(/const newInvoice = await tx.insert\(invoices\).values\(\{\s*invoiceNumber,\s*shopId: Number\(shopId\),\s*cashierId: req.dbUser.id,\s*subtotal: String\(subtotal\),\s*taxTotal: String\(taxTotal\),\s*totalAmount: String\(totalAmount\),\s*\}\).returning\(\);/m, invoiceInsert.trim());

const updatePoints = `
        // Update customer loyalty points (e.g. 1 point per $10 spent)
        if (customerId) {
          const pointsEarned = Math.floor(totalAmount / 10);
          if (pointsEarned > 0) {
            await tx.update(customers)
              .set({ loyaltyPoints: sql\`loyalty_points + \${pointsEarned}\` })
              .where(eq(customers.id, Number(customerId)));
          }
        }
`;

content = content.replace("res.json({ success: true, invoiceNumber });", updatePoints.trim() + "\n\n      res.json({ success: true, invoiceNumber });");

fs.writeFileSync('server.ts', content);
