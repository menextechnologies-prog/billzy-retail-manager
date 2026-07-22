import fs from 'fs';

let content = fs.readFileSync('server.ts', 'utf-8');

const correctBlock = `
        // Deduct inventory
        for (const item of items) {
          await tx.update(inventory)
            .set({ quantity: sql\`quantity - \${item.quantity}\` })
            .where(and(eq(inventory.shopId, Number(shopId)), eq(inventory.productId, item.productId)));
        }

        // Update customer loyalty points (e.g. 1 point per $10 spent)
        if (customerId) {
          const pointsEarned = Math.floor(totalAmount / 10);
          if (pointsEarned > 0) {
            await tx.update(customers)
              .set({ loyaltyPoints: sql\`loyalty_points + \${pointsEarned}\` })
              .where(eq(customers.id, Number(customerId)));
          }
        }
      });

      res.json({ success: true, invoiceNumber });
`;

content = content.replace(/        \/\/ Deduct inventory[\s\S]*?res\.json\(\{ success: true, invoiceNumber \}\);/m, correctBlock.trim());

fs.writeFileSync('server.ts', content);
