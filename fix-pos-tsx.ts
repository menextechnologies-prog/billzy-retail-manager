import fs from 'fs';

let content = fs.readFileSync('src/pages/POS.tsx', 'utf-8');

content = content.replace("const [shopId,\n          customerId: selectedCustomerId, setShopId] = useState<string>('');", "const [shopId, setShopId] = useState<string>('');");

fs.writeFileSync('src/pages/POS.tsx', content);
