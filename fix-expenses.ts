import fs from 'fs';

let content = fs.readFileSync('src/pages/Expenses.tsx', 'utf-8');

content = content.replace(
  "dbUser?.role === 'SUPER_ADMIN' ? apiFetch('/api/shops') : Promise.resolve([])",
  "(!dbUser?.shopId || dbUser?.role === 'SUPER_ADMIN') ? apiFetch('/api/shops') : Promise.resolve([])"
);

content = content.replace(
  "if (dbUser?.role === 'SUPER_ADMIN' && shopData.length > 0 && !newExpense.shopId) {",
  "if ((!dbUser?.shopId || dbUser?.role === 'SUPER_ADMIN') && shopData.length > 0 && !newExpense.shopId) {"
);

content = content.replace(
  "if (dbUser?.role === 'SUPER_ADMIN' && !newExpense.shopId) {",
  "if ((!dbUser?.shopId || dbUser?.role === 'SUPER_ADMIN') && !newExpense.shopId) {"
);

content = content.replace(
  "{dbUser?.role === 'SUPER_ADMIN' && shops.length > 0 && (",
  "{(!dbUser?.shopId || dbUser?.role === 'SUPER_ADMIN') && shops.length > 0 && ("
);

fs.writeFileSync('src/pages/Expenses.tsx', content);
