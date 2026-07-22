import fs from 'fs';

let content = fs.readFileSync('src/pages/POS.tsx', 'utf-8');

const loadDataReplace = `
  const loadData = async () => {
    try {
      const [prodData, shopData, custData] = await Promise.all([
        apiFetch('/api/products'),
        apiFetch('/api/shops'),
        apiFetch('/api/customers'),
      ]);
      setProducts(prodData);
      setShops(shopData);
      setCustomers(custData);
      
      if (dbUser?.shopId) {
        setShopId(String(dbUser.shopId));
      } else if (shopData.length === 1) {
        setShopId(String(shopData[0].id));
      }
    } catch (e) {
      console.error('Failed to load data', e);
    } finally {
      setLoading(false);
    }
  };
`;

content = content.replace(/const loadData = async \(\) => \{[\s\S]*?setLoading\(false\);\n    \}\n  \};/m, loadDataReplace.trim());

fs.writeFileSync('src/pages/POS.tsx', content);
